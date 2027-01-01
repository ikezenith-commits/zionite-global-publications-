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

// Generate individual promotional link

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
function getBookLink(book) {
  return window.location.origin +
    "/?book=" + encodeURIComponent(book.id) + "#books";
}

// Add book-detail styling
function addPromotionStyles() {
  if (document.getElementById("promotion-styles")) return;

  const style = document.createElement("style");
  style.id = "promotion-styles";

  style.textContent = `
    .book-actions {
      display:flex;
      gap:7px;
      margin-top:12px;
    }

    .view-book-btn,
    .share-book-btn {
      flex:1;
      padding:10px 5px;
      border:1px solid #c9a65c;
      font-size:10px;
      font-weight:700;
      cursor:pointer;
    }

    .view-book-btn {
      background:transparent;
      color:#d6b66d;
    }

    .share-book-btn {
      background:#d0ad63;
      color:#16120b;
    }

    .book-modal {
      position:fixed;
      inset:0;
      z-index:1000;
      background:#000e;
      display:none;
      align-items:center;
      justify-content:center;
      padding:20px;
    }

    .book-modal.open {
      display:flex;
    }

    .book-modal-content {
      position:relative;
      background:#171717;
      border:1px solid #c9a65c;
      max-width:650px;
      width:100%;
      padding:30px;
      display:grid;
      grid-template-columns:180px 1fr;
      gap:25px;
      max-height:90vh;
      overflow:auto;
    }

    .book-modal-content img {
      width:100%;
    }

    .book-modal-content h2 {
      font-family:Georgia,serif;
      color:#d6b66d;
    }

    .book-modal-content p {
      color:#bbb;
      line-height:1.7;
      font-size:13px;
    }

    .book-modal-close {
      position:absolute;
      right:12px;
      top:8px;
      background:none;
      color:#d6b66d;
      border:0;
      font-size:25px;
      cursor:pointer;
    }

    .modal-buy-btn {
      background:#d0ad63;
      color:#16120b;
      border:0;
      padding:13px 18px;
      font-weight:700;
      cursor:pointer;
    }

    @media(max-width:500px) {
      .book-modal-content {
        grid-template-columns:1fr;
        max-width:350px;
      }

      .book-modal-content img {
        width:150px;
        margin:auto;
      }
    }
  `;

  document.head.appendChild(style);
}

// Create book-detail modal
function createBookModal() {
  if (document.getElementById("book-modal")) return;

  document.body.insertAdjacentHTML("beforeend", `
    <div class="book-modal" id="book-modal">
      <div class="book-modal-content">
        <button class="book-modal-close" id="close-book-modal">×</button>
        <img id="modal-book-cover" src="" alt="Book cover">

        <div>
          <div class="eyebrow">ZIONITE PUBLICATIONS</div>
          <h2 id="modal-book-title"></h2>
          <p id="modal-book-description"></p>
          <h3 id="modal-book-price"></h3>

          <button class="modal-buy-btn" id="modal-buy-btn">
            BUY EBOOK →
          </button>
        </div>
      </div>
    </div>
  `);

  const modal = document.getElementById("book-modal");

  document.getElementById("close-book-modal")
    .addEventListener("click", closeBookModal);

  modal.addEventListener("click", event => {
    if (event.target === modal) closeBookModal();
  });
}

let currentBooks = [];
let selectedBook = null;

// Open selected book
function openBook(book) {
  if (!book) return;

  selectedBook = book;

  const modal = document.getElementById("book-modal");

  document.getElementById("modal-book-cover").src =
    getCoverUrl(book.cover);

  document.getElementById("modal-book-title").textContent =
    book.title;

  document.getElementById("modal-book-description").textContent =
    book.description || "Discover this publication from Zionite.";

  document.getElementById("modal-book-price").textContent =
    money(book.price);

  const buyButton = document.getElementById("modal-buy-btn");

  buyButton.onclick = () => {
    closeBookModal();
    checkout(buyButton, book.id);
  };

  modal.classList.add("open");

  history.replaceState(
    null,
    "",
    "/?book=" + encodeURIComponent(book.id) + "#books"
  );
}

// Close book detail
function closeBookModal() {
  document.getElementById("book-modal").classList.remove("open");

  history.replaceState(null, "", "/#books");
}

// Share individual book
async function shareBook(book) {
  const link = getBookLink(book);

  const shareData = {
    title: book.title + " | Zionite Publications",
    text: book.title + "\n" +
      (book.description || "Discover this book from Zionite Publications."),
    url: link
  };

  try {
    if (navigator.share) {
      await navigator.share(shareData);
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(link);
      toast("Book promotional link copied!");
    } else {
      window.prompt("Copy this promotional link:", link);
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      toast("Unable to share. Please try again.");
    }
  }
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

    currentBooks = books;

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
          <span class="price">${money(book.price)}</span>

          <button
            class="buy-btn"
            data-id="${escapeHtml(book.id)}"
            type="button"
          >
            BUY EBOOK →
          </button>
        </div>

        <div class="book-actions">

          <button
            class="view-book-btn"
            data-view="${escapeHtml(book.id)}"
            type="button"
          >
            VIEW BOOK
          </button>

          <button
            class="share-book-btn"
            data-share="${escapeHtml(book.id)}"
            type="button"
          >
            SHARE BOOK ↗
          </button>

        </div>

      </article>
    `).join("");

    grid.querySelectorAll(".buy-btn").forEach(button => {
      button.addEventListener("click", () => {
        checkout(button, button.dataset.id);
      });
    });

    grid.querySelectorAll(".view-book-btn").forEach(button => {
      button.addEventListener("click", () => {
        const book = currentBooks.find(
          item => item.id === button.dataset.view
        );

        openBook(book);
      });
    });

    grid.querySelectorAll(".share-book-btn").forEach(button => {
      button.addEventListener("click", () => {
        const book = currentBooks.find(
          item => item.id === button.dataset.share
        );

        shareBook(book);
      });
    });

    // Open a book when its promotional link is visited
    const requestedBook = new URLSearchParams(
      window.location.search
    ).get("book");

    if (requestedBook) {
      const book = currentBooks.find(
        item => item.id === requestedBook
      );

      if (book) openBook(book);
    }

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
    toast("Please enter a
