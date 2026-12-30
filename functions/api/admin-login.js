import { json, sign, adminSecrets, isAdmin } from "../_utils.js";

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) {
    return json({ success: false, message: "Administrator login required." }, 401);
  }

  return json({ success: true, message: "Administrator authenticated." });
}

export async function onRequestPost({ request, env }) {
  const { password: adminPassword, session } = adminSecrets(env);

  if (!adminPassword || !session) {
    return json({ success: false, message: "Administrator configuration is incomplete." }, 503);
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return json({ success: false, message: "Invalid request." }, 400);
  }

  if (body.password !== adminPassword) {
    return json({ success: false, message: "Incorrect administrator password." }, 401);
  }

  const payload = btoa(JSON.stringify({
    exp: Date.now() + 28800000
  }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

  const signature = await sign(payload, session);

  return json({
    success: true,
    message: "Administrator login successful."
  }, 200, {
    "Set-Cookie": `zionite_admin=${payload}.${signature}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
  });
}

export async function onRequestDelete() {
  return json({
    success: true,
    message: "Administrator logged out."
  }, 200, {
    "Set-Cookie": "zionite_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
  });
}
