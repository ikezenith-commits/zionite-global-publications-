export async function onRequestPost({ request, env }) {
  try {
    const secret = env.PAYSTACK_SECRET_KEY;

    if (!secret) {
      return Response.json(
        { message: "Paystack secret is not configured." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const email = body.email;
    const productId = body.product_id;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const products = {
      "bece-hot-prep": {
        title: "BECE Hot Prep (English)",
        price: 100
      },
      "reading-for-beginners": {
        title: "Reading for Beginners",
        price: 80
      },
      "nii-mysterious-forest": {
        title: "Nii and the Mysterious Forest",
        price: 80
      },
      "spiritual-anatomy": {
        title: "Spiritual Anatomy of Man",
        price: 100
      },
      "kiss-me-tomorrow": {
        title: "Kiss Me Tomorrow",
        price: 100
      }
    };

    const product = products[productId];

    if (!product) {
      return Response.json(
        { message: "This book could not be found." },
        { status: 404 }
      );
    }

    const origin = new URL(request.url).origin;

    const paymentResponse = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secret}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: email,
          amount: product.price * 100,
          currency: "GHS",
          channels: ["card", "mobile_money"],
          callback_url: `${origin}/payment-success.html`,
          metadata: {
            product_id: productId,
            product_name: product.title
          }
        })
      }
    );

    const result = await paymentResponse.json();

    if (!paymentResponse.ok || !result.status) {
      return Response.json(
        {
          message: result.message || "Payment initialization failed."
        },
        { status: 502 }
      );
    }

    return Response.json({
      status: true,
      message: "Payment initialized successfully.",
      data: result.data
    });

  } catch (error) {
    return Response.json(
      {
        message: "Unable to initialize payment.",
        error: error.message
      },
      { status: 500 }
    );
  }
}
