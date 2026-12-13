import type { DocumentHandlers, ElementHandlers } from "../html_rewriter.js";

export type {
  Comment,
  Content,
  ContentStream,
  ContentTypeOptions,
  Doctype,
  DocumentEnd,
  DocumentHandlers,
  Element,
  ElementHandlers,
  EndTag,
  TextChunk,
} from "../html_rewriter.js";

/**
 * `HTMLRewriter` as it is built into Cloudflare Workers. It is the built-in
 * class where there is one, and one backed by WebAssembly elsewhere.
 * Importing this module also defines it as a global where it is missing.
 *
 * @see https://developers.cloudflare.com/workers/runtime-apis/html-rewriter/
 */
export class HTMLRewriter {
  constructor();
  on(selector: string, handlers: ElementHandlers): this;
  onDocument(handlers: DocumentHandlers): this;
  transform(response: Response): Response;
}
