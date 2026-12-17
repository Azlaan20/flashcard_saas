"use client";
import { useDevice } from "./device.js";
import { draftCards } from "../lib/local.mjs";

import { useAuth, SignOutButton } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useState, useCallback, useRef } from "react";
function message(e) {
  return e instanceof TypeError ||
    e instanceof SyntaxError ||
    e.name === "TimeoutError"
    ? "Connection interrupted. Check your library before retrying."
    : e.message;
}
export default function Workspace(props) {
  const { isLoaded, userId } = useAuth();
  if (!isLoaded) return <main>Checking session…</main>;
  if (!userId)
    return (
      <main>
        <Link href="/sign-in">Sign in to continue</Link>
      </main>
    );
  return (
    <Library {...props} uid={userId} key={userId + props.mode + props.id} />
  );
}
function Card({ card, index }) {
  const [back, flip] = useState(false);
  return (
    <button className="card" aria-pressed={back} onClick={() => flip(!back)}>
      <small>
        {index + 1} · {back ? "ANSWER" : "QUESTION"}
      </small>
      <strong>{back ? card.back : card.front}</strong>
      <span>Flip card ↻</span>
    </button>
  );
}
function Library({ uid, mode, id, ai }) {
  const [text, write] = useState(""),
    [name, title] = useState(""),
    [cards, preview] = useState([]),
    [items, list] = useState([]),
    [next, page] = useState(""),
    [err, error] = useState(""),
    [busy, wait] = useState(mode !== "create"),
    [saved, save] = useState("");
  const device = useDevice();
  const lock = useRef(false);
  const call = useCallback(
    async (path, data, signal) => {
      const r = await fetch("/api/" + path, {
        method: data ? "POST" : "GET",
        headers: { "Content-Type": "application/json", "X-Study-Account": uid },
        cache: "no-store",
        body: data ? JSON.stringify(data) : undefined,
        signal: signal || AbortSignal.timeout(35000),
      });
      if (r.status === 401 || r.status === 403) {
        window.location.replace("/sign-in");
        throw Error("Sign in again.");
      }
      const body = await r.json();
      if (!r.ok) throw Error(body.error || "Please try again.");
      return body;
    },
    [uid],
  );
  useEffect(() => {
    if (mode === "create") return;
    let active,
      disposed = false;
    async function refresh() {
      active?.abort();
      const controller = new AbortController();
      active = controller;
      const signal = controller.signal;
      try {
        if (mode === "study" && !/^[a-f0-9]{64}$/.test(id))
          throw Error("Invalid collection link.");
        const data = await call(
          mode === "list" ? "decks" : "decks?id=" + id,
          null,
          AbortSignal.any([signal, AbortSignal.timeout(18000)]),
        );
        if (signal.aborted || disposed) return;
        error("");
        if (mode === "list") {
          list(data.items);
          page(data.next);
        } else {
          title(data.name);
          preview(data.cards);
        }
      } catch (e) {
        if (!signal.aborted) {
          error(message(e));
          list([]);
          preview([]);
          title("");
        }
      } finally {
        if (!signal.aborted) wait(false);
      }
    }
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      disposed = true;
      active?.abort();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [call, id, mode]);
  async function run(fn) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    error("");
    try {
      await fn();
    } catch (e) {
      error(message(e));
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  function pairs() {
    const lines = text
      .trim()
      .split(/\r?\n/)
      .map((line) => {
        const i = line.indexOf(":");
        return {
          front: i > 0 ? line.slice(0, i).trim() : "",
          back: line.slice(i + 1).trim(),
        };
      });
    if (
      lines.length > 20 ||
      lines.some(
        (c) =>
          !c.front || !c.back || c.front.length > 240 || c.back.length > 900,
      )
    )
      throw Error(
        "Use 1–20 lines of term: definition. Limit each side to 240 and 900 characters respectively.",
      );
    preview(lines);
  }
  return (
    <>
      <header>
        <Link href="/">Flashcard SaaS</Link>
        <nav>
          <Link href="/generate">Create</Link>
          <Link href="/flashcards">Library</Link>
          <SignOutButton redirectUrl="/">
            <button>Sign out</button>
          </SignOutButton>
        </nav>
      </header>
      <main>
        <small>YOUR STUDY SPACE</small>
        <h1>
          {mode === "create"
            ? "Create flashcards"
            : mode === "list"
              ? "My collections"
              : name || "Study"}
        </h1>
        {mode === "create" && (
          <section>
            <label>
              Study notes
              <textarea
                disabled={busy}
                maxLength={8000}
                value={text}
                onChange={(e) => {
                  write(e.target.value);
                  preview([]);
                  save("");
                  error("");
                }}
                placeholder="Osmosis: Movement of water across a selectively permeable membrane."
              />
            </label>
            <p>
              One term: definition per line · Up to 20 cards · {text.length}
              /8000
            </p>
            <div className="row">
              <button
                disabled={busy || !text.trim()}
                onClick={() => run(pairs)}
              >
                Preview cards
              </button>
              {ai ? (
                <button
                  disabled={busy || text.trim().length < 10}
                  onClick={() =>
                    run(async () => {
                      preview((await call("generate", { text })).cards);
                      save("");
                    })
                  }
                >
                  Generate 8 with OpenAI
                </button>
              ) : (
                <small>Manual preview always available</small>
              )}
            </div>
            <div className="row">
              {device.supported && (
                <button
                  disabled={busy || text.trim().length < 10}
                  onClick={() =>
                    run(async () => {
                      const draft = await device.start((session, signal) =>
                        draftCards(session, signal, text),
                      );
                      preview(draft);
                      save("");
                    })
                  }
                >
                  {device.ready
                    ? "Generate with device AI"
                    : "Download and generate with AI"}
                </button>
              )}
              {device.progress && <button onClick={device.cancel}>Stop</button>}
              <small role="status">{device.progress || device.hint}</small>
            </div>
            {device.supported && (
              <p>
                For AI, paste a paragraph of English notes. Check both sides
                before saving. Only saved cards go to your library.
              </p>
            )}
            {cards.length > 0 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run(async () => {
                    const r = await call("decks", { name, cards });
                    save(r.id);
                  });
                }}
              >
                <label>
                  Collection name
                  <input
                    maxLength={64}
                    required
                    disabled={busy}
                    value={name}
                    onChange={(e) => {
                      title(e.target.value);
                      save("");
                    }}
                  />
                </label>
                <button disabled={busy || !!saved || !name.trim()}>
                  Save collection
                </button>
                {saved && (
                  <Link role="status" href={"/flashcard?id=" + saved}>
                    Saved · Study now
                  </Link>
                )}
              </form>
            )}
          </section>
        )}
        {err && (
          <p role="alert">
            {err}{" "}
            {mode !== "create" && (
              <button onClick={() => window.location.reload()}>Retry</button>
            )}
          </p>
        )}
        {busy && <p role="status">Working…</p>}
        {mode === "list" ? (
          <>
            {!busy && !err && !items.length && (
              <p>
                No collections yet.{" "}
                <Link href="/generate">Make your first cards</Link>
              </p>
            )}
            <div className="grid">
              {items.map((d) => (
                <Link
                  className="card"
                  href={"/flashcard?id=" + d.id}
                  key={d.id}
                >
                  <small>{d.size} CARDS</small>
                  <strong>{d.name}</strong>
                  <span>Study →</span>
                </Link>
              ))}
            </div>
            {next && (
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const r = await call(
                      "decks?cursor=" + encodeURIComponent(next),
                    );
                    list([...items, ...r.items]);
                    page(r.next);
                  })
                }
              >
                Load more
              </button>
            )}
            <p>Renaming, editing and deletion are unavailable.</p>
          </>
        ) : (
          <div className="grid">
            {cards.map((card, i) => (
              <Card key={i + card.front + card.back} card={card} index={i} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
