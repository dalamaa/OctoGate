import { getAddress, isAddress, type Address } from "viem";
import { orderGuardBreakerCircuitId, orderGuardProcessor, xlayerMainnet, xlayerTestnet } from "../config/xlayer.js";

export type LiveAsset = {
  symbol: string;
  address: Address;
  decimals: number;
};

function optionalAddress(name: string): Address | undefined {
  const raw = process.env[name];
  if (!raw || !isAddress(raw)) return undefined;
  return getAddress(raw);
}

export function liveChain() {
  return Number(process.env.OCTOGATE_CHAIN_ID ?? 196) === 1952 ? xlayerTestnet : xlayerMainnet;
}

export function liveRpcUrl(): string {
  return process.env.OCTOGATE_RPC_URL ?? liveChain().rpcUrls.default.http[0];
}

export function liveAddresses() {
  return {
    factory: optionalAddress("OCTOGATE_FACTORY_ADDRESS"),
    controller: optionalAddress("OCTOGATE_CONTROLLER_ADDRESS"),
    uniswapV3Router: optionalAddress("OCTOGATE_UNISWAP_V3_ROUTER_ADDRESS"),
    wokb: optionalAddress("OCTOGATE_WOKB_ADDRESS"),
    usdt0: optionalAddress("OCTOGATE_USDT0_ADDRESS"),
    usdc: optionalAddress("OCTOGATE_USDC_ADDRESS"),
  };
}

export function liveAssets(): LiveAsset[] {
  const addresses = liveAddresses();
  return [
    addresses.wokb ? { symbol: "WOKB", address: addresses.wokb, decimals: 18 } : undefined,
    addresses.usdt0 ? { symbol: "USDT0", address: addresses.usdt0, decimals: 6 } : undefined,
    addresses.usdc ? { symbol: "USDC", address: addresses.usdc, decimals: 6 } : undefined,
  ].filter((asset): asset is LiveAsset => Boolean(asset));
}

export function publicLiveConfig() {
  const chain = liveChain();
  const addresses = liveAddresses();
  return {
    chain: { id: chain.id, name: chain.name, nativeCurrency: chain.nativeCurrency, rpcUrl: liveRpcUrl(), explorerUrl: chain.blockExplorers.default.url },
    addresses,
    assets: liveAssets(),
    policy: { processor: orderGuardProcessor, circuitId: orderGuardBreakerCircuitId.toString(), status: "live only on the configured network/fork; testnet may be synthetic" },
    liveReadEnabled: Boolean(addresses.controller),
    walletTransactionsEnabled: Boolean(addresses.controller || addresses.factory),
    serverBroadcastEnabled: false,
  };
}
