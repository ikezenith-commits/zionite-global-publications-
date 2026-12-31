import { json, isAdmin, storageRequest } from "../_utils.js";
const MAX = 25 * 1024 * 1024;
export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) {
    return json({ message: "Unauthorized" }, 401);
  }
  try {
    const form = await request.formData();
    const file = form.get("file");
    const kind = String(form.get("kind") || "book");
    if (!file || typeof file === "string") {
      return json({ message: "Please select a file." }, 400);
    }
    if (file.size > MAX) {
      return json({ message: "File exceeds the 25 MB limit." }, 413);
    }
    const extension = file.name.split(".").pop().toLowerCase();
    const allowed = kind === "cover"
      ? ["jpg", "jpeg", "png", "webp"]
      : ["pdf", "epub", "mp4", "webm"];
    if (!allowed.includes(extension)) {
      return json({ message: "This file type is not supported." }, 400);
    }
    const folder = kind === "cover" ? "covers" : "books";
    const safeName = `${crypto.randomUUID()}.${extension}`;
    const path = `${folder}/${safeName}`;
    const response = await storageRequest(env, path, {
      method: "POST",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "x-upsert": "true"
      },
      body: file
    });
    if (!response.ok) {
      const detail = await response.text();
      return json({
  ok: false,
  message: "Upload failed.",
  detail: detail.slice(0, 500),
  status: response.status,
  path
}, 502);
      
        
    }
    return json({ ok: true, path });
  } catch (error) {
    return json({
      message: "Unable to upload file.",
      detail: error.message
    }, 500);
  }
}
