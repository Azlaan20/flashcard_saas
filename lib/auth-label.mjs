export function authLabel(key) {
  return key?.startsWith("pk_live_")
    ? "Clerk production authentication"
    : "Development authentication";
}
