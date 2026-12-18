import test from "node:test";
import assert from "node:assert/strict";
import { authLabel } from "../lib/auth-label.mjs";

import { readFileSync } from "node:fs";
const source = readFileSync(new URL("../proxy.js", import.meta.url), "utf8");
const config = { matcher: JSON.parse(source.match(/matcher: (\[[^\]]+\])/)[1]) };

test("only live Clerk configuration advertises production", () => {
  assert.match(authLabel("pk_live_example"), /production/);
  for (const key of [undefined, "", "pk_test_example", "unknown"])
    assert.equal(authLabel(key), "Development authentication");
});

test("Clerk proxy and API routes remain explicitly covered", () => {
  assert.ok(config.matcher.includes("/__clerk/:path*"));
  assert.ok(config.matcher.includes("/api/(.*)"));
});
