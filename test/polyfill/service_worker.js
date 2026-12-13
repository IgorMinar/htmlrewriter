// A service worker that rewrites with the polyfill, for `browser.mjs`
import { HTMLRewriter } from "/dist/polyfill/browser.js";
import { runCases } from "/test/polyfill/run.mjs";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim())
);

self.addEventListener("fetch", (event) => {
  const { pathname } = new URL(event.request.url);
  if (pathname === "/service-worker/cases") {
    event.respondWith(
      runCases(HTMLRewriter).then((results) => Response.json(results))
    );
  } else if (pathname === "/service-worker/page.html") {
    event.respondWith(
      fetch("/test/polyfill/page.html").then((response) =>
        new HTMLRewriter()
          .on("title", {
            element(element) {
              element.setInnerContent("rewritten by the service worker");
            },
          })
          .on("body", {
            element(element) {
              element.append(new Response("<p id=streamed>streamed</p>"), {
                html: true,
              });
            },
          })
          .transform(response)
      )
    );
  }
});
