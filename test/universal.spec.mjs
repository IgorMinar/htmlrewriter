import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import test from "ava";
import { HTMLRewriter } from "html-rewriter-wasm/universal";
import { cases } from "./universal/cases.mjs";

const expected = JSON.parse(
  readFileSync(new URL("./universal/expected.json", import.meta.url), "utf8")
);

// The behavior that the class backed by WebAssembly shares with the `HTMLRewriter` that's built
// into workerd: `expected.json` is what workerd returns for each case.
// `npm run test:workerd` checks that against workerd, and can update it.
for (const [name, run] of Object.entries(cases)) {
  test(`like workerd: ${name}`, async (t) => {
    const result = JSON.parse(JSON.stringify(await run(HTMLRewriter)));
    t.deepEqual(result, expected[name]);
  });
}

test("has an expected result for every case", (t) => {
  t.deepEqual(Object.keys(expected), Object.keys(cases));
});

test("has no side effects", (t) => {
  t.is(globalThis.HTMLRewriter, undefined);
});

test("can be loaded with require()", (t) => {
  const require = createRequire(import.meta.url);
  t.is(require("html-rewriter-wasm/universal").HTMLRewriter, HTMLRewriter);
});

test("leaves the main entry point as it was", (t) => {
  const require = createRequire(import.meta.url);
  const main = require("html-rewriter-wasm");
  t.not(main.HTMLRewriter, HTMLRewriter);
  t.is(typeof main.HTMLRewriter.prototype.write, "function");
  t.is(typeof main.HTMLRewriter.prototype.end, "function");
  t.is(HTMLRewriter.prototype.write, undefined);
});

// workerd keeps the header, and doesn't send it. Other runtimes would send it,
// with the length of the body before it was rewritten.
test("removes the content-length header, unlike workerd", async (t) => {
  const res = new HTMLRewriter()
    .on("p", { element: (element) => void element.remove() })
    .transform(
      new Response("<p>x</p>", { headers: { "content-length": "8" } })
    );
  t.is(res.headers.get("content-length"), null);
  t.is(await res.text(), "");
});

test("transforms a response from fetch()", async (t) => {
  const { createServer } = await import("node:http");
  const server = createServer((req, res) => {
    res.setHeader("content-type", "text/html");
    res.write("<title>a</title>");
    setTimeout(() => res.end("<p>b</p>"), 10);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.teardown(() => server.close());
  const res = new HTMLRewriter()
    .on("title", { element: (element) => void element.setInnerContent("c") })
    .transform(await fetch(`http://127.0.0.1:${server.address().port}/`));
  t.is(res.headers.get("content-type"), "text/html");
  t.is(await res.text(), "<title>c</title><p>b</p>");
});

test("frees every rewriter, also those that fail, are cancelled or never read", async (t) => {
  // Loading the module again returns the exports of the one that is loaded
  const { initSync } = await import("../dist/universal/html_rewriter.js");
  const { memory } = initSync();
  const html = "<p>a</p>".repeat(100);
  const round = async (i) => {
    const res = new HTMLRewriter()
      .on("p", {
        async element(element) {
          if (i % 3 === 1) await null;
          if (i % 7 === 3) throw new Error("fails");
          element.setAttribute("i", String(i));
        },
      })
      .transform(new Response(html));
    if (i % 5 === 4) return res.body.cancel();
    if (i % 11 === 5) return;
    return res.text().catch(() => {});
  };
  for (let i = 0; i < 300; i++) await round(i);
  const before = memory.buffer.byteLength;
  for (let i = 0; i < 3000; i++) await round(i);
  const grown = memory.buffer.byteLength - before;
  // Each rewriter that isn't freed holds on to over 64 KiB, which would be
  // about 200 MiB for all of them
  t.true(grown < 16 * 1024 * 1024, `grew by ${grown} bytes`);
});
