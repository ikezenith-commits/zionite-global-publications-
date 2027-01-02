
import { catalog, cleanProduct } from "../_utils.js";

const SITE = "https://zionitegh.pages.dev";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function coverUrl(cover) {
  if (!cover) return `${SITE}/assets/book-placeholder.svg`;

  if (/^https?:\/\//i.test(cover)) return cover;

  if (cover.startsWith("covers/")) {
    return `${SITE}/api/media?key=${encodeURIComponent(cover)}`;
  }

  return `${SITE}/${cover.replace(/^\/+/, "")}`;
}

export async function onRequestGet({ env, params }) {
  const books = (await catalog(env)).map(cleanProduct);
  const book = books.find(item => item.id === params.slug);

  if (!book) {
    return new Response("Book not found.", { status: 404 });
  }

  const title = escapeHtml(book.title);
  const description = escapeHtml(book.description);
  const image = escapeHtml(coverUrl(book.cover));
  const url = `${SITE}/book/${encodeURIComponent(book.id)}`;
  const price = Number(book.price).toFixed(2);

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">

<title>${title} | Zionite Publications</title>

<meta name="description" content="${description}">

<link rel="canonical" href="${url}">

<meta property="og:type" content="product">
<meta property="og:site_name" content="Zionite Publications">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${image}">
<meta property="og:url" content="${url}">

<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">

<link rel="stylesheet" href="/styles.css">

<style>
body{background:#0d0d0e;color:#f6f2e9}
.sales-page{max-width:1050px;margin:65px auto;padding:35px 6vw}
.sales-card{display:grid;grid-template-columns: minmax(220px, .8fr) 1.2fr;gap:65px;align-items:center;background:#171717;border:1px solid #ffffff18;padding:45px}
.sales-cover{width:100%;max-width:340px;display:block;margin:auto;box-shadow:0 20px 50px #0009}
.sales-info h1{font:700 clamp(32px,5vw,48px)/1.15 "Playfair Display",serif}
.sales-info p{color:#bdb8ad;line-height:1.9;font-size:15px}
.sales-category{color:#d2b36d;font-size:11px;letter-spacing:.2em}
.sales-price{font-size:27px;color:#e3c77f;font-weight:700;margin:25px 0}
.sales-button{display:inline-block;background:#d0ad63;color:#17130b;border:0;padding:17px 30px;font-weight:700;cursor:pointer;font-size:13px}
.sales-button:disabled{opacity:.6}
.sales-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:22px}
.share-button{padding:13px 19px;border:1px solid #c9a65c;color:#e3c77f;background:transparent;cursor:pointer}
.back-link{display:inline-block;margin-bottom:25px;color:#d6bd82;font-size:13px}
.sales-footer{text-align:center;color:#aaa398;font-size:12px;margin-top:35px}
@media(max-width:650px){
.sales-page{padding:20px 5vw;margin:25px auto}
.sales-card{grid-template-columns:1fr;gap:25px;padding:25px}
.sales-cover{max-width:240px}
.sales-info{text-align:center}
.sales-actions{justify-content:center}
}
</style>
</head>

<body>

<header class="header">
<a class="brand" href="/">
<span class="brand-mark">Z</span>
<span><b>ZIONITE</b><small>PUBLICATIONS</small></span>
</a>
<a class="header-cta" href="/#books">Explore all books ↗</a>
</header>

<main class="sales-page">

<a class="back-link" href="/#books">← Back to the Zionite bookshelf</a>

<article class="sales-card">

<div>
<img class="sales-cover" src="${image}" alt="${title}">
</div>

<div class="sales-info">

<div class="sales-category">${escapeHtml(book.category || "ZIONITE PUBLICATIONS")}</div>

<h1>${title}</h1>

<p>${description}</p>

<div class="sales-price">GH₵ ${price}</div>

<button class="sales-button" id="buyButton">
BUY NOW →
</button>

<div class="sales-actions">
<button class="share-button" id="shareButton">Share this book</button>
<a class="share-button" href="https://wa.me/?text=${encodeURIComponent(book.title + " — " + url)}" target="_blank" rel="noopener">Share on WhatsApp</a>
</div>

</div>
</article>

<div class="sales-footer">
ZIONITE PUBLICATIONS · Books Without Borders
</div>

</main>

<script>
const productId = ${JSON.stringify(book.id)};

document.getElementById("buyButton").addEventListener("click", async function() {
  const button = this;

  const email = prompt("Enter your email address for your order:");

  if (!email || !/^\\S+@\\S+\\.\\S+$/.test(email)) {
    alert("Please enter a valid email address.");
    return;
  }

  button.disabled = true;
  button.textContent = "PLEASE WAIT...";

  try {
    const response = await fetch("/api/initialize", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({
        email: email,
        product_id: productId
      })
    });

    const data = await response.json();

    if (!response.ok || !data.authorization_url) {
      throw new Error(data.message || "Checkout could not be started.");
    }

    window.location.href = data.authorization_url;

  } catch(error) {
    alert(error.message);
    button.disabled = false;
    button.textContent = "BUY NOW →";
  }
});

document.getElementById("shareButton").addEventListener("click", async function() {
  const shareData = {
    title: document.title,
    text: document.querySelector('meta[name="description"]').content,
    url: window.location.href
  };

  try {
    if (navigator.share) {
      await navigator.share(shareData);
    } else {
      await navigator.clipboard.writeText(window.location.href);
      alert("Book link copied. You can now share it.");
    }
  } catch(error) {
    if (error.name !== "AbortError") {
      alert("Unable to share. Please copy the page address.");
    }
  }
});
</script>

</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html;charset=UTF-8",
      "Cache-Control": "public, max-age=60"
    }
  });
}
