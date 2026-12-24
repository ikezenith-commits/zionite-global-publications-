import { json, sign, catalog } from "../_utils.js";

export async function onRequestGet({ request, env }) {
  try {
    const getSecret = (target) => {
      for (const [key, value] of Object.entries(env)) {
        const normalized = key.trim().replace(/\.$/, "");

        if (
          normalized === target &&
          typeof value === "string" &&
          value.trim()
        ) {
          return value.trim();
        }
      }
      return "";
    };

    const ref = new URL(request.url).searchParams.get("reference");

    const paystackSecret =
      getSecret("PAYSTACK_SECRET_KEY") ||
      getSecret("PAYSTACK_LIVE_SECRET") ||
      getSecret("Paystack Live Secret Key");

    const downloadSecret = getSecret("DOWNLOAD_TOKEN_SECRET");

    if (!ref || !paystackSecret || !downloadSecret) {
      return json({
        status: false,
        message: "Payment verification is not configured."
      }, 400);
    }

    const r = await fetch(
      "https://api.paystack.co/transaction/verify/" +
      encodeURIComponent(ref),
      {
        headers: {
          Authorization: `Bearer ${paystackSecret}`
        }
      }
    );

    const d = await r.json();

    if (!r.ok || !d.status) {
      return json({
        status: false,
        message: "Could not verify payment."
      }, 502);
    }

    if (d.data.status !== "success") {
      return json({
        status: false,
        payment_status: d.data.status,
        message: "Payment has not been confirmed."
      });
    }

    const p = (await catalog(env))
      .find(x => x.id === d.data.metadata?.product_id);

    if (
      !p ||
      d.data.currency !== "GHS" ||
      Number(d.data.amount) !== Math.round(Number(p.price) * 100)
    ) {
      return json({
        status: false,
        message: "The payment details do not match this order."
      }, 400);
    }

    if (!p.digital_file) {
      return json({
        status: true,
        payment_status: "success",
        message: "Payment confirmed. Contact Zionite Publications for delivery."
      });
    }

    const payload = btoa(JSON.stringify({
      ref,
      product_id: p.id,
      exp: Date.now() + 30 * 60 * 1000
    }))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");

    const sig = await sign(payload, downloadSecret);

    return json({
      status: true,
      payment_status: "success",
      download_url: `/api/download?token=${payload}.${sig}`,
      expires_in_minutes: 30
    });

  } catch {
    return json({
      status: false,
      message: "Payment verification failed."
    }, 500);
  }
}
