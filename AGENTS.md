# AGENTS.md — XHS Agent MVP

## Quickstart
```bash
npm start        # http://localhost:3000
```
No build step. Frontend is vanilla JS SPA served by Express. The only dependencies are `express`, `cors`, and `playwright`.

## Architecture

| Layer | What | Key file |
|-------|------|----------|
| Server | Express app, single entrypoint | `server.js` |
| DB | JSON file (no SQLite/ORM) | `data/store.json` |
| Frontend | Vanilla JS SPA, 4 tabs | `public/app.js` |
| AI | OpenAI-compatible chat + image APIs | `services/ai.js` |
| Search | Playwright headless browser + mock fallback | `services/xhs-search.js`, `services/mock-search.js` |

All routes are thin Express routers under `routes/`. The store (`store.js`) is a singleton; all writes go through it and persist to `data/store.json` synchronously.

## Config layering
```
env var  >  store.json  >  config.js DEFAULTS
```
- `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`, `IMAGE_MODEL`, `DOMAIN_DESCRIPTION`, `ENCRYPTION_KEY`, `PORT`
- Changes via UI/API (`PUT /api/config`) write to `store.json`. But if an env var is set, it always wins.
- `AI_API_KEY` and `ENCRYPTION_KEY` are masked as `***已设置***` in `GET /api/config` responses.

## Database (`data/store.json`)
- In-memory store loads at module import time. **Manual edits to the file require a server restart** to take effect.
- The `data/` directory is auto-created on first write.
- Schema: `keywords[]`, `config{}`, `posts[]`, `drafts[]`, `publishLogs[]`, `account|null`, `lastPublishTime:0`

### Draft lifecycle states
```
rewriting → generating_image → ready → published
```
- Only `ready` drafts are publishable (checkboxes enabled in the UI).
- Published drafts get `note_url` set and `status: 'published'`.
- Rewrite creates a draft. Image generation sets it to `ready`.

### Post classification
- `confidence: null` = unclassified, `confidence: -1` = AI call failed, `confidence: 0-1` = classified
- `domain_match: true` when `confidence >= 0.7`
- `matched_keyword` records which keyword triggered the match during search

## AI operations (all require `AI_API_KEY`)
| Endpoint | LLM call | Fails gracefully? |
|----------|----------|-------------------|
| `POST /api/classify/batch` | Classify each unclassified post | Skips failures, sets `confidence: -1` |
| `POST /api/rewrite/:postId` | Rewrite to XHS style | Returns 500, no draft created |
| `POST /api/image/:draftId` | Extract visual desc → generate image | Returns 500, draft stays in previous state |

JSON parsing from LLM responses uses fallback regex extraction if the response isn't pure JSON.

## Search (real XHS scraping + mock fallback)
- **Primary**: `services/xhs-search.js` uses Playwright headless browser (system Edge/Chrome → Playwright Chromium).
- **Fallback**: `services/mock-search.js` (25 hardcoded posts with `tags` arrays). Used when:
  - No account is bound
  - Playwright isn't installed
  - Real search returns 0 results
- Playwright tries system browsers first (`msedge` → `chrome` → bundled Chromium). No separate browser download needed on Windows.
- Real search requires a valid XHS cookie (bound via Account tab).
- Matching: keyword substring against `title`, `summary`, and `tags` (case-insensitive via `.toLowerCase()`).
- Results: top 15 by likes, deduplicated by `xhs_id`.
- Already-drafted `xhs_id`s are filtered out before storing.
- The interface is `searchByKeywords(keywordStrings[], decryptedCookie?) → post[]`.

## Publishing
- Requires bound account (`POST /api/account` with cookie).
- **30-second throttle** enforced server-side. Returns HTTP 429 with seconds to wait.
- Cookie is AES-256-CBC encrypted before storage. Decryption key from `ENCRYPTION_KEY` config.
- `services/publisher.js` uses Playwright to automate XHS creator page: navigate → upload image → fill title/content → click publish → extract result.
- Image is downloaded from `draft.image_url` to a temp file, uploaded via Playwright file chooser, then cleaned up.
- Content is typed into `contentEditable` / Quill editor with keystroke delay to mimic human input.
- Returns `{ success: true, note_url, note_id, published_at }` on success.

## PowerShell / Windows gotchas
- PowerShell corrupts Chinese characters in HTTP bodies. For API testing, use Node.js scripts or curl, or use the browser frontend.
- Example testing pattern:
  ```bash
  node -e "const http=require('http'); /* ... make request with JSON body ... */"
  ```

## Frontend conventions
- No framework. Everything is DOM manipulation in `public/app.js`.
- `h(tag, attrs, ...children)` — lightweight DOM builder.
- `esc(s)` — HTML entity escaping (function declaration, hoisted).
- Each tab has a `render*()` function that fetches data and rebuilds the panel.
- Event handlers use `data-action` and `data-post-id` / `data-draft-id` attributes for delegation.
- Draft checkboxes only toggle on cards whose `status === 'ready'`.

## Key constraints
- **Max 10 keywords** — enforced in `POST /api/keywords`, not just the UI.
- **50MB JSON body limit** on Express.
- **Cover images** use `picsum.photos/seed/...` for deterministic placeholders. Real images in production would come from the XHS API or actual CDN URLs.
- **No test suite**, no linting, no typechecking configured. This is MVP-grade.
