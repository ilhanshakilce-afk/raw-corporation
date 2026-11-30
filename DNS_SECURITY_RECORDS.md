# RAW Corporation — BTCL `.com.bd` DNS, Cloudflare & Anti-Phishing Deployment Guide (`raw.com.bd`)

## 1. BTCL (`.com.bd`) Nameserver Delegation to Cloudflare
1. Log in to the BTCL domain portal (`https://bdia.btcl.com.bd`).
2. Add `raw.com.bd` inside its own **Cloudflare** zone (Free/Pro Plan) to get your assigned nameservers (`*.ns.cloudflare.com`).
3. In BTCL Domain Management for `raw.com.bd`, replace BTCL default nameservers with the 2 Cloudflare nameservers.
4. Note: **Host `RAW_CORPORATION`, `URBAIN`, and `VERB AND CO` separately** (each on its own domain, its own Cloudflare DNS zone, and its own origin server/hosting project). Because `RAW_CORPORATION/` is a pure static site with zero DB secrets, deploy it on **Cloudflare Pages** (Dhaka Edge PoP) or **Vercel** (`sin1` Singapore edge) using the bundled `_headers` and `vercel.json`.

## 2. Authoritative DNS Records (Cloudflare DNS)

| Record Type | Host / Name | Exact Value | Purpose |
| :--- | :--- | :--- | :--- |
| **TXT (SPF)** | `@` | `v=spf1 include:_spf.resend.com include:_spf.google.com -all` | Authorizes ONLY official mail servers (`-all` hard fail). |
| **TXT / CNAME (DKIM)** | `resend._domainkey` / `google._domainkey` | *(Copy 2048-bit RSA DKIM key)* | Cryptographically signs corporate RFQ & official mail. |
| **TXT (DMARC)** | `_dmarc` | `v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s; pct=100; rua=mailto:dmarc@raw.com.bd; ruf=mailto:dmarc@raw.com.bd;` | Rejects any spoofed phishing email pretending to be `@raw.com.bd`. |
| **TXT (MTA-STS)** | `_mta-sts` | `v=STSv1; id=20261130T01;` | Enforces strict SMTP TLS matching `https://mta-sts.raw.com.bd/.well-known/mta-sts.txt`. |
| **TXT (TLS-RPT)** | `_smtp._tls` | `v=TLSRPTv1; rua=mailto:tlsrpt@raw.com.bd;` | Reports SMTP TLS downgrade attempts. |
| **CAA** | `@` | `0 issue "letsencrypt.org"` / `0 issue "pki.goog"` / `0 issuewild ";"` | Prevents unauthorized TLS certificates. |
| **DNSSEC** | BTCL / Cloudflare | Enable DNSSEC when BTCL DS record submission is available | Prevents DNS cache poisoning. |

## 3. Cloudflare SSL & Edge Hardening
- Set SSL/TLS Encryption Mode to **Full (Strict)**.
- Enable **Always Use HTTPS**, **TLS 1.2+ Minimum** (`1.3` preferred), and **Bot Fight Mode**.
- Do NOT deploy `_archive/`, `.venv/`, `.private_data/`, or dev DB files (enforced via `.gitignore`).
