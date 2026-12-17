import { handle } from "../../../lib/handler.mjs";
import { db } from "../../../lib/db.mjs";
import { identity } from "../../../lib/auth";
export function GET(req) {
  return handle(req, "decks", { db, identity });
}
export const POST = GET;
