// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PortfolioController} from "../../src/PortfolioController.sol";
import {RobotVault} from "../../src/RobotVault.sol";
import {ITapeOutProcessor} from "../../src/interfaces/ITapeOutProcessor.sol";
import {IERC20} from "../../src/interfaces/IERC20.sol";
import {TestBase} from "../TestBase.sol";
import {MockERC20, MockRouter} from "../TestDoubles.sol";

interface IUniswapV3PoolView {
    function liquidity() external view returns (uint128);
}

contract XLayerForkTest is TestBase {
    ITapeOutProcessor internal constant ORDER_GUARD =
        ITapeOutProcessor(address(bytes20(hex"57f319cf056f72f48cf1dbb670f2a3db007aa355")));
    bytes32 internal constant ATLAS = keccak256("atlas");
    bytes32 internal constant KESTREL = keccak256("kestrel");
    uint256 internal constant TRADE = 1 ether;
    address internal constant UNISWAP_V3_ROUTER = 0x4f0C28f5926AFDA16bf2506D5D9e57Ea190f9bcA;
    address internal constant WOKB = 0xe538905cf8410324e03A5A23C1c177a474D59b2b;
    address internal constant USDT0 = 0x779Ded0c9e1022225f8E0630b35a9b54bE713736;
    address internal constant WOKB_USDT0_POOL_500 = 0xe3BE6A0137f1b0602Fc1a4841686f43B340a5082;

    function testLiveBreakerVectors() public view {
        (uint32 inputs, uint32 outputs, uint32 stateBytes, uint32 gates) = ORDER_GUARD.circuitInfo(17);
        assertTrue(inputs == 4);
        assertTrue(outputs == 1);
        assertTrue(stateBytes == 1);
        assertTrue(gates >= 10);

        (bytes memory allowedState, bytes memory allowedOutput) = ORDER_GUARD.step(17, hex"00", hex"04");
        assertTrue(allowedState.length == 1 && uint8(allowedState[0]) == 0);
        assertTrue(allowedOutput.length == 1 && uint8(allowedOutput[0]) == 1);

        (bytes memory deniedState, bytes memory deniedOutput) = ORDER_GUARD.step(17, hex"00", hex"0c");
        assertTrue(deniedState.length == 1 && uint8(deniedState[0]) == 1);
        assertTrue(deniedOutput.length == 1 && uint8(deniedOutput[0]) == 0);
    }

    function testLiveBreakerAllInputsAndPriorStates() public view {
        for (uint8 prior = 0; prior < 2; prior++) {
            for (uint8 inputBits = 0; inputBits < 16; inputBits++) {
                (bytes memory nextState, bytes memory output) = ORDER_GUARD.step(
                    17,
                    abi.encodePacked(bytes1(prior)),
                    abi.encodePacked(bytes1(inputBits))
                );
                assertTrue(nextState.length == 1 && output.length == 1);
                bool set = inputBits & 1 != 0;
                bool clear = inputBits & 2 != 0;
                bool attempt = inputBits & 4 != 0;
                bool suspect = inputBits & 8 != 0;
                bool trip = attempt && suspect;
                bool expectedState = set || trip || (prior == 1 && !clear);
                bool expectedAllowed = prior == 0 && !trip;
                assertTrue(uint8(nextState[0]) == (expectedState ? 1 : 0));
                assertTrue(uint8(output[0]) == (expectedAllowed ? 1 : 0));
            }
        }
    }

    function testLiveBreakerGatesVaultExecutionOnFork() public {
        PortfolioController controller = new PortfolioController(address(this), ORDER_GUARD, 17);
        controller.createVault(ATLAS);
        controller.createVault(KESTREL);
        controller.setExecutor(KESTREL, address(this));
        controller.setConflict(KESTREL, ATLAS);
        controller.setRobotActive(ATLAS, true);

        MockERC20 tokenIn = new MockERC20("Input", "IN");
        MockERC20 tokenOut = new MockERC20("Output", "OUT");
        MockRouter router = new MockRouter(tokenOut);
        RobotVault vault = RobotVault(payable(controller.vaultOf(KESTREL)));
        vault.setTokenPermission(address(tokenIn), true);
        vault.setTokenPermission(address(tokenOut), true);
        vault.setRouterPermission(address(router), true);
        vault.setLimits(TRADE, false, false);
        tokenIn.mint(address(vault), TRADE);

        vm.expectRevert(RobotVault.PolicyDenied.selector);
        controller.executeSwap(
            KESTREL,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            keccak256("fork-denied"),
            false
        );
        assertTrue(router.swapCount() == 0);

        controller.setRobotActive(ATLAS, false);
        uint256 amountOut = controller.executeSwap(
            KESTREL,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            keccak256("fork-allowed"),
            false
        );
        assertTrue(amountOut == TRADE);
        assertTrue(router.swapCount() == 1);
    }

    function testGenuineUniswapV3ExecutionOnMainnetFork() public {
        assertTrue(address(UNISWAP_V3_ROUTER).code.length > 0);
        assertTrue(IUniswapV3PoolView(WOKB_USDT0_POOL_500).liquidity() > 0);

        PortfolioController controller = new PortfolioController(address(this), ORDER_GUARD, 17);
        controller.createVault(keccak256("fork-v3-robot"));
        RobotVault vault = RobotVault(payable(controller.vaultOf(keccak256("fork-v3-robot"))));
        vault.setTokenPermission(WOKB, true);
        vault.setTokenPermission(USDT0, true);
        vault.setRouterPermission(UNISWAP_V3_ROUTER, true);
        uint256 amountIn = 100_000_000_000_000;
        vault.setLimits(amountIn, false, false);
        vm.deal(address(vault), amountIn);
        vault.wrapNative(WOKB, amountIn);

        uint256 amountOut = controller.executeSwapV3(
            keccak256("fork-v3-robot"),
            UNISWAP_V3_ROUTER,
            WOKB,
            USDT0,
            500,
            amountIn,
            1,
            block.timestamp + 1 hours,
            keccak256("genuine-v3-fork-swap"),
            false
        );
        assertTrue(amountOut > 1);
        assertTrue(IERC20(USDT0).balanceOf(address(vault)) == amountOut);
        assertTrue(IERC20(WOKB).balanceOf(address(vault)) == 0);
    }
}
