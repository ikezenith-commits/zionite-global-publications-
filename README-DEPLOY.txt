ZIONITE GLOBAL PUBLICATIONS — FULL WEBSITE PACKAGE
==================================================

WHAT THIS PACKAGE NOW INCLUDES
- Professional black-and-gold public bookstore, mobile responsive.
- Five starter book listings and cover images.
- Secure administrator login at /admin.html.
- Add, edit and remove book listings.
- Upload book covers (JPG, PNG, WebP), PDF/EPUB books, and short MP4/WebM clips (25 MB maximum per upload).
- Store uploaded files privately in Cloudflare R2. Book files are not exposed as public URLs.
- Paystack checkout initialization requesting card and Ghana Mobile Money.
- Server-side Paystack payment verification.
- Time-limited secure download links after verified payment.
- Add external video URLs for longer Nii episodes.

IMPORTANT: THE WEBSITE REQUIRES CLOUDFLARE SETUP BEFORE IT CAN RUN.

1. Create a Cloudflare R2 bucket named: zionite-books
2. In the Cloudflare Pages project connected to this GitHub repository, bind that bucket:
   Settings > Functions > R2 bucket bindings
   Variable name: BOOKS_BUCKET
   Bucket: zionite-books
3. Add these secrets/variables in Pages Settings > Variables and Secrets (Production and Preview as needed):
   PAYSTACK_SECRET_KEY       = your Paystack secret key (live for production)
   ADMIN_PASSWORD           = a long, unique administrator password
   ADMIN_SESSION_SECRET     = a random secret string of at least 32 characters
   DOWNLOAD_TOKEN_SECRET    = a different random secret string of at least 32 characters
   Never place these secret values in public source files or share them in chat.
4. Deploy the site. Open /admin.html and sign in using ADMIN_PASSWORD.
5. Upload the PDF/EPUB and cover for each book. The initial five products are intentionally marked as not purchasable until their actual ebook files are uploaded in the dashboard.
6. Test with Paystack test credentials first. Confirm that your Paystack merchant account has card and Ghana Mobile Money enabled. Switch to live secret only after successful tests.

UPLOAD LIMITS AND VIDEO
- Admin uploads are limited to 25 MB per file in this starter build. Cloudflare request limits may also apply.
- For larger videos, upload to a video host (such as Cloudflare Stream or another provider) and paste the hosted video URL into the book record. This package supports storing that URL; it is not a full video streaming/hosting management system.

SECURITY / DELIVERY NOTES
- Admin sessions are signed and stored in an HttpOnly, Secure, SameSite=Strict cookie; session duration is 8 hours.
- Book files are stored in R2 and served only through a short-lived signed download token generated after server-side Paystack verification.
- Download links expire after 30 minutes. This starter does not implement customer accounts, order history, refunds, or email receipts/delivery notices.
- Cover and video assets are served through a public media endpoint; ebook files remain private.
- Use a strong unique admin password and keep all secrets private.

STARTER BOOK PRICES
BECE Hot Prep (English) GH₵100
Reading for Beginners GH₵80
Nii and the Mysterious Forest GH₵80
Spiritual Anatomy of Man GH₵100
Kiss Me Tomorrow – True Love Can Wait GH₵100

PAYMENT
The checkout requests card and mobile_money channels. Paystack determines which channels are enabled for the merchant account. Adding this code does not activate channels on the Paystack account.
