# AdoptGate SPEC — Quackathon 30 Dec 2026
Theme: Give your agents the best services for any task. Official: hack.produck.dev/quack, quickstart agentic.tryproduck.com/quickstart, Discord discord.gg/Xr5tW2kGd7. Deadline 1 Jan 2027 20:00 IST.
Problem: adopting a package/vendor = manual checks across code, vulns, company, reputation.
User: developer/tech lead pastes npm package or GitHub repo.
Flow: input -> agent plan (subtasks) -> Produck search() picks service per subtask -> execute() calls -> evidence -> Adopt/Watch/Avoid verdict + routing trace + citations.
Produck: REST POST /api/v1/search, /api/v1/execute, /api/v1/call with Bearer PRODUCK_API_KEY (server only). Probe 30 Dec: no PRODUCK_API_KEY in Doppler muse/dev; installKey/hookToken 401 on /api/v1/services. Pintu must create key in dashboard, add Doppler. Until then honest fallback: direct public APIs (npm registry, GitHub, OSV, HN Algolia, GLEIF) labelled "direct fallback — Produck key pending", same subtask routing trace. Never fake Produck calls.
Scoring: vulns, maintenance recency, downloads, stars/issues, license, company entity, reputation signals. Deterministic, explainable.
Non-goals: auth, DB, private repos, mock data.
