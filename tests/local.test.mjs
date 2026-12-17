import test from "node:test";
import assert from "node:assert/strict";
import { draftCards } from "../lib/local.mjs";
test("device cards reject duplicates, oversized and malicious results", async () => {
  const good = { front: "What is DNA?", back: "Genetic material" };
  const make = (value) =>
    draftCards(
      { prompt: async () => JSON.stringify(value) },
      undefined,
      "Genetic material",
    );
  assert.deepEqual(await make([good]), [good]);
  for (const invalid of [
    [],
    [good, good],
    [{ ...good, back: "<img>" }],
    [{ ...good, front: "a".repeat(241) }],
    Array(9).fill(good),
  ])
    await assert.rejects(make(invalid));
});
