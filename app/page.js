import { authLabel } from "../lib/auth-label.mjs";
import Link from "next/link";
export default function Home() {
  const ok =
    process.env.CLERK_SECRET_KEY &&
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  return (
    <>
      <header>
        <b>Flashcard SaaS</b>
        {ok && <Link href="/sign-in">Sign in</Link>}
      </header>
      <main className="hero">
        <section>
          <small>FREE PORTFOLIO DEMO</small>
          <h1>Turn your notes into flashcards.</h1>
          <p>
            Pair terms with definitions or draft cards from English notes with
            on-device AI in supported browsers. Preview your cards, save a test
            collection and flip through it at your own pace.
          </p>
          {ok ? (
            <div className="row">
              <Link className="action" href="/generate">
                Create cards
              </Link>
              <Link href="/sign-up">Create account</Link>
            </div>
          ) : (
            <p role="status">Account access is temporarily unavailable.</p>
          )}
          <p>
            {authLabel(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)} ·  Use sample notes only. Saved cards
            cannot be edited or deleted.
          </p>
        </section>
        <aside>
          <small>EXAMPLE · BIOLOGY</small>
          <h2>Osmosis</h2>
          <p>Movement of water across a selectively permeable membrane.</p>
        </aside>
      </main>
    </>
  );
}
