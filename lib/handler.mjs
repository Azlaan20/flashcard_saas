import { bounded, problem, request, scope, Failure } from "./domain.mjs";
export async function handle(req, kind, { identity, db, model }) {
  const send = (data, status = 200) =>
    Response.json(data, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  try {
    const uid = await identity();
    scope(uid);
    if (req.headers.get("x-study-account") !== uid)
      throw new Failure(403, "Account changed. Reload this page.");
    if (req.method === "GET") {
      const p = new URL(req.url).searchParams;
      if ([...p.keys()].some((k) => !["id", "cursor"].includes(k)))
        throw new Failure(400, "Unexpected query.");
      return send(
        await (p.has("id")
          ? db.read(uid, p.get("id"))
          : db.list(uid, p.get("cursor") || "")),
      );
    }
    if (
      req.method !== "POST" ||
      req.headers.get("sec-fetch-site") === "cross-site"
    )
      throw new Failure(403, "Request not permitted.");
    const data = await bounded(req);
    if (kind === "decks") return send(await db.save(uid, data), 201);
    const input = request.parse(data);
    if (!model)
      throw new Failure(
        503,
        "AI is unavailable. Use term and definition pairs.",
      );
    await db.reserve(uid);
    return send(await model(input));
  } catch (e) {
    const err = problem(e);
    return send({ error: err.message }, err.status);
  }
}
