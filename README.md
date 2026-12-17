# `@web-fragments/html-rewriter`

The
[`HTMLRewriter`](https://developers.cloudflare.com/workers/runtime-apis/html-rewriter)
of Cloudflare Workers, for every JavaScript runtime.

```js
import { HTMLRewriter } from "@web-fragments/html-rewriter";

const response = new HTMLRewriter()
  .on("title", {
    element(element) {
      element.setInnerContent("Rewritten");
    },
  })
  .on("body", {
    async element(element) {
      // Streams and responses are written to the output as they arrive
      element.append(await fetch("https://example.com/footer"), { html: true });
    },
  })
  .transform(await fetch("https://example.com/"));
```

Code written for the `HTMLRewriter` of Cloudflare Workers runs unchanged in
Node.js, Deno, browsers and service workers. Where a runtime has `HTMLRewriter`
built in, the export is that built-in class, and no WebAssembly is loaded, or
bundled. Elsewhere it is a class with the same API, backed by a WebAssembly
build of [lol-html](https://github.com/cloudflare/lol-html), the engine of the
built-in one.

| Runtime                   | `HTMLRewriter` is                                 |
| ------------------------- | ------------------------------------------------- |
| Cloudflare Workers, Bun   | the built-in class                                |
| Node.js, Deno             | backed by WebAssembly, embedded in the code       |
| Browsers, service workers | backed by WebAssembly, fetched next to the module |

For Node.js and Deno, the WebAssembly module is part of the JavaScript, so a
server that bundles this package, for example with esbuild or the Angular CLI,
needs no configuration for it, and has no file to deploy next to the bundle. It
adds about 470 KB to such a bundle. Browsers and service workers fetch the
module as a file of its own, which they cache separately from the code.

The package has this one export. Importing it has no side effects: it doesn't
define a global.

## A temporary fork

This package is a fork of
[`html-rewriter-wasm`](https://github.com/cloudflare/html-rewriter-wasm),
published by the [Web Fragments](https://github.com/web-fragments/web-fragments)
project, which needs it for its gateway. It consists of two pull requests that
are open upstream, and exists until they are released there:

- [#18](https://github.com/cloudflare/html-rewriter-wasm/pull/18) updates
  lol-html to 3.0.3, fixes rewriters that run at the same time, and adds streams
  and responses as content.
- [#19](https://github.com/cloudflare/html-rewriter-wasm/pull/19) adds the class
  with the API of Cloudflare Workers.

The source is the
[`wf-htmlrewriter` branch](https://github.com/IgorMinar/htmlrewriter/tree/wf-htmlrewriter)
of a fork of that repository. Please report issues with the rewriter itself
[upstream](https://github.com/cloudflare/html-rewriter-wasm/issues), and issues
with this package to
[Web Fragments](https://github.com/web-fragments/web-fragments/issues).

## Differences from Cloudflare Workers

The class that is backed by WebAssembly is tested against the one of
[workerd](https://github.com/cloudflare/workerd): the same cases run with the
built-in class in workerd, and with this one in Node.js, and in pages and
service workers of browsers. It differs in these ways:

- The `Content-Length` header is removed from the transformed response. workerd
  keeps the header, but doesn't send it. Other runtimes would send it, with the
  length of the body before it was rewritten.
- In browsers, the WebAssembly module is fetched when the first `HTMLRewriter`
  is created. Until it has arrived, `on()` can't check its selector, and an
  invalid selector fails the body of the transformed response instead of
  throwing from `on()`.
- In browsers, a service worker that imports it must be a module
  (`{ type: "module" }`), or be bundled. Bundlers that support
  `new URL("./file", import.meta.url)` emit the WebAssembly module as an asset.

The transformed body is produced on demand: the source, and streams that
handlers insert as content, are read only as fast as the body is read, and are
cancelled when the body is cancelled.

The package is made of ES modules, and can also be loaded with `require()` in
Node.js 22 and later.

## License

BSD-3-Clause, like `html-rewriter-wasm` and
[lol-html](https://github.com/cloudflare/lol-html).
