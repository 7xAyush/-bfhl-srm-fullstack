# SRM BFHL Hierarchy Viewer

Full-stack project for the SRM Full Stack Engineering Challenge using an Express backend and a React + Vite frontend.

## Features

- `POST /bfhl` processes edge input and returns hierarchy analysis
- Handles invalid entries, duplicate edges, multi-parent conflicts, and cycles
- Calculates tree depth and summary values
- Includes `GET /` and `GET /health` endpoints
- CORS enabled for cross-origin frontend access
- React frontend with configurable backend base URL, tree rendering, and raw JSON output

## Project Structure

```text
root/
  backend/
    package.json
    server.js
  frontend/
    package.json
    index.html
    vite.config.js
    src/
      App.jsx
      App.css
      main.jsx
  README.md
```

## API Endpoint

### `POST /bfhl`

Content-Type: `application/json`

Example request:

```json
{
  "data": ["A->B", "A->C", "B->D"]
}
```

Example response:

```json
{
  "user_id": "ayushrai_07122004",
  "email_id": "ar8906@srmist.edu.in",
  "college_roll_number": "RA2311003011893",
  "hierarchies": [
    {
      "root": "A",
      "tree": {
        "A": {
          "B": {
            "D": {}
          },
          "C": {}
        }
      },
      "depth": 3
    }
  ],
  "invalid_entries": [],
  "duplicate_edges": [],
  "summary": {
    "total_trees": 1,
    "total_cycles": 0,
    "largest_tree_root": "A"
  }
}
```

### Additional routes

- `GET /` returns API status and available routes
- `GET /health` returns a simple health payload

## Local Development

### Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs on `http://localhost:3000` by default.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend usually runs on `http://localhost:5173`.

Use the backend base URL in the frontend form as:

```text
http://localhost:3000
```

Do not include `/bfhl` in the base URL field or in the submission form.

## Deployment

### Render Backend

1. Create a new Web Service from the GitHub repo.
2. Set Root Directory to `backend`.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Deploy and copy the generated Render URL.

In the submission form, use the base URL only, for example:

```text
https://your-backend-name.onrender.com
```

### Vercel Frontend

1. Import the same GitHub repository into Vercel.
2. Set Root Directory to `frontend`.
3. Framework preset: `Vite`
4. Build command: `npm run build`
5. Output directory: `dist`
6. Deploy and use the generated Vercel URL as the frontend URL.

## Manual Test Cases

### 1. Basic tree

```json
{
  "data": ["A->B", "A->C", "B->D"]
}
```

Expected: one non-cyclic tree rooted at `A` with depth `3`.

### 2. Cycle

```json
{
  "data": ["X->Y", "Y->Z", "Z->X"]
}
```

Expected: one cyclic hierarchy rooted at `X` with `tree: {}` and `has_cycle: true`.

### 3. Duplicates and invalids

```json
{
  "data": ["G->H", "G->H", "hello", "A->A", "A->"]
}
```

Expected: duplicate edge `G->H` and invalid entries `hello`, `A->A`, `A->`.

### 4. Multi-parent conflict

```json
{
  "data": ["A->D", "B->D", "D->E"]
}
```

Expected: `B->D` is discarded because `D` already has a parent.

## Submission Checklist

- GitHub repository is public
- Frontend URL is live and loads correctly
- Backend base URL is live and responds to `POST /bfhl`
- CORS is enabled
- Submit backend base URL without `/bfhl`
