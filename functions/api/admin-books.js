import {
  json,
  isAdmin,
  catalog,
  cleanProduct,
  storageRequest
} from "../_utils.js";

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) {
    return json({ message: "Unauthorized" }, 401);
  }

  return json((await catalog(env)).map(cleanProduct));
}

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) {
    return json({ message: "Unauthorized" }, 401);
  }

  try {
    const p = await request.json();

    if (!p.id || !p.title || !p.category || !Number.isFinite(Number(p.price))) {
      return json({ message: "Please complete the required book details." }, 400);
    }

    const books = await catalog(env);

    const product = cleanProduct({
      ...p,
      price: Number(p.price)
    });

    const index = books.findIndex(b => b.id === product.id);

    if (index >= 0) {
      books[index] = product;
    } else {
      books.push(product);
    }

    const response = await storageRequest(env, "data/catalog.json", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-upsert": "true"
      },
      body: JSON.stringify(books)
    });

    if (!response.ok) {
      return json({ message: "Unable to save the book catalogue." }, 502);
    }

    return json({ ok: true, book: product });

  } catch {
    return json({ message: "Unable to save publication." }, 500);
  }
}

export async function onRequestDelete({ request, env }) {
  if (!(await isAdmin(request, env))) {
    return json({ message: "Unauthorized" }, 401);
  }

  try {
    const id = new URL(request.url).searchParams.get("id");

    if (!id) {
      return json({ message: "Book ID is required." }, 400);
    }

    const books = await catalog(env);
    const updated = books.filter(b => b.id !== id);

    if (updated.length === books.length) {
      return json({ message: "Book not found." }, 404);
    }

    const response = await storageRequest(env, "data/catalog.json", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-upsert": "true"
      },
      body: JSON.stringify(updated)
    });

    if (!response.ok) {
      return json({ message: "Unable to update catalogue." }, 502);
    }

    return json({ ok: true });

  } catch {
    return json({ message: "Unable to remove publication." }, 500);
  }
}
