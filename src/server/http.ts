import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { ZodError } from "zod";
import { HttpError } from "./http-error";
import { hasRendererKey } from "./renderer-key";
import { isSignedIn } from "./session";

export { HttpError };

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * The app only answers on this computer. Besides signing in, this stops other
 * websites open in your browser from calling it.
 */
export function assertLocal(request: Pick<Request, "headers">): void {
  const host = request.headers.get("host") ?? "";
  if (!LOCAL_HOSTS.has(host.replace(/:\d+$/, "")))
    throw new HttpError(403, "Explainer Studio only answers on localhost.");
  const origin = request.headers.get("origin");
  if (origin !== null && origin !== `http://${host}`)
    throw new HttpError(403, "Requests from other sites are blocked.");
}

/**
 * Wraps a route handler with the local-only check, the sign-in check and
 * consistent JSON errors. `forRenderer` also lets the video renderer read.
 */
export function route<Context>(
  handler: (request: Request, context: Context) => Promise<Response>,
  { forRenderer = false } = {},
) {
  return async (request: Request, context: Context): Promise<Response> => {
    try {
      assertLocal(request);
      if (!(forRenderer && hasRendererKey(request)) && !(await isSignedIn()))
        throw new HttpError(401, "You're signed out. Sign in again in another tab, then come back and retry.");
      return await handler(request, context);
    } catch (error) {
      if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status });
      if (error instanceof ZodError || error instanceof SyntaxError) {
        return Response.json({ error: "The request isn't in the expected format." }, { status: 400 });
      }
      console.error(error);
      return Response.json({ error: "Something failed on the server. The terminal has the details." }, { status: 500 });
    }
  };
}

/** Parses "bytes=0-99". Returns null when there is no usable range. */
export function parseRange(header: string | null, size: number): { start: number; end: number } | null {
  const match = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!match || (match[1] === "" && match[2] === "")) return null;
  const start = match[1] === "" ? Math.max(0, size - Number(match[2])) : Number(match[1]);
  const end = match[1] === "" || match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  return start <= end ? { start, end } : null;
}

/** Streams a file. Range support is what lets the browser jump around in audio. */
export async function fileResponse(
  request: Request,
  file: string,
  headers: { "Content-Type": string; "Content-Disposition"?: string; "Content-Security-Policy"?: string },
): Promise<Response> {
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) throw new HttpError(404, "File not found.");
  const range = parseRange(request.headers.get("range"), info.size);
  const { start, end } = range ?? { start: 0, end: info.size - 1 };
  const body = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream<Uint8Array>;
  return new Response(body, {
    status: range ? 206 : 200,
    headers: {
      ...headers,
      "Accept-Ranges": "bytes",
      "Content-Length": String(end - start + 1),
      ...(range && { "Content-Range": `bytes ${start}-${end}/${info.size}` }),
    },
  });
}
