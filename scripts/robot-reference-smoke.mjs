import { createServer } from "node:http";
import { spawn } from "node:child_process";

const executor = "0x1111111111111111111111111111111111111111";
const router = "0x2222222222222222222222222222222222222222";
const tokenIn = "0x3333333333333333333333333333333333333333";
const tokenOut = "0x4444444444444444444444444444444444444444";
const requests = [];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function json(response, status, payload) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(payload));
}

const server = createServer(async (request, response) => {
  if (request.url === "/v1/config") {
    return json(response, 200, { chain: { id: 1952, name: "X Layer testnet", nativeCurrency: { name: "OKB", symbol: "OKB", decimals: 18 }, rpcUrl: "https://testrpc.xlayer.tech/terigon" } });
  }
  if (request.url !== "/v1/live/orders/prepare" || request.method !== "POST") return json(response, 404, { error: "not found" });
  let body = "";
  for await (const chunk of request) body += chunk;
  const order = JSON.parse(body);
  assert(request.headers.authorization?.startsWith("Bearer robot-"), "robot credential was not sent through the documented authorization header");
  assert(request.headers["idempotency-key"], "idempotency key was not sent");
  assert(order.amountOutMinimum !== "1", "reference robot used an unsafe placeholder minimum");
  requests.push({ credential: request.headers.authorization, order });
  return json(response, 200, {
    id: `order_${requests.length}`,
    status: "prepared",
    transaction: { chainId: 1952, from: executor, to: router, data: "0x1234", value: "0" },
  });
});

function listen() {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });
}

function run(script, credential, prices) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        ROBOT_API_BASE_URL: `http://127.0.0.1:${server.address().port}`,
        ROBOT_API_CREDENTIAL: credential,
        ROBOT_ROUTER: router,
        ROBOT_TOKEN_IN: tokenIn,
        ROBOT_TOKEN_OUT: tokenOut,
        ROBOT_AMOUNT_IN: "100000000000000",
        ROBOT_AMOUNT_OUT_MINIMUM: "8000",
        ROBOT_MARKET_SERIES_JSON: JSON.stringify(prices),
        ROBOT_BROADCAST: "false",
        ROBOT_PERIOD_MS: "3600000",
        ROBOT_LAST_RUN_AT: "1970-01-01T00:00:00.000Z",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", chunk => { stdout += chunk; });
    child.stderr.on("data", chunk => { stderr += chunk; });
    child.once("error", reject);
    child.once("exit", code => code === 0 ? resolve(JSON.parse(stdout)) : reject(new Error(`${script} exited ${code}: ${stderr || stdout}`)));
  });
}

const port = await listen();
try {
  const results = await Promise.all([
    run("examples/robots/atlas-momentum.mjs", "robot-atlas", [100, 100, 101, 105]),
    run("examples/robots/nova-mean-reversion.mjs", "robot-nova", [100, 100, 100, 90]),
    run("examples/robots/orion-periodic-buy.mjs", "robot-orion", [100, 101, 102, 103]),
  ]);
  assert(results.map(result => result.name).join(",") === "Atlas,Nova,Orion", "reference robot names were not preserved");
  assert(results.every(result => result.mode === "prepared-only" && result.broadcasted === false && result.simulated === false), "a reference robot left prepare-only mode");
  assert(results.map(result => result.strategy).join(",") === "momentum,mean-reversion,periodic-buy", "strategy identities were not preserved");
  assert(results.every(result => result.decision.signal === "buy"), "deterministic reference signals did not produce the expected orders");
  assert(requests.length === 3 && new Set(requests.map(request => request.credential)).size === 3, "robot API calls did not use three independent credentials");
  console.log(JSON.stringify({
    ok: true,
    robots: results.map(result => ({ name: result.name, strategy: result.strategy, signal: result.decision.signal, mode: result.mode })),
    apiCalls: requests.length,
    independentCredentials: true,
    serverBroadcasted: false,
    signingBoundary: "Each process may sign only after its own executor is configured; no key was used by this smoke test.",
  }, null, 2));
} finally {
  server.close();
}
