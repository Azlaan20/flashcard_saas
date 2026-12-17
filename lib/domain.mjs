import { z } from "zod";
import { createHash } from "node:crypto";
export class Failure extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const hash = (s) => createHash("sha256").update(s).digest("hex");
const phrase = (max) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine(
      (s) =>
        !Array.from(s).some((c) => c.charCodeAt(0) < 32) &&
        !/<\/?[a-z!][^>]*>/i.test(s),
    );
export const name = phrase(64).refine(
  (s) => !/[\\/]/.test(s) && ![".", ".."].includes(s),
);
const card = z.strictObject({ front: phrase(240), back: phrase(900) });
export const deck = z.strictObject({
  name,
  cards: z.array(card).min(1).max(20),
});
export const request = z.strictObject({
  text: z.string().trim().min(10).max(8000),
});
export const output = z.strictObject({
  cards: z
    .array(card)
    .length(8)
    .refine(
      (list) => new Set(list.map((c) => c.front.toLowerCase())).size === 8,
    ),
});
export function scope(uid) {
  if (!/^user_[A-Za-z0-9]{1,100}$/.test(uid || ""))
    throw new Failure(401, "Please sign in again.");
  return "studyAccounts/" + hash(uid) + "/decks";
}
export const deckId = (s) =>
  hash(name.parse(s).normalize("NFKC").toLowerCase());
export function parsePairs(text) {
  return text
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const i = line.indexOf(":");
      return {
        front: i > 0 ? line.slice(0, i).trim() : "",
        back: line.slice(i + 1).trim(),
      };
    });
}
export function problem(e) {
  if (e instanceof Failure) return e;
  if (e instanceof z.ZodError)
    return new Failure(
      400,
      "Check the collection name and both sides of each card.",
    );
  if (e?.name === "TimeoutError")
    return new Failure(504, "The request took too long. Try again.");
  return new Failure(503, "Service unavailable. Try again shortly.");
}
export async function bounded(req) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    throw new Failure(415, "JSON required.");
  const reader = req.body?.getReader();
  let total = 0,
    text = "";
  const decoder = new TextDecoder();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > 96000) {
      await reader.cancel();
      throw new Failure(413, "Input too long.");
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    return JSON.parse(text + decoder.decode());
  } catch {
    throw new Failure(400, "Invalid JSON.");
  }
}
