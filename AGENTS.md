# RAW Corporation Enterprise Security, Cross-Device & Code Hygiene Rules

All work in `RAW_CORPORATION/` MUST strictly uphold enterprise web security & cross-device parity:

1. **Zero Inline JS & Strict CSP:** `script-src 'self'` with ZERO inline `<script>` tags, ZERO inline HTML handlers (`onclick=`, `onchange=`, etc.), and ZERO DOM XSS sinks (`innerHTML`, `outerHTML`, `eval`, `document.write`, `new Function`).
2. **OWASP & Edge Headers:** Keep `_headers` & `vercel.json` synchronized with HSTS (`max-age=63072000`), `nosniff`, `SAMEORIGIN` framing, strict `Permissions-Policy`, `COOP`, `CORP`, `/simulator/` `noindex`, and standalone `/*.svg` sandbox CSP.
3. **Anti-Phishing & Anti-Spam:** Maintain `.well-known/{security.txt, mta-sts.txt, brand-origins.json}` and strict RFQ form input/origin allowlists, disposable-email blocking, honeypot, and form-timing checks in `raw_atelier.js`.
4. **Cross-Device & Cross-Browser Matrix:** Enforce `viewport-fit=cover`, `<meta name="color-scheme" content="light">`, `overflow-x: clip`, `100dvh`, `-webkit-backdrop-filter`, `16px+` mobile inputs, `>= 44px` tap targets, `@media (hover: hover) and (pointer: fine)` hovers, `overscroll-behavior: contain` modals/drawers, and `pageshow` `bfcache` handling.
5. **What Never Goes to Git:** `.env`, `.env.*`, `*.db`, `.private_data/`, `.venv/`, `__pycache__/`, `.pytest_cache/`, `_archive/`.
6. **Mandatory Gate:** Run `.venv/bin/pytest -v tests/test_security_pillars.py tests/test_e2e_browser.py` before finishing any change.
