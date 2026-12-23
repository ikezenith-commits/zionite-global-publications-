export async function onRequestPost(context) {
  const env = context.env || {};

  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  };

  const secretNames = [
    "PAYSTACK_SECRET_KEY",
    "PAYSTACK_LIVE_SECRET",
    "Paystack Live Secret Key.",
    "Paystack Live Secret Key"
  ];

  let paystackSecret = "";

  for (const name of secretNames) {
    const value = env[name];

    if (typeof value === "string" && value.trim()) {
      paystackSecret = value.trim();
      break;
    }
  }

  if (!paystackSecret) {
    return new Response(JSON.stringify({
      message: "Payment configuration needs attention. Please contact Zionite Publications."
    }), {
      status: 503,
      headers
    });
  }

  try {
    const { email, product_id } = await context.request.json();

    if (!email || !product_id) {
      return new Response(JSON.stringify({
        message: "Please provide your email and select a book."
      }), {
        status: 400,
        headers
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
        message: "Selected book was not found."
      }), {
        status: 404,
        headers
      });
    }

    const response = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${paystackSecret}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          amount: Math.round(product.price * 100),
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

    const result = await response.json();

    if (!response.ok || !result.status) {
      return new Response(JSON.stringify({
        message: result.message || "Paystack payment initialization failed."
      }), {
        status: 502,
        headers
      });
    }

    return new Response(JSON.stringify({
      status: true,
      authorization_url: result.data.authorization_url,
      reference: result.data.reference
    }), {
      status: 200,
      headers
    });

  } catch (error) {
    return new Response(JSON.stringify({
      message: "Unable to initialize payment. Please try again."
    }), {
      status: 500,
      headers
    });
  }
}
