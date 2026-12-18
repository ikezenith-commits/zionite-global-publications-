import {catalog,json} from "../_utils.js";

export async function onRequestPost({request,env}) {
  try {
    const paystackSecret =
      env.PAYSTACK_SECRET_KEY ||
      env["Paystack Live Secret Key"];

    if (!paystackSecret) {
      return json({
        message: "Payment service is not configured."
      },503);
    }

    const {email,product_id} = await request.json();

    const product = (await catalog(env))
      .find(p => p.id === product_id);

    if (
      !product ||
      !product.digital_file ||
      typeof email !== "string" ||
      !/^\S+@\S+\.\S+$/.test(email)
    ) {
      return json({
        message: "This book is not ready for online purchase, or the email is invalid."
      },400);
    }

    const origin = new URL(request.url).origin;

    const payload = {
      email,
      amount: Math.round(Number(product.price)*100),
      currency: "GHS",
      channels: ["card","mobile_money"],
      callback_url: origin + "/success.html",
      metadata: {
        product_id,
        product_name: product.title
      }
    };

    const res = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      }
    );

    const data = await res.json();

    if (!res.ok || !data.status) {
      return json({
        message: data.message || "Paystack initialization failed."
      },502);
    }

    return json({
      authorization_url: data.data.authorization_url,
      reference: data.data.reference
    });

  } catch {
    return json({
      message: "Unable to initialize payment."
    },500);
  }
}
