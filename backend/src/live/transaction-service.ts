import {
  createPublicClient,
  encodeFunctionData,
  getAddress,
  http,
  isAddress,
  keccak256,
  parseEventLogs,
  parseAbi,
  stringToHex,
  type Address,
  type Hex,
} from "viem";
import { liveAddresses, liveAssets, liveChain, liveRpcUrl, publicLiveConfig } from "./config.js";

const controllerAbi = parseAbi([
  "function owner() view returns (address)",
  "function vaultOf(bytes32) view returns (address)",
  "function createVault(bytes32 robotId) returns (address vault)",
  "function setExecutor(bytes32 robotId, address executor)",
  "function revokeExecutor(bytes32 robotId)",
  "function setRobotActive(bytes32 robotId, bool active)",
  "function setConflict(bytes32 robotId, bytes32 conflictingRobot)",
  "function setGlobalPaused(bool paused)",
  "function executeSwap(bytes32 robotId, address router, address tokenIn, address tokenOut, uint256 amountIn, uint256 amountOutMinimum, uint256 deadline, bytes32 requestId, bool exitOrder) returns (uint256 amountOut)",
  "function executeSwapV3(bytes32 robotId, address router, address tokenIn, address tokenOut, uint24 poolFee, uint256 amountIn, uint256 amountOutMinimum, uint256 deadline, bytes32 requestId, bool exitOrder) returns (uint256 amountOut)",
]);

const factoryAbi = parseAbi([
  "function portfolioOf(address owner) view returns (address)",
  "function createPortfolio() returns (address controller)",
]);

const vaultAbi = parseAbi([
  "function user() view returns (address)",
  "function setTokenPermission(address token, bool permitted)",
  "function setRouterPermission(address router, bool permitted)",
  "function setLimits(uint256 maxTradeAmount, bool paused, bool exitOnly)",
  "function depositToken(address token, uint256 amount)",
  "function withdrawToken(address token, uint256 amount, address to)",
  "function withdrawNative(uint256 amount, address payable to)",
]);

const erc20Abi = parseAbi(["function approve(address spender, uint256 amount)", "function balanceOf(address account) view returns (uint256)"]);
const robotVaultEventAbi = parseAbi([
  "event SwapExecuted(bytes32 indexed requestId, address indexed router, address indexed tokenIn, address tokenOut, uint256 amountIn, uint256 amountOut)",
]);

function requireAddress(value: unknown, field: string): Address {
  if (typeof value !== "string" || !isAddress(value)) throw new Error(`${field} must be a valid address.`);
  return getAddress(value);
}

function requireBytes32(value: unknown, field: string): Hex {
  if (typeof value !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(value)) throw new Error(`${field} must be a 32-byte hex value.`);
  return value as Hex;
}

export function robotIdFromInput(value: unknown): Hex {
  if (typeof value !== "string" || value.length === 0 || value.length > 80) throw new Error("robotId is required.");
  if (/^0x[0-9a-fA-F]{64}$/.test(value)) return value as Hex;
  return keccak256(stringToHex(value));
}

function requireUint(value: unknown, field: string): bigint {
  if (typeof value !== "string" && typeof value !== "number" && typeof value !== "bigint") throw new Error(`${field} is required.`);
  try {
    const parsed = BigInt(value);
    if (parsed < 0n) throw new Error();
    return parsed;
  } catch {
    throw new Error(`${field} must be a non-negative integer.`);
  }
}

function requireBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") throw new Error(`${field} must be boolean.`);
  return value;
}

function knownAsset(value: unknown): Address {
  const address = requireAddress(value, "token");
  if (!liveAssets().some((asset) => asset.address.toLowerCase() === address.toLowerCase())) {
    throw new Error("The token is not in the configured live asset registry.");
  }
  return address;
}

function configuredRouter(value: unknown): Address {
  const address = requireAddress(value, "router");
  const configured = liveAddresses().uniswapV3Router;
  if (!configured || configured.toLowerCase() !== address.toLowerCase()) throw new Error("The router is not in the configured live venue registry.");
  return address;
}

export type PreparedTransaction = {
  action: string;
  chainId: number;
  from: Address;
  to: Address;
  data: Hex;
  value: string;
  broadcast: false;
  requiresUserConfirmation: true;
  robotId?: Hex;
  vault?: Address;
};

export class LiveTransactionService {
  private readonly chain = liveChain();
  private readonly client = createPublicClient({ chain: this.chain, transport: http(liveRpcUrl()) });

  config() { return publicLiveConfig(); }

  async discoverController(owner: Address): Promise<Address | undefined> {
    const factory = liveAddresses().factory;
    if (!factory) return liveAddresses().controller;
    const controller = await this.client.readContract({ address: factory, abi: factoryAbi, functionName: "portfolioOf", args: [owner] });
    return controller === "0x0000000000000000000000000000000000000000" ? undefined : controller;
  }

  private async assertControllerOwner(controller: Address, owner: Address): Promise<void> {
    const actual = await this.client.readContract({ address: controller, abi: controllerAbi, functionName: "owner" });
    if (actual.toLowerCase() !== owner.toLowerCase()) throw new Error("Connected wallet is not the configured portfolio owner.");
  }

  private async vaultFor(controller: Address, robotId: Hex, owner: Address): Promise<Address> {
    await this.assertControllerOwner(controller, owner);
    const vault = await this.client.readContract({ address: controller, abi: controllerAbi, functionName: "vaultOf", args: [robotId] });
    if (vault === "0x0000000000000000000000000000000000000000") throw new Error("The robot vault is not created on the configured controller.");
    return vault;
  }

  private tx(action: string, from: Address, to: Address, data: Hex, extra: Partial<PreparedTransaction> = {}): PreparedTransaction {
    return { action, chainId: this.chain.id, from, to, data, value: "0x0", broadcast: false, requiresUserConfirmation: true, ...extra };
  }

  async prepare(owner: Address, action: string, input: Record<string, unknown>): Promise<PreparedTransaction> {
    const controller = await this.discoverController(owner);
    const factory = liveAddresses().factory;
    if (action === "createPortfolio") {
      if (!factory) throw new Error("OCTOGATE_FACTORY_ADDRESS is not configured.");
      const existing = await this.client.readContract({ address: factory, abi: factoryAbi, functionName: "portfolioOf", args: [owner] });
      if (existing !== "0x0000000000000000000000000000000000000000") throw new Error("This wallet already has a portfolio at the configured factory.");
      return this.tx(action, owner, factory, encodeFunctionData({ abi: factoryAbi, functionName: "createPortfolio" }));
    }
    if (!controller) throw new Error("OCTOGATE_CONTROLLER_ADDRESS is not configured.");
    await this.assertControllerOwner(controller, owner);
    const robotId = input.robotId === undefined ? undefined : robotIdFromInput(input.robotId);

    if (action === "createVault") {
      if (!robotId) throw new Error("robotId is required.");
      return this.tx(action, owner, controller, encodeFunctionData({ abi: controllerAbi, functionName: "createVault", args: [robotId] }), { robotId });
    }
    if (action === "setGlobalPaused") {
      if (typeof input.paused !== "boolean") throw new Error("paused must be boolean.");
      return this.tx(action, owner, controller, encodeFunctionData({ abi: controllerAbi, functionName: "setGlobalPaused", args: [input.paused] }));
    }
    if (!robotId) throw new Error("robotId is required.");
    if (action === "setExecutor") {
      return this.tx(action, owner, controller, encodeFunctionData({ abi: controllerAbi, functionName: "setExecutor", args: [robotId, requireAddress(input.executor, "executor")] }), { robotId });
    }
    if (action === "revokeExecutor") {
      return this.tx(action, owner, controller, encodeFunctionData({ abi: controllerAbi, functionName: "revokeExecutor", args: [robotId] }), { robotId });
    }
    if (action === "setRobotActive") {
      if (typeof input.active !== "boolean") throw new Error("active must be boolean.");
      return this.tx(action, owner, controller, encodeFunctionData({ abi: controllerAbi, functionName: "setRobotActive", args: [robotId, input.active] }), { robotId });
    }
    if (action === "setConflict") {
      const conflictingRobot = input.conflictingRobot === undefined || input.conflictingRobot === "" ? "0x0000000000000000000000000000000000000000000000000000000000000000" : robotIdFromInput(input.conflictingRobot);
      if (conflictingRobot.toLowerCase() === robotId.toLowerCase()) throw new Error("A robot cannot conflict with itself.");
      return this.tx(action, owner, controller, encodeFunctionData({ abi: controllerAbi, functionName: "setConflict", args: [robotId, conflictingRobot] }), { robotId });
    }

    const vault = await this.vaultFor(controller, robotId, owner);
    if (action === "setTokenPermission") {
      return this.tx(action, owner, vault, encodeFunctionData({ abi: vaultAbi, functionName: "setTokenPermission", args: [knownAsset(input.token), requireBoolean(input.permitted, "permitted")] }), { robotId, vault });
    }
    if (action === "setRouterPermission") {
      return this.tx(action, owner, vault, encodeFunctionData({ abi: vaultAbi, functionName: "setRouterPermission", args: [configuredRouter(input.router), requireBoolean(input.permitted, "permitted")] }), { robotId, vault });
    }
    if (action === "setLimits") {
      return this.tx(action, owner, vault, encodeFunctionData({ abi: vaultAbi, functionName: "setLimits", args: [requireUint(input.maxTradeAmount, "maxTradeAmount"), requireBoolean(input.paused, "paused"), requireBoolean(input.exitOnly, "exitOnly")] }), { robotId, vault });
    }
    if (action === "approveToken") {
      const token = knownAsset(input.token);
      return this.tx(action, owner, token, encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [vault, requireUint(input.amount, "amount")] }), { robotId, vault });
    }
    if (action === "depositToken") {
      const token = knownAsset(input.token);
      return this.tx(action, owner, vault, encodeFunctionData({ abi: vaultAbi, functionName: "depositToken", args: [token, requireUint(input.amount, "amount")] }), { robotId, vault });
    }
    if (action === "withdrawToken") {
      const token = knownAsset(input.token);
      const to = input.to === undefined ? owner : requireAddress(input.to, "to");
      if (to.toLowerCase() !== owner.toLowerCase()) throw new Error("Withdrawals can only target the connected portfolio owner.");
      return this.tx(action, owner, vault, encodeFunctionData({ abi: vaultAbi, functionName: "withdrawToken", args: [token, requireUint(input.amount, "amount"), to] }), { robotId, vault });
    }
    if (action === "withdrawNative") {
      const to = input.to === undefined ? owner : requireAddress(input.to, "to");
      if (to.toLowerCase() !== owner.toLowerCase()) throw new Error("Withdrawals can only target the connected portfolio owner.");
      return this.tx(action, owner, vault, encodeFunctionData({ abi: vaultAbi, functionName: "withdrawNative", args: [requireUint(input.amount, "amount"), to] }), { robotId, vault });
    }
    throw new Error(`Unsupported live transaction action: ${action}`);
  }

  async resolveVault(controller: Address, robotId: Hex): Promise<Address> {
    const vault = await this.client.readContract({ address: controller, abi: controllerAbi, functionName: "vaultOf", args: [robotId] });
    if (vault === "0x0000000000000000000000000000000000000000") throw new Error("The robot vault is not created on the configured controller.");
    return vault;
  }

  async prepareRobotSwap(input: { owner: Address; controller: Address; robotId: Hex; executor?: Address }, order: Record<string, unknown>): Promise<PreparedTransaction> {
    if (!input.executor) throw new Error("This robot has no configured executor address. The owner must set one before live execution.");
    const controllerOwner = await this.client.readContract({ address: input.controller, abi: controllerAbi, functionName: "owner" });
    if (controllerOwner.toLowerCase() !== input.owner.toLowerCase()) throw new Error("The registered controller owner no longer matches the wallet that registered this robot.");
    await this.resolveVault(input.controller, input.robotId);
    const router = configuredRouter(order.router);
    const tokenIn = knownAsset(order.tokenIn);
    const tokenOut = knownAsset(order.tokenOut);
    const syntheticTestnetV2 = liveChain().id === 1952 && process.env.OCTOGATE_SYNTHETIC_V2_ROUTER === "true";
    const poolFee = syntheticTestnetV2 ? 0n : requireUint(order.poolFee, "poolFee");
    if (poolFee > 1_000_000n) throw new Error("poolFee is outside the supported Uniswap V3 range.");
    const amountIn = requireUint(order.amountIn, "amountIn");
    if (amountIn === 0n) throw new Error("amountIn must be greater than zero.");
    const amountOutMinimum = requireUint(order.amountOutMinimum, "amountOutMinimum");
    const deadline = requireUint(order.deadline, "deadline");
    if (deadline <= BigInt(Math.floor(Date.now() / 1000))) throw new Error("deadline must be in the future.");
    if (deadline > BigInt(Math.floor(Date.now() / 1000) + 86_400)) throw new Error("deadline cannot be more than one day ahead.");
    const requestId = requireBytes32(order.requestId, "requestId");
    if (requestId === "0x0000000000000000000000000000000000000000000000000000000000000000") throw new Error("requestId cannot be zero.");
    const exitOrder = order.exitOrder === true;
    const data = syntheticTestnetV2
      ? encodeFunctionData({
          abi: controllerAbi,
          functionName: "executeSwap",
          args: [input.robotId, router, tokenIn, tokenOut, amountIn, amountOutMinimum, deadline, requestId, exitOrder],
        })
      : encodeFunctionData({
          abi: controllerAbi,
          functionName: "executeSwapV3",
          args: [input.robotId, router, tokenIn, tokenOut, Number(poolFee), amountIn, amountOutMinimum, deadline, requestId, exitOrder],
        });
    return this.tx(syntheticTestnetV2 ? "executeSwap" : "executeSwapV3", input.executor, input.controller, data, { robotId: input.robotId, vault: await this.resolveVault(input.controller, input.robotId) });
  }

  async receipt(hash: Hex, owner: Address) {
    const transaction = await this.client.getTransaction({ hash });
    const addresses = liveAddresses();
    const knownTarget = [addresses.controller, addresses.factory].filter((value): value is Address => Boolean(value));
    if (transaction.from.toLowerCase() !== owner.toLowerCase() && !knownTarget.some((target) => target.toLowerCase() === transaction.to?.toLowerCase())) {
      throw new Error("The transaction is not associated with this connected portfolio.");
    }
    const receipt = await this.client.getTransactionReceipt({ hash });
    return { hash, status: receipt.status, blockNumber: receipt.blockNumber.toString(), gasUsed: receipt.gasUsed.toString(), transactionIndex: receipt.transactionIndex };
  }

  async transactionStatus(hash: Hex, expectedFrom: Address, expectedTo: Address, expectedVault?: Address) {
    const transaction = await this.client.getTransaction({ hash });
    if (transaction.from.toLowerCase() !== expectedFrom.toLowerCase() || transaction.to?.toLowerCase() !== expectedTo.toLowerCase()) {
      throw new Error("The transaction sender or target does not match this robot's configured execution scope.");
    }
    try {
      const receipt = await this.client.getTransactionReceipt({ hash });
      const swapLog = parseEventLogs({ abi: robotVaultEventAbi, logs: receipt.logs })
        .find((log) => !expectedVault || log.address.toLowerCase() === expectedVault.toLowerCase());
      const fill = swapLog?.args
        ? {
            requestId: swapLog.args.requestId,
            router: swapLog.args.router,
            tokenIn: swapLog.args.tokenIn,
            tokenOut: swapLog.args.tokenOut,
            amountIn: swapLog.args.amountIn.toString(),
            amountOut: swapLog.args.amountOut.toString(),
          }
        : undefined;
      const balancesAfter = fill && expectedVault
        ? await Promise.all([
            this.client.readContract({ address: fill.tokenIn, abi: erc20Abi, functionName: "balanceOf", args: [expectedVault] }),
            this.client.readContract({ address: fill.tokenOut, abi: erc20Abi, functionName: "balanceOf", args: [expectedVault] }),
          ]).then(([tokenInBalance, tokenOutBalance]) => ({
            tokenIn: fill.tokenIn,
            tokenInBalance: tokenInBalance.toString(),
            tokenOut: fill.tokenOut,
            tokenOutBalance: tokenOutBalance.toString(),
          })).catch(() => undefined)
        : undefined;
      return {
        status: receipt.status === "success" ? "confirmed" as const : "failed" as const,
        hash,
        blockNumber: receipt.blockNumber.toString(),
        gasUsed: receipt.gasUsed.toString(),
        effectiveGasPrice: receipt.effectiveGasPrice?.toString(),
        transactionIndex: receipt.transactionIndex,
        fill,
        balancesAfter,
      };
    } catch (error) {
      if (error instanceof Error && error.name.includes("TransactionReceiptNotFound")) return { status: "pending" as const, hash };
      return { status: "unknown" as const, hash };
    }
  }
}
