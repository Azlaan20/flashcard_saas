// Isolated source copy. No fixture is imported from production.
import { cpSync, writeFileSync, mkdirSync, readFileSync } from "node:fs";
if (
  process.env.VERCEL ||
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8181"
)
  throw Error("Requires local emulator");
for (const dir of ["app", "lib"])
  cpSync(dir, "sandbox/" + dir, { recursive: true });
const put = (file, text) => writeFileSync("sandbox/" + file, text);
const patch = (file, change) =>
  put(file, change(readFileSync("sandbox/" + file, "utf8")));
put("next.config.mjs", "export default {turbopack:{root:process.cwd()}}");
put(
  "app/layout.js",
  "import './globals.css';export default function Layout({children}){return <html lang='en'><body>{children}</body></html>}",
);
put(
  "app/page.js",
  "export default function Home(){return <a href='/login'>Sign in</a>}",
);
mkdirSync("sandbox/app/login", { recursive: true });
put(
  "app/login/page.js",
  `'use client'
export default function Login(){return <>{['alice','bob'].map(id=><button key={id} onClick={()=>{document.cookie='fixture=user_'+id+'; path=/'; location.assign('/generate')}}>{id}</button>)}</>}`,
);
put(
  "lib/auth.js",
  "import {cookies} from 'next/headers';export async function identity(){return (await cookies()).get('fixture')?.value}",
);
put(
  "app/test-client.js",
  `export function useAuth(){return {isLoaded:true,userId:typeof document==='undefined'?null:document.cookie.match(/fixture=(user_[a-z]+)/)?.[1]}}
export function SignOutButton({children}){return <div onClick={()=>{document.cookie='fixture=; Max-Age=0; path=/';location.assign('/login')}}>{children}</div>}`,
);
patch("app/workspace.js", (s) => s.replace("@clerk/nextjs", "./test-client"));
patch(
  "lib/db.mjs",
  (s) =>
    s.slice(0, s.indexOf("export const db =")) +
    "export const db=repository('http://127.0.0.1:8181/v1/projects/demo-flash/databases/(default)/documents/',async()=>'owner')",
);
put(
  "app/generate/page.js",
  "import Workspace from '../workspace';export default function Page(){return <Workspace mode='create' ai/>}",
);
put(
  "app/api/generate/route.js",
  `import {handle} from '../../../lib/handler.mjs'
import {db} from '../../../lib/db.mjs'
import {identity} from '../../../lib/auth'
export function POST(req){return handle(req,'ai',{identity,db,model:async()=>({cards:Array.from({length:8},(_,i)=>({front:'Question '+i,back:'Answer '+i}))})})}`,
);
put(
  "app/private.js",
  "export {default} from ./workspace".replace(
    "./workspace",
    JSON.stringify("./workspace"),
  ),
);
