// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @dev The smallest supported execution surface for an explicitly approved router.
interface IExactInputRouter {
    function swapExactTokensForTokens(
        uint256 amountIn,
        uint256 amountOutMinimum,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external returns (uint256[] memory amounts);
}
