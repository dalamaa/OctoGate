// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ITapeOutProcessor} from "./interfaces/ITapeOutProcessor.sol";
import {PortfolioController} from "./PortfolioController.sol";

/// @title PortfolioFactory
/// @notice Deploys one user-owned PortfolioController per wallet.
/// @dev The factory does not custody funds and cannot change a controller after deployment.
contract PortfolioFactory {
    ITapeOutProcessor public immutable policyProcessor;
    uint256 public immutable policyCircuitId;
    mapping(address owner => address controller) public portfolioOf;

    error InvalidAddress();
    error PortfolioAlreadyExists();

    event PortfolioCreated(address indexed owner, address indexed controller);

    constructor(ITapeOutProcessor policyProcessor_, uint256 policyCircuitId_) {
        if (address(policyProcessor_) == address(0)) revert InvalidAddress();
        policyProcessor = policyProcessor_;
        policyCircuitId = policyCircuitId_;
    }

    function createPortfolio() external returns (address controller) {
        if (portfolioOf[msg.sender] != address(0)) revert PortfolioAlreadyExists();
        controller = address(new PortfolioController(msg.sender, policyProcessor, policyCircuitId));
        portfolioOf[msg.sender] = controller;
        emit PortfolioCreated(msg.sender, controller);
    }
}
