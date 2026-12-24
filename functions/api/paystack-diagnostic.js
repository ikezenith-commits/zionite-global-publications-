export async function onRequestGet({ env }) {
  const checks = {};

  for (const [key, value] of Object.entries(env)) {
    const name = key.trim().replace(/\.$/, "");

    if (
      ["PAYSTACK_SECRET_KEY", "PAYSTACK_LIVE_SECRET",
       "Paystack Live Secret Key", "DOWNLOAD_TOKEN_SECRET"].includes(name)
    ) {
      checks[name] = typeof value === "string" && value.trim().length > 0;
    }
  }

  return new Response(JSON.stringify({
    checks,
    paystack_detected: Object.entries(checks).some(
      ([name, found]) => name !== "DOWNLOAD_TOKEN_SECRET" && found
    ),
    download_secret_detected: checks.DOWNLOAD_TOKEN_SECRET === true
  }, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}
