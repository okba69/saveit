import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("renders the SaveIt workspace", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>saveit — votre mémoire numérique<\/title>/i);
  assert.match(html, /Rendez vos idées retrouvables\./);
  assert.match(html, /Synchronisé localement/);
  assert.match(html, /Bibliothèque/);
  assert.match(html, /Rechercher par idée, sujet ou mot-clé/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|Building your site/);
});

test("keeps the capture extension ready for local Chrome installation", async () => {
  const [manifest, popup, readme] = await Promise.all([
    readFile(new URL("../extension/manifest.json", import.meta.url), "utf8"),
    readFile(new URL("../extension/popup.js", import.meta.url), "utf8"),
    readFile(new URL("../extension/README.md", import.meta.url), "utf8"),
  ]);

  assert.match(manifest, /"manifest_version": 3/);
  assert.match(manifest, /"tabs"/);
  assert.match(popup, /http:\/\/localhost:3000\//);
  assert.match(popup, /capture=/);
  assert.match(readme, /Load unpacked/);
});
