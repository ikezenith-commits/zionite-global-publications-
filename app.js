"use strict";

// Currency formatting
const money = n => "GH₵" + Number(n).toFixed(2);

// Escape HTML safely
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

// Resolve cover image paths
function getCoverUrl(cover) {
  if (!cover) return "assets/book-placeholder.svg";

  if (/^https?:\/\//i.test(cover) || cover.startsWith("/")) {
    return cover;
  }

  if (cover.startsWith("covers/")) {
    return "/api/media?key=" + encodeURIComponent(cover);
  }

  return cover;
}

// Notification
function toast(message) {
  const element = document.getElementById("toast");

  if (!element) return;

  element.textContent = message;
  element.style.display = "block";

  setTimeout(() => {
    element.style.display = "none";
  }, 5000);
}

// Load bookstore catalogue
async function loadBooks() {
  const grid = document.getElementById("book-grid");

  if (!grid) return;

  grid.innerHTML = "<p>Loading our bookshelf...</p>";

  try {
    const response = await fetch("/api/books", {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Unable to retrieve the bookstore catalogue.");
    }

    const books = await response.json();

    if (!Array.isArray(books) || books.length === 0) {
      throw new Error("Our bookshelf is temporarily unavailable.");
    }

    grid.innerHTML = books.map(book => `
      <article class="book-card">

        <img
          class="book-cover"
          src="${escapeHtml(getCoverUrl(book.cover))}"
          alt="${escapeHtml(book.title)} cover"
          loading="lazy"
          onerror="this.onerror=null;this.src='assets/book-placeholder.svg';"
        >

        <div class="book-category">
          ${escapeHtml(book.category || "Zionite Books")}
        </div>

        <h3>${escapeHtml(book.title)}</h3>

        <p>
          ${escapeHtml(book.description || "Discover this publication from Zionite.")}
        </p>

        <div class="book-bottom">

          <span class="price">
            ${money(book.price)}
          </span>

          <button
            class="buy-btn"
            data-id="${escapeHtml(book.id)}"
            type="button"
          >
            BUY EBOOK →
          </button>

        </div>

      </article>
    `).join("");

    grid.querySelectorAll(".buy-btn").forEach(button => {
      button.addEventListener("click", () => {
        checkout(button, button.dataset.id);
      });
    });

  } catch (error) {

    console.error("Bookstore error:", error);

    grid.innerHTML = `
      <p>
        Our bookshelf is temporarily unavailable.
        Please try again shortly.
      </p>
    `;
  }
}

// Paystack checkout — preserved
async function checkout(button, id) {

  const email = prompt(
    "Enter your email address for your order:"
  );

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    toast("Please enter a valid email address.");
    return;
  }

  button.disabled = true;
  button.textContent = "PLEASE WAIT…";

  try {

    const response = await fetch("/api/initialize", {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        email,
        product_id: id
      })
    });

    const data = await response.json();

    if (!response.ok || !data.authorization_url) {
      throw new Error(
        data.message || "Checkout could not be started."
      );
    }

    window.location.href = data.authorization_url;

  } catch (error) {

    toast(
      error.message +
      " Please contact Zionite Publications."
    );

    button.disabled = false;
    button.textContent = "BUY EBOOK →";
  }
}

// Mobile navigation
function setupNavigation() {

  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.getElementById("nav");

  if (!menuButton || !navigation) return;

  menuButton.addEventListener("click", () => {
    navigation.classList.toggle("open");
  });
}

// Start website
document.addEventListener("DOMContentLoaded", () => {

  setupNavigation();

  loadBooks();

});
