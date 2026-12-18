import { json, storageRequest } from "../_utils.js";

export async function onRequestGet({ request, env }) {
  const key = new URL(request.url).searchParams.get("key");

  if (
    !key ||
    !/^(covers|videos)\/[a-zA-Z0-9._-]+$/.test(key)
  ) {
    return json({ message: "Not found" }, 404);
  }

  try {
    const response = await storageRequest(env, key);

    if (!response.ok) {
      return json({ message: "Media not found." }, 404);
    }

    const headers = new Headers();

    headers.set(
      "Content-Type",
      response.headers.get("Content-Type") || "application/octet-stream"
    );

    headers.set("Cache-Control", "public, max-age=3600");

    return new Response(response.body, {
      status: 200,
      headers
    });

  } catch {
    return json({ message: "Unable to retrieve media." }, 500);
  }
}
