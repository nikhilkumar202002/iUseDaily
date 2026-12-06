"use client";

import { FormatterWorkspace } from "../formatter-view";

export default function JavaScriptFormatter() {
  return <FormatterWorkspace config={{
    languages: [["javascript", "JavaScript / JSX"], ["typescript", "TypeScript"]],
    editorLanguage: (language) => (language === "typescript" ? "typescript" : "javascript"),
    accept: ".js,.mjs,.cjs,.jsx,.ts,.tsx,text/javascript",
    extension: (language) => (language === "typescript" ? "ts" : "js"),
    samples: {
      javascript: `const fetchUsers=async(page=1)=>{const res=await fetch(\`/api/users?page=\${page}\`,{headers:{Accept:"application/json"}});if(!res.ok){throw new Error("Request failed: "+res.status)}const {data,next}=await res.json();return {users:data.map(u=>({id:u.id,name:u.first_name+" "+u.last_name})),next}}\nexport default function List({users}){return <ul>{users.map(u=><li key={u.id}>{u.name}</li>)}</ul>}`,
      typescript: `interface User{id:number;name:string;email?:string}\ntype Result<T>={ok:true;value:T}|{ok:false;error:string}\nexport async function load(id:number):Promise<Result<User>>{try{const r=await fetch("/api/users/"+id);return r.ok?{ok:true,value:await r.json() as User}:{ok:false,error:String(r.status)}}catch(e){return {ok:false,error:(e as Error).message}}}`,
    },
    notice: "Code is parsed and reprinted by Prettier in a background worker. It is never executed. Minification is not offered because it needs a full optimiser to stay safe.",
  }} />;
}
