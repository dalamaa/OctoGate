// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "./interfaces/IERC20.sol";
import {IExactInputRouter} from "./interfaces/IExactInputRouter.sol";
import {IExactInputSingleRouter} from "./interfaces/IExactInputSingleRouter.sol";
import {ITapeOutProcessor} from "./interfaces/ITapeOutProcessor.sol";

/// @title RobotVault
/// @notice User-owned, single-robot custody with a deliberately narrow swap surface.
/// @dev This contract is an MVP proof of isolation, not an audited production vault.
contract RobotVault {
    uint256 public constant POLICY_GAS = 350_000;
    uint256 public constant MAX_DEADLINE_WINDOW = 1 days;

    address public immutable controller;
    address public immutable user;
    bytes32 public immutable robotId;
    ITapeOutProcessor public immutable policyProcessor;
    uint256 public immutable policyCircuitId;

    bool public paused;
    bool public exitOnly;
    uint256 public maxTradeAmount;
    bytes public policyState;

    mapping(address token => bool permitted) public allowedToken;
    mapping(address router => bool permitted) public allowedRouter;
    mapping(bytes32 requestId => bool used) public executedRequest;

    error Unauthorized();
    error InvalidAddress();
    error InvalidRobotId();
    error InvalidAmount();
    error InvalidDeadline();
    error DuplicateRequest();
    error Paused();
    error ExitOnly();
    error TokenNotAllowed(address token);
    error RouterNotAllowed(address router);
    error PolicyDenied();
    error ActiveConflict();
    error PolicyMalformed();
    error PolicyCallFailed();
    error SwapFailed();
    error SlippageNotMet();
    error TransferFailed();
    error NativeTransferFailed();
    error WrapFailed();

    event TokenPermissionSet(address indexed token, bool permitted);
    event RouterPermissionSet(address indexed router, bool permitted);
    event LimitsSet(uint256 maxTradeAmount, bool paused, bool exitOnly);
    event PolicyReset(bytes state);
    event Deposited(address indexed token, address indexed from, uint256 amount);
    event Withdrawn(address indexed token, address indexed to, uint256 amount);
    event NativeWithdrawn(address indexed to, uint256 amount);
    event PolicyEvaluated(bytes32 indexed requestId, bool otherRobotActive, bytes state, bytes output);
    event SwapExecuted(
        bytes32 indexed requestId,
        address indexed router,
        address indexed tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 amountOut
    );

    modifier onlyUser() {
        if (msg.sender != user) revert Unauthorized();
        _;
    }

    modifier onlyController() {
        if (msg.sender != controller) revert Unauthorized();
        _;
    }

    constructor(
        address controller_,
        address user_,
        bytes32 robotId_,
        ITapeOutProcessor policyProcessor_,
        uint256 policyCircuitId_
    ) {
        if (controller_ == address(0) || user_ == address(0) || address(policyProcessor_) == address(0)) {
            revert InvalidAddress();
        }
        if (robotId_ == bytes32(0)) revert InvalidRobotId();
        controller = controller_;
        user = user_;
        robotId = robotId_;
        policyProcessor = policyProcessor_;
        policyCircuitId = policyCircuitId_;
    }

    receive() external payable {}

    function setTokenPermission(address token, bool permitted) external onlyUser {
        if (token == address(0)) revert InvalidAddress();
        allowedToken[token] = permitted;
        emit TokenPermissionSet(token, permitted);
    }

    function setRouterPermission(address router, bool permitted) external onlyUser {
        if (router == address(0)) revert InvalidAddress();
        allowedRouter[router] = permitted;
        emit RouterPermissionSet(router, permitted);
    }

    function setLimits(uint256 maxTradeAmount_, bool paused_, bool exitOnly_) external onlyUser {
        maxTradeAmount = maxTradeAmount_;
        paused = paused_;
        exitOnly = exitOnly_;
        emit LimitsSet(maxTradeAmount_, paused_, exitOnly_);
    }

    function resetPolicy(bytes calldata state) external onlyUser {
        if (state.length != 1) revert PolicyMalformed();
        policyState = state;
        emit PolicyReset(state);
    }

    function depositToken(address token, uint256 amount) external onlyUser {
        if (token == address(0) || amount == 0) revert InvalidAmount();
        _safeTransferFrom(token, msg.sender, address(this), amount);
        emit Deposited(token, msg.sender, amount);
    }

    function withdrawToken(address token, uint256 amount, address to) external onlyUser {
        if (token == address(0) || to == address(0) || amount == 0) revert InvalidAmount();
        _safeTransfer(token, to, amount);
        emit Withdrawn(token, to, amount);
    }

    function withdrawNative(uint256 amount, address payable to) external onlyUser {
        if (to == address(0) || amount == 0 || amount > address(this).balance) revert InvalidAmount();
        (bool ok,) = to.call{value: amount}("");
        if (!ok) revert NativeTransferFailed();
        emit NativeWithdrawn(to, amount);
    }

    /// @notice Wraps native OKB through a user-approved WOKB contract.
    /// @dev This is intentionally limited to a caller-selected amount and an approved token;
    ///      it does not introduce an arbitrary external-call surface.
    function wrapNative(address wrappedToken, uint256 amount) external onlyUser {
        if (wrappedToken == address(0) || amount == 0 || !allowedToken[wrappedToken]) revert InvalidAmount();
        if (amount > address(this).balance) revert InvalidAmount();
        (bool ok,) = wrappedToken.call{value: amount}(abi.encodeWithSignature("deposit()"));
        if (!ok) revert WrapFailed();
    }

    function executeSwap(
        address router,
        address tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 amountOutMinimum,
        uint256 deadline,
        bytes32 requestId,
        bool otherRobotActive,
        bool exitOrder
    ) external onlyController returns (uint256 amountOut) {
        if (paused && !exitOrder) revert Paused();
        if (exitOnly && !exitOrder) revert ExitOnly();
        if (router == address(0) || tokenIn == address(0) || tokenOut == address(0)) revert InvalidAddress();
        if (!allowedRouter[router]) revert RouterNotAllowed(router);
        if (!allowedToken[tokenIn]) revert TokenNotAllowed(tokenIn);
        if (!allowedToken[tokenOut]) revert TokenNotAllowed(tokenOut);
        if (amountIn == 0 || (maxTradeAmount != 0 && amountIn > maxTradeAmount)) revert InvalidAmount();
        if (requestId == bytes32(0) || executedRequest[requestId]) revert DuplicateRequest();
        if (IERC20(tokenIn).balanceOf(address(this)) < amountIn) revert InvalidAmount();
        if (deadline <= block.timestamp || deadline > block.timestamp + MAX_DEADLINE_WINDOW) {
            revert InvalidDeadline();
        }

        if (!exitOrder) {
            _evaluateBreaker(requestId, otherRobotActive);
            // TapeOut is a meaningful authorization signal, but it is not the
            // sole enforcement boundary for an owner-configured conflict rule.
            // A changed or compromised processor must not turn an active
            // cross-robot restriction into an executable swap.
            if (otherRobotActive) revert ActiveConflict();
        }

        executedRequest[requestId] = true;
        uint256 beforeBalance = IERC20(tokenOut).balanceOf(address(this));
        _safeApprove(tokenIn, router, 0);
        _safeApprove(tokenIn, router, amountIn);

        address[] memory path = new address[](2);
        path[0] = tokenIn;
        path[1] = tokenOut;

        uint256[] memory amounts;
        try IExactInputRouter(router).swapExactTokensForTokens(
            amountIn, amountOutMinimum, path, address(this), deadline
        ) returns (uint256[] memory result) {
            amounts = result;
        } catch {
            revert SwapFailed();
        }
        _safeApprove(tokenIn, router, 0);

        uint256 afterBalance = IERC20(tokenOut).balanceOf(address(this));
        if (afterBalance < beforeBalance) revert SlippageNotMet();
        amountOut = afterBalance - beforeBalance;
        if (amountOut < amountOutMinimum || amounts.length < 2 || amounts[0] != amountIn) {
            revert SlippageNotMet();
        }
        if (amounts[amounts.length - 1] < amountOutMinimum) revert SlippageNotMet();
        emit SwapExecuted(requestId, router, tokenIn, tokenOut, amountIn, amountOut);
    }

    /// @notice Executes a two-token exact-input swap through a user-approved V3-style router.
    /// @dev The router, tokens, amount, deadline, request id, and policy path have the same
    ///      protections as the legacy V2-shaped entry point. The pool fee is explicit so the
    ///      caller cannot smuggle an alternate path through arbitrary calldata.
    function executeSwapV3(
        address router,
        address tokenIn,
        address tokenOut,
        uint24 poolFee,
        uint256 amountIn,
        uint256 amountOutMinimum,
        uint256 deadline,
        bytes32 requestId,
        bool otherRobotActive,
        bool exitOrder
    ) external onlyController returns (uint256 amountOut) {
        _validateSwap(router, tokenIn, tokenOut, amountIn, deadline, requestId, exitOrder);

        if (!exitOrder) {
            _evaluateBreaker(requestId, otherRobotActive);
            if (otherRobotActive) revert ActiveConflict();
        }

        executedRequest[requestId] = true;
        uint256 beforeBalance = IERC20(tokenOut).balanceOf(address(this));
        _safeApprove(tokenIn, router, 0);
        _safeApprove(tokenIn, router, amountIn);

        try IExactInputSingleRouter(router).exactInputSingle(
            IExactInputSingleRouter.ExactInputSingleParams({
                tokenIn: tokenIn,
                tokenOut: tokenOut,
                fee: poolFee,
                recipient: address(this),
                amountIn: amountIn,
                amountOutMinimum: amountOutMinimum,
                sqrtPriceLimitX96: 0
            })
        ) returns (uint256 routerAmountOut) {
            amountOut = routerAmountOut;
        } catch {
            revert SwapFailed();
        }
        _safeApprove(tokenIn, router, 0);

        uint256 afterBalance = IERC20(tokenOut).balanceOf(address(this));
        if (afterBalance < beforeBalance) revert SlippageNotMet();
        uint256 balanceDelta = afterBalance - beforeBalance;
        if (balanceDelta < amountOutMinimum || amountOut == 0 || amountOut != balanceDelta) {
            revert SlippageNotMet();
        }
        emit SwapExecuted(requestId, router, tokenIn, tokenOut, amountIn, amountOut);
    }

    function _validateSwap(
        address router,
        address tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 deadline,
        bytes32 requestId,
        bool exitOrder
    ) internal view {
        if (paused && !exitOrder) revert Paused();
        if (exitOnly && !exitOrder) revert ExitOnly();
        if (router == address(0) || tokenIn == address(0) || tokenOut == address(0)) revert InvalidAddress();
        if (!allowedRouter[router]) revert RouterNotAllowed(router);
        if (!allowedToken[tokenIn]) revert TokenNotAllowed(tokenIn);
        if (!allowedToken[tokenOut]) revert TokenNotAllowed(tokenOut);
        if (amountIn == 0 || (maxTradeAmount != 0 && amountIn > maxTradeAmount)) revert InvalidAmount();
        if (requestId == bytes32(0) || executedRequest[requestId]) revert DuplicateRequest();
        if (IERC20(tokenIn).balanceOf(address(this)) < amountIn) revert InvalidAmount();
        if (deadline <= block.timestamp || deadline > block.timestamp + MAX_DEADLINE_WINDOW) {
            revert InvalidDeadline();
        }
    }

    function _evaluateBreaker(bytes32 requestId, bool otherRobotActive) internal {
        // OrderGuard Breaker #17 packs inputs LSB-first: set, clear, attempt, suspect.
        // The vault always marks the current attempt; a controller conflict is suspect.
        bytes memory inputs;
        if (otherRobotActive) {
            inputs = hex"0c";
        } else {
            inputs = hex"04";
        }
        bytes memory state = policyState;
        if (state.length == 0) state = hex"00";
        if (state.length != 1) revert PolicyMalformed();

        bytes memory newState;
        bytes memory output;
        try policyProcessor.step{gas: POLICY_GAS}(policyCircuitId, state, inputs) returns (
            bytes memory nextState,
            bytes memory outputs
        ) {
            newState = nextState;
            output = outputs;
        } catch {
            revert PolicyCallFailed();
        }
        if (newState.length != 1 || output.length != 1) revert PolicyMalformed();
        emit PolicyEvaluated(requestId, otherRobotActive, newState, output);
        if (uint8(output[0]) & 1 != 1) revert PolicyDenied();
        policyState = newState;
    }

    function _safeTransferFrom(address token, address from, address to, uint256 amount) internal {
        (bool ok, bytes memory data) = token.call(
            abi.encodeWithSelector(IERC20.transferFrom.selector, from, to, amount)
        );
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }

    function _safeTransfer(address token, address to, uint256 amount) internal {
        (bool ok, bytes memory data) = token.call(abi.encodeWithSelector(IERC20.transfer.selector, to, amount));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }

    function _safeApprove(address token, address spender, uint256 amount) internal {
        (bool ok, bytes memory data) = token.call(abi.encodeWithSelector(IERC20.approve.selector, spender, amount));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }
}
