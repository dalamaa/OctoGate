// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface ITapeOutProcessor {
    function circuitInfo(uint256 circuitId)
        external
        view
        returns (uint32 inputCount, uint32 outputCount, uint32 stateBytes, uint32 gateCount);

    function eval(uint256 circuitId, bytes calldata inputs) external view returns (bytes memory outputs);

    function step(uint256 circuitId, bytes calldata state, bytes calldata inputs)
        external
        view
        returns (bytes memory newState, bytes memory outputs);
}
