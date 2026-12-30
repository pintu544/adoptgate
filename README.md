# AdoptGate
Should we depend on this? Paste an npm package or GitHub repo — an agent routes each subtask (code health, vulnerabilities, adoption, reputation, legal entity) to the best service via Produck search/execute and returns an Adopt / Watch / Avoid verdict with a visible routing trace and live evidence.
Built for Produck Quackathon (theme: give your agents the best services for any task).
## Run
npm install && npm run dev
Set PRODUCK_API_KEY (server-only) to route discovery through Produck REST (/api/v1/search, /api/v1/execute). Without it, the app honestly labels direct public-API fallback (npm, GitHub, OSV, Hacker News, GLEIF) — no fake calls, unknowns stay unknown.
## Test
npm test
