# Flashcard SaaS

[Free portfolio demo](https://flashcard-saas-alpha-one.vercel.app) shows its Clerk authentication mode on the home page. Use disposable test data only. The demo supports manual generation and optional on-device AI with no paid AI or payments. Paste English notes in a supported desktop browser and choose device AI to draft up to eight cards. The first download may use several GB. Review for inaccuracies. Notes stay local and saving sends the resulting cards to Firestore. Manual mode remains available on incompatible devices. Only the production target has Firestore access. Preview tests cover Clerk and local card previews, while persistence tests run against the emulator and the deployed demo.

This Next.js app turns lines of notes into private study collections. Write one term and definition per line, separated by a colon. Preview up to 20 cards, name the collection, then use Library to review. Click a card or press Enter or Space to flip it. Saving is immutable. Editing, deleting, renaming and subscriptions are unavailable.

![Start page with an example card about osmosis](docs/start.webp)

*Start page of the public demo.*

## Sign-in and storage

The production hostname uses the Clerk SDK proxy at /__clerk with a matching production key pair. Keep preview credentials scoped to development. Changing instances creates distinct identities. Existing development accounts and decks stay separate until both identities are verified. Never link libraries by email alone. Roll back to the prior Vercel deployment if sign-in or storage fails, then restore matching environment settings before rebuilding.

Clerk provides registration, sign-in, session persistence, recovery where enabled and logout. The proxy protects study routes and APIs. API handlers independently verify the Clerk principal and active session. An account header detects stale tabs and cannot select another user. Requests without configuration fail closed.

The browser never connects directly to Firestore. The server exchanges Vercel OIDC for a short-lived Google token restricted to the production deployment of flashcard-saas in azlaan20s-projects. The FlashcardDecks custom role grants datastore.entities.get, list and create only. Client security rules deny all paths. The IAM identity can read the entire database so the server is the authorization boundary.

New documents are studyAccounts/{SHA256(Clerk user ID)}/decks/{SHA256(normalized lower-case name)}. Each create stores a title, count and validated JSON payload in one atomic create-only operation. Duplicate names return 409. The library retrieves metadata in pages of 40. Reopen or focus the library to refresh it. If a save times out, check Library before retrying.

Legacy users/{Clerk ID} metadata and named subcollections are untouched and unavailable in the new library. Do not copy data until the original Clerk tenant and exact owner have been established. Before any future migration make a restricted snapshot, validate all cards, record source versions and destination IDs, use create-only writes with migration receipts and test rollback against unchanged copies. Do not match by display name or email alone. No migration runs at deploy time.

## Setup

Use Node 24.12+ on 24.x, npm and Java 25. Run `npm ci`. Copy .env.example to .env.local and configure the existing Clerk instance with NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY. Set trusted domains and callback URLs in Clerk. Run `npm run dev`. Local and preview instances have no production data permissions. The isolated test harness below uses a local Firestore emulator with no cloud credentials.

Manual cards do not require AI. OpenAI generation requires explicit authorization for expenditure, OPENAI_API_KEY and FLASH_AI_ENABLED=true. Leave it disabled otherwise. The server accepts 10–8000 characters, uses the Responses API and validates eight distinct cards. Each account has five attempts per UTC day. Slots are reserved before the upstream call and failed attempts count. No subscription or Stripe secret is required.

## Verification

Run `npm run lint`, `npm test`, `npm audit`, `npm run build` and `npx playwright install chromium`. Then run

```sh
npx -y firebase-tools@16.0.0 emulators:exec --project demo-flash --only firestore "npm run integration"
```

This uses ports 8181 and 3125. The ignored sandbox copy replaces identity and AI with fixtures for Playwright. The emulator tests use isolated synthetic users. Never publish sandbox. CI also runs CodeQL, dependency review on pull requests and the production build. The codebase is JavaScript and uses Oxlint and Zod runtime validation.

## Release and rollback

Use the existing flashcard-saas Vercel project, Node 24 and the Next.js preset. Preview the branch, check CI and verify Clerk registration, account recovery and routing. Do not grant previews database access. Publish from main after checks pass. Deploy Firestore rules separately using `npx -y firebase-tools@16.0.0 deploy --project flashcardsaas-32e34 --only firestore:rules`. Check the live domain with two disposable accounts, session restoration and matching collection names. Do not test paid features without approval.

Missing Clerk keys require an environment update and rebuild. For storage errors verify project and team IDs, the production OIDC issuer, the flashcard-vercel pool, flashcard provider and IAM binding. For a rollback promote the last verified compatible Vercel deployment or revert the merge on a branch. Keep rules closed. Do not restore expired permissive rules or old checkout code. The earlier unavailable build is not a functional fallback.

## Licence

No licence has been chosen. Please ask before reusing the code.
