// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "../src/interfaces/IERC20.sol";
import {IExactInputRouter} from "../src/interfaces/IExactInputRouter.sol";
import {ITapeOutProcessor} from "../src/interfaces/ITapeOutProcessor.sol";

contract MockERC20 is IERC20 {
    string public name;
    string public symbol;
    uint8 public immutable decimals = 18;
    mapping(address account => uint256 balance) public override balanceOf;
    mapping(address account => mapping(address spender => uint256 amount)) public override allowance;

    constructor(string memory name_, string memory symbol_) {
        name = name_;
        symbol = symbol_;
    }

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function approve(address spender, uint256 amount) external override returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transfer(address to, uint256 amount) external override returns (bool) {
        _move(msg.sender, to, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external override returns (bool) {
        uint256 permitted = allowance[from][msg.sender];
        require(permitted >= amount, "allowance");
        if (permitted != type(uint256).max) allowance[from][msg.sender] = permitted - amount;
        _move(from, to, amount);
        return true;
    }

    function _move(address from, address to, uint256 amount) internal {
        require(balanceOf[from] >= amount, "balance");
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
    }
}

contract MockRouter is IExactInputRouter {
    uint256 public rateBps = 10_000;
    uint256 public swapCount;
    bool public shouldRevert;
    MockERC20 public immutable outputToken;

    constructor(MockERC20 outputToken_) {
        outputToken = outputToken_;
    }

    function setRate(uint256 rateBps_) external {
        rateBps = rateBps_;
    }

    function setShouldRevert(bool shouldRevert_) external {
        shouldRevert = shouldRevert_;
    }

    function swapExactTokensForTokens(
        uint256 amountIn,
        uint256 amountOutMinimum,
        address[] calldata path,
        address to,
        uint256
    ) external override returns (uint256[] memory amounts) {
        require(!shouldRevert, "router failure");
        require(path.length == 2, "path");
        require(amountIn > 0, "amount");
        uint256 amountOut = amountIn * rateBps / 10_000;
        require(amountOut >= amountOutMinimum, "minimum");
        IERC20(path[0]).transferFrom(msg.sender, address(this), amountIn);
        outputToken.mint(to, amountOut);
        swapCount += 1;
        amounts = new uint256[](2);
        amounts[0] = amountIn;
        amounts[1] = amountOut;
    }
}

/// @dev A deliberately malformed approved-router response used to prove the
/// vault does not treat a successful call as a successful swap.
contract MalformedRouter is IExactInputRouter {
    function swapExactTokensForTokens(
        uint256,
        uint256,
        address[] calldata,
        address,
        uint256
    ) external pure override returns (uint256[] memory amounts) {
        amounts = new uint256[](1);
    }
}

contract MockTapeOut is ITapeOutProcessor {
    bool public shouldRevert;
    bool public malformed;
    bool public forceAllow;

    function setShouldRevert(bool shouldRevert_) external {
        shouldRevert = shouldRevert_;
    }

    function setMalformed(bool malformed_) external {
        malformed = malformed_;
    }

    function setForceAllow(bool forceAllow_) external {
        forceAllow = forceAllow_;
    }

    function circuitInfo(uint256) external pure returns (uint32, uint32, uint32, uint32) {
        return (4, 1, 1, 11);
    }

    function eval(uint256, bytes calldata) external pure returns (bytes memory) {
        return hex"01";
    }

    function step(uint256, bytes calldata state, bytes calldata inputs)
        external
        view
        returns (bytes memory newState, bytes memory outputs)
    {
        if (shouldRevert) revert("policy unavailable");
        if (malformed) return (hex"", hex"");
        if (forceAllow) return (hex"00", hex"01");
        require(inputs.length == 1, "inputs");
        uint8 inputBits = uint8(inputs[0]);
        uint8 currentState = state.length == 0 ? 0 : uint8(state[0]);
        bool set = inputBits & 1 != 0;
        bool clear = inputBits & 2 != 0;
        bool attempt = inputBits & 4 != 0;
        bool suspect = inputBits & 8 != 0;
        bool trip = attempt && suspect;
        bool nextState = set || trip || ((currentState & 1) != 0 && !clear);
        bool allowed = !((currentState & 1) != 0) && !trip;
        newState = abi.encodePacked(bytes1(uint8(nextState ? 1 : 0)));
        outputs = abi.encodePacked(bytes1(uint8(allowed ? 1 : 0)));
    }
}
