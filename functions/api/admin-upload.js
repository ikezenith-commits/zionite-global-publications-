import { json, isAdmin, storageRequest } from "../_utils.js";

const MAX = 25 * 1024 * 1024;

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) {
    return json({ message: "Unauthorized" }, 401);
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    const kind = String(form.get("kind") || "");

    if (!(file instanceof File) || !file.size) {
      return json({ message: "Choose a file first." }, 400);
    }

    if (file.size > MAX) {
      return json({ message: "Maximum upload size is 25 MB per file." }, 413);
    }

    const allowed = {
      cover: ["image/jpeg", "image/png", "image/webp"],
      book: ["application/pdf", "application/epub+zip", "application/octet-stream"],
      video: ["video/mp4", "video/webm"]
    };

    if (!allowed[kind] || !allowed[kind].includes(file.type)) {
      return json({ message: "Unsupported file type." }, 415);
    }

    const ext = (file.name.split(".").pop() || "bin")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    const folder = kind === "cover" ? "covers" : kind === "book" ? "books" : "videos";
    const key = `${folder}/${crypto.randomUUID()}.${ext}`;

    const response = await storageRequest(env, key, {
      method: "POST",
      headers: {
        "Content-Type": file.type,
        "x-upsert": "true"
      },
      body: await file.arrayBuffer()
    });

    if (!response.ok) {
      return json({ message: "Supabase upload failed. Please check storage settings." }, 502);
    }

    return json({
      ok: true,
      key,
      url: `/api/media?key=${encodeURIComponent(key)}`,
      name: file.name,
      size: file.size
    });

  } catch (error) {
    return json({ message: "Upload failed." }, 500);
  }
}
