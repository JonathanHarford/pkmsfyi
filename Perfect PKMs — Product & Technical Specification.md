# **Perfect PKMs — Product & Technical Specification**

# **1\. Product Overview**

**Objective:** Build an independent, verifiable web application that helps users find personal knowledge management (PKM) software suited to their actual workflows, technical constraints, and privacy requirements—without affiliate bias or stale feature tables.  
**Core Principles:**

* **Nuance over checkboxes:** Features are tracked by how they are delivered (native free, paid add-on, plugin, self-hosted, or buggy), not binary yes/no flags.  
* **Evidence-backed data:** Every feature claim and qualitative caveat links to primary documentation, changelogs, or public issue trackers.  
* **Automated freshness:** Repository telemetry and changelog monitoring prevent the dataset from decaying.  
* **Zero-lock-in transparency:** No affiliate rankings, no sponsored placements, and no third-party tracking scripts.

# **2\. System Architecture & Tech Stack**

The application uses a static-first, Git-backed architecture to keep hosting at \$0/month (excluding the domain) while supporting instant client-side filtering and scoring.

* **Frontend:** Static-generated TypeScript web app (SvelteKit with `adapter-static`), styled with Tailwind CSS, crisp light-only editorial theme with self-hosted fonts and self-hosted app/feature icons.  
* **Data Store:** One structured JSON or YAML file per tool stored in `/data/tools/<slug>.json`, validated against a strict Zod schema during CI and build time. At build time, all tool files compile into a single minified JSON bundle (\~100–300 KB gzipped for 200+ tools) loaded by the client.  
* **Scoring & Filtering Engine:** Pure TypeScript module running entirely in the browser. Quiz state and filter selections serialize directly into URL query parameters for bookmarking and sharing without a backend database.  
* **Hosting & CDN:** Cloudflare Pages (unlimited static bandwidth, automatic preview deployments on pull requests).  
* **Automation:** GitHub Actions on a weekly cron schedule to poll APIs, detect stale tools, and open automated pull requests with updated telemetry.

# **3\. Data Schema**

Each tool file in `/data/tools/` conforms to the following TypeScript schema:

```ts
export type SupportLevel =
  | "native_free"
  | "native_paid"
  | "plugin"
  | "self_hosted_only"
  | "limited_buggy"
  | "none";

export interface FeatureEntry {
  status: SupportLevel;
  note?: string;        // e.g., "Requires $4/mo Sync add-on" or "Tables unsupported"
  source_url?: string;  // Link to docs, pricing page, or issue tracker
}

export type MentalModel =
  | "files_and_folders"
  | "outliner_blocks"
  | "pages_and_databases"
  | "object_based"
  | "spatial_canvas"
  | "ai_sorted";

export type PricingModel =
  | "free_oss"
  | "freemium_generous"
  | "freemium_capped"
  | "one_time_purchase"
  | "subscription_only";

export type LicenseType =
  | "open_source_osi"
  | "source_available"
  | "proprietary";

export type MaintenanceStatus =
  | "active"
  | "slowing"
  | "maintenance_mode"
  | "abandoned";

export interface PKMTool {
  slug: string;
  name: string;
  tagline: string;
  website_url: string;
  repo_url?: string;
  changelog_rss?: string;
  pricing_url?: string;

  // Classification
  primary_category: "pkm_networked" | "team_wiki" | "task_manager" | "minimal_editor" | "all_in_one";
  mental_models: MentalModel[];
  upkeep_model: "manual" | "semi_automated" | "ai_automated";
  learning_curve: 1 | 2 | 3 | 4 | 5;        // 1 = plug-and-play, 5 = steep
  tinkering_ceiling: 1 | 2 | 3 | 4 | 5;     // 1 = fixed UI, 5 = fully extensible

  // Access, Cost & Privacy
  pricing_model: PricingModel;
  license_type: LicenseType;
  platforms: Array<"windows" | "macos" | "desktop_oss" | "web" | "ios" | "android">;
  offline_first: boolean;
  mobile_quick_capture: 1 | 2 | 3 | 4 | 5;  // Speed and reliability of mobile entry
  encryption: "e2ee_default" | "e2ee_optional" | "transit_and_rest_only" | "none";
  plain_text_export: SupportLevel;

  // Granular Features
  features: {
    plain_text_syntax: FeatureEntry;
    code_blocks_syntax_highlighting: FeatureEntry;
    bidirectional_links: FeatureEntry;
    graph_view: FeatureEntry;
    kanban_board: FeatureEntry;
    gantt_chart: FeatureEntry;
    mindmap: FeatureEntry;
    whiteboard_canvas: FeatureEntry;
    calendar_view: FeatureEntry;
    local_storage: FeatureEntry;
    cloud_storage: FeatureEntry;
    cross_device_sync: FeatureEntry;
    collaboration: FeatureEntry;
    slack_integration: FeatureEntry;
    ai_content_generation: FeatureEntry;
    ai_semantic_qa: FeatureEntry;
    mcp_or_api_extensibility: FeatureEntry;
  };

  // Migration Matrix
  migration: {
    import_formats: string[];   // e.g., ["plain_text", "html", "notion_zip", "evernote_enex"]
    export_formats: string[];
    lock_in_risk: "low" | "medium" | "high";
  };

  // Automated & Audited Health Signals
  health: {
    maintenance_status: MaintenanceStatus;
    last_verified_date: string;           // ISO 8601
    last_release_date?: string;           // Auto-populated
    commits_90d?: number;                 // Auto-populated for OSS
    open_closed_issue_ratio?: number;     // Auto-populated for OSS
    trust_notes: Array<{
      date: string;
      severity: "info" | "warning";
      summary: string;                    // e.g., "Forum locks critical threads"
      source_url: string;
    }>;
  };
}
```

# **4\. Core Features & User Flows**

## **4.1 Unified Finder Checklist (Don't Care / Nice to Have / Must Have)**

Rather than splitting the quiz into jargon-heavy workflow questions, every requirement—platforms, ownership, cost, development activity, and granular features—uses a single continuous vertical list of explicit **Don't Care / Nice to Have / Must Have** selectors separated by clear section headers:

* **Platforms:** macOS, Windows, Linux, Web, iOS, Android.  
* **Ownership, Cost & Development Activity:** In active development (defaults to Nice to Have), Works offline, Can be self-hosted, Open source (OSI), Subscription-free, End-to-end encrypted (E2EE), Plain-text / Markdown export.  
* **Granular Features (grouped by Authoring, Views, Storage & Sync, Collaboration & AI):** Each row includes an icon and a one-line plain-English description clarifying distinctions (e.g., Hosted cloud storage vs. Cross-device sync; Collaboration & sharing covering both real-time and async with explicit tool-level caveats).

### **Filtering & Scoring Algorithm**

* **Must Have:** Eliminates tools that lack the requirement (weight 3× in Match Score for partial/caveat nuances like plugin or paid add-ons; if Subscription-free is also Must Have, paid-only add-ons are eliminated/zeroed).  
* **Nice to Have:** Never eliminates tools; contributes weight 1× to Match Score and surfaces explicit caveats when missing or partial.  
* **Don't Care:** Ignored (weight 0).

**Edge Case:** If Must Have selections reduce the candidate pool to zero, the UI surfaces one-click relaxation buttons ("Downgrade X to Nice to Have (+N tools)") ranked by how many candidates each unlocks.

For feature entries, support levels map to a multiplier:

| Support Level | Default Multiplier | Multiplier if Subscription-Free is Must Have |
| :---- | :---- | :---- |
| `native_free` | 1.00 | 1.00 |
| `native_paid` | 0.75 | 0.00 |
| `plugin` | 0.65 | 0.65 |
| `self_hosted_only` | 0.50 | 0.50 |
| `limited_buggy` | 0.25 | 0.25 |
| `none` | 0.00 | 0.00 |

**Formula:** `Match Score = (Sum of (weight_i * multiplier_i) / Sum of weight_i) * 100`  
**Activity Penalty:** Unless "In active development" is set to Don't Care, tools flagged as `slowing` receive a −5% penalty, `maintenance_mode` receives −15%, and `abandoned` receives −30%.

## **4.2 Results & Directory Datatables**

Both **Quiz Results (`/results`)** and the **Directory (`/tools`)** render a shared, high-density sortable/filterable datatable (not cards):

1. **Columns:** Compare checkbox, Match % (on Results), Tool (self-hosted icon, tagline, platforms), Activity (status badge, last release date, 90d commits), Pricing, License, Offline, Self-Host, dynamic Feature columns, Lock-in Risk, and an expandable `+` drawer.  
2. **Expandable Row Drawer:** Reveals "Why It Fits", explicit caveats with primary `source_url` links, warning-level `trust_notes`, and links to the tool's full profile (`/tools/<slug>`) and website.  
3. **Inline Filtering & Sorting:** Instant keyword search, Activity/Platform/Pricing/License dropdowns, Offline/Self-Host toggles, and clickable sort headers.  
4. **URL State Sharing:** Quiz selections encode compactly into `/results?pmh=...&cmh=...&fmh=...&fnth=...` for bookmarking and sharing.

## **4.3 Tool Profiles & Side-by-Side Diff Comparison**

* **Tool Profile (`/tools/<slug>`):** Prerendered page showing self-hosted app icon, audited trust notes, quick facts, grouped feature matrix with icons and per-field "Flag outdated info" links, and migration summary.  
* **Compare View (`/compare?tools=obsidian,logseq,anytype`):** Side-by-side matrix supporting 2–4 tools with a "Show differences only" toggle that hides identical rows so users focus strictly on trade-offs.

## **4.4 Migration Matrix (/migrate)**

A dedicated view answering "I'm currently using Tool X and want to leave—where can I go?"

* Users select their current tool.  
* The app intersects the source tool's `export_formats` with every candidate tool's `import_formats`, highlighting clean plain-text migration paths versus lossy proprietary exports.

# **5\. Automated Development Tracking & Governance**

## **Weekly Telemetry Pipeline (GitHub Actions)**

A scheduled workflow runs every Sunday (`0 6 * * 0`) and executes three scripts:

1. **Repository Poller (Open Source):** Queries GitHub/GitLab REST APIs for every tool with a `repo_url`. Updates `last_release_date`, `commits_90d`, and `open_closed_issue_ratio`.  
   * *Auto-status rules:* If no release or commits for 180+ days, flag `slowing`. If 365+ days, flag `abandoned` and open a maintainer review issue.  
2. **Changelog & Pricing Watcher (Closed Source):** Fetches `changelog_rss` for the latest publication date. Computes a normalized text hash of `pricing_url` (stripping dynamic timestamps/nonces); if the hash changes, opens a GitHub Issue tagging the tool for manual pricing audit.  
3. **PR Generation:** If telemetry fields changed, the Action commits updates to a branch (`bot/telemetry-YYYY-MM-DD`) and opens a single pull request. Merging triggers a Cloudflare Pages rebuild.

## **Weekly Discovery Radar (GitHub Actions)**

A scheduled workflow runs every Sunday (`0 7 * * 0`) to surface emerging PKM software without auto-publishing unverified entries:

1. **GitHub Topic & Traction Scan (`scripts/discover-tools.ts`):** Searches GitHub repositories tagged `pkm`, `note-taking`, `knowledge-base`, `second-brain`, and `local-first` meeting minimum star/activity thresholds.  
2. **Deduplication:** Filters out tools already present in `/data/tools/*.json` (by repo URL or domain) as well as explicitly declined repos listed in `/data/ignored.json`.  
3. **Candidate Digest Issue:** Opens or updates a GitHub Issue (`discovery-digest`) listing newly spotted candidates with repo URL, homepage, stars, license, and last push date for human review.

## **Community Contribution & Verification Flow**

* Every tool profile and feature cell has a **"Flag outdated info"** button pre-populating `.github/ISSUE_TEMPLATE/flag-outdated-info.yml` (Tool Slug, Field Name, Current Value, Proposed Value, and Evidence URL).  
* The directory and footer link to a **"Suggest a tool"** issue form (`.github/ISSUE_TEMPLATE/suggest-tool.yml`) for community nominations.  
* Contributors comfortable with Git can submit direct PRs editing or adding `/data/tools/<slug>.json`. A CI workflow (`.github/workflows/ci.yml`) runs Zod schema validation, unit tests, typecheck, and static build verification before allowing merge.

# **6\. Non-Functional Requirements**

* **Performance:** Initial page load under 150 KB; client-side quiz scoring and directory filtering under 50 ms on mid-range mobile devices; Lighthouse Performance and Accessibility scores \>= 95\.  
* **Privacy:** Zero cookies, zero analytics scripts, zero external font CDNs (self-host fonts).  
* **Maintainability:** Strict TypeScript throughout; 100% unit test coverage on the scoring engine and schema validator so rule tweaks cannot silently break rankings.

# **7\. Phased Rollout**

| Phase | Scope | Exit Criteria |
| :---- | :---- | :---- |
| **Phase 1: MVP** | Schema \+ Zod validator, initial 25–30 tools migrated from the comparison sheet, 2-stage quiz, client-side scoring, results page with caveats, URL state sharing. | Live on Cloudflare Pages; all 30 tool profiles have verified source links. |
| **Phase 2: Directory & Diff** | Filterable /tools directory, side-by-side /compare view with "differences only" toggle, "Flag outdated info" GitHub Issue templates. | Users can browse, filter, and diff any 2–4 tools directly. |
| **Phase 3: Telemetry** | Weekly GitHub Actions pipeline for OSS repo polling, RSS changelog checks, and pricing page diff alerts. | Automated telemetry PRs run cleanly for 4 consecutive weeks. |
| **Phase 4: Stacks & Migration** | 2-tool stack recommendation toggle and /migrate export/import matrix. | Conflicting quiz profiles surface valid paired stacks; top 15 tools have verified migration paths. |

