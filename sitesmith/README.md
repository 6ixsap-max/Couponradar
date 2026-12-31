# Sitesmith

An AI website builder that runs as a private artifact on claude.ai. Describe a company, and Claude plans, codes and tests a one-page website using every skill that is switched on.

- `index.html` is the whole app. It uses these artifact capabilities: `sample` (with images and web search), `db`, `user`, `assets`, `downloads`, `ui`.
- `skills/` holds the starter skills. The live copies are in the artifact's database (`skills/<id>`) and are edited in the app.
- Opened as a plain file, the form shows but building and saving are off, since both need claude.ai.

`01-frontend-design.md` is Anthropic's skill and 02 to 04 are adapted from the marketing plugin, all under Apache License 2.0.
