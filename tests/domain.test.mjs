import test from "node:test";
import assert from "node:assert/strict";
import {
  deck,
  deckId,
  scope,
  request,
  parsePairs,
  problem,
} from "../lib/domain.mjs";
import { generate } from "../lib/model.mjs";
import { handle } from "../lib/handler.mjs";
const cards = Array.from({ length: 8 }, (_, i) => ({
  front: "Question " + i,
  back: "Answer " + i,
}));
const input = { text: "Long enough for a test" };
test("strict names, card bounds, and canonical IDs", () => {
  for (const name of [" ", "a/b", "a\\b", "..", "a".repeat(65)])
    assert.throws(() => deck.parse({ name, cards }));
  assert.equal(deckId(" Physics "), deckId("PHYSICS"));
  assert.deepEqual(parsePairs("A: B"), [{ front: "A", back: "B" }]);
  for (const data of [
    [],
    [...cards, ...cards, ...cards],
    [{ front: "<img src=x>", back: "b" }],
  ])
    assert.throws(() => deck.parse({ name: "Test", cards: data }));
});
test("identity and input boundaries", () => {
  for (const id of ["user_/x", "", null, "user_.."])
    assert.throws(() => scope(id));
  for (const data of [
    { text: "short" },
    { text: "a".repeat(8001) },
    { ...input, userId: "a" },
  ])
    assert.throws(() => request.parse(data));
  assert.equal(problem(Error("private")).status, 503);
  assert.equal(problem({ name: "TimeoutError" }).status, 504);
});
const fake = (data) => async () =>
  Response.json({
    status: "completed",
    output: [
      { content: [{ type: "output_text", text: JSON.stringify(data) }] },
    ],
  });
test("structured generation accepts eight unique cards", async () =>
  assert.deepEqual(await generate(input, "mock", fake({ cards })), { cards }));
test("reject malformed, duplicate, refused, unavailable, oversized and limited output", async () => {
  for (const result of [
    { cards: [] },
    { cards: [...cards, ...cards] },
    { cards: Array(8).fill(cards[0]) },
    null,
    { cards: [...cards.slice(1), { front: "", back: "answer" }] },
  ])
    await assert.rejects(generate(input, "mock", fake(result)), {
      status: 502,
    });
  await assert.rejects(generate(input, null), { status: 503 });
  await assert.rejects(
    generate(input, "mock", async () => new Response(null, { status: 429 })),
    { status: 429 },
  );
  await assert.rejects(
    generate(input, "mock", async () =>
      Response.json({
        status: "completed",
        output: [{ content: [{ type: "refusal" }] }],
      }),
    ),
    { status: 502 },
  );
});
test("server refuses identity spoof, invalid JSON and unauthorized expensive calls", async () => {
  const invoke = (uid, data, model) =>
    handle(
      new Request("http://localhost/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-study-account": "user_a",
        },
        body: data,
      }),
      "ai",
      { identity: async () => uid, db: { reserve: async () => {} }, model },
    );
  const good = JSON.stringify(input);
  for (const [id, body, status] of [
    [null, good, 401],
    ["user_b", good, 403],
    ["user_a", "{", 400],
    ["user_a", "a".repeat(97000), 413],
    ["user_a", good, 503],
  ])
    assert.equal((await invoke(id, body, null)).status, status);
  assert.equal(
    (
      await invoke("user_a", good, async () => {
        throw Error("private");
      })
    ).status,
    503,
  );
  assert.equal(
    (await invoke("user_a", good, async () => ({ cards }))).status,
    200,
  );
});
