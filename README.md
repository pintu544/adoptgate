# AdoptGate
Should we depend on this? Paste an npm package or GitHub repo — an agent discovers and executes GitHub code-health and OSV vulnerability checks via Produck search/execute, adds npm adoption, Hacker News reputation and GLEIF legal-entity evidence direct, and returns an Adopt / Watch / Avoid verdict with a visible routing trace (each step labelled with how it actually ran) and live evidence. OSV is checked against the latest published version; unknown packages return Not found, never a verdict; GLEIF name matches are shown unscored because affiliation is unverified.
Built for Produck Quackathon (theme: give your agents the best services for any task).
## Run
npm install && npm run dev
Set PRODUCK_API_KEY (server-only) to route discovery through Produck REST (/api/v1/search, /api/v1/execute). Without it, the app honestly labels direct public-API fallback (npm, GitHub, OSV, Hacker News, GLEIF) — no fake calls, unknowns stay unknown.
## Test
npm test
