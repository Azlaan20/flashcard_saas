import Workspace from "../private";
export default async function Page({ searchParams }) {
  const { id } = await searchParams;
  return <Workspace mode="study" id={typeof id === "string" ? id : ""} />;
}
