<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Bookstore Manager | Zionite Publications</title>
<style>
:root {
  --gold: #d6ad55;
  --bg: #111;
  --panel: #1c1c1c;
  --line: #393329;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 20px;
  background: var(--bg);
  color: #f5f0e5;
  font: 15px Arial, sans-serif;
}
main {
  max-width: 850px;
  margin: auto;
  display: none;
}
h1, h2 { color: var(--gold); }
.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}
.panel {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 20px;
  margin-bottom: 20px;
}
label {
  display: block;
  margin: 14px 0 6px;
  color: var(--gold);
}
input, textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #101010;
  color: white;
}
textarea { min-height: 80px; }
button {
  padding: 11px 17px;
  margin: 10px 5px 0 0;
  border: 0;
  border-radius: 5px;
  background: var(--gold);
  color: #111;
  font-weight: bold;
  cursor: pointer;
}
button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.status {
  margin-top: 12px;
  color: var(--gold);
  overflow-wrap: anywhere;
}
.small {
  color: #aaa;
  font-size: 13px;
}
.book {
  border: 1px solid var(--line);
  padding: 14px;
  margin: 12px 0;
  border-radius: 7px;
}
.book img {
  width: 75px;
  height: 100px;
  object-fit: cover;
  float: left;
  margin-right: 15px;
}
.book::after {
  content: "";
  display: block;
  clear: both;
}
.danger {
  background: #8b2929;
  color: white;
}
</style>
</head>
<body>
<main id="manager">
<div class="topbar">
  <div>
    <h1>Zionite Publications</h1>
    <p class="small">Bookstore Manager</p>
  </div>
  <button type="button" id="logoutButton" class="danger">
    Log out
  </button>
</div>
<section class="panel">
<h2 id="heading">Add a Book</h2>
<form id="bookForm">
<input type="hidden" id="bookId">

Book Title
Category
Price (GH₵)
Description

<textarea id="description"></textarea>

Book Cover
Manuscript (PDF or EPUB)
<p class="small">
Upload a cover and manuscript independently. Uploading a manuscript does not replace the existing cover. Leaving a file field empty preserves its existing file when editing.
</p>

Video URL (optional)
Save Book
Clear

<div class="status" id="formStatus"></div>
</form>
</section>
<section class="panel">
<h2>Existing Books</h2>

Refresh Books

<div class="status" id="listStatus"></div>
<div id="bookList"></div>
</section>
</main>
<script>
(() => {
"use strict";
const $ = id => document.getElementById(id);
const BOOKS_API = "/api/admin-books";
const UPLOAD_API = "/api/admin-upload";
const LOGIN_API = "/api/admin-login";
let books = [];
async function verifyAdministrator() {
  try {
    const response = await fetch(LOGIN_API, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store"
    });
    if (!response.ok) {
      window.location.replace("/admin.html");
      return;
    }
    const data = await response.json();
    if (!data.success) {
      window.location.replace("/admin.html");
      return;
    }
    $("manager").style.display = "block";
    await loadBooks();
  } catch {
    window.location.replace("/admin.html");
  }
}
async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...options
  });
  let data = {};
  try {
    data = await response.json();
  } catch {}
  if (response.status === 401) {
    window.location.replace("/admin.html");
    throw new Error("Administrator login required.");
  }
  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }
  return data;
}
async function upload(file, kind) {
  if (!file) return "";
  const form = new FormData();
  form.append("file", file);
  form.append("kind", kind);
  const result = await api(UPLOAD_API, {
    method: "POST",
    body: form
  });
  if (!result.ok || !result.path) {
    throw new Error(result.message || "Upload failed.");
  }
  return result.path;
}
function clearForm() {
  $("bookForm").reset();
  $("bookId").value = "";
  $("heading").textContent = "Add a Book";
  $("saveButton").textContent = "Save Book";
  $("formStatus").textContent = "";
}
async function loadBooks() {
  $("listStatus").textContent = "Loading books...";
  try {
    const result = await api(BOOKS_API);
    if (!Array.isArray(result)) {
      throw new Error("Unable to retrieve books.");
    }
    books = result;
    displayBooks();
    $("listStatus").textContent =
      books.length + " book(s) loaded.";
  } catch (error) {
    $("listStatus").textContent = error.message;
  }
}
function displayBooks() {
  const list = $("bookList");
  list.innerHTML = "";
  books.forEach(book => {
    const item = document.createElement("div");
    item.className = "book";
    const cover = document.createElement("img");
    cover.src = book.cover || "/assets/book-placeholder.svg";
    cover.alt = book.title || "Book cover";
    const title = document.createElement("h3");
    title.textContent = book.title || "Untitled";
    const price = document.createElement("p");
    price.textContent =
      "GH₵" + Number(book.price || 0).toFixed(2);
    const manuscript = document.createElement("p");
    manuscript.textContent = book.digital_file
      ? "Manuscript uploaded"
      : "Manuscript not uploaded";
    const edit = document.createElement("button");
    edit.textContent = "Edit";
    edit.onclick = () => editBook(book);
    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.className = "danger";
    remove.onclick = () => deleteBook(book.id);
    item.append(cover, title, price, manuscript, edit, remove);
    list.appendChild(item);
  });
}
function editBook(book) {
  $("bookId").value = book.id || "";
  $("title").value = book.title || "";
  $("category").value = book.category || "";
  $("price").value = book.price ?? "";
  $("description").value = book.description || "";
  $("videoUrl").value = book.video_url || "";
  $("heading").textContent = "Edit Book";
  $("saveButton").textContent = "Update Book";
  window.scrollTo({ top: 0, behavior: "smooth" });
}
async function deleteBook(id) {
  if (!confirm("Delete this book?")) return;
  try {
    await api(
      BOOKS_API + "?id=" + encodeURIComponent(id),
      { method: "DELETE" }
    );
    $("listStatus").textContent = "Book deleted.";
    await loadBooks();
  } catch (error) {
    $("listStatus").textContent = error.message;
  }
}
$("bookForm").addEventListener("submit", async event => {
  event.preventDefault();
  const button = $("saveButton");
  button.disabled = true;
  $("formStatus").textContent = "Saving...";
  try {
    const existing = books.find(
      book => book.id === $("bookId").value
    );
    let cover = existing?.cover || "";
    let digital_file = existing?.digital_file || "";
    const selectedCover = $("coverFile").files[0];
    const selectedBook = $("bookFile").files[0];
    if (selectedCover) {
      $("formStatus").textContent = "Uploading cover...";
      cover = await upload(selectedCover, "cover");
    }
    if (selectedBook) {
      $("formStatus").textContent = "Uploading manuscript...";
      digital_file = await upload(selectedBook, "book");
    }
    $("formStatus").textContent = "Saving book details...";
    const book = {
      id: $("bookId").value || undefined,
      title: $("title").value.trim(),
      category: $("category").value.trim(),
      price: Number($("price").value),
      description: $("description").value.trim(),
      cover,
      digital_file,
      video_url: $("videoUrl").value.trim()
    };
    const result = await api(BOOKS_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(book)
    });
    if (!result.ok) {
      throw new Error(result.message || "Could not save book.");
    }
    $("formStatus").textContent = "Book saved successfully.";
    clearForm();
    await loadBooks();
  } catch (error) {
    $("formStatus").textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
$("clearButton").addEventListener("click", clearForm);
$("refreshButton").addEventListener("click", loadBooks);
$("logoutButton").addEventListener("click", async () => {
  const button = $("logoutButton");
  button.disabled = true;
  try {
    await fetch(LOGIN_API, {
      method: "DELETE",
      credentials: "same-origin",
      cache: "no-store"
    });
  } finally {
    window.location.replace("/admin.html");
  }
});
verifyAdministrator();
})();
</script>
</body>
</html>
