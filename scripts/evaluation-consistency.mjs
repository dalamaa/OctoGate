import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const [jsonText, html, llms, ledger, capability, compliance, script] = await Promise.all([
  read("prototype/evaluation.json"), read("prototype/evaluation.html"), read("prototype/llms.txt"),
  read("MAINNET_DEMONSTRATION_EVIDENCE.md"), read("CAPABILITY_MATRIX.md"),
  read("COMPETITION_COMPLIANCE.md"), read("CUSTOMER_DEMO_SCRIPT.md"),
]);
const data = JSON.parse(jsonText);
assert.equal(data.architecture.chainId, 196);
assert.equal(data.mainnetProof.tapeOutCircuitId, 17);
assert.equal(data.competition.submitted, false);
assert.equal(data.architecture.serverBroadcastsTransactions, false);
assert.equal(data.verification.evidenceBaselineRevision, "ce440a4");
assert.equal(data.verification.releaseRevision, "product-controls-2026-12-05");
for (const [name, address] of Object.entries(data.mainnetProof.contracts)) {
  assert.match(address, /^0x[0-9a-fA-F]{40}$/, `${name} address malformed`);
  assert(ledger.toLowerCase().includes(address.toLowerCase()), `${name} missing from evidence ledger`);
}
for (const [name, hash] of Object.entries(data.mainnetProof.transactions)) {
  assert.match(hash, /^0x[0-9a-fA-F]{64}$/, `${name} hash malformed`);
  assert(ledger.toLowerCase().includes(hash.toLowerCase()), `${name} missing from evidence ledger`);
  assert(html.toLowerCase().includes(hash.toLowerCase()), `${name} missing from evaluation HTML`);
}
for (const item of data.mainnetProof.transactionEvidence) {
  assert(Object.values(data.mainnetProof.transactions).includes(item.hash), `${item.robot} hash is absent from the transaction map`);
  assert(item.explorerUrl.endsWith(item.hash), `${item.robot} explorer URL and hash differ`);
}
assert.equal(data.mainnetProof.transactionEvidence.length, Object.keys(data.mainnetProof.transactions).length);
assert(html.includes("/demo") && html.includes("/evidence") && html.includes("/evaluation.json"));
assert(html.includes("<table") && html.includes("<caption") && html.includes('scope="col"') && html.includes('scope="row"'));
assert(html.includes("<meta name=\"description\"") && html.includes("<h1>"));
assert(llms.includes(data.links.evaluation) && llms.includes(data.links.evidenceLedger));
assert(capability.includes("Owner-offline operation | Verified in bounded genuine mainnet demonstration"));
for (const criterion of data.competition.publishedCriteria) assert(compliance.toLowerCase().includes(criterion.toLowerCase()));
assert(script.includes("## Planned narration transcript") && script.includes("These numbers are simulated in this browser."));
console.log(JSON.stringify({ ok: true, contractsChecked: Object.keys(data.mainnetProof.contracts).length, transactionHashesChecked: Object.keys(data.mainnetProof.transactions).length, criteriaChecked: data.competition.publishedCriteria.length }));
