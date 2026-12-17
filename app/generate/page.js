import Workspace from "../private";
export default function Page() {
  return (
    <Workspace
      mode="create"
      ai={Boolean(
        process.env.FLASH_AI_ENABLED === "true" && process.env.OPENAI_API_KEY,
      )}
    />
  );
}
