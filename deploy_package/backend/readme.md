GS DocSeva - Exam Search and Spec Backend

This server powers backend-assisted exam search and exam spec lookup for `exam-prep.html`.

Available endpoints

1. `GET /api/health`

Returns a quick status payload with provider and loaded catalog count.

2. `GET /api/exams/search?q=...`

Searches the local exam catalog first. If nothing matches, it tries a best-effort official spec lookup and returns a generated exam preset.

Example:

```json
{
  "success": true,
  "source": "local-catalog",
  "query": "neet",
  "results": [
    {
      "key": "neetug",
      "name": "NEET UG",
      "requirements": {
        "photo": {
          "width": 200,
          "height": 230,
          "label": "Photo",
          "official": "3.5cm x 4.5cm",
          "size": "20-50 KB",
          "minKB": 20,
          "maxKB": 50
        }
      }
    }
  ]
}
```

3. `GET /api/exams/specs?key=ssc`

Returns one exact exam preset from the local catalog.

4. `GET /api/exams/specs?q=Some Exam Name`

Looks for a local match first, then falls back to fetched official specs if available.

5. `GET /api/fetch-specs?q=...`

Legacy best-effort spec fetch endpoint. Still available for compatibility.

6. `POST /api/smart-resize`

High-quality image resize endpoint for exam photo/signature processing.

Example request body:

```json
{
  "image": "data:image/jpeg;base64,...",
  "target_kb": 20,
  "width": 200,
  "height": 230,
  "min_kb": 20,
  "max_kb": 50,
  "format": "image/jpeg"
}
```

This endpoint uses `sharp`, so it becomes available after backend dependencies are installed.

Quick start

1. Install dependencies

```bash
cd backend
npm install
```

2. Create `.env` from `.env.example` and add your search API keys if you want remote spec fetch support.

3. Run the server

```bash
npm start
```

If `sharp` is not installed yet, run:

```bash
npm install
```

again inside `backend` and make sure native dependencies complete successfully.

4. Open `exam-prep.html`

Unknown exam searches can now use this backend to find or generate specs automatically.

Notes

- The backend reads the current exam preset catalog from `exam-prep.html`, so the frontend and backend stay aligned.
- Remote spec fetching is heuristic and should be reviewed before production use.
- CORS is enabled for local/static frontend usage.
