// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "./interfaces/IERC20.sol";
import {ITapeOutProcessor} from "./interfaces/ITapeOutProcessor.sol";
import {RobotVault} from "./RobotVault.sol";

/// @title PortfolioController
/// @notice User-owned registry and execution boundary for independent robot vaults.
contract PortfolioController {
    address public immutable owner;
    ITapeOutProcessor public immutable policyProcessor;
    uint256 public immutable policyCircuitId;
    bool public globalPaused;

    bytes32[] private _robotIds;
    mapping(bytes32 robotId => address vault) public vaultOf;
    mapping(bytes32 robotId => address executor) public executorOf;
    mapping(bytes32 robotId => bool active) public robotActive;
    mapping(bytes32 robotId => bytes32 conflictingRobot) public conflictOf;

    error Unauthorized();
    error InvalidAddress();
    error InvalidRobotId();
    error RobotAlreadyExists();
    error UnknownRobot();
    error InvalidExecutor();
    error SelfConflict();
    error GlobalPaused();
    error ActiveConflict(bytes32 robotId, bytes32 conflictingRobot);
    error NativeTransferFailed();
    error TokenTransferFailed();

    event VaultCreated(bytes32 indexed robotId, address indexed vault);
    event ExecutorSet(bytes32 indexed robotId, address indexed executor);
    event RobotActiveSet(bytes32 indexed robotId, bool active);
    event ConflictSet(bytes32 indexed robotId, bytes32 indexed conflictingRobot);
    event GlobalPauseSet(bool paused);
    event ReserveWithdrawn(address indexed token, address indexed to, uint256 amount);
    event NativeReserveWithdrawn(address indexed to, uint256 amount);

    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }

    constructor(address owner_, ITapeOutProcessor policyProcessor_, uint256 policyCircuitId_) {
        if (owner_ == address(0) || address(policyProcessor_) == address(0)) revert InvalidAddress();
        owner = owner_;
        policyProcessor = policyProcessor_;
        policyCircuitId = policyCircuitId_;
    }

    receive() external payable {}

    function robotIds() external view returns (bytes32[] memory) {
        return _robotIds;
    }

    function createVault(bytes32 robotId) external onlyOwner returns (address vault) {
        if (robotId == bytes32(0)) revert InvalidRobotId();
        if (vaultOf[robotId] != address(0)) revert RobotAlreadyExists();
        vault = address(new RobotVault(address(this), owner, robotId, policyProcessor, policyCircuitId));
        vaultOf[robotId] = vault;
        _robotIds.push(robotId);
        emit VaultCreated(robotId, vault);
    }

    function setExecutor(bytes32 robotId, address executor) external onlyOwner {
        _requireRobot(robotId);
        if (executor == address(0)) revert InvalidExecutor();
        executorOf[robotId] = executor;
        emit ExecutorSet(robotId, executor);
    }

    function revokeExecutor(bytes32 robotId) external onlyOwner {
        _requireRobot(robotId);
        executorOf[robotId] = address(0);
        emit ExecutorSet(robotId, address(0));
    }

    function setRobotActive(bytes32 robotId, bool active) external onlyOwner {
        _requireRobot(robotId);
        robotActive[robotId] = active;
        emit RobotActiveSet(robotId, active);
    }

    function setConflict(bytes32 robotId, bytes32 conflictingRobot) external onlyOwner {
        _requireRobot(robotId);
        if (conflictingRobot == robotId) revert SelfConflict();
        if (conflictingRobot != bytes32(0)) _requireRobot(conflictingRobot);
        conflictOf[robotId] = conflictingRobot;
        emit ConflictSet(robotId, conflictingRobot);
    }

    function setGlobalPaused(bool paused) external onlyOwner {
        globalPaused = paused;
        emit GlobalPauseSet(paused);
    }

    function executeSwap(
        bytes32 robotId,
        address router,
        address tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 amountOutMinimum,
        uint256 deadline,
        bytes32 requestId,
        bool exitOrder
    ) external returns (uint256 amountOut) {
        _requireRobot(robotId);
        if (msg.sender != owner && msg.sender != executorOf[robotId]) revert Unauthorized();
        RobotVault vault = RobotVault(payable(vaultOf[robotId]));
        if (
            exitOrder && msg.sender != owner && !globalPaused && !vault.paused() && !vault.exitOnly()
        ) {
            revert Unauthorized();
        }
        if (globalPaused && !exitOrder) revert GlobalPaused();

        bytes32 conflictingRobot = conflictOf[robotId];
        bool otherRobotActive = conflictingRobot != bytes32(0) && robotActive[conflictingRobot];
        amountOut = vault.executeSwap(
            router,
            tokenIn,
            tokenOut,
            amountIn,
            amountOutMinimum,
            deadline,
            requestId,
            otherRobotActive,
            exitOrder
        );
    }

    /// @notice V3-style exact-input path for a user-approved, verified router.
    function executeSwapV3(
        bytes32 robotId,
        address router,
        address tokenIn,
        address tokenOut,
        uint24 poolFee,
        uint256 amountIn,
        uint256 amountOutMinimum,
        uint256 deadline,
        bytes32 requestId,
        bool exitOrder
    ) external returns (uint256 amountOut) {
        _requireRobot(robotId);
        if (msg.sender != owner && msg.sender != executorOf[robotId]) revert Unauthorized();
        RobotVault vault = RobotVault(payable(vaultOf[robotId]));
        if (
            exitOrder && msg.sender != owner && !globalPaused && !vault.paused() && !vault.exitOnly()
        ) {
            revert Unauthorized();
        }
        if (globalPaused && !exitOrder) revert GlobalPaused();

        bytes32 conflictingRobot = conflictOf[robotId];
        bool otherRobotActive = conflictingRobot != bytes32(0) && robotActive[conflictingRobot];
        amountOut = vault.executeSwapV3(
            router,
            tokenIn,
            tokenOut,
            poolFee,
            amountIn,
            amountOutMinimum,
            deadline,
            requestId,
            otherRobotActive,
            exitOrder
        );
    }

    function withdrawReserveToken(address token, uint256 amount, address to) external onlyOwner {
        if (token == address(0) || to == address(0) || amount == 0) revert InvalidAddress();
        (bool ok, bytes memory data) = token.call(abi.encodeWithSelector(IERC20.transfer.selector, to, amount));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TokenTransferFailed();
        emit ReserveWithdrawn(token, to, amount);
    }

    function withdrawReserveNative(uint256 amount, address payable to) external onlyOwner {
        if (to == address(0) || amount == 0 || amount > address(this).balance) revert InvalidAddress();
        (bool ok,) = to.call{value: amount}("");
        if (!ok) revert NativeTransferFailed();
        emit NativeReserveWithdrawn(to, amount);
    }

    function _requireRobot(bytes32 robotId) internal view {
        if (vaultOf[robotId] == address(0)) revert UnknownRobot();
    }
}
