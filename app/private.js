import Workspace from "./workspace";
import { identity } from "../lib/auth";
import { redirect } from "next/navigation";
export default async function Private(props) {
  if (
    !process.env.CLERK_SECRET_KEY ||
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  )
    return <main>Sign-in unavailable.</main>;
  try {
    await identity();
  } catch {
    redirect("/sign-in");
  }
  return <Workspace {...props} />;
}
