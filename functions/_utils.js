"use strict";

// JSON response
export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...headers
    }
  });
}

// Find environment bindings even when names contain spaces
function findBinding(env, target) {
  const entries = Object.entries(env || {});

  const found = entries.find(([name, value]) => {
    const normalized = name
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

    return normalized === target &&
      typeof value === "string" &&
      value.trim().length > 0;
  });

  return found ? found[1].trim() : "";
}

// Administrator secrets
export function adminSecrets(env) {
  return {
    password: findBinding(env, "ADMINPASSWORD"),
    session: findBinding(env, "ADMINSESSIONSECRET")
  };
}

// Default Zionite Publications catalogue
export const DEFAULT_BOOKS = [
  {
    id: "bece-hot-prep",
    title: "BECE Hot Prep (English)",
    category: "Education",
    price: 100,
    cover: "assets/bece-hot-prep-english.jpg",
    description: "A practical English examination preparation book."
  },
  {
    id: "reading-for-beginners",
    title: "Reading for Beginners",
    category: "Education",
    price: 80,
    cover: "assets/reading-for-beginners.jpg",
    description: "A foundation book for beginner readers."
  },
  {
    id: "nii-mysterious-forest",
    title: "Nii and the Mysterious Forest",
    category: "Children",
    price: 80,
    cover: "assets/nii-mysterious-forest.jpg",
    description: "An exciting children's adventure."
  },
  {
    id: "spiritual-anatomy",
    title: "Spiritual Anatomy of Man",
    category: "Christian",
    price: 100,
    cover: "assets/spiritual-anatomy.jpg",
    description: "An exploration of the human spirit, soul and body."
  },
  {
    id: "kiss-me-tomorrow",
    title: "Kiss Me Tomorrow - True Love Can Wait",
    category: "Fiction",
    price: 100,
    cover: "assets/kiss-me-tomorrow.jpg",
    description: "A faith-based campus relationship novel."
  }
];

// Supabase configuration
function storageConfig(env) {
  const url = findBinding(env, "SUPABASEURL");
  const key = findBinding(env, "SUPABASESERVICEROLEKEY");
  const bucket =
    findBinding(env, "SUPABASEBUCKET") || "zionite-books";

  if (!url || !key) {
    throw new Error(
      `Supabase configuration missing: URL=${!!url}, SERVICE_ROLE_KEY=${!!key}`
    );
  }

  return {
    url: url.replace(/\/+$/, ""),
    key,
    bucket
  };
}

// Supabase Storage request
export async function storageRequest(env, path, options = {}) {
  const config = storageConfig(env);

  const encodedPath = path
    .split("/")
    .map(segment => encodeURIComponent(segment))
    .join("/");

  const url =
    `${config.url}/storage/v1/object/` +
    `${encodeURIComponent(config.bucket)}/${encodedPath}`;

  return fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      apikey: config.key,
      Authorization: `Bearer ${config.key}`
    }
  });
}

// Retrieve book catalogue
export async function catalog(env) {
  try {
    const response = await storageRequest(
      env,
      "data/catalog.json"
    );

    if (!response.ok) {
      return DEFAULT_BOOKS.map(book => ({ ...book }));
    }

    const data = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      return DEFAULT_BOOKS.map(book => ({ ...book }));
    }

    return data;
  } catch {
    return DEFAULT_BOOKS.map(book => ({ ...book }));
  }
}

// Generate secure administrator signatures
export async function sign(value, secret) {
  const encoder = new TextEncoder();

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    {
      name: "HMAC",
      hash: "SHA-256"
    },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(value)
  );

  return btoa(
    String.fromCharCode(...new Uint8Array(signature))
  )
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

// Verify administrator signature
export async function verifySig(value, signature, secret) {
  if (!value || !signature || !secret) {
    return false;
  }

  const expected = await sign(value, secret);

  return expected === signature;
}

// Verify administrator session
export async function isAdmin(request, env) {
  const { session } = adminSecrets(env);

  if (!session) {
    return false;
  }

  const cookie = request.headers.get("Cookie") || "";

  const match = cookie.match(
    /(?:^|;\s*)zionite_admin=([^;]+)/
  );

  if (!match) {
    return false;
  }

  const parts = match[1].split(".");

  if (parts.length !== 2) {
    return false;
  }

  const [payload, signature] = parts;

  if (!(await verifySig(payload, signature, session))) {
    return false;
  }

  try {
    const decoded = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
    );

    return decoded.exp > Date.now();
  } catch {
    return false;
  }
}

// Standardise book information
export function cleanProduct(product) {
  return {
    id: product.id,
    title: product.title,
    category: product.category,
    price: product.price,
    cover: product.cover,
    description: product.description,
    digital_file: product.digital_file || "",
    video_url: product.video_url || ""
  };
}
