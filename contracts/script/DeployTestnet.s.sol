// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PortfolioController} from "../src/PortfolioController.sol";
import {RobotVault} from "../src/RobotVault.sol";
import {MockERC20, MockRouter, MockTapeOut} from "../test/TestDoubles.sol";

interface ScriptVm {
    function envAddress(string calldata name) external returns (address);
    function startBroadcast() external;
    function stopBroadcast() external;
}

/// @notice Explicitly synthetic testnet deployment. It never targets mainnet and
/// uses a test policy/router because the live OrderGuard processor is mainnet-only.
contract DeployTestnet {
    ScriptVm internal constant vm = ScriptVm(address(uint160(uint256(keccak256("hevm cheat code")))));

    event Deployment(
        address indexed owner,
        address controller,
        address policy,
        address tokenIn,
        address tokenOut,
        address router,
        bytes32 robotOne,
        bytes32 robotTwo,
        bytes32 robotThree
    );
    event TestnetSwap(bytes32 indexed requestId, address indexed vault, uint256 amountIn, uint256 amountOut);

    function run() external {
        address owner = vm.envAddress("DEPLOYER_ADDRESS");
        bytes32 robotOne = keccak256("octogate-testnet-robot-one");
        bytes32 robotTwo = keccak256("octogate-testnet-robot-two");
        bytes32 robotThree = keccak256("octogate-testnet-robot-three");
        uint256 amountIn = 1e15;

        vm.startBroadcast();
        MockTapeOut policy = new MockTapeOut();
        PortfolioController controller = new PortfolioController(owner, policy, 17);
        controller.createVault(robotOne);
        controller.createVault(robotTwo);
        controller.createVault(robotThree);

        MockERC20 tokenIn = new MockERC20("OctoGate Test Input", "OGIN");
        MockERC20 tokenOut = new MockERC20("OctoGate Test Output", "OGOUT");
        MockRouter router = new MockRouter(tokenOut);
        RobotVault vault = RobotVault(payable(controller.vaultOf(robotOne)));
        vault.setTokenPermission(address(tokenIn), true);
        vault.setTokenPermission(address(tokenOut), true);
        vault.setRouterPermission(address(router), true);
        vault.setLimits(amountIn, false, false);
        tokenIn.mint(address(vault), amountIn);
        controller.setConflict(robotTwo, robotOne);

        bytes32 requestId = keccak256("octogate-testnet-synthetic-swap");
        uint256 amountOut = controller.executeSwap(
            robotOne,
            address(router),
            address(tokenIn),
            address(tokenOut),
            amountIn,
            amountIn,
            block.timestamp + 1 hours,
            requestId,
            false
        );
        emit Deployment(
            owner,
            address(controller),
            address(policy),
            address(tokenIn),
            address(tokenOut),
            address(router),
            robotOne,
            robotTwo,
            robotThree
        );
        emit TestnetSwap(requestId, address(vault), amountIn, amountOut);
        vm.stopBroadcast();
    }
}
