import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
const secured = createRouteMatcher([
  "/generate(.*)",
  "/flashcards(.*)",
  "/flashcard(.*)",
  "/api(.*)",
]);
const configured =
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY;
const handler = configured
  ? clerkMiddleware(async (auth, req) => {
      if (secured(req) && !(await auth()).userId) {
        if (req.nextUrl.pathname.startsWith("/api"))
          return Response.json(
            { error: "Please sign in again." },
            { status: 401 },
          );
        return NextResponse.redirect(new URL("/sign-in", req.url));
      }
    })
  : null;
export default function proxy(req, event) {
  if (handler) return handler(req, event);
  if (secured(req))
    return Response.json(
      { error: "Account access is not configured." },
      { status: 503 },
    );
  return NextResponse.next();
}
export const config = { matcher: ["/__clerk/:path*", "/((?!_next|favicon.ico).*)", "/api/(.*)"] };
