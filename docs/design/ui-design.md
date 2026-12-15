# Faults-lab UI — Design Doc

This is the design spec for the faults-lab control-plane UI. It is the visual and interaction layer on top of **manteion-go**: the single operator pane for configuring rules, driving experiments, inspecting runs, and reading latency decompositions. It does not replace `zeus-go`'s API or `atropos-go`'s SDK surface — it is the human control cockpit over them.

> **Scope of this document.** Information architecture, design language, token system, component inventory, per-screen specs, and a gap list. Component implementations live in code (`manteion-ui/` — not yet scaffolded). The Figma file `MicroService Fault Testing Kit (Copy)` is the visual source of truth for structure.

---

## 1. What the UI is for

The UI has exactly one user: the operator of a faults-lab environment running against `service-beds` (or a similar target). Their workflow is the **experiment loop** from `VISION.md`:

1. Observe live service behavior under load (Grafana panels, services health).
2. Hypothesize a bottleneck ("productcatalog contributes to checkout tail").
3. Configure rules — cache-box modes, fault injections — targeting specific services/workflows.
4. Launch an experiment with phases: baseline → isolation-1a/1b/2a/2b → combined.
5. Read live observability during phases (Grafana p99, RPS, error rate, cache-hit rate).
6. Refine and repeat.

Every screen serves one of those six steps. If it doesn't, it doesn't ship.

---

## 2. First-class objects

The UI's navigation and screens are shaped directly by manteion's and zeus's domain objects. **Faults** are a library of named primitives; **Rules** are the application layer that references them. This is a UI-layer split — the scaffolded `Rule.Fault: json.RawMessage` becomes `Rule.FaultId` or `Rule.CacheBoxMode` once Faults are promoted to first-class.

| Object | Owner | Endpoint root | UI surface |
|---|---|---|---|
| **Service / SDK instance** | manteion | `/api/v1/sdk/*` | Services list, health, rule-version lag |
| **Fault primitive** | manteion | `/api/v1/faults/*` (new) | Faults library — inline / network / resource specs |
| **Rule** | manteion | `/api/v1/rules/*` | Rule editor — pick Fault from library **or** cache-box mode, plus match criteria |
| **Workflow** | zeus (via proxy) | `/api/v1/zeus/workflows/*` | Workflow list, DSL v2 tree editor |
| **Dataset** | zeus | `/api/v1/zeus/datasets/*` | Dataset list, pool preview, upload |
| **Experiment** | manteion | `/api/v1/experiments/*` | Experiment list, new-experiment wizard (phase plan), detail with phase timeline, Grafana pane |
| **Phase** | manteion | `/api/v1/phases/*` (+ `/api/v1/zeus/runs/*` for live run state) | Phases list + detail — the logical unit of operation; one zeus run/attack per phase workflow |
| **Grafana panel** | external | Grafana `d-solo` iframe | Embedded live perf view (p99 / RPS / error rate) |

**Not in the UI (yet):** latency decomposition math, Δ-tables, interaction matrices. The decomposition formula (`Δ_service = baseline − frozen`; superadditivity checks) rests on assumptions that are still being validated; rendering numbers off that math implies confidence the platform does not yet have. Once the research is settled, the Decomposition tab returns to Experiment detail — until then, do not expose the math.

---

## 3. Information architecture

Two navigation layers: a persistent **black sidebar** (scope switch) and a **topbar** per screen (context + primary action).

```
Sidebar (black, 240px):

  Faults Lab                       ← product mark
  online-boutique ▾                ← environment switcher (kustomize overlay)

  ── Observe ──
  Dashboard
  Services                         ← SDK instances; rule-version lag

  ── Configure ──
  Rules                            ← wire Faults / cache-box to services
  Faults                           ← library of fault primitives
  Workflows
  Datasets

  ── Run ──
  Experiments
  Runs
  Attacks

  ── Settings ──
  Environments
  Tokens / access
```

The three groups map to the experiment loop: **Observe** is "what is the system doing right now," **Configure** is "what am I going to change," **Run** is "drive load and read results."

Routes (React Router):

```
/dashboard
/services                 /services/:id
/rules                    /rules/:id
/faults                   /faults/:id
/workflows                /workflows/:id
/datasets                 /datasets/:id
/experiments              /experiments/new          /experiments/:id
/phases                   /phases/:phase_id          (/runs* redirects here for one release)
/settings/environments
```

---

## 4. Design language

**Ethos.** Control-plane tool, not a marketing site. Zero visual flourish. High information density. Monospace for any identifier, code, or latency number. The reader is looking at a dashboard for long stretches — the UI should disappear.

**Palette:**

- **Black sidebar** (`#0A0A0A`) with off-white text. No brand color on the sidebar except the active nav item's left border accent.
- **White canvas** (`#FFFFFF`) for the main page. Zinc-scale borders and muted backgrounds only (`#E4E4E7` border, `#F4F4F5` muted).
- **Blue primary** (`#2563EB`, Tailwind `blue-600`). Used on buttons, the active sidebar item's accent bar, and in-focus ring. Never used for chrome or decoration — only actionable affordance.
- **Status ramp:** healthy `#16A34A` (green-600), degraded `#CA8A04` (amber-600), down `#DC2626` (red-600). Matches Tailwind's semantic colors — paired with a filled dot, never used on large regions.

**Typography.** Inter for UI, JetBrains Mono for identifiers/code/latency numbers. Tailwind type ramp (`text-xs` through `text-3xl`). Line-heights come from the ramp, never override manually.

**Shape.** Tailwind default radius (`0.5rem` / 8px) for buttons and cards. `0.375rem` / 6px for inputs. No shadows except `shadow-sm` on elevated dialogs.

**Density.** 8-pt grid. Card padding 24 (6×4). Row height in tables 48. Section gaps 24.

**Motion.** None except focus-ring transitions and the dialog enter (opacity + 4px translate, 150ms). Live-run counters update via SSE with no animation — they just change.

---

## 5. Token system

Variables are defined in Figma and mirror the shadcn CSS variable convention so the implementation is a direct lookup from `globals.css`.

### 5.1 Color (single mode; dark mode is Phase 2)

| Token | Value | Tailwind ref | Figma scope |
|---|---|---|---|
| `background` | `#FFFFFF` | `white` | FRAME_FILL, SHAPE_FILL |
| `foreground` | `#0A0A0A` | `zinc-950` | TEXT_FILL |
| `card` | `#FFFFFF` | `white` | FRAME_FILL |
| `card-foreground` | `#0A0A0A` | `zinc-950` | TEXT_FILL |
| `popover` | `#FFFFFF` | `white` | FRAME_FILL |
| `popover-foreground` | `#0A0A0A` | `zinc-950` | TEXT_FILL |
| `primary` | `#2563EB` | `blue-600` | FRAME_FILL, SHAPE_FILL |
| `primary-foreground` | `#FFFFFF` | `white` | TEXT_FILL |
| `secondary` | `#F4F4F5` | `zinc-100` | FRAME_FILL, SHAPE_FILL |
| `secondary-foreground` | `#18181B` | `zinc-900` | TEXT_FILL |
| `muted` | `#F4F4F5` | `zinc-100` | FRAME_FILL, SHAPE_FILL |
| `muted-foreground` | `#71717A` | `zinc-500` | TEXT_FILL |
| `accent` | `#F4F4F5` | `zinc-100` | FRAME_FILL |
| `accent-foreground` | `#18181B` | `zinc-900` | TEXT_FILL |
| `destructive` | `#DC2626` | `red-600` | FRAME_FILL, TEXT_FILL |
| `destructive-foreground` | `#FFFFFF` | `white` | TEXT_FILL |
| `border` | `#E4E4E7` | `zinc-200` | STROKE_COLOR |
| `input` | `#E4E4E7` | `zinc-200` | STROKE_COLOR |
| `ring` | `#3B82F6` | `blue-500` | STROKE_COLOR |
| `sidebar` | `#0A0A0A` | `zinc-950` | FRAME_FILL |
| `sidebar-foreground` | `#FAFAFA` | `zinc-50` | TEXT_FILL |
| `sidebar-primary` | `#2563EB` | `blue-600` | SHAPE_FILL |
| `sidebar-accent` | `#18181B` | `zinc-900` | FRAME_FILL |
| `sidebar-border` | `#27272A` | `zinc-800` | STROKE_COLOR |
| `status-healthy` | `#16A34A` | `green-600` | SHAPE_FILL |
| `status-degraded` | `#CA8A04` | `amber-600` | SHAPE_FILL |
| `status-down` | `#DC2626` | `red-600` | SHAPE_FILL |

### 5.2 Radius

`sm 4`, `md 6`, `lg 8`, `xl 12`, `full 9999`.

### 5.3 Spacing (8-pt grid)

`1=4`, `2=8`, `3=12`, `4=16`, `5=20`, `6=24`, `8=32`, `10=40`, `12=48`.

### 5.4 Typography (Inter, plus JetBrains Mono for `font-mono`)

| Token | Size / line-height | Use |
|---|---|---|
| `text-xs` | 12 / 16 | Table meta, badge, timestamps |
| `text-sm` | 14 / 20 | Body default, labels |
| `text-base` | 16 / 24 | Form input, card body |
| `text-lg` | 18 / 28 | Card titles |
| `text-xl` | 20 / 28 | Section headings |
| `text-2xl` | 24 / 32 | Page title |
| `text-3xl` | 30 / 36 | Dashboard top-line stat |
| `font-mono-sm` | 13 / 20 JetBrains Mono | IDs, durations, percentiles |

---

## 6. Component inventory

Built to the Manteion design system on shadcn, Radix and Tailwind token keys (`src/components/ui/` for primitives, `src/components/` for domain pieces). Focus is the base layer's 2px `ring` outline; text never takes opacity.

| Component | Variants | Notes |
|---|---|---|
| **Button**, **IconButton** | `primary` (`default`) \| `secondary` \| `outline` \| `ghost` \| `destructive` \| `link` × `xs` 24 / `sm` 28 / `md` 36 / `lg` 40 / `icon` | `type="button"` by default; `loading` keeps the label and focus and sets `aria-busy`; `href` renders a link. IconButton is named by its label and shows the same words as a tooltip; 44px below 900px and on touch. |
| **Link** | `inline` \| `standalone` \| `muted`; `arrow`, `external` | Router `Link` (typed `to`/`params`) or `TextLink` for plain hrefs; inline links stay underlined. |
| **Field**, **Label** | vertical / horizontal | Field wires the label's `for`, `aria-describedby` (error, then help), `aria-invalid` and `aria-required` onto its one control. |
| **Input**, **Textarea** | `md` / `sm`; mono; invalid; read-only | 14px body type; `input` edge; leading icon and clear button on Input. Textarea is mono on the sunken well unless `mono={false}`. |
| **Select** | `md` / `sm`; mono; groups; second lines | Radix; the one option list (no native `<select>` remains). Tab closes the list and moves on; options carry `data-value`. |
| **Combobox** | `md` / `sm`; mono; groups | Type-to-filter input plus listbox (WAI-ARIA 1.2, `aria-activedescendant`) for long lists such as services; built and tested, not yet used by a screen. |
| **Checkbox**, **RadioGroup**, **Switch** | checkbox indeterminate; radio `default` / `card`; switch `md` / `sm` | Labels and descriptions wired by id; 24px hit areas. |
| **StatusPill** | `tint` / `plain`; kinds healthy, degraded, down, unknown, running, completed, failed, pending, paused, stopped, live | Every status shows a glyph and its word; phase and experiment statuses keep their own words (draining, skipped, planned, cancelled) through `lib/status-kinds.ts`. |
| **Badge** | `neutral` \| `outline` \| `primary` \| `destructive` \| `count` \| `simulated`; status variants | Status variants render a StatusPill. |
| **Status dot** | healthy / degraded / down / unknown / complete / running / stopped | Shows its word, or with `label={false}` is an image named by it. |
| **Phase pill** | family baseline / isolation / combined; pill or chip | Family by shape (outline, solid, striped; from the name's prefix or `family`), status by glyph; pending and skipped dashed; running pulses. |
| **Phase hover card** | default | StatusPill header, metrics, rules applied, frozen services, duration; opens on hover and on keyboard focus of its pill. |
| **Tooltip**, **HoverCard** | default | One 300ms tooltip provider at the root; both open at once on keyboard focus and close on Escape; content is portaled. |
| **Dialog**, **ConfirmDialog** | dialog `sm` 400 / `md` 480 / `lg` 640 | Focus starts on the first field and returns to the opener; close button last. ConfirmDialog is an `alertdialog`, starts on Cancel and reads its warning through `aria-describedby`. |
| **Toast** | success / info / error | `toast()` into the one `<Toaster />` mounted at the root; success and info close after 5 s unless hovered or focused. |
| **EmptyState**, **Skeleton** | empty / no-results / no-data / error; lines, circle | Skeletons appear after 300ms and shimmer at the pulse duration. |
| **CodeBlock**, **InlineId**, **CopyButton** | block / inline | Ids cut in the middle with the full value for screen readers; "Copied" announced in a polite live region. |
| **Card** | default | Padding 24, border `border`, radius 8. Slots: header / content / footer. |
| **StatCard** | default; delta good / bad / neutral; simulated; loading / empty / error | Mono-label caps label, 32px display value with its unit in muted text, a signed change (true minus) coloured by tone (up good, down bad by default). `simulated` puts the "Simulated" badge top right in place of the icon. Loading shows skeletons; empty and error show "—" with "No data for this range" or the error in `destructive`. Used on the Dashboard, the run page and the phase page. |
| **SparklineTile** | default; simulated; loading / empty | A StatCard with a decorative 36px sparkline (1.75px line, 14% area, a dot on the latest sample) under the value; the change is neutral unless told otherwise; empty keeps the height with a dashed baseline. The Dashboard's Observability row. `ObservabilityCard` and `MiniBars` remain as thin wrappers over SparklineTile and Sparkline. |
| **Table**, **DataTable** | primitives; DataTable `compact` 36px / `comfortable` 48px rows | Primitives: sticky mono-label header band on `surface-sunken` with a `border-strong` underline; sortable heads are buttons with `aria-sort`; clickable rows stay rows (a tab stop, Enter or Space opens), the selected row has `aria-selected`, `primary-muted` and a 2px `primary` bar; cells can be numeric, fit, truncated or cut in the middle (ids, with the full value for screen readers). DataTable adds the frame, one scroll area under the sticky header, a toolbar (search, filters, a polite count such as "6 of 14 rules"), skeleton rows while loading (`aria-busy`), and empty and no-results states inside the frame. Rules uses DataTable; other lists keep the primitives until they move. **FilterChip** (pressed with a check and tint) is built for the Faults list. |
| **MetricRangeSelector** | ranges `5m` `15m` `30m` `1h` `6h`; Live | A segmented control: a radio group named "Time range" (each range reads "Last 30m", arrow keys move and select), then Live as a toggle button. `showLive={false}` hides Live. |
| **TimeSeriesChart** | card / bare; loading / empty / error; simulated | Hand-drawn SVG: y axis from zero with four round ticks, phase bands (the fault band tinted), series 1 and 2 solid and dashed from 3, line ends labelled for three series or fewer, otherwise a legend. The plot is `role="img"` with a summary; Tab then ← → Home End move a readout announced in a polite live region, Escape hides it; "View as table" lists every sample at the precision it was recorded with. |
| **PhaseComparison** | plain / fault / pending bars | One metric per phase with its value on every bar and its change against the first phase; built and tested, not yet used by a screen. |
| **GrafanaPanel**, **GrafanaButton**, **PrometheusErrorBanner** | default | Operator build only: none renders when `VITE_USE_MOCK` is on, and Grafana appears only with `VITE_GRAFANA_URL`. |
| **AppShell** (`layout/shell.tsx`, `sidebar.tsx`, `sidebar-item.tsx`) | sidebar / rail / drawer | A fixed frame: the window never scrolls, each page body does. Sidebar 240px, a 56px icon rail on request; below 900px an app bar and a Radix Dialog drawer. |
| **Sidebar item** | default / active; rail | Router link with `aria-current="page"`; active = `sidebar-accent` row and a 2px `sidebar-primary` bar. In the rail the glyph alone, named by `aria-label` and a tooltip. |
| **PageHeader** (`layout/topbar.tsx`) | crumbs, mono title, meta, actions, tab band | 56px and sticky. The environment, then ancestors, then the page's only `h1`; sets the document title. Below 900px a back link replaces the crumbs. |
| **ListDetail**, **DetailPanel** (`layout/list-detail.tsx`) | split / overlay / full | List and panel scroll on their own. Split from 1200px, an overlay at 900–1199px (non-modal Radix Dialog), full screen below 900px (modal). Escape and the close button close it; focus returns to the row. |
| **DemoNotice** (`layout/demo-notice.tsx`) | bar / card; compact | Mock build only. An `info` glyph, never a status dot; no dismiss control. Every word in `layout/demo-copy.ts` (`DEMO_COPY`, `simulated` and `live` sets). |
| **Tabs** | default | Underline tabs. Used on experiment detail (Overview / Phases / Decomposition / Logs). |
| **Latency histogram sparkline** | default | 80×24 inline sparkline of latency p50/p95/p99. |

Tabular figures are not set on the body (Inter's tabular feature widens the hyphen); numbers that change in place or must align set `tabular-nums`, and mono values have them already.

---

## 7. Screen specs

### 7.1 App shell

- **Sidebar.** 240px with the mark, `Manteion`, the environment and the nav sections. It collapses to a 56px icon rail on request, with the button in its foot or the `[` key (ignored while typing); the choice is remembered in `localStorage` under `manteion:sidebar-collapsed`.
- **Below 900px.** An app bar with a menu button, the mark and the page title replaces the sidebar; the menu opens the sidebar as a drawer (Radix Dialog, focus trapped). Escape, the backdrop, the close button or a nav item closes it, and focus returns to the menu button.
- **PageHeader.** 56px and sticky on every page: `online-boutique / ancestors / title`, the title being the page's only `h1` (object pages show their id in mono). It sets the document title to `<title> · Manteion` (`Page not found · Manteion` for unknown paths; the landing page stays `Manteion`). Below 900px a back link to the nearest ancestor replaces the crumbs, and the header wraps and the title is never cut: the title group takes the title's whole width, so the meta and actions move to a second row when they do not fit beside it, and a title longer than the row wraps. An optional tab band under the header holds a page's views (the experiment page's Overview, Phases and Observability).
- **Lists below 900px.** Record lists keep only their identifying column and their status or primary control (DataTable's `hideBelow: "nav"`, or `max-nav:hidden` on plain tables); the other values stay one tap away in the row's panel or page, so no list scrolls sideways. Data previews whose columns are the data (dataset sample rows, workflow JSON) still scroll inside their frame. There is no "built for desktop widths" notice.
- **List and detail.** Rules, Faults and Services use ListDetail: the panel sits beside the list from 1200px, slides over it at 900–1199px and fills the area under the page header below 900px. The open item is the `selected` search param (`new` for a draft), so a reload or a shared link reopens it and Back closes it. Escape or the close button closes the panel and focus returns to the row. A `selected` id that names nothing shows a not-found state with Clear selection.
- **DemoNotice.** Mock build only: one line above every console page (label, detail, About link; the detail drops below 640px) and a card on the landing page at `/#about`. Every word lives in `src/components/layout/demo-copy.ts`.

### 7.2 Dashboard

Purpose: one glance at "is the platform healthy, is anything running, what's the most recent activity."

**Top row — 4 StatCards:**
- Failing services (`status = down` count)
- Active experiments (`status ∈ {running}` count, with experiment names)
- Experiments queued
- Active faults (count of enabled fault/cache-box rules, with breakdown by type: inline/network/cache-box)

**Observability row — 4 SparklineTiles** (request rate in req/s, p99 latency, error rate, cache-box hit rate) with a MetricRangeSelector (5m, 15m, 30m, 1h). In the mock build every number tile on the page carries the "Simulated" badge, the heading is "Observability" rather than "Live observability", Live is hidden and nothing mentions Grafana. Operator builds keep "Live observability" with the subtitle `Prometheus · <namespace>`, offer Live, show the Prometheus error banner on a failed query, and put an "Open in Grafana" button on each tile only when `VITE_GRAFANA_URL` is set.

Tile footers name their scope and the selected range in one line (`platform total · last 1h`, `checkout workflow · last 15m`, `all services · last 30m`); a footer too long for its tile is cut with an ellipsis and keeps its full text in `title`, so every tile's value row lines up.

**Middle row — Recent experiments** (an h2 section with "View all →" to `/experiments`, and the Simulated badge in the mock build):
- a DataTable: Experiment (a link to its run) · Workflows · Phase · Started · Duration · Progress · Status, the status as a plain StatusPill (glyph and word: "Completed", "Planned", "Cancelled"). Below 900px only Experiment and Status show.
- Each row is an experiment, not an individual zeus run. Skeleton rows while loading; an empty state when empty or failed.

**Bottom row — Services panel** ("11 services", "View all →" to `/services`, Simulated in the mock build):
- ServiceRows: a status glyph whose word is read before the full mono name, a sub-line, and the request rate in whole req/s on the right. Sorted by status (down, degraded, unknown, healthy), then name. Skeleton rows while loading. The Prometheus explanation shows in operator builds only.

Remove from current mockup: "Failing Services 1" as a card-inside-a-card pattern. The red/green dots on the services table carry that signal.

### 7.3 Services (new — currently implicit)

- Left: services table (all registered SDK instances, one row per instance-id, grouped by service).
- Right, on row-select: **Service detail panel** — version, address, last poll, rule-version lag, active rules list, recent runs that touched this service.
- Primary action: "Kill switch" (`POST /api/v1/rules/disable-all?service=X`, when that endpoint ships).

### 7.4 Rules (replaces "Fault Inject")

The "Fault Inject" screen today conflates "create a rule" with "run an experiment." Split them: this screen is purely **CRUD over `Rule`**, and rules reference fault primitives from the Faults library.

- Header with "New rule" (primary blue).
- Left: rule table (a DataTable) — Rule (name and subtitle) · Service · Target · Match priority · Status (enable switch). The list is sorted by name, ascending, when the URL has no sort; the header cycles ascending → descending (`sort=name&dir=desc`) → back to the default with no params. Below 900px only Rule and Status show, and the Rule cell's second line names the service in mono. Target is a TargetBadge: a neutral mono badge with a glyph per target, never coloured. The rule panel shows a form skeleton while it loads. Filter by service from the toolbar (`service=<name>`), search by name or service (kept local), and a polite count ("6 of 14 rules"). Sort and filter survive opening and closing a rule and a reload; unknown values are ignored. Skeleton rows while loading; "No rules yet." with New rule, or a no-results state naming the filters with Clear filters.
- Right, on select: **Rule editor panel**:
  - Name, Service (select), Enabled switch, Priority (int).
  - **Target** — radio: "Apply a fault" → Fault-primitive picker (from Faults library, with inline preview of params); or "Cache-box mode" → radio of passthrough / replay / replay-with-delay.
  - Match — InjectionPoint radio (any / ingress / egress / transient / custom), Labels key-value list.
  - Actions: Save · Test-push · Delete.

"Test-push" dry-runs a rule against a named SDK instance and returns the decision trace — useful for verifying label matching before enabling the rule in prod.

### 7.4a Faults (new)

Library of reusable fault primitives. A fault primitive is a named, parameterized spec (type + params) that one or more rules reference.

- Left: faults table, the same DataTable pattern as Rules — Name (mono, with "1 rule uses this" / "3 rules use this" under it) · Type (a TargetBadge: inline / network / resource) · Params summary · Used by. Sorted by name by default (`sort`, `dir` in the URL); filter chips Inline, Network and Resource with counts (`type=` a comma list in the URL; none pressed shows all), a search by name or type, and the count ("2 of 5 faults"). Below 900px only Name and Type show. Skeleton rows while loading; "No faults yet." with New fault; a no-results state naming the filters with Clear filters.
- Right, on select: **Fault editor panel** — Name, Type tabs (Inline | Network | Resource), per-type fields:
  - **Inline:** latency (ms + jitter), http-error (status), hang (duration).
  - **Network:** toxic type (RST / blackhole / loss / throttle / drip), per-toxic params. Runs via the TCP proxy.
  - **Resource:** CPU stress %, I/O rate, memory MB. Uses cgroup-aware stress.
  - Ramp — linear up/down phase durations (applies to all types).
  - Description (textarea) — free-text rationale for anyone reading the library.
- "Used by" section lists rules that reference this fault primitive — editing the primitive propagates to all referencing rules on the next SDK poll.

### 7.5 Workflows

- Grid of workflow cards — Name · targets (chip list) · `estimated_rps_per_vu` · Updated.
- On click: **Workflow detail** — two-pane view. Left: tree view of the DSL v2 (sequence/parallel/delay/optional/request nodes, collapsible). Right: selected-node property inspector (path, method, body, variants, extracts, delay). Every inspector field, the wait policy included, is read-only: the workflows API has no update call.
- A k6 workflow's rate is an arrival rate of journeys, each making several requests, so it reads "3 journeys/s"; a vegeta attack's rate reads "N req/s". The card's estimate reads "est. req/s per VU".
- Toolbar: "Validate against dataset" (picks a dataset, calls `POST /workflows/{id}/validate`).
- Existing "service dependency graph" popup stays, now as a **secondary** view under a tab labeled **Topology** — it's derived from `targets[]` + OTel trace discovery, not part of the editable DSL.
- "Add step" modal (the cURL-style editor in the current mockup) gets replaced by the tree editor's "insert request node" action — but the cURL import remains as a quick-path dialog: paste a cURL, get a populated request node.

### 7.6 Datasets (new)

- List view: Name · Pools (chip list with counts: `users: 10,000`, `products: 250`) · Size · TTL · Created.
- Detail: pool-level tab strip, sample rows table, "Upload NDJSON" button, "Use in run" inline launcher.

### 7.7 Experiments

**List view:** Name · Status (draft / running / complete / failed) · Phases (mini timeline of colored pills) · Started · Duration · Created by.

**Detail view.** The PageHeader carries the id (mono), the status and the lifecycle actions; its tab band holds Overview, Phases and Observability (a Radix tab list named "Experiment views", each view a labelled tab panel). Loading shows skeleton tiles; a failed load shows an error state under the same header.
1. **Overview** — in this order: RunProgress while a phase is in flight (a PhasePill track in run order, each pill linked to its phase, the active phase's StatusPill with "Phase 2 of 3 · name", and its time-based progress with the percentage as text); for the demo's sample experiment only (mock build), the sample panel; then the summary (name, description, hypothesis, services targeted in mono), the stat tiles (Phases, Requests as an exact count "2,495", Error rate with the one percent format the charts use, Worst p99 with its phase) and the Plan and Results cards. Nothing auto-scrolls or switches tabs when a run completes.
   - **The sample panel.** A PhaseComparison of browse p95 per phase, built from the phases' stored results (the engine stores the recorded figures when it replays), subtitled "Recorded on 2026-08-25" and captioned "3 × 120 s, replayed fast" once every phase has replayed the recording. The Simulated badge follows the completed phases: it shows only when a completed phase holds generated numbers, so recorded figures are never labelled simulated while the run is in flight, and nothing is labelled before any phase ends. Under it a plain note: "Replay of a run recorded on 2026-08-25: 3 × 120 s of browse load at 3 journeys/s, played back fast, 8 s per phase here", with the exact request count once complete. When the run completes with every phase recorded, a "What you just saw" card gives the three p95 values and the change, why p95 pays the delay about seven times over, and next steps: the landing page's figures (`/#measured`), the rule, its fault and each phase. The words live in `SAMPLE_RUN_COPY` (`demo-copy.ts`); the service name is set in mono. Switching views resets the body to its top.
   - In the mock build a phase the engine drives is measured against its 8 s step ("3 s / 8 s · 38%"), not its planned 120 s.
2. **Phases** — phase timeline editor. Rows are phases (`baseline`, `isolation-1a`, `isolation-1b`, `isolation-2a`, `isolation-2b`, `combined`). Columns are: Rule state (what atropos rules apply), Workflow, Dataset, VUs, Duration, Status pill. Drag to reorder. "Add phase" inserts a configured row.
3. **Observability** — per-phase charts on the planned timeline, one band per phase (the fault phase tinted): Latency (p95 and p50), Request rate and Error rate. Each finished phase contributes one value at the middle of its window, because a phase reports one summary when it ends; no per-interval series is drawn or made up. Every measured value is drawn as a point, so a run with one finished phase still shows its figures; a band too narrow for its name is left unlabelled. Before any phase ends the tab says "No completed phases yet"; while finished phases' results load the charts show their loading state, and a failed fetch says "Couldn't load phase results". In the mock build the sample's recorded figures are dated ("recorded on 2026-08-25") and anything generated carries the "Simulated" badge. Operator builds with `VITE_GRAFANA_URL` show the four Grafana panels instead (see 7.10).
4. **Logs** — aggregated SSE tail across all runs in the experiment, filterable by phase.

**No Decomposition tab.** The latency-decomposition math (Δ_service, interaction matrix) is not exposed in the UI until the research assumptions are settled. See §8 for the parking-lot note.

**Add experiment dialog:** Name · Hypothesis (textarea) · Workflow (select; multi) · Targeted services (multi) · "Auto-plan phases" toggle (pre-populates baseline + one isolation per service + one combined).

### 7.7a Landing page (mock build only)

- The Online Boutique diagram has two layouts of the same six nodes, the "One process" frame and the same captions: the wide one scales to its container from 900px (at most 960px, never scrolling sideways), and a vertical one replaces it below 900px.
- "What that run measured" is the `#measured` anchor the sample run's summary links back to.
- The footer adds one factual line from the repository's own words (the operator console of faults-lab, a fault-injection testbed for microservices; five repositories under microfaults on GitHub).
- A demo build with `VITE_SITE_URL` set gets Open Graph and Twitter tags (title, the hero lead as description, url) with `public/og-image.png`, a 1200 × 630 capture of the first screen of the demo build. Operator builds get none.

### 7.8 Runs (new)

- Run detail page. Header: run ID, workflow, experiment link, phase pill, status, elapsed.
- Top row — StatCards: sent / dropped / iterations completed / p99.
- Middle: **per-step table** — step id · sent · ok · dropped · p50 · p95 · p99 · variant split.
- Bottom: **live event tail** — SSE `step.ok` / `step.drop` / `iteration.done` with filter chips. Auto-scrolling, pause on hover.
- Right panel: latency histogram per step (small charts, brushable).

### 7.9 Attacks (new)

- List: target · rate · duration · status · latency p99.
- Detail: config block, vegeta result summary, dedup-bypass stats.

### 7.10 Grafana embed pattern (cross-cutting)

Operator builds with `VITE_GRAFANA_URL` only; the mock build (the public demo) never renders a Grafana panel, link or word.

Live perf views are Grafana panels embedded as iframes (panel's `/d-solo/...` URL with `theme=light`, `orgId=1`, `from`, `to`, and `var-service` query params). The UI owns:

- **Card chrome.** Each embed is wrapped in a `Card` with a title (panel name), a muted-foreground timestamp ("showing last 30 min"), and a top-right "Open in Grafana ↗" link. No heading chrome from Grafana itself — the iframe starts at the plot.
- **Time-window control.** A shared time-window selector at the top of the page (`5m / 15m / 30m / 1h / 3h / live`) rewrites the `from`/`to` on every embedded panel. On experiment/run pages the window is auto-pinned to the run/phase boundaries.
- **Scoping.** `var-service` and `var-workflow` are passed through from the URL so the panel filters itself.
- **Failure mode.** If Grafana returns 401/403 or the iframe fails to load, swap to a card with a "Grafana unavailable — check that `GRAFANA_URL` is reachable and the panel is world-readable or the user has the viewer role" message and the raw panel URL for debugging.

**Panels embedded by default:**

| Page | Panels |
|---|---|
| Dashboard | RPS (platform) · p99 by workflow · error rate (platform) · active-fault banner |
| Service detail | p99 for this service · RPS in/out · CPU/memory from cAdvisor · error rate |
| Run detail | p99 per step (for this run's time window) · throughput · drops |
| Experiment detail / Observability tab | p99 per workflow · RPS per target service · error rate · cache-hit rate |

**Not built yet** in Grafana — the `faults-lab/experiments` dashboard will need a few panel UIDs added before the embeds render real data. Ship the UI first with stubbed iframes and an empty-state "point this panel at a Grafana URL to begin" tile.

---

## 8. Gap list — what's missing and what to build next

Ranked by how much they block the experiment loop.

**Blocking (Phase 1 UI):**
1. ~~**Experiment phase plan.**~~ Done — `/experiments/new` has the phase-plan editor (auto-plan baseline → isolation per service → combined, workflows, rules, frozen services, preflight).
2. ~~**Faults library + Rules picker.**~~ Done — Faults library screen and Rules editor with Fault picker / cache-box toggle are in Figma.
3. ~~**Run detail with live SSE tail.**~~ Superseded — `/api/v1/runs` was retired ("a run is a phase"); the Phase detail polls zeus run state every 5 s and shows time-based progress. SSE stays deferred (zeus only emits `run.state`).
4. **Services / SDK instances detail.** Today's dashboard row has `last tested`; the UI has no way to inspect a specific SDK instance's rule-version lag or kill-switch it.
5. ~~**Cache-box mode in the rule editor.**~~ Done — Rule editor has "Apply a fault" / "Use cache-box" target selector.
6. ~~**Grafana panel embeds.**~~ Done — GrafanaPanel on the experiment's Observability tab and Grafana buttons on the Dashboard tiles, in operator builds with `VITE_GRAFANA_URL` only.

**Important (Phase 2 UI):**
6. **Datasets screen.** Without it, the operator uploads via `curl` or inline JSON. OK for debugging, not OK for the product.
7. **Workflow DSL tree editor.** The v2 DSL is tree-structured. A flat step list or a cURL-per-step modal cannot express `parallel { read-a, read-b } → sequence { compose }`.
8. **Attacks surface.** Vegeta precision attacks exist in zeus; no UI.
9. **Environment switcher.** The sidebar hardcodes "online boutique." Supporting Death Star Bench requires a switch.

**Nice-to-have (Phase 3 UI):**
10. **Topology view.** The current workflow popup's dependency graph is useful but should be derived from OTel traces, not hand-drawn.
11. **Dark mode.** Token set is ready; just needs the second mode on the Figma collection.
12. **Command palette.** `cmd-k` jump to run / rule / service. Later.

**Unresolved questions (need product decision):**
- Does a non-operator role ever view this UI? If yes, we need RBAC + a read-only mode. Assume no for Phase 1.
- How does the UI scope across multiple environments (online-boutique vs deathstarbench vs stage)? Dropdown in the sidebar, one selected at a time. Server-side, that maps to a manteion deployment per environment (simpler) or a tenant column in the stores (harder).
- Kill-switch granularity: per-service, per-rule, or both? The scaffolding doc says "disable-all-rules-for-service" — that's the safe default. Expose both once the endpoint ships.

**Parked (research not ready):**
- **Decomposition view.** The `Δ_service = baseline − frozen` math and the Σ Δ_isolated vs Δ_combined interaction check rest on assumptions (service independence under identical load, infrastructure-coupling randomization) that are still being validated. Rendering numbers off that math implies confidence the platform does not yet have. Revisit once the underlying methodology is stable and the team has a defensible story for how to present the result.

---

## 9. Implementation notes (code, not in scope for this doc)

- **Stack:** Next.js (app router) + Tailwind + shadcn/ui + TanStack Query.
- **API client:** generated from the manteion OpenAPI spec (once written). Until then, typed fetch wrappers in `lib/api/`.
- **Live data:** TanStack Query for polling; native `EventSource` for SSE run events.
- **State:** server state in TanStack Query, route state in the URL, almost no global client state. No Redux / Zustand.
- **Forms:** `react-hook-form` + `zod` resolvers. Rule schemas come from the manteion OpenAPI, not hand-written.
- **Charts:** `recharts` for latency histograms, sparklines; nothing heavier until the decomposition view needs it.
- **Theming:** single `globals.css` with the CSS variables named exactly as §5.1. Tailwind config maps them to utility classes (`bg-background`, `text-foreground`, etc.). Dark mode = duplicate block with `@media (prefers-color-scheme: dark)` once designed.

---

## 10. Figma source-of-truth map

Figma file: `MicroService Fault Testing Kit (Copy)` (fileKey `S7q0O6YXDJ3MbcRqQdLr03`).

| Doc section | Figma node |
|---|---|
| §4–5 tokens | `Tokens` page (to be added) — local variable collection `faults-lab/tokens` |
| §6 components | `Components` page — each component as a `COMPONENT_SET` or `COMPONENT` |
| §7 screens | `Screens` page — one 1440×900+ frame per screen (11 total: Dashboard, Rules, Experiment detail, Workflows detail, Services, Datasets, Run detail, Attacks, Faults, Experiments list, Workflows list) |
| §8 gaps | placeholder frames in `Screens` page with a blue annotation pointing at this doc |

The pre-redesign frames (`Dashboard`, `Fault Inject`, `Experiment`, `Work Flow Table`, `Experiment_details (pop-up)`, `Add experiment`, `Workflow pop up`, `Routing`, `Pop-up`) are kept under an `Archive (v0)` page until the v1 redesign is complete, then deleted.
