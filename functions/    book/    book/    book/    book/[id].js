import { catalog } from "../_utils.js";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

export async function onRequestGet({ request, env, params }) {
  const id = String(params.id || "");
  const books = await catalog(env);
  const book = books.find(item => String(item.id) === id);

  if (!book) {
    return new Response("Book not found.", {
      status: 404,
      headers: { "Cache-Control": "no-store" }
    });
  }

  const origin = new URL(request.url).origin;
  let cover = book.cover || "assets/book-placeholder.svg";

  if (cover.startsWith("covers/")) {
    cover = "/api/media?key=" + encodeURIComponent(cover);
  }

  const image = /^https?:\/\//i.test(cover)
    ? cover
    : origin + "/" + cover.replace(/^\/+/, "");

  const title = escapeHtml(book.title || "Zionite Publications");
  const description = escapeHtml(
    book.description || "Discover this book from Zionite Publications."
  );

  const link = origin + "/book/" + encodeURIComponent(id);
  const destination =
    origin + "/?book=" + encodeURIComponent(id) + "#books";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | Zionite Publications</title>
<meta name="description" content="${description}">
<meta property="og:type" content="product">
<meta property="og:site_name" content="Zionite Publications">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${escapeHtml(image)}">
<meta property="og:image:secure_url" content="${escapeHtml(image)}">
<meta property="og:image:alt" content="${title} book cover">
<meta property="og:url" content="${link}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${escapeHtml(image)}">
</head>
<body style="background:#0d0d0e;color:#d6b66d;font-family:Arial;text-align:center;padding:40px">
<img src="${escapeHtml(image)}" alt="${title}" style="max-width:220px;width:80%">
<h1>${title}</h1>
<p>${description}</p>
<p><a href="${destination}" style="color:#d6b66d">View this book on Zionite Publications</a></p>
<script>
window.location.replace(${JSON.stringify(destination)});
</script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "public, max-age=300"
    }
  });
}
