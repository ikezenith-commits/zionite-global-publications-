import {json,sign} from "../_utils.js";

export async function onRequestPost({request,env}) {

  if (!env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) {
    return json({
      message: "Admin secrets diagnostic",
      ADMIN_PASSWORD: Boolean(env.ADMIN_PASSWORD),
      ADMIN_SESSION_SECRET: Boolean(env.ADMIN_SESSION_SECRET)
    },503);
  }

  const {password} = await request.json();

  if (typeof password !== "string" || password !== env.ADMIN_PASSWORD) {
    return json({message:"Incorrect password."},401);
  }

  const payload = btoa(JSON.stringify({
    exp: Date.now() + 8 * 60 * 60 * 1000
  })).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");

  const sig = await sign(payload,env.ADMIN_SESSION_SECRET);

  return new Response(JSON.stringify({ok:true}),{
    headers:{
      "Content-Type":"application/json",
      "Set-Cookie":`zionite_admin=${payload}.${sig}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
    }
  });
}

export async function onRequestDelete() {
  return new Response(JSON.stringify({ok:true}),{
    headers:{
      "Content-Type":"application/json",
      "Set-Cookie":"zionite_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
    }
  });
}
