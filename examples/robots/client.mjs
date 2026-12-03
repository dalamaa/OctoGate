import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required in the robot process environment.`);
  return value;
}

function apiBase() {
  return required("ROBOT_API_BASE_URL").replace(/\/$/, "");
}

async function request(path, options = {}) {
  const response = await fetch(`${apiBase()}${path}`, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error?.message || `OctoGate request failed (${response.status}).`);
  return payload;
}

export async function runRobot({ name, strategy = "reference", decision = null, order, idempotencyKey = `${name.toLowerCase()}-${Date.now()}` }) {
  const credential = required("ROBOT_API_CREDENTIAL");
  if (idempotencyKey.length < 8) throw new Error("The robot idempotency key must be at least eight characters.");
  const config = await request("/v1/config");
  const prepared = await request("/v1/live/orders/prepare", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${credential}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(order),
  });

  const transaction = prepared.transaction;
  if (transaction.chainId !== config.chain.id) throw new Error("OctoGate prepared a transaction for a different chain than its public configuration.");
  const shouldBroadcast = process.env.ROBOT_BROADCAST === "true";
  if (!shouldBroadcast) {
    console.log(JSON.stringify({ name, strategy, decision, mode: "prepared-only", simulated: false, broadcasted: false, orderId: prepared.id, chainId: transaction.chainId, note: "Set ROBOT_BROADCAST=true only when the executor owner has explicitly authorized this testnet broadcast." }, null, 2));
    return prepared;
  }

  if (config.chain.id === 196 && process.env.ROBOT_MAINNET_CONFIRMATION !== "I_UNDERSTAND_MAINNET_BROADCAST") {
    throw new Error("Mainnet broadcast is disabled. Set ROBOT_MAINNET_CONFIRMATION only after explicit owner authorization.");
  }
  const privateKey = required("ROBOT_EXECUTOR_PRIVATE_KEY");
  if (!/^0x[0-9a-fA-F]{64}$/.test(privateKey)) throw new Error("ROBOT_EXECUTOR_PRIVATE_KEY must be a 32-byte hex key.");
  const account = privateKeyToAccount(privateKey);
  const chain = {
    id: config.chain.id,
    name: config.chain.name,
    nativeCurrency: config.chain.nativeCurrency,
    rpcUrls: { default: { http: [config.chain.rpcUrl] } },
  };
  if (account.address.toLowerCase() !== transaction.from.toLowerCase()) throw new Error("The executor key does not match the scoped executor address in the prepared transaction.");
  const wallet = createWalletClient({ account, chain, transport: http(config.chain.rpcUrl) });
  const hash = await wallet.sendTransaction({
    account,
    to: transaction.to,
    data: transaction.data,
    value: BigInt(transaction.value),
  });
  const publicClient = createPublicClient({ chain, transport: http(config.chain.rpcUrl) });
  const receipt = await publicClient.waitForTransactionReceipt({ hash, confirmations: 1, timeout: 120_000 });
  const attached = await request(`/v1/live/orders/${prepared.id}/transaction`, {
    method: "POST",
    headers: { Authorization: `Bearer ${credential}`, "Content-Type": "application/json" },
    body: JSON.stringify({ hash }),
  });
  console.log(JSON.stringify({ name, strategy, decision, mode: "broadcast", simulated: false, broadcasted: true, orderId: prepared.id, transactionHash: hash, receiptStatus: receipt.status, status: attached.status }, null, 2));
  return attached;
}
