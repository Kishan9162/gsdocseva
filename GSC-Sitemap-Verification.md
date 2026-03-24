Google Search Console — Verification & Sitemap Submission

1) Quick meta-tag verification (recommended if you can edit HTML)
- Sign in to Google Search Console and choose "URL prefix" for https://gsdocseva.com
- When GSC asks to verify with a meta tag, it will show a tag like:

  <meta name="google-site-verification" content="YOUR_VERIFICATION_CODE_HERE" />

- Copy that exact tag and paste it inside the <head> of `index.html` (near other meta tags), save and deploy.
- Back in Search Console click "Verify". After successful verification you may remove the meta tag or leave it in place.

2) Alternative DNS verification
- GSC also offers a DNS TXT record method. Add the provided TXT record to your domain's DNS zone at your registrar and click "Verify".

3) Submit sitemap
- In GSC: go to your verified property → Sitemaps → Add a new sitemap → enter `sitemap.xml` → Submit.
- Confirm GSC shows the sitemap as "Success" and check for any errors.

4) Quick checks (run from any machine)
- Confirm sitemap reachable:

  curl -I https://gsdocseva.com/sitemap.xml

- View the first lines:

  curl https://gsdocseva.com/sitemap.xml | head -n 40

5) Request indexing for priority pages
- In Search Console use "URL Inspection" → enter https://gsdocseva.com/convert-pdf.html → "Request indexing".

6) Troubleshooting
- If GSC reports sitemap fetch error: check the server returns HTTP 200 and the sitemap is UTF-8 encoded.
- If robots.txt blocks the sitemap or pages, update `robots.txt` to `Allow: /` and include `Sitemap: https://gsdocseva.com/sitemap.xml`.

7) Notes
- The meta tag must exactly match GSC's provided content value.
- DNS verification can be faster and does not require editing site files if you have access to domain DNS.
- After verification, sitemap submission usually leads to crawl within hours to days.

If you want, I can:
- Insert the meta tag into `index.html` for you (if you paste the verification code here), or
- Prepare the DNS TXT record text ready to add to your domain provider.

----------------------------------------
Using the included sitemap submission script

I added `scripts/submit_sitemap.ps1` which pings Google and Bing to notify them your sitemap changed.

Usage (PowerShell):
```powershell
pwsh ./scripts/submit_sitemap.ps1 -SitemapUrl "https://gsdocseva.com/sitemap.xml"
```

Quick manual checks you can run locally:
```bash
curl -I https://gsdocseva.com/sitemap.xml
curl https://gsdocseva.com/sitemap.xml | head -n 40
curl -I https://gsdocseva.com/convert-pdf.html
```

After running the script, inspect Google Search Console → Sitemaps for success, and use URL Inspection → Request indexing on priority pages (e.g., `/convert-pdf.html`).

If you'd like, paste the exact verification code from Google and I will insert it into `index.html` (or I can insert it for you now if you provide the code).
