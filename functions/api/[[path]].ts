import type { Env } from "../../server/common";
import { handle } from "../../server/notesApi";

/** Cloudflare Pages runs this for every address under /api/. */
export const onRequest = ({ request, env, waitUntil }: { request: Request; env: Env; waitUntil: (p: Promise<unknown>) => void }) => handle(request, env, waitUntil);
