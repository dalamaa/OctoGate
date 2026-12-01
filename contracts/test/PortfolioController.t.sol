// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PortfolioController} from "../src/PortfolioController.sol";
import {PortfolioFactory} from "../src/PortfolioFactory.sol";
import {RobotVault} from "../src/RobotVault.sol";
import {TestBase} from "./TestBase.sol";
import {MalformedRouter, MockERC20, MockRouter, MockTapeOut} from "./TestDoubles.sol";

contract PortfolioControllerTest is TestBase {
    address internal constant OWNER = address(0xA11CE);
    address internal constant ATLAS_EXECUTOR = address(0xA71A5);
    address internal constant KESTREL_EXECUTOR = address(0xCE57);
    address internal constant OUTSIDER = address(0xBAD);
    bytes32 internal constant ATLAS = keccak256("atlas");
    bytes32 internal constant KESTREL = keccak256("kestrel");
    bytes32 internal constant NORTHSTAR = keccak256("northstar");
    uint256 internal constant TRADE = 100 ether;

    MockTapeOut internal policy;
    PortfolioController internal controller;
    RobotVault internal atlasVault;
    RobotVault internal kestrelVault;
    RobotVault internal northstarVault;
    MockERC20 internal tokenIn;
    MockERC20 internal tokenOut;
    MockRouter internal router;

    function setUp() public {
        policy = new MockTapeOut();
        controller = new PortfolioController(OWNER, policy, 17);
        vm.prank(OWNER);
        controller.createVault(ATLAS);
        vm.prank(OWNER);
        controller.createVault(KESTREL);
        vm.prank(OWNER);
        controller.createVault(NORTHSTAR);

        atlasVault = RobotVault(payable(controller.vaultOf(ATLAS)));
        kestrelVault = RobotVault(payable(controller.vaultOf(KESTREL)));
        northstarVault = RobotVault(payable(controller.vaultOf(NORTHSTAR)));

        tokenIn = new MockERC20("Input", "IN");
        tokenOut = new MockERC20("Output", "OUT");
        router = new MockRouter(tokenOut);
        _configureVault(atlasVault);
        _configureVault(kestrelVault);
        _configureVault(northstarVault);
        tokenIn.mint(address(atlasVault), TRADE);
        tokenIn.mint(address(kestrelVault), TRADE);
        tokenIn.mint(address(northstarVault), TRADE);

        vm.prank(OWNER);
        controller.setExecutor(ATLAS, ATLAS_EXECUTOR);
        vm.prank(OWNER);
        controller.setExecutor(KESTREL, KESTREL_EXECUTOR);
        vm.prank(OWNER);
        controller.setConflict(KESTREL, ATLAS);
    }

    function testThreeVaultsAreDistinctAndScoped() public {
        assertTrue(address(atlasVault) != address(kestrelVault));
        assertTrue(address(kestrelVault) != address(northstarVault));
        assertEq(atlasVault.user(), OWNER);
        assertEq(kestrelVault.user(), OWNER);
        assertEq(northstarVault.user(), OWNER);
        assertEq(controller.vaultOf(ATLAS), address(atlasVault));
    }

    function testFactoryDeploysOneControllerOwnedByCaller() public {
        PortfolioFactory factory = new PortfolioFactory(policy, 17);
        vm.prank(OWNER);
        address created = factory.createPortfolio();
        PortfolioController createdController = PortfolioController(payable(created));
        assertEq(factory.portfolioOf(OWNER), created);
        assertEq(createdController.owner(), OWNER);
        assertEq(address(createdController.policyProcessor()), address(policy));
        assertEq(createdController.policyCircuitId(), 17);

        vm.prank(OWNER);
        vm.expectRevert(PortfolioFactory.PortfolioAlreadyExists.selector);
        factory.createPortfolio();
    }

    function testAuthorizedTradeUsesOnlyTheSelectedVault() public {
        bytes32 requestId = keccak256("atlas-1");
        vm.prank(ATLAS_EXECUTOR);
        uint256 amountOut = controller.executeSwap(
            ATLAS,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            requestId,
            false
        );
        assertEq(amountOut, TRADE);
        assertEq(tokenIn.balanceOf(address(atlasVault)), 0);
        assertEq(tokenOut.balanceOf(address(atlasVault)), TRADE);
        assertEq(tokenIn.balanceOf(address(kestrelVault)), TRADE);
        assertEq(tokenOut.balanceOf(address(kestrelVault)), 0);
        assertEq(router.swapCount(), 1);
    }

    function testDifferentRobotCannotUseAtlasExecutor() public {
        vm.prank(ATLAS_EXECUTOR);
        vm.expectRevert(PortfolioController.Unauthorized.selector);
        controller.executeSwap(
            KESTREL,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            keccak256("cross-robot"),
            false
        );
        assertEq(router.swapCount(), 0);
    }

    function testCrossRobotRuleRejectsSelfReference() public {
        vm.prank(OWNER);
        vm.expectRevert(PortfolioController.SelfConflict.selector);
        controller.setConflict(ATLAS, ATLAS);
    }

    function testActiveConflictIsDeniedBeforeRouter() public {
        vm.prank(OWNER);
        controller.setRobotActive(ATLAS, true);
        vm.prank(KESTREL_EXECUTOR);
        vm.expectRevert(RobotVault.PolicyDenied.selector);
        controller.executeSwap(
            KESTREL,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            keccak256("blocked-conflict"),
            false
        );
        assertEq(router.swapCount(), 0);
        assertEq(tokenIn.balanceOf(address(kestrelVault)), TRADE);
    }

    function testTapeOutAllowCannotOverrideIndependentConflictGuard() public {
        policy.setForceAllow(true);
        vm.prank(OWNER);
        controller.setRobotActive(ATLAS, true);

        vm.prank(KESTREL_EXECUTOR);
        vm.expectRevert(RobotVault.ActiveConflict.selector);
        controller.executeSwap(
            KESTREL,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            keccak256("permissive-policy-conflict"),
            false
        );
        assertEq(router.swapCount(), 0);
        assertEq(tokenIn.balanceOf(address(kestrelVault)), TRADE);
    }

    function testGlobalPauseBlocksEntryButExitOrderRemainsAvailable() public {
        vm.prank(OWNER);
        controller.setGlobalPaused(true);
        vm.prank(ATLAS_EXECUTOR);
        vm.expectRevert(PortfolioController.GlobalPaused.selector);
        controller.executeSwap(
            ATLAS,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            keccak256("paused-entry"),
            false
        );

        vm.prank(ATLAS_EXECUTOR);
        controller.executeSwap(
            ATLAS,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            keccak256("paused-exit"),
            true
        );
        assertEq(router.swapCount(), 1);
    }

    function testExecutorCannotSelfDeclareAnExitWhileActive() public {
        vm.prank(ATLAS_EXECUTOR);
        vm.expectRevert(PortfolioController.Unauthorized.selector);
        controller.executeSwap(
            ATLAS,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            keccak256("fake-exit"),
            true
        );
        assertEq(router.swapCount(), 0);
    }

    function testMalformedPolicyFailsClosed() public {
        policy.setMalformed(true);
        vm.prank(ATLAS_EXECUTOR);
        vm.expectRevert(RobotVault.PolicyMalformed.selector);
        controller.executeSwap(
            ATLAS,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            keccak256("malformed"),
            false
        );
        assertEq(router.swapCount(), 0);
    }

    function testBreakerAllInputCombinationsAndPriorStates() public view {
        for (uint8 prior = 0; prior < 2; prior++) {
            for (uint8 inputBits = 0; inputBits < 16; inputBits++) {
                (bytes memory nextState, bytes memory output) = policy.step(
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

    function testArbitraryRobotIdsUseTheSameConflictRule() public {
        bytes32 first = keccak256("arbitrary-robot-alpha");
        bytes32 second = keccak256("arbitrary-robot-beta");
        vm.prank(OWNER);
        controller.createVault(first);
        vm.prank(OWNER);
        controller.createVault(second);
        RobotVault firstVault = RobotVault(payable(controller.vaultOf(first)));
        RobotVault secondVault = RobotVault(payable(controller.vaultOf(second)));
        _configureVault(secondVault);
        tokenIn.mint(address(secondVault), TRADE);
        vm.prank(OWNER);
        controller.setExecutor(second, KESTREL_EXECUTOR);
        vm.prank(OWNER);
        controller.setConflict(second, first);
        vm.prank(OWNER);
        controller.setRobotActive(first, true);

        vm.prank(KESTREL_EXECUTOR);
        vm.expectRevert(RobotVault.PolicyDenied.selector);
        controller.executeSwap(
            second,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            keccak256("arbitrary-robot-request"),
            false
        );
        assertEq(router.swapCount(), 0);
        assertEq(address(firstVault), controller.vaultOf(first));
    }

    function testDuplicateRequestIsRejected() public {
        bytes32 requestId = keccak256("once");
        vm.prank(ATLAS_EXECUTOR);
        controller.executeSwap(
            ATLAS,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            requestId,
            false
        );
        vm.prank(ATLAS_EXECUTOR);
        vm.expectRevert(RobotVault.DuplicateRequest.selector);
        controller.executeSwap(
            ATLAS,
            address(router),
            address(tokenIn),
            address(tokenOut),
            1 ether,
            1 ether,
            block.timestamp + 1 hours,
            requestId,
            false
        );
        assertEq(router.swapCount(), 1);
    }

    function testUnapprovedRouterCannotExecute() public {
        MockRouter unapprovedRouter = new MockRouter(tokenOut);
        vm.prank(ATLAS_EXECUTOR);
        vm.expectRevert(abi.encodeWithSelector(RobotVault.RouterNotAllowed.selector, address(unapprovedRouter)));
        controller.executeSwap(
            ATLAS,
            address(unapprovedRouter),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp + 1 hours,
            keccak256("unapproved-router"),
            false
        );
        assertEq(tokenIn.balanceOf(address(atlasVault)), TRADE);
        assertEq(unapprovedRouter.swapCount(), 0);
    }

    function testMalformedApprovedRouterResponseCannotPass() public {
        MalformedRouter malformedRouter = new MalformedRouter();
        vm.prank(OWNER);
        atlasVault.setRouterPermission(address(malformedRouter), true);

        vm.prank(ATLAS_EXECUTOR);
        vm.expectRevert(RobotVault.SlippageNotMet.selector);
        controller.executeSwap(
            ATLAS,
            address(malformedRouter),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            0,
            block.timestamp + 1 hours,
            keccak256("malformed-router"),
            false
        );
        assertEq(tokenIn.balanceOf(address(atlasVault)), TRADE);
        assertEq(tokenOut.balanceOf(address(atlasVault)), 0);
    }

    function testExpiredDeadlineRejectedBeforeExecution() public {
        vm.prank(ATLAS_EXECUTOR);
        vm.expectRevert(RobotVault.InvalidDeadline.selector);
        controller.executeSwap(
            ATLAS,
            address(router),
            address(tokenIn),
            address(tokenOut),
            TRADE,
            TRADE,
            block.timestamp,
            keccak256("expired-deadline"),
            false
        );
        assertEq(router.swapCount(), 0);
    }

    function testOnlyUserCanWithdrawVaultFunds() public {
        vm.prank(OUTSIDER);
        vm.expectRevert(RobotVault.Unauthorized.selector);
        atlasVault.withdrawToken(address(tokenIn), 1 ether, OUTSIDER);

        vm.prank(OWNER);
        atlasVault.withdrawToken(address(tokenIn), 1 ether, OWNER);
        assertEq(tokenIn.balanceOf(OWNER), 1 ether);
        assertEq(tokenIn.balanceOf(address(atlasVault)), TRADE - 1 ether);
    }

    function testApprovalAndDepositAreUserScoped() public {
        tokenIn.mint(OWNER, TRADE);
        vm.prank(OWNER);
        tokenIn.approve(address(atlasVault), TRADE);
        vm.prank(OWNER);
        atlasVault.depositToken(address(tokenIn), TRADE);
        assertEq(tokenIn.balanceOf(address(atlasVault)), TRADE * 2);
    }

    function _configureVault(RobotVault vault) internal {
        vm.prank(OWNER);
        vault.setTokenPermission(address(tokenIn), true);
        vm.prank(OWNER);
        vault.setTokenPermission(address(tokenOut), true);
        vm.prank(OWNER);
        vault.setRouterPermission(address(router), true);
        vm.prank(OWNER);
        vault.setLimits(TRADE, false, false);
    }
}
