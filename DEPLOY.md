Deployment instructions — GitHub Pages

1) Test locally

   Run a simple static server to test pages before pushing:

   ```bash
   python -m http.server 8000
   # then open http://localhost:8000/convert-pdf.html
   ```

2) Commit & push to GitHub

   ```bash
   git add .
   git commit -m "Site: ready for deploy"
   git push origin main
   ```

3) Automated deploy

   - A GitHub Actions workflow (`.github/workflows/deploy.yml`) will run on push to `main` and publish the repository root to GitHub Pages.
   - After the first push, go to your repo Settings → Pages and ensure the custom domain (if any) is set; enable "Enforce HTTPS" once the certificate is issued.

4) Custom domain DNS notes

   - If using `gsdocseva.com`, point DNS as follows (example):
     - Add A records for GitHub Pages IPs (if using apex domain) or set `www` CNAME to `username.github.io`.
     - Keep the `CNAME` file in repo root (already present).

5) Notify search engines

   - Use the included script to ping search engines:

   ```powershell
   pwsh ./scripts/submit_sitemap.ps1 -SitemapUrl "https://gsdocseva.com/sitemap.xml"
   ```

6) Verify in Google Search Console

   - After DNS and HTTPS are active, verify the property in GSC (we added a placeholder meta tag in `index.html` — replace it with Google's tag or use DNS TXT method).

If you want, I can: (A) convert absolute root paths to relative so the site also works at `username.github.io/repo`, or (B) run through a final asset check. Tell me which.

---------------------------
Create a deploy package for Netlify (one-step)

I added a helper script that builds a `deploy_package` folder and a `deploy_package.zip` you can drag-and-drop to Netlify.

Run:
```powershell
pwsh ./scripts/make_deploy_package.ps1
```

After running you'll get:
- `deploy_package/` (folder ready to upload)
- `deploy_package.zip` (zip you can drag to Netlify)

Then open Netlify and drop the folder or zip into Sites → "Drag & drop your site folder here".

