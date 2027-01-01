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
  const id = params.id;

  const books = await catalog(env);
  const book = books.find(item => item.id === id);

  if (!book) {
    return new Response("Book not found.", { status: 404 });
  }

  const origin = new URL(request.url).origin;

  let cover = book.cover || "assets/book-placeholder.svg";

  if (cover.startsWith("covers/")) {
    cover = "/api/media?key=" + encodeURIComponent(cover);
  }

  const image = /^https?:\/\//i.test(cover)
    ? cover
    : origin + "/" + cover.replace(/^\/+/, "");

  const title = escapeHtml(book.title);
  const description = escapeHtml(book.description);
  const link = origin + "/book/" + encodeURIComponent(id);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">

<title>${title} | Zionite Publications</title>

<meta name="description" content="${description}">

<link rel="canonical" href="${link}">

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
<body>
<h1>${title}</h1>
<img src="${escapeHtml(image)}" alt="${title}">
<p>${description}</p>
<p><a href="${origin}/#books">Visit Zionite Publications to explore and purchase this book.</a></p>

<script>
window.location.replace("/#books");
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
