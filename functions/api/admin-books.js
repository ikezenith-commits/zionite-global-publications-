"use strict";

import {
  json,
  isAdmin,
  catalog,
  cleanProduct,
  storageRequest
} from "../_utils.js";

// Catalogue storage location
const CATALOG_PATH = "data/catalog.json";

// Create a safe book ID from its title
function createBookId(title) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Save the complete catalogue to Supabase
async function saveCatalog(env, books) {
  const response = await storageRequest(
    env,
    CATALOG_PATH,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-upsert": "true"
      },
      body: JSON.stringify(books)
    }
  );

  if (!response.ok) {
    const detail = await response.text();

    throw new Error(
      "Catalogue storage failed: " + detail.slice(0, 400)
    );
  }
}

// GET: Retrieve all books
export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) {
    return json({
      ok: false,
      message: "Unauthorized"
    }, 401);
  }

  try {
    const books = await catalog(env);

    return json(
      books.map(book => cleanProduct(book))
    );

  } catch (error) {
    return json({
      ok: false,
      message: "Unable to retrieve books.",
      detail: error.message
    }, 500);
  }
}

// POST: Add a new book or update an existing book
export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env))) {
    return json({
      ok: false,
      message: "Unauthorized"
    }, 401);
  }

  try {
    const data = await request.json();

    const title = String(data.title || "").trim();
    const category = String(data.category || "").trim();
    const description = String(data.description || "").trim();

    const price = Number(data.price);

    if (!title) {
      return json({
        ok: false,
        message: "Book title is required."
      }, 400);
    }

    if (!category) {
      return json({
        ok: false,
        message: "Book category is required."
      }, 400);
    }

    if (!Number.isFinite(price) || price < 0) {
      return json({
        ok: false,
        message: "Please enter a valid book price."
      }, 400);
    }

    const books = await catalog(env);

    const requestedId = String(data.id || "").trim();

    const existingIndex = requestedId
      ? books.findIndex(book => book.id === requestedId)
      : -1;

    const existing = existingIndex >= 0
      ? books[existingIndex]
      : null;

    let id = existing
      ? existing.id
      : createBookId(title);

    if (!id) {
      id = crypto.randomUUID();
    }

    // Prevent duplicate IDs for new books
    if (!existing && books.some(book => book.id === id)) {
      id = id + "-" + crypto.randomUUID().slice(0, 8);
    }

    const book = cleanProduct({
      id,
      title,
      category,
      price,
      description,

      // Preserve existing files if no new file was uploaded
      cover: String(data.cover || "").trim() ||
        existing?.cover || "",

      digital_file: String(data.digital_file || "").trim() ||
        existing?.digital_file || "",

      video_url: String(data.video_url || "").trim() ||
        existing?.video_url || ""
    });

    if (existingIndex >= 0) {
      books[existingIndex] = book;
    } else {
      books.push(book);
    }

    await saveCatalog(env, books);

    return json({
      ok: true,
      message: existing
        ? "Book updated successfully."
        : "Book added successfully.",
      book
    });

  } catch (error) {
    return json({
      ok: false,
      message: "Unable to save the book.",
      detail: error.message
    }, 500);
  }
}

// DELETE: Remove a book from the catalogue
export async function onRequestDelete({ request, env }) {
  if (!(await isAdmin(request, env))) {
    return json({
      ok: false,
      message: "Unauthorized"
    }, 401);
  }

  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (!id) {
      return json({
        ok: false,
        message: "Book ID is required."
      }, 400);
    }

    const books = await catalog(env);

    const updatedBooks = books.filter(
      book => book.id !== id
    );

    if (updatedBooks.length === books.length) {
      return json({
        ok: false,
        message: "Book not found."
      }, 404);
    }

    await saveCatalog(env, updatedBooks);

    return json({
      ok: true,
      message: "Book deleted successfully."
    });

  } catch (error) {
    return json({
      ok: false,
      message: "Unable to delete the book.",
      detail: error.message
    }, 500);
  }
}
