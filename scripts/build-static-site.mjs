import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const output = process.env.STATIC_OUTPUT_DIR ?? "dist/public";
const apiOrigin = String(process.env.OCTOGATE_API_ORIGIN ?? "").replace(/\/$/, "");
const assetVersion = String(process.env.OCTOGATE_ASSET_VERSION ?? "product-controls-2026-12-05");
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp("prototype/app.js", join(output, "app.js"));
await cp("prototype/styles.css", join(output, "styles.css"));
let html = await readFile("prototype/index.html", "utf8");
html = html.replace(/href="\/prototype\/styles\.css(?:\?[^\"]*)?"/, `href="styles.css?v=${assetVersion}"`);
html = html.replace(/src="\/prototype\/app\.js(?:\?[^\"]*)?"/, `src="app.js?v=${assetVersion}"`);
html = html.replace(`<script src="app.js?v=${assetVersion}"></script>`, `<script>window.__OCTOGATE_API_ORIGIN__ = ${JSON.stringify(apiOrigin)};</script><script src="app.js?v=${assetVersion}"></script>`);
await writeFile(join(output, "index.html"), html, "utf8");
console.log(JSON.stringify({ output, apiOrigin: apiOrigin || "same-origin", files: ["index.html", "app.js", "styles.css"] }, null, 2));
