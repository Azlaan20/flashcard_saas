import test from "node:test";
import assert from "node:assert/strict";
import { repository } from "../lib/db.mjs";
import { handle } from "../lib/handler.mjs";
const base =
  "http://127.0.0.1:8181/v1/projects/demo-flash/databases/(default)/documents/";
const db = repository(base, async () => "owner");
const data = { name: "Shared", cards: [{ front: "A", back: "B" }] };
test("direct access is denied even on legacy collections", async () => {
  for (const path of [
    "users/test",
    "studyAccounts/test/decks/a",
    "generationSlots/one",
  ]) {
    for (const method of ["GET", "PATCH", "DELETE"]) {
      const res = await fetch(base + path, {
        method,
        body: method === "PATCH" ? '{"fields":{}}' : undefined,
      });
      assert.equal(res.status, 403);
    }
  }
});
test("atomic create and cross-account isolation", async () => {
  const results = await Promise.allSettled([
    db.save("user_a", data),
    db.save("user_a", data),
  ]);
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(results.find((x) => x.status === "rejected").reason.status, 409);
  const { id } = results.find((x) => x.value).value;
  await assert.rejects(db.read("user_b", id), { status: 404 });
  await db.save("user_b", { ...data, cards: [{ front: "C", back: "D" }] });
  assert.equal((await db.read("user_a", id)).cards[0].front, "A");
  assert.equal((await db.read("user_b", id)).cards[0].front, "C");
  await Promise.all(
    ["One", "Two"].map((name) => db.save("user_a", { ...data, name })),
  );
  assert.equal((await db.list("user_a")).items.length, 3);
  const spoof = new Request("http://localhost/api/decks", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-study-account": "user_b",
    },
    body: JSON.stringify({ ...data, uid: "user_a" }),
  });
  assert.equal(
    (await handle(spoof, "decks", { db, identity: async () => "user_b" }))
      .status,
    400,
  );
});
test("parallel quota reservation", async () => {
  const calls = await Promise.allSettled(
    Array.from({ length: 7 }, () => db.reserve("user_a")),
  );
  assert.equal(calls.filter((x) => x.status === "fulfilled").length, 5);
  assert.equal(calls.filter((x) => x.reason?.status === 429).length, 2);
});
