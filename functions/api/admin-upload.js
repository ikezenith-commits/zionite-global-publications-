import { json, isAdmin, storageRequest } from “../_utils.js”;

const MAX = 25 * 1024 * 1024;

export async function onRequestPost({ request, env }) {
if (!(await isAdmin(request, env))) {
return json({ message: “Unauthorized” }, 401);
}

try {
const form = await request.formData();
const file = form.get(“file”);
const kind = String(form.get(“kind”) || “”).toLowerCase();

if (!(file instanceof File) || !file.size) {
  return json({ message: "Choose a file first." }, 400);
}
if (file.size > MAX) {
  return json({ message: "Maximum upload size is 25 MB per file." }, 413);
}
const ext = (file.name.split(".").pop() || "")
  .toLowerCase()
  .replace(/[^a-z0-9]/g, "");
const allowedExtensions = {
  cover: ["jpg", "jpeg", "png", "webp"],
  book: ["pdf", "epub"],
  video: ["mp4", "webm"]
};
if (!allowedExtensions[kind]?.includes(ext)) {
  return json({ message: "Unsupported file type." }, 415);
}
const contentTypes = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
  epub: "application/epub+zip",
  mp4: "video/mp4",
  webm: "video/webm"
};
const contentType = contentTypes[ext];
if (kind === "book" && ext === "pdf") {
  const header = new Uint8Array(
    await file.slice(0, 5).arrayBuffer()
  );
  const signature = String.fromCharCode(...header);
  if (signature !== "%PDF-") {
    return json({ message: "This file does not contain a valid PDF signature." }, 415);
  }
}
const folder =
  kind === "cover" ? "covers" :
  kind === "book" ? "books" : "videos";
const key = `${folder}/${crypto.randomUUID()}.${ext}`;
const response = await storageRequest(env, key, {
  method: "POST",
  headers: {
    "Content-Type": contentType,
    "x-upsert": "true"
  },
  body: await file.arrayBuffer()
});
if (!response.ok) {
  return json({
    message: "Supabase upload failed. Please check storage settings."
  }, 502);
}
return json({
  ok: true,
  key,
  url: `/api/media?key=${encodeURIComponent(key)}`,
  name: file.name,
  size: file.size
});

} catch (error) {
return json({ message: “Upload failed.” }, 500);
}
}
