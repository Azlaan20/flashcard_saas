import { handle } from "../../../lib/handler.mjs";
import { db } from "../../../lib/db.mjs";
import { identity } from "../../../lib/auth";
import { generate } from "../../../lib/model.mjs";
export function POST(req) {
  const key =
    process.env.FLASH_AI_ENABLED === "true" && process.env.OPENAI_API_KEY;
  return handle(req, "ai", {
    identity,
    db,
    model: key ? (input) => generate(input, key) : null,
  });
}
