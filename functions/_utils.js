export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });

export const DEFAULT_BOOKS = [
  {
    id: "bece-hot-prep",
    title: "BECE Hot Prep (English)",
    category: "Exam Preparation",
    price: 100,
    cover: "assets/bece-hot-prep-english.jpg",
    description: "A focused English study guide for JHS and BECE candidates."
  },
  {
    id: "reading-for-beginners",
    title: "Reading for Beginners",
    category: "Early Reading",
    price: 80,
    cover: "assets/reading-for-beginners.jpg",
    description: "A progressive foundation in reading."
  },
  {
    id: "nii-mysterious-forest",
    title: "Nii and the Mysterious Forest",
    category: "Children's Adventure",
    price: 80,
    cover: "assets/nii-mysterious-forest.jpg",
    description: "An exciting first adventure in Nii's Global Adventures."
  },
  {
    id: "spiritual-anatomy",
    title: "Spiritual Anatomy of Man",
    category: "Christian Living",
    price: 100,
    cover: "assets/spiritual-anatomy.jpg",
    description: "Explore the relationship between the human spirit, soul and body."
  },
  {
    id: "kiss-me-tomorrow",
    title: "Kiss Me Tomorrow – True Love Can Wait",
    category: "Young Adult Fiction",
    price: 100,
    cover: "assets/kiss-me-tomorrow.jpg",
    description: "A campus story about love, choices, faith and consequences."
  }
];

export async function catalog(env) {
  if (!env.BOOKS_BUCKET) return DEFAULT_BOOKS;

  try {
    const data = await env.BOOKS_BUCKET.get("data/catalog.json");
    if (data) return await data.json();
  } catch (error) {
    // Use default catalogue if storage is unavailable.
  }

  return DEFAULT_BOOKS;
}

export async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value)
  );

  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export async function verifySig(value, sig, secret) {
  return (await sign(value, secret)) === sig;
}

export async function isAdmin(request, env) {
  const cookie = request.headers.get("Cookie") || "";

  const token = cookie.split(";")
    .map(x => x.trim())
    .find(x => x.startsWith("zionite_admin="))
    ?.slice(14);

  if (!token || !env.ADMIN_SESSION_SECRET) return false;

  const [payload, sig] = token.split(".");

  if (!payload || !sig) return false;

  if (!(await verifySig(payload, sig, env.ADMIN_SESSION_SECRET))) {
    return false;
  }

  try {
    const obj = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
    );

    return obj.exp > Date.now();
  } catch {
    return false;
  }
}

export function cleanProduct(p) {
  return {
    id: p.id,
    title: p.title,
    category: p.category,
    price: p.price,
    cover: p.cover || "",
    description: p.description || "",
    digital_file: p.digital_file || "",
    video_url: p.video_url || ""
  };
}
