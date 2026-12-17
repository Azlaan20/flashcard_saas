import { SignUp } from "@clerk/nextjs";
export default function Page() {
  return (
    <main>
      {process.env.CLERK_SECRET_KEY &&
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
        <SignUp routing="path" path="/sign-up" forceRedirectUrl="/generate" />
      ) : (
        "Registration is unavailable. Please try later."
      )}
    </main>
  );
}
