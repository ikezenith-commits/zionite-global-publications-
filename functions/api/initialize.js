export async function onRequestPost({ request, env }) {
  const secret = env.PAYSTACK_SECRET_KEY;

  return Response.json({
    diagnostic: "Paystack configuration check",
    secret_detected: Boolean(secret),
    secret_length: secret ? secret.length : 0,
    environment: "Cloudflare Pages Functions"
  });
}
