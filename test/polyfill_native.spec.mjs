import test from "ava";

// Each test file runs in a process of its own, so this global is only here
class NativeHTMLRewriter {}
globalThis.HTMLRewriter = NativeHTMLRewriter;

test("keeps the HTMLRewriter that a runtime has built in", async (t) => {
  const { HTMLRewriter } = await import("html-rewriter-wasm/polyfill");
  t.is(HTMLRewriter, NativeHTMLRewriter);
  t.is(globalThis.HTMLRewriter, NativeHTMLRewriter);
});

test("has an entry point without WebAssembly for runtimes with one built in", async (t) => {
  const { readFileSync } = await import("node:fs");
  const { exports } = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8")
  );
  const polyfill = exports["./polyfill"];
  const conditions = Object.keys(polyfill);
  for (const runtime of ["workerd", "bun"]) {
    t.is(polyfill[runtime], "./dist/polyfill/native.js");
    // Conditions are matched in order, and these runtimes match `node` too
    t.true(conditions.indexOf(runtime) < conditions.indexOf("node"));
  }
  const source = readFileSync(
    new URL("../dist/polyfill/native.js", import.meta.url),
    "utf8"
  );
  t.false(source.includes("import"));
  const native = await import("../dist/polyfill/native.js");
  t.is(native.HTMLRewriter, NativeHTMLRewriter);
});
