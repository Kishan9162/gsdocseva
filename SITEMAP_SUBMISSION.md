Sitemap Submission & Indexing Checklist for GS DocSeva

1) Preconditions (before submitting)
- Commit and push all site changes (meta updates, canonical fixes, WebP files when ready).
- Ensure `sitemap.xml` in repo root contains only indexable pages (no redirect/noindex pages removed).
- Confirm `robots.txt` allows Googlebot to fetch the sitemap: e.g.
  User-agent: *
  Allow: /
  Sitemap: https://gsdocseva.com/sitemap.xml

2) Submit sitemap to Google Search Console
- Open Search Console (property for https://gsdocseva.com).
- Go to "Sitemaps" → paste `sitemap.xml` → Submit.
- Verify the status: "Success" and note Discoveries and Indexed counts.

3) Inspect & Request Indexing for priority pages
- In Search Console, use "URL Inspection" for your highest-priority landing pages (examples):
  - https://gsdocseva.com/resize.html
  - https://gsdocseva.com/convert.html
  - https://gsdocseva.com/exam-prep.html
  - https://gsdocseva.com/remove-bg.html (if re-enabled)
- Click "Request Indexing" for any page not indexed or with issues.

4) Common issues to check after submission
- Coverage issues: fix 4xx/5xx responses, server redirects, or soft 404s.
- Canonicalization: ensure `rel="canonical"` points to the page URL, not the root unless appropriate.
- Mobile usability: address reported issues (viewport, clickable elements, font size).
- Structured data: verify no errors in the Rich Results report.

5) Quick status-check steps (weekly for first 4 weeks)
- Monitor "Performance" → check impressions/clicks for the new pages.
- Use "Coverage" to resolve new errors.
- Use "URL Inspection" to re-request indexing for updated pages.

6) Example submission message for internal tracking
- Summary: "Submitted updated sitemap (2026-03-07) with optimized landing pages and meta updates. Requested indexing for top 10 landing pages (resize, convert, exam-prep, signature, convert-pdf...)."
- Action owner: @you
- Follow up: check Search Console after 48–72 hours and weekly thereafter.

7) If you use Bing Webmaster Tools
- Repeat equivalent submission and use URL inspection there as well.

If you want, I can prepare the short copy to paste into Search Console's verification notes or create a small CSV list of priority pages to request indexing for — tell me and I'll generate it.