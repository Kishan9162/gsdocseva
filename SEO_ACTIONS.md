SEO Action Plan for GS DocSeva

Summary
- This file contains ready-to-paste meta description tags for key pages, a GA4 snippet template, WebP conversion instructions, sitemap submission steps, and suggested next SEO tasks.

1) WebP conversion (run locally)
- Preview (dry-run):

```powershell
.\scripts\convert_images_to_webp.ps1 -Quality 80 -DryRun
```

- Generate WebP files:

```powershell
.\scripts\convert_images_to_webp.ps1 -Quality 80
```

- Commit the generated `*.webp` files and push.

2) GA4 snippet (paste your Measurement ID in place of G-XXXXXXX)

Add into the `<head>` of every page (or include via a shared header):

```html
<!-- Google Analytics 4 (paste measurement id) -->
<!-- Replace G-XXXXXXX with your GA measurement id -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXX');
</script>
```

3) Sitemap submission (Google Search Console)
- After committing changes and pushing to production, open Search Console > Sitemaps > submit `https://gsdocseva.com/sitemap.xml`.
- Use "Inspect URL" for new landing pages to request indexing if needed.

4) Ready-to-paste meta descriptions for key pages
- Copy the following `<meta name="description" ...>` lines into the `<head>` of each referenced page (or replace existing lines). Aim for 110–150 characters, unique per page.

Index (home)
<meta name="description" content="Resize and convert photos for passport, exam, and ID forms. Fast, private, run in browser — no uploads. Make 20KB/50KB photos instantly.">

Convert (image converter)
<meta name="description" content="Convert images between JPG, PNG, WebP, GIF, BMP and PDF in your browser. Fast, private and free — no uploads or logins.">

Resize (photo resizer)
<meta name="description" content="Resize photos to exact KB and dimensions for passport and exam forms. Web-based, private, simple steps to meet form requirements.">

Exam prep (SSC/Exam photos)
<meta name="description" content="Prepare exam photos (20KB / 200x230 px) for SSC, UPSC and other forms. Crop, resize and compress locally in your browser — free.">

Signature (clean signature)
<meta name="description" content="Create a clean white-background signature image for forms. Remove shadows and gray background instantly in your browser — no upload.">

Convert PDF (PDF tools)
<meta name="description" content="Convert PDF pages to JPG, PNG or WebP and extract images in your browser. Fast, private, and mobile-friendly PDF tools.">

JPG to PDF
<meta name="description" content="Combine JPG images into a single PDF quickly in your browser. No upload, fast download, and private client-side processing.">

PNG to PDF
<meta name="description" content="Merge PNG images into a downloadable PDF in seconds. Private, client-side conversion with instant results.">

Blog (guides)
<meta name="description" content="Guides and tips to prepare photos for government exams and ID forms. Step-by-step tips for size, crop, and compression.">

5) Quick checks I already completed
- Standardized canonical/social URLs for `convert.html` pages to `https://gsdocseva.com/...`.
- Replaced nav logo markup with `<picture>` + PNG fallback across main pages (WebP files pending).

6) Next recommended automated edits (I can apply on your repo):
- Apply the recommended meta descriptions above into each page automatically.
- Inject GA4 snippet into all pages if you provide the Measurement ID (or I can leave the placeholder code and instructions).
- Re-run image `<picture>` updates for hero/inline images after WebP assets exist.
- Generate a short sitemap submission message for Google Search Console (I can draft it).

7) What I cannot do from here
- Run the local `cwebp` conversion (you must run `scripts/convert_images_to_webp.ps1` on your machine).
- Submit sitemap or set up Google Analytics/Search Console — these require account access.

If you want, I can now:
- A) Apply the meta description replacements across the whole repo automatically.
- B) Insert the GA4 placeholder snippet into all pages (without measurement ID).
- C) Draft the sitemap submission text and an outreach template for backlinks.

Tell me which of A/B/C to run now and I will proceed to apply changes immediately.
