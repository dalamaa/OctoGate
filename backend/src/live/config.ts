import { getAddress, isAddress, type Address } from "viem";
import { orderGuardBreakerCircuitId, orderGuardProcessor, xlayerMainnet, xlayerTestnet } from "../config/xlayer.js";
import { configuredChainId } from "../config/chain-id.js";

export type LiveAsset = {
  symbol: string;
  address: Address;
  decimals: number;
};

function optionalAddress(name: string): Address | undefined {
  const raw = process.env[name];
  if (!raw || !isAddress(raw) || /^0x0{40}$/i.test(raw)) return undefined;
  return getAddress(raw);
}

export function liveChain() {
  return configuredChainId() === 1952 ? xlayerTestnet : xlayerMainnet;
}

export function liveRpcUrl(): string {
  return process.env.OCTOGATE_RPC_URL ?? liveChain().rpcUrls.default.http[0];
}

export function liveAddresses() {
  const testnet = liveChain().id === 1952;
  return {
    factory: optionalAddress("OCTOGATE_FACTORY_ADDRESS"),
    controller: optionalAddress("OCTOGATE_CONTROLLER_ADDRESS") ?? (testnet ? "0x202BcDEA70F42924587293F6A6Ee4B6d908DaB09" : undefined),
    uniswapV3Router: optionalAddress("OCTOGATE_UNISWAP_V3_ROUTER_ADDRESS") ?? (testnet ? "0xe5F845da29771F360e79efD7685140eAd1e301dc" : undefined),
    wokb: optionalAddress("OCTOGATE_WOKB_ADDRESS") ?? (testnet ? "0x46d2f7e059f86753553104c8340710b86ecad7d2" : undefined),
    usdt0: optionalAddress("OCTOGATE_USDT0_ADDRESS") ?? (testnet ? "0xBf923E526548480207370F99b8D348211Bbf23CD" : undefined),
    usdc: optionalAddress("OCTOGATE_USDC_ADDRESS"),
  };
}

export function liveAssets(): LiveAsset[] {
  const addresses = liveAddresses();
  return [
    addresses.wokb ? { symbol: liveChain().id === 1952 ? "OGIN" : "WOKB", address: addresses.wokb, decimals: 18 } : undefined,
    addresses.usdt0 ? { symbol: liveChain().id === 1952 ? "OGOUT" : "USDT0", address: addresses.usdt0, decimals: liveChain().id === 1952 ? 18 : 6 } : undefined,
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
