# Personal Knowledge Management System For Your Information

https://pkms.fyi

An independent directory and requirement-based filter for personal knowledge management (PKM) software.

## Principles

- **No affiliate links, sponsorships, or paid placements.**
- **No cookies, analytics, or third-party requests** (system fonts only; app icons are self-hosted in `static/icons/tools/`).
- **Open data:** every build exports the full dataset to `static/data/tools.yaml` and a flat table to `static/data/tools.csv`.

## Local Development

Requires Node.js 22+ and pnpm.

```bash
pnpm install
npm run build:data
npm run dev
```

## Scripts

```bash
npm run check            # TypeScript + Svelte diagnostics
npm run test             # Vitest unit tests (schema, scoring, URL state, automation)
npm run test:coverage    # Unit tests with coverage report
npm run validate:data    # Validate all data/tools/*.json files
npm run build            # Rebuild data artifacts and static site into build/
npm run poll:telemetry   # Poll GitHub/GitLab 6m activity, RSS feeds, and pricing hashes
npm run discover:tools    # Find candidate PKM repos not yet listed
npm run discover:features # Scan releases & issues for candidate features to track and shipped planned items
npm run discover:reviews  # Find recent HN write-ups per tool
```

## Automation (GitHub Actions)

- `.github/workflows/ci.yml` — Runs schema validation, `svelte-check`, unit tests, and static build on PRs and pushes to `main`.
- `.github/workflows/deploy.yml` — Builds and deploys `build/` to Cloudflare Pages on pushes to `main` (requires `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets).
- `.github/workflows/telemetry.yml` — Weekly Sunday cron that refreshes 6-month commit/release telemetry, opens a PR when data changes, and files audit issues if a repo goes abandoned or a pricing page changes.
- `.github/workflows/discover.yml` — Weekly Sunday cron that opens a candidate digest issue for unseen PKM repos and a feature tracking radar issue for recurring untracked features and shipped `planned` items.
- `.github/workflows/reviews.yml` — Monthly cron that opens a candidate review digest issue.

## Contributing

- **Fix an error or outdated entry:** Open an issue using the [Flag Outdated Info](.github/ISSUE_TEMPLATE/flag-outdated-info.yml) form, or submit a PR editing `data/tools/<slug>.json` with a primary documentation/pricing link.
- **Suggest a tool:** Open an issue using the [Suggest a PKM Tool](.github/ISSUE_TEMPLATE/suggest-tool.yml) form, or add a new `data/tools/<slug>.json` file and run `npm run validate:data`.
- **Submit a review:** Use the [Submit a Tool Review](.github/ISSUE_TEMPLATE/submit-review.yml) form (independent write-ups only; no affiliate listicles).
