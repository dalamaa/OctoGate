// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Narrow Uniswap V3-style exact-input entry point used by verified routers.
interface IExactInputSingleRouter {
    struct ExactInputSingleParams {
        address tokenIn;
        address tokenOut;
        uint24 fee;
        address recipient;
        uint256 amountIn;
        uint256 amountOutMinimum;
        uint160 sqrtPriceLimitX96;
    }

    function exactInputSingle(ExactInputSingleParams calldata params) external returns (uint256 amountOut);
}
