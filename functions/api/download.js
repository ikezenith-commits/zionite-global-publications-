import { json, verifySig, catalog, storageRequest } from "../_utils.js";

export async function onRequestGet({ request, env }) {
  const token = new URL(request.url).searchParams.get("token");

  if (!token || !env.DOWNLOAD_TOKEN_SECRET) {
    return json({ message: "Download link is invalid." }, 400);
  }

  const [payload, sig] = token.split(".");

  if (
    !payload ||
    !sig ||
    !(await verifySig(payload, sig, env.DOWNLOAD_TOKEN_SECRET))
  ) {
    return json({ message: "Download link is invalid." }, 403);
  }

  let t;

  try {
    t = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
    );
  } catch {
    return json({ message: "Invalid download token." }, 403);
  }

  if (t.exp < Date.now()) {
    return json({
      message: "This download link has expired. Contact Zionite Publications."
    }, 410);
  }

  const p = (await catalog(env)).find(x => x.id === t.product_id);

  if (!p?.digital_file || !/^books\/[a-zA-Z0-9._-]+$/.test(p.digital_file)) {
    return json({ message: "The purchased file is unavailable." }, 404);
  }

  try {
    const response = await storageRequest(env, p.digital_file);

    if (!response.ok) {
      return json({ message: "The book file is unavailable." }, 404);
    }

    const headers = new Headers();

    headers.set(
      "Content-Type",
      response.headers.get("Content-Type") || "application/pdf"
    );

    const filename = (p.title || "zionite-book")
      .replace(/[^a-z0-9 _-]/gi, "")
      .trim();

    headers.set(
      "Content-Disposition",
      `attachment; filename="${filename}.pdf"`
    );

    headers.set("Cache-Control", "private, no-store");

    return new Response(response.body, {
      headers
    });

  } catch {
    return json({ message: "Unable to retrieve your book." }, 500);
  }
}
