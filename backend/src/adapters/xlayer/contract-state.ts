import { createPublicClient, getAddress, http, parseAbi, type Address } from "viem";
import { xlayerMainnet, xlayerTestnet } from "../../config/xlayer.js";
import { liveAssets } from "../../live/config.js";

const defaultTestnetController: Address = "0x202BcDEA70F42924587293F6A6Ee4B6d908DaB09";

const controllerAbi = parseAbi([
  "function owner() view returns (address)",
  "function globalPaused() view returns (bool)",
  "function policyCircuitId() view returns (uint256)",
  "function robotIds() view returns (bytes32[])",
  "function vaultOf(bytes32) view returns (address)",
  "function executorOf(bytes32) view returns (address)",
  "function robotActive(bytes32) view returns (bool)",
  "function conflictOf(bytes32) view returns (bytes32)",
]);

const vaultAbi = parseAbi([
  "function user() view returns (address)",
  "function robotId() view returns (bytes32)",
  "function paused() view returns (bool)",
  "function exitOnly() view returns (bool)",
  "function maxTradeAmount() view returns (uint256)",
  "function policyState() view returns (bytes)",
]);
const tokenAbi = parseAbi(["function balanceOf(address account) view returns (uint256)"]);

export type OnChainRobotState = {
  robotId: string;
  vault: Address;
  executor: Address;
  active: boolean;
  conflictingRobot: string;
  user: Address;
  paused: boolean;
  exitOnly: boolean;
  maxTradeAmount: string;
  policyState: string;
  balances: Array<{ symbol: string; token: Address; amount: string; decimals: number }>;
};

export type PortfolioContractState = {
  configured: boolean;
  source: "not-configured" | "xlayer-rpc" | "error";
  chainId: number;
  controllerAddress?: Address;
  blockNumber?: string;
  owner?: Address;
  globalPaused?: boolean;
  policyCircuitId?: string;
  robots: OnChainRobotState[];
  error?: string;
};

function configuredAddress(raw = process.env.OCTOGATE_CONTROLLER_ADDRESS ?? (Number(process.env.OCTOGATE_CHAIN_ID ?? 1952) === 1952 ? defaultTestnetController : undefined)): Address | undefined {
  if (!raw || /^0x0{40}$/i.test(raw)) return undefined;
  try {
    return getAddress(raw);
  } catch {
    return undefined;
  }
}

export class XLayerContractStateReader {
  private readonly controllerAddress = configuredAddress();
  private readonly rpcUrl = process.env.OCTOGATE_RPC_URL
    ?? ((process.env.OCTOGATE_CHAIN_ID ?? "1952") === "1952"
      ? xlayerTestnet.rpcUrls.default.http[0]
      : xlayerMainnet.rpcUrls.default.http[0]);
  private readonly chain = (process.env.OCTOGATE_CHAIN_ID ?? "1952") === "1952" ? xlayerTestnet : xlayerMainnet;
  private readonly client = createPublicClient({ chain: this.chain, transport: http(this.rpcUrl) });

  async read(addressOverride?: Address): Promise<PortfolioContractState> {
    const controllerAddress = addressOverride ?? this.controllerAddress;
    if (!controllerAddress) {
      return { configured: false, source: "not-configured", chainId: this.chain.id, robots: [] };
    }
    try {
      const [chainId, blockNumber, owner, globalPaused, policyCircuitId, robotIds] = await Promise.all([
        this.client.getChainId(),
        this.client.getBlockNumber(),
        this.client.readContract({ address: controllerAddress, abi: controllerAbi, functionName: "owner" }),
        this.client.readContract({ address: controllerAddress, abi: controllerAbi, functionName: "globalPaused" }),
        this.client.readContract({ address: controllerAddress, abi: controllerAbi, functionName: "policyCircuitId" }),
        this.client.readContract({ address: controllerAddress, abi: controllerAbi, functionName: "robotIds" }),
      ]);
      const robots = await Promise.all((robotIds as readonly `0x${string}`[]).map(async (robotId) => {
        const [vault, executor, active, conflictingRobot] = await Promise.all([
          this.client.readContract({ address: controllerAddress, abi: controllerAbi, functionName: "vaultOf", args: [robotId] }),
          this.client.readContract({ address: controllerAddress, abi: controllerAbi, functionName: "executorOf", args: [robotId] }),
          this.client.readContract({ address: controllerAddress, abi: controllerAbi, functionName: "robotActive", args: [robotId] }),
          this.client.readContract({ address: controllerAddress, abi: controllerAbi, functionName: "conflictOf", args: [robotId] }),
        ]);
        const [user, paused, exitOnly, maxTradeAmount, policyState] = await Promise.all([
          this.client.readContract({ address: vault as Address, abi: vaultAbi, functionName: "user" }),
          this.client.readContract({ address: vault as Address, abi: vaultAbi, functionName: "paused" }),
          this.client.readContract({ address: vault as Address, abi: vaultAbi, functionName: "exitOnly" }),
          this.client.readContract({ address: vault as Address, abi: vaultAbi, functionName: "maxTradeAmount" }),
          this.client.readContract({ address: vault as Address, abi: vaultAbi, functionName: "policyState" }),
        ]);
        const balances = await Promise.all(liveAssets().map(async (asset) => ({
          symbol: asset.symbol,
          token: asset.address,
          amount: (await this.client.readContract({ address: asset.address, abi: tokenAbi, functionName: "balanceOf", args: [vault as Address] })).toString(),
          decimals: asset.decimals,
        })));
        return {
          robotId,
          vault: vault as Address,
          executor: executor as Address,
          active: active as boolean,
          conflictingRobot: conflictingRobot as string,
          user: user as Address,
          paused: paused as boolean,
          exitOnly: exitOnly as boolean,
          maxTradeAmount: (maxTradeAmount as bigint).toString(),
          policyState: policyState as string,
          balances,
        };
      }));
      return {
        configured: true,
        source: "xlayer-rpc",
        chainId,
        controllerAddress,
        blockNumber: blockNumber.toString(),
        owner: owner as Address,
        globalPaused: globalPaused as boolean,
        policyCircuitId: (policyCircuitId as bigint).toString(),
        robots,
      };
    } catch (error) {
      return {
        configured: true,
        source: "error",
        chainId: this.chain.id,
        controllerAddress,
        robots: [],
        error: error instanceof Error ? error.message : "RPC read failed",
      };
    }
  }
}
