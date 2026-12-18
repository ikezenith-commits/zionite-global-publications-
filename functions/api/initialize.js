if (!paystackSecret) {
  return json({
    message: "Paystack secret not detected.",
    diagnostic: {
      PAYSTACK_SECRET_KEY: Boolean(env.PAYSTACK_SECRET_KEY),
      old_secret: Boolean(env["Paystack Live Secret Key"])
    }
  },503);
}
