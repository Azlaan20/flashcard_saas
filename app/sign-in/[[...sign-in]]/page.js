import { SignIn } from "@clerk/nextjs";
export default function Page() {
  return (
    <main>
      {process.env.CLERK_SECRET_KEY &&
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
        <SignIn routing="path" path="/sign-in" forceRedirectUrl="/generate" />
      ) : (
        "Sign-in is unavailable. Please try later."
      )}
    </main>
  );
}
