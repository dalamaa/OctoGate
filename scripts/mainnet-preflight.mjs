import { createPublicClient, getAddress, http, keccak256, parseAbi } from "viem";

const xlayerMainnet = { id: 196, name: "X Layer mainnet", rpcUrls: { default: { http: ["https://rpc.xlayer.tech"] } } };

const ZERO = "0x0000000000000000000000000000000000000000";
const addresses = {
  tapeOutFactory: getAddress("0x1f09daefa827f02CBb40967cc91b259763760761"),
  tapeOutBeacon: getAddress("0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C"),
  processor: getAddress("0x57F319CF056F72F48cF1dbb670F2A3DB007Aa355"),
  processorCircuit: 17n,
  uniswapFactory: getAddress("0x4B2ab38DBF28D31D467aA8993f6c2585981D6804"),
  router: getAddress("0x4f0C28f5926AFDA16bf2506D5D9e57Ea190f9bcA"),
  quoter: getAddress("0xd1b797d92d87b688193a2b976efc8d577d204343"),
  wokb: getAddress("0xe538905cf8410324e03A5A23C1c177a474D59b2b"),
  usdt0: getAddress("0x779Ded0c9e1022225f8E0630b35a9b54bE713736"),
  pool500: getAddress("0xe3BE6A0137f1b0602Fc1a4841686f43B340a5082"),
};

const factoryAbi = parseAbi([
  "function cpuCount() view returns (uint256)",
  "function isSealed() view returns (bool)",
  "function owner() view returns (address)",
  "function deployFee() view returns (uint256)",
  "function protocolFee() view returns (uint256)",
]);
const processorAbi = parseAbi([
  "function circuitInfo(uint256) view returns (uint256 inputs, uint256 outputs, uint256 stateBytes, uint256 gates)",
  "function step(uint256, bytes state, bytes inputs) view returns (bytes nextState, bytes output)",
]);
const trustAdminAbi = parseAbi([
  "function owner() view returns (address)",
  "function implementation() view returns (address)",
]);
const poolAbi = parseAbi(["function liquidity() view returns (uint128)"]);
const quoterAbi = parseAbi([
  "function quoteExactInputSingle((address tokenIn,address tokenOut,uint256 amountIn,uint24 fee,uint160 sqrtPriceLimitX96) params) returns (uint256 amountOut,uint160 sqrtPriceX96After,uint32 initializedTicksCrossed,uint256 gasEstimate)",
]);

const rpcUrl = process.env.OCTOGATE_MAINNET_RPC_URL ?? xlayerMainnet.rpcUrls.default.http[0];
const client = createPublicClient({ chain: xlayerMainnet, transport: http(rpcUrl) });
const ERC1967_IMPLEMENTATION_SLOT = "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc";

async function read(label, action) {
  try {
    return { ok: true, value: await action() };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error), label };
  }
}

async function code(address) {
  const bytecode = await client.getCode({ address });
  return {
    deployed: Boolean(bytecode && bytecode !== "0x"),
    bytes: bytecode ? (bytecode.length - 2) / 2 : 0,
    codeHash: bytecode && bytecode !== "0x" ? keccak256(bytecode) : null,
  };
}

function storageAddress(value) {
  if (typeof value !== "string" || value.length < 42) return null;
  const address = `0x${value.slice(-40)}`;
  return address.toLowerCase() === ZERO ? null : getAddress(address);
}

const chainId = await client.getChainId();
if (chainId !== 196) throw new Error(`Refusing preflight: RPC ${rpcUrl} is chain ${chainId}, not X Layer mainnet (196).`);

const result = {
  generatedAt: new Date().toISOString(),
  rpcUrl,
  chainId,
  blockNumber: (await client.getBlockNumber()).toString(),
  gasPriceWei: (await client.getGasPrice()).toString(),
  addresses,
  bytecode: {},
  tapeOut: {},
  dex: {},
  octoGate: {
    factoryConfigured: Boolean(process.env.OCTOGATE_MAINNET_FACTORY_ADDRESS),
    factoryAddress: process.env.OCTOGATE_MAINNET_FACTORY_ADDRESS ?? null,
    controllerConfigured: Boolean(process.env.OCTOGATE_MAINNET_CONTROLLER_ADDRESS),
    controllerAddress: process.env.OCTOGATE_MAINNET_CONTROLLER_ADDRESS ?? null,
  },
  trustGate: { pass: false, reasons: [] },
};

for (const [label, address] of Object.entries(addresses)) {
  if (label === "processorCircuit") continue;
  result.bytecode[label] = await code(address);
}

result.tapeOut.factoryOwner = await read("tapeout factory owner", () => client.readContract({ address: addresses.tapeOutFactory, abi: factoryAbi, functionName: "owner" }));
result.tapeOut.isSealed = await read("tapeout factory seal", () => client.readContract({ address: addresses.tapeOutFactory, abi: factoryAbi, functionName: "isSealed" }));
result.tapeOut.factoryImplementationSlot = await read("tapeout factory implementation slot", () => client.getStorageAt({ address: addresses.tapeOutFactory, slot: ERC1967_IMPLEMENTATION_SLOT }));
result.tapeOut.factoryImplementation = result.tapeOut.factoryImplementationSlot.ok
  ? storageAddress(result.tapeOut.factoryImplementationSlot.value)
  : null;
result.tapeOut.circuitBeaconOwner = await read("tapeout circuit beacon owner", () => client.readContract({ address: addresses.tapeOutBeacon, abi: trustAdminAbi, functionName: "owner" }));
result.tapeOut.circuitBeaconImplementation = await read("tapeout circuit beacon implementation", () => client.readContract({ address: addresses.tapeOutBeacon, abi: trustAdminAbi, functionName: "implementation" }));
result.tapeOut.cpuCount = await read("tapeout cpu count", () => client.readContract({ address: addresses.tapeOutFactory, abi: factoryAbi, functionName: "cpuCount" }));
result.tapeOut.deployFeeWei = await read("tapeout deploy fee", () => client.readContract({ address: addresses.tapeOutFactory, abi: factoryAbi, functionName: "deployFee" }));
result.tapeOut.protocolFeeWei = await read("tapeout protocol fee", () => client.readContract({ address: addresses.tapeOutFactory, abi: factoryAbi, functionName: "protocolFee" }));
result.tapeOut.circuitInfo = await read("breaker circuit info", () => client.readContract({ address: addresses.processor, abi: processorAbi, functionName: "circuitInfo", args: [addresses.processorCircuit] }));
result.tapeOut.allowVector = await read("breaker allow vector", () => client.readContract({ address: addresses.processor, abi: processorAbi, functionName: "step", args: [addresses.processorCircuit, "0x00", "0x04"] }));
result.tapeOut.conflictVector = await read("breaker conflict vector", () => client.readContract({ address: addresses.processor, abi: processorAbi, functionName: "step", args: [addresses.processorCircuit, "0x00", "0x0c"] }));

result.dex.poolLiquidity = await read("uniswap pool liquidity", () => client.readContract({ address: addresses.pool500, abi: poolAbi, functionName: "liquidity" }));
result.dex.quote = await read("uniswap quote", () => client.simulateContract({ address: addresses.quoter, abi: quoterAbi, functionName: "quoteExactInputSingle", args: [{ tokenIn: addresses.wokb, tokenOut: addresses.usdt0, amountIn: 100_000_000_000_000n, fee: 500, sqrtPriceLimitX96: 0n }] }).then(({ result: quote }) => quote));

const factoryCode = result.bytecode.tapeOutFactory;
const processorCode = result.bytecode.processor;
const routerCode = result.bytecode.router;
const poolCode = result.bytecode.pool500;
const sealed = result.tapeOut.isSealed?.ok && result.tapeOut.isSealed.value === true;
const expectedFactoryImpl = process.env.OCTOGATE_EXPECTED_TAPEOUT_FACTORY_IMPLEMENTATION?.toLowerCase();
const expectedBeaconImpl = process.env.OCTOGATE_EXPECTED_TAPEOUT_BEACON_IMPLEMENTATION?.toLowerCase();
const expectedProcessorCodeHash = process.env.OCTOGATE_EXPECTED_TAPEOUT_PROCESSOR_CODE_HASH?.toLowerCase();
const expectedFactoryCodeHash = process.env.OCTOGATE_EXPECTED_TAPEOUT_FACTORY_CODE_HASH?.toLowerCase();
const expectedBeaconCodeHash = process.env.OCTOGATE_EXPECTED_TAPEOUT_BEACON_CODE_HASH?.toLowerCase();
const reasons = result.trustGate.reasons;
if (!factoryCode?.deployed) reasons.push("TapeOut factory has no bytecode.");
if (!processorCode?.deployed) reasons.push("Breaker processor has no bytecode.");
if (!routerCode?.deployed || !poolCode?.deployed) reasons.push("Uniswap router or selected pool has no bytecode.");
if (!sealed) reasons.push("TapeOut factory is not sealed; processor/circuit upgrade drift remains possible.");
if (!expectedFactoryImpl || !expectedBeaconImpl || !expectedProcessorCodeHash) reasons.push("Pinned TapeOut factory/beacon implementation and processor code-hash values are not supplied.");
if (expectedFactoryImpl && result.tapeOut.factoryImplementation?.toLowerCase() !== expectedFactoryImpl) reasons.push("TapeOut factory implementation slot does not match the pinned value.");
if (expectedBeaconImpl && result.tapeOut.circuitBeaconImplementation?.ok && result.tapeOut.circuitBeaconImplementation.value.toLowerCase() !== expectedBeaconImpl) reasons.push("TapeOut circuit-beacon implementation does not match the pinned value.");
if (expectedProcessorCodeHash && processorCode?.codeHash?.toLowerCase() !== expectedProcessorCodeHash) reasons.push("TapeOut processor code hash does not match the pinned value.");
if (expectedFactoryCodeHash && factoryCode?.codeHash?.toLowerCase() !== expectedFactoryCodeHash) reasons.push("TapeOut factory code hash does not match the pinned value.");
if (expectedBeaconCodeHash && result.bytecode.tapeOutBeacon?.codeHash?.toLowerCase() !== expectedBeaconCodeHash) reasons.push("TapeOut circuit-beacon code hash does not match the pinned value.");
if (!result.octoGate.factoryConfigured) reasons.push("Latest OctoGate PortfolioFactory address is not configured for this run.");
result.trustGate.pass = reasons.length === 0;
result.trustGate.reasons = reasons;

console.log(JSON.stringify(result, (_key, value) => typeof value === "bigint" ? value.toString() : value, 2));
if (!result.trustGate.pass) process.exitCode = 2;
