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

* **Frontend:** Static-generated TypeScript web app (SvelteKit with adapter-static or Astro), styled with Tailwind CSS.  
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

## **4.1 Two-Stage Recommendation Quiz**

### **Stage 1: Hard Dealbreakers (Binary Filters)**

Presented first to eliminate incompatible tools before scoring begins. Every active constraint removes non-matching tools from the candidate pool:

* **Required Platforms:** Multi-select (e.g., selecting Android immediately drops Apple-only tools).  
* **Budget Ceiling:** Free only, one-time purchase allowed, or subscription allowed.  
* **Privacy & Ownership:** Require local storage, require true E2EE, or require an OSI-approved open-source license.  
* **Offline Access:** Require offline-first operation.  
* **Health Floor:** Exclude abandoned tools (checked by default).

**Edge Case:** If hard filters reduce the candidate pool to zero, the UI displays which single constraint eliminated the most tools and offers one-click relaxation.

### **Stage 2: Workflow & Preference Questions (Weighted Scoring)**

8–12 behavioral questions that map user habits to schema attributes without forcing beginners to know PKM jargon:

* **Structure preference:** Documents/folders vs. nested bullets vs. structured tables/objects vs. visual spatial boards.  
* **Tinkering tolerance:** "Works out of the box" vs. "Happy to install plugins and configure."  
* **Upkeep style:** Manual filing/linking vs. automated capture and AI retrieval.  
* **Views needed:** Multi-select importance (None / Nice to have / Must have) for Kanban, Calendar, Canvas, Graph, and Code blocks.  
* **Collaboration scope:** Strictly solo vs. occasional sharing vs. real-time team editing.  
* **Ecosystem & AI:** Interest in local/cloud AI Q\&A, voice/meeting capture, or external API/MCP tooling.

### **Scoring Algorithm**

Each preference question outputs a list of `(feature_or_attribute, weight)` pairs where weight is 1 (nice to have) or 3 (high priority).  
For feature entries, support levels map to a multiplier:

| Support Level | Default Multiplier | Multiplier if User Chose "No Tinkering" | Multiplier if User Chose "Free Only" |
| :---- | :---- | :---- | :---- |
| `native_free` | 1.00 | 1.00 | 1.00 |
| `native_paid` | 0.75 | 0.75 | 0.00 |
| `plugin` | 0.65 | 0.25 | 0.65 |
| `self_hosted_only` | 0.50 | 0.10 | 0.50 |
| `limited_buggy` | 0.25 | 0.15 | 0.25 |
| `none` | 0.00 | 0.00 | 0.00 |

**Formula:** `Match Score = (Sum of (weight_i * multiplier_i) / Sum of weight_i) * 100`  
**Health Penalty:** Tools flagged as `slowing` receive a \-5% tie-breaking penalty; `maintenance_mode` receives \-15%.

### **Optional 2-Tool Stack Recommender**

When a user's high-priority answers create structural conflict (e.g., high weight on both Gantt/Calendar task scheduling and Local-first networked graph), the engine offers a toggle: "Show best 2-tool stacks." It pairs the top-scoring tool from `task_manager` with the top-scoring tool from `pkm_networked` that share compatible platforms and export/integration paths.

## **4.2 Results & Explainability View**

Each recommended tool card renders:

1. **Match Percentage & Health Badge** (e.g., 88% Match · Active · Verified Dec 2026).  
2. **Why It Fits:** Top 3 highest-weighted attributes that scored 1.0.  
3. **Explicit Caveats:** Any user-weighted feature that scored below 1.0 (e.g., "Cross-device sync is a paid add-on; Kanban requires a community plugin"), plus any warning-level `trust_notes`.  
4. **Action Bar:** "Add to Compare" checkbox, external website link, and link to the tool's full profile page.

Quiz answers encode into the URL (e.g., `/results?p=win,and&b=free&w=...`) so users can share or revisit their exact recommendation state.

## **4.3 Directory & Side-by-Side Diff Comparison**

* **Directory View (/tools):** Full searchable table and card grid with faceted filters for every schema field, sortable by Name, Learning Curve, Last Release Date, or Lock-in Risk.  
* **Compare View (/compare?tools=obsidian,logseq,anytype):** Side-by-side matrix supporting 2–4 tools. Includes a "Show differences only" toggle that hides identical rows so users can focus strictly on trade-offs.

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

## **Community Contribution & Verification Flow**

* Every feature cell and tool profile has a "Flag outdated info" button.  
* Clicking it opens a pre-populated GitHub Issue form with structured fields: Tool Slug, Field Name, Current Value, Proposed Value, and Evidence URL (Required).  
* Contributors comfortable with Git can submit direct PRs editing `/data/tools/<slug>.json`. A CI check runs Zod schema validation and verifies that all URLs return HTTP 200 before allowing merge.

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

