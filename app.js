“use strict”;

// Currency formatting
const money = n => “GH₵” + Number(n).toFixed(2);

// Escape HTML safely
function escapeHtml(value) {
return String(value ?? “”).replace(/[&<>”’]/g, c => ({
“&”: “&”,
“<”: “<”,
“>”: “>”,
‘”’: “"”,
“’”: “'”
}[c]));
}

// Resolve cover image paths
function getCoverUrl(cover) {
if (!cover) return “assets/book-placeholder.svg”;

if (/^https?:///i.test(cover) || cover.startsWith(”/”)) {
return cover;
}

if (cover.startsWith(“covers/”)) {
return “/api/media?key=” + encodeURIComponent(cover);
}

return cover;
}

// Generate individual promotional link

// Notification
function toast(message) {
const element = document.getElementById(“toast”);

if (!element) return;

element.textContent = message;
element.style.display = “block”;

setTimeout(() => {
element.style.display = “none”;
}, 5000);
}

// Generate book promotional link
function getBookLink(book) {
return window.location.origin +
“/?book=” + encodeURIComponent(book.id) + “#books”;
}
