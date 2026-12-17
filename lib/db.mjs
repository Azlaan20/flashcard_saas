import { getVercelOidcToken } from "@vercel/oidc";
import { deck, scope, deckId, Failure, hash } from "./domain.mjs";
const audience =
  "//iam.googleapis.com/projects/572080266128/locations/global/workloadIdentityPools/flashcard-vercel/providers/flashcard";
async function token() {
  const jwt = await getVercelOidcToken();
  const res = await fetch("https://sts.googleapis.com/v1/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      audience,
      grantType: "urn:ietf:params:oauth:grant-type:token-exchange",
      requestedTokenType: "urn:ietf:params:oauth:token-type:access_token",
      subjectTokenType: "urn:ietf:params:oauth:token-type:jwt",
      subjectToken: jwt,
      scope: "https://www.googleapis.com/auth/datastore",
    }),
  });
  const body = await res.json();
  if (!res.ok || !body.access_token)
    throw new Failure(503, "Storage connection unavailable.");
  return body.access_token;
}
export function repository(base, credential) {
  async function call(path, init = {}) {
    const res = await fetch(base + path, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
      headers: {
        authorization: "Bearer " + (await credential()),
        "content-type": "application/json",
      },
    });
    if (res.status === 409)
      throw new Failure(409, "You already have a collection with that name.");
    if (res.status === 404) throw new Failure(404, "Collection not found.");
    if (!res.ok)
      throw new Failure(
        503,
        "Could not reach your library. Check again before retrying.",
      );
    return res.json();
  }
  return {
    async save(uid, data) {
      const entry = deck.parse(data),
        id = deckId(entry.name);
      await call(scope(uid) + "?documentId=" + id, {
        method: "POST",
        body: JSON.stringify({
          fields: {
            title: { stringValue: entry.name },
            size: { integerValue: String(entry.cards.length) },
            payload: { stringValue: JSON.stringify(entry) },
          },
        }),
      });
      return { id };
    },
    async read(uid, id) {
      if (!/^[a-f0-9]{64}$/.test(id))
        throw new Failure(400, "Invalid collection.");
      const doc = await call(scope(uid) + "/" + id);
      return deck.parse(JSON.parse(doc.fields.payload.stringValue));
    },
    async list(uid, cursor = "") {
      if (cursor.length > 2048) throw new Failure(400, "Invalid page.");
      const q = new URLSearchParams({ pageSize: "40" });
      q.append("mask.fieldPaths", "title");
      q.append("mask.fieldPaths", "size");
      if (cursor) q.set("pageToken", cursor);
      const data = await call(scope(uid) + "?" + q);
      return {
        items: (data.documents || []).map((d) => ({
          id: d.name.split("/").pop(),
          name: d.fields.title.stringValue,
          size: Number(d.fields.size.integerValue),
        })),
        next: data.nextPageToken || "",
      };
    },
    async reserve(uid, now = Date.now()) {
      scope(uid);
      const day = Math.floor(now / 86400000);
      const key = hash(uid + "-" + day);
      for (let n = 0; n < 5; n++) {
        try {
          await call("generationSlots?documentId=" + key + "-" + n, {
            method: "POST",
            body: JSON.stringify({
              fields: { day: { integerValue: String(day) } },
            }),
          });
          return;
        } catch (e) {
          if (e.status !== 409) throw e;
        }
      }
      throw new Failure(429, "Daily limit reached. Try tomorrow.");
    },
  };
}
export const db = repository(
  "https://firestore.googleapis.com/v1/projects/flashcardsaas-32e34/databases/(default)/documents/",
  token,
);
