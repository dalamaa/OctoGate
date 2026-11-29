// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PortfolioFactory} from "../src/PortfolioFactory.sol";
import {ITapeOutProcessor} from "../src/interfaces/ITapeOutProcessor.sol";

interface FactoryScriptVm {
    function envAddress(string calldata name) external returns (address);
    function envUint(string calldata name) external returns (uint256);
    function startBroadcast() external;
    function stopBroadcast() external;
}

/// @notice Deploys the user-owned portfolio factory after the processor has been independently reviewed.
/// @dev This script does not run automatically and must never be broadcast to mainnet without approval.
contract DeployFactory {
    FactoryScriptVm internal constant vm = FactoryScriptVm(address(uint160(uint256(keccak256("hevm cheat code")))));

    event FactoryDeployed(address indexed deployer, address indexed factory, address processor, uint256 circuitId);

    function run() external {
        address deployer = vm.envAddress("DEPLOYER_ADDRESS");
        address processor = vm.envAddress("POLICY_PROCESSOR");
        uint256 circuitId = vm.envUint("POLICY_CIRCUIT_ID");
        vm.startBroadcast();
        PortfolioFactory factory = new PortfolioFactory(ITapeOutProcessor(processor), circuitId);
        emit FactoryDeployed(deployer, address(factory), processor, circuitId);
        vm.stopBroadcast();
    }
}
