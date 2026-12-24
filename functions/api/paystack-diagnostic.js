export async function onRequestGet({ env }) {
  const names = [
    "PAYSTACK_SECRET_KEY",
    "PAYSTACK_LIVE_SECRET",
    "Paystack Live Secret Key.",
    "Paystack Live Secret Key"
  ];

  const results = {};

  for (const name of names) {
    results[name] =
      typeof env[name] === "string" &&
      env[name].trim().length > 0;
  }

  return new Response(JSON.stringify({
    diagnostic: "Zionite Paystack",
    secrets: results,
    available_binding_names: Object.keys(env),
    any_secret_detected: Object.values(results).some(Boolean)
  }, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}
