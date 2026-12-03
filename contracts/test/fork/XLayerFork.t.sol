// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PortfolioController} from "../../src/PortfolioController.sol";
import {PortfolioFactory} from "../../src/PortfolioFactory.sol";
import {RobotVault} from "../../src/RobotVault.sol";
import {ITapeOutProcessor} from "../../src/interfaces/ITapeOutProcessor.sol";
import {IERC20} from "../../src/interfaces/IERC20.sol";
import {TestBase} from "../TestBase.sol";
import {MockERC20, MockRouter} from "../TestDoubles.sol";

interface IUniswapV3PoolView {
    function liquidity() external view returns (uint128);
}

contract XLayerForkTest is TestBase {
    event GasMetric(string indexed key, uint256 value);

    ITapeOutProcessor internal constant ORDER_GUARD =
        ITapeOutProcessor(address(bytes20(hex"57f319cf056f72f48cf1dbb670f2a3db007aa355")));
    bytes32 internal constant ATLAS = keccak256("atlas");
    bytes32 internal constant NOVA = keccak256("nova");
    uint256 internal constant TRADE = 1 ether;
    address internal constant UNISWAP_V3_ROUTER = 0x4f0C28f5926AFDA16bf2506D5D9e57Ea190f9bcA;
    address internal constant WOKB = 0xe538905cf8410324e03A5A23C1c177a474D59b2b;
    address internal constant USDT0 = 0x779Ded0c9e1022225f8E0630b35a9b54bE713736;
    address internal constant WOKB_USDT0_POOL_500 = 0xe3BE6A0137f1b0602Fc1a4841686f43B340a5082;
    // Permanent public signer addresses for the bounded competition demonstration.
    // Their encrypted keystores and recovery material remain outside this repository.
    address internal constant ATLAS_EXECUTOR = 0x4988654aaa1F072B23976B7D0772b274d5A5a35E;
    address internal constant NOVA_EXECUTOR = 0x653573607E66Cb652831839080fA996AE4626F6A;
    address internal constant ORION_EXECUTOR = 0xE7a9ca782Ad819A612155Df1F44319E5994e75be;
    bytes32 internal constant ORION = keccak256("orion");
    // Proof-size only: 0.00005 WOKB per vault keeps the complete three-robot
    // demonstration inside the documented 0.0006 OKB funding ceiling.
    uint256 internal constant FORK_TRADE = 50_000_000_000_000;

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
        controller.createVault(NOVA);
        controller.setExecutor(NOVA, address(this));
        controller.setConflict(NOVA, ATLAS);
        controller.setRobotActive(ATLAS, true);

        MockERC20 tokenIn = new MockERC20("Input", "IN");
        MockERC20 tokenOut = new MockERC20("Output", "OUT");
        MockRouter router = new MockRouter(tokenOut);
        RobotVault vault = RobotVault(payable(controller.vaultOf(NOVA)));
        vault.setTokenPermission(address(tokenIn), true);
        vault.setTokenPermission(address(tokenOut), true);
        vault.setRouterPermission(address(router), true);
        vault.setLimits(TRADE, false, false);
        tokenIn.mint(address(vault), TRADE);

        vm.expectRevert(RobotVault.PolicyDenied.selector);
        controller.executeSwap(
            NOVA,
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
            NOVA,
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

    function testCompleteMainnetForkLifecycleGasLedger() public {
        assertTrue(address(UNISWAP_V3_ROUTER).code.length > 0);
        assertTrue(IUniswapV3PoolView(WOKB_USDT0_POOL_500).liquidity() > 0);
        emit GasMetric("verified_pool_liquidity", IUniswapV3PoolView(WOKB_USDT0_POOL_500).liquidity());

        uint256 gasStart = gasleft();
        PortfolioFactory factory = new PortfolioFactory(ORDER_GUARD, 17);
        emit GasMetric("gas_portfolio_factory_deploy", gasStart - gasleft());

        gasStart = gasleft();
        address controllerAddress = factory.createPortfolio();
        emit GasMetric("gas_create_portfolio", gasStart - gasleft());
        PortfolioController controller = PortfolioController(payable(controllerAddress));

        gasStart = gasleft();
        controller.createVault(ATLAS);
        controller.createVault(NOVA);
        controller.createVault(ORION);
        emit GasMetric("gas_create_three_vaults", gasStart - gasleft());

        gasStart = gasleft();
        controller.setExecutor(ATLAS, ATLAS_EXECUTOR);
        controller.setExecutor(NOVA, NOVA_EXECUTOR);
        controller.setExecutor(ORION, ORION_EXECUTOR);
        emit GasMetric("gas_configure_three_executors", gasStart - gasleft());

        RobotVault atlasVault = RobotVault(payable(controller.vaultOf(ATLAS)));
        RobotVault novaVault = RobotVault(payable(controller.vaultOf(NOVA)));
        RobotVault orionVault = RobotVault(payable(controller.vaultOf(ORION)));
        gasStart = gasleft();
        _configureRealVault(atlasVault);
        _configureRealVault(novaVault);
        _configureRealVault(orionVault);
        emit GasMetric("gas_configure_three_vaults", gasStart - gasleft());

        vm.deal(address(this), FORK_TRADE * 3);
        gasStart = gasleft();
        _depositAndWrap(atlasVault);
        _depositAndWrap(novaVault);
        _depositAndWrap(orionVault);
        emit GasMetric("gas_three_native_capital_deposits_and_wraps", gasStart - gasleft());

        gasStart = gasleft();
        controller.setConflict(NOVA, ATLAS);
        controller.setRobotActive(ATLAS, true);
        emit GasMetric("gas_configure_cross_robot_rule", gasStart - gasleft());

        uint256 deadline = block.timestamp + 1 hours;
        gasStart = gasleft();
        vm.prank(ATLAS_EXECUTOR);
        uint256 atlasOut = controller.executeSwapV3(
            ATLAS, UNISWAP_V3_ROUTER, WOKB, USDT0, 500, FORK_TRADE, 1, deadline, keccak256("atlas-real"), false
        );
        emit GasMetric("gas_authorized_atlas_swap", gasStart - gasleft());
        emit GasMetric("atlas_usdt0_out", atlasOut);

        gasStart = gasleft();
        vm.expectRevert(RobotVault.PolicyDenied.selector);
        vm.prank(NOVA_EXECUTOR);
        controller.executeSwapV3(
            NOVA, UNISWAP_V3_ROUTER, WOKB, USDT0, 500, FORK_TRADE, 1, deadline, keccak256("nova-denied"), false
        );
        emit GasMetric("gas_rejected_conflicting_swap", gasStart - gasleft());

        gasStart = gasleft();
        vm.prank(ORION_EXECUTOR);
        uint256 orionOut = controller.executeSwapV3(
            ORION, UNISWAP_V3_ROUTER, WOKB, USDT0, 500, FORK_TRADE, 1, deadline, keccak256("orion-real"), false
        );
        emit GasMetric("gas_authorized_orion_swap", gasStart - gasleft());
        emit GasMetric("orion_usdt0_out", orionOut);

        gasStart = gasleft();
        controller.setRobotActive(ATLAS, false);
        vm.prank(NOVA_EXECUTOR);
        uint256 novaOut = controller.executeSwapV3(
            NOVA, UNISWAP_V3_ROUTER, WOKB, USDT0, 500, FORK_TRADE, 1, deadline, keccak256("nova-real"), false
        );
        emit GasMetric("gas_authorized_nova_swap_after_clear", gasStart - gasleft());
        emit GasMetric("nova_usdt0_out", novaOut);

        gasStart = gasleft();
        controller.revokeExecutor(ATLAS);
        controller.revokeExecutor(NOVA);
        controller.revokeExecutor(ORION);
        emit GasMetric("gas_revoke_three_executors", gasStart - gasleft());

        gasStart = gasleft();
        atlasVault.withdrawToken(USDT0, IERC20(USDT0).balanceOf(address(atlasVault)), address(this));
        novaVault.withdrawToken(USDT0, IERC20(USDT0).balanceOf(address(novaVault)), address(this));
        orionVault.withdrawToken(USDT0, IERC20(USDT0).balanceOf(address(orionVault)), address(this));
        emit GasMetric("gas_three_owner_withdrawals", gasStart - gasleft());

        assertTrue(atlasOut > 1 && novaOut > 1 && orionOut > 1);
        assertTrue(IERC20(WOKB).balanceOf(address(atlasVault)) == 0);
        assertTrue(IERC20(WOKB).balanceOf(address(novaVault)) == 0);
        assertTrue(IERC20(WOKB).balanceOf(address(orionVault)) == 0);
        assertTrue(IERC20(USDT0).balanceOf(address(atlasVault)) == 0);
        assertTrue(IERC20(USDT0).balanceOf(address(novaVault)) == 0);
        assertTrue(IERC20(USDT0).balanceOf(address(orionVault)) == 0);
    }

    function _configureRealVault(RobotVault vault) internal {
        vault.setTokenPermission(WOKB, true);
        vault.setTokenPermission(USDT0, true);
        vault.setRouterPermission(UNISWAP_V3_ROUTER, true);
        vault.setLimits(FORK_TRADE, false, false);
    }

    function _depositAndWrap(RobotVault vault) internal {
        (bool deposited,) = address(vault).call{value: FORK_TRADE}("");
        assertTrue(deposited);
        vault.wrapNative(WOKB, FORK_TRADE);
    }
}
