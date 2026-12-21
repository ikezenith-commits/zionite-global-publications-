export async function onRequestPost(context) {
  const env = context.env;

  const paystackSecret =
  env.PAYSTACK_SECRET_KEY ||
  env["Paystack Live Secret Key"];

  if (!paystackSecret) {
  return new Response(JSON.stringify({
    message: "Paystack secret not detected.",
    diagnostic: {
      availableBindings: Object.keys(env),
      paystackSecretKey: Boolean(env.PAYSTACK_SECRET_KEY),
      oldSecretName: Boolean(env["Paystack Live Secret Key"])
    }
  }), {
    status: 503,
    headers: { "Content-Type": "application/json" }
  });
}

  try {
    const { email, product_id } = await context.request.json();

    if (!email || !product_id) {
      return new Response(JSON.stringify({
        message: "Email and product ID are required."
      }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const products = {
      "bece-hot-prep": {
        name: "BECE Hot Prep (English)",
        price: 100
      },
      "reading-for-beginners": {
        name: "Reading for Beginners",
        price: 80
      },
      "nii-mysterious-forest": {
        name: "Nii and the Mysterious Forest",
        price: 80
      },
      "spiritual-anatomy": {
        name: "Spiritual Anatomy of Man",
        price: 100
      },
      "kiss-me-tomorrow": {
        name: "Kiss Me Tomorrow",
        price: 100
      }
    };

    const product = products[product_id];

    if (!product) {
      return new Response(JSON.stringify({
        message: "Product not found."
      }), {
        status: 404,
        headers: { "Content-Type": "application/json" }
      });
    }

    const payment = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          amount: product.price * 100,
          currency: "GHS",
          channels: ["card", "mobile_money"],
          callback_url: "https://zionitegh.pages.dev/payment-success.html",
          metadata: {
            product_id,
            product_name: product.name
          }
        })
      }
    );

    const result = await payment.json();

    if (!payment.ok || !result.status) {
      return new Response(JSON.stringify({
        message: result.message || "Payment initialization failed."
      }), {
        status: 502,
        headers: { "Content-Type": "application/json" }
      });
    }

    return new Response(JSON.stringify({
      status: true,
      authorization_url: result.data.authorization_url,
      reference: result.data.reference
    }), {
      headers: { "Content-Type": "application/json" }
    });

  } catch (error) {
    return new Response(JSON.stringify({
      message: "Payment initialization error."
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
