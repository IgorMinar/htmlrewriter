import { gunzipSync } from "node:zlib";
import { initSync } from "./html_rewriter.js";
import { createHTMLRewriter } from "./rewriter.js";
import { gzipBase64 } from "./html_rewriter_bg.wasm.js";

let loaded = false;

const WasmHTMLRewriter = createHTMLRewriter({
  // Compiles the WebAssembly module when the first rewriter is created.
  // The module is embedded in the code, not read from a file next to it, so
  // that a server which bundles this package doesn't have to ship the file.
  initSync() {
    if (loaded) return;
    const bytes = gunzipSync(Buffer.from(gzipBase64, "base64"));
    initSync({ module: new WebAssembly.Module(bytes) });
    loaded = true;
  },
});

// A runtime that has `HTMLRewriter` built in keeps its own
export const HTMLRewriter = globalThis.HTMLRewriter ?? WasmHTMLRewriter;
