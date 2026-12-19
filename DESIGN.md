---
name: WashMyKicks
description: Warm stone, carbon black, and crimson sneaker care design system for public booking and branch operations.
colors:
  signal-crimson: "#c81e1e"
  signal-deep: "#a51818"
  signal-wash: "#fdf2f2"
  signal-tint: "#f5c2c2"
  signal-light: "#fca5a5"
  warm-stone: "#f5f4f1"
  studio-white: "#ffffff"
  chalk-muted: "#f8f7f4"
  ash-hairline: "#e4e1da"
  putty-rule: "#cfcac0"
  carbon-ink: "#141414"
  charcoal-body: "#524e47"
  graphite-muted: "#656058"
  obsidian-panel: "#1e1e1e"
  soot-divider: "#2a2a2a"
  pebble-on-dark: "#c2beb7"
  mint-surface: "#ecfdf5"
  forest-ink: "#065f46"
  mint-rule: "#a7f3d0"
  rose-surface: "#fef2f2"
  oxblood-ink: "#991b1b"
  rose-rule: "#fecaca"
  amber-surface: "#fffbeb"
  ochre-ink: "#92400e"
  amber-rule: "#fde68a"
  cobalt-surface: "#eff6ff"
  cobalt-ink: "#1d4ed8"
  cobalt-rule: "#bfdbfe"
  plum-surface: "#f5f0ff"
  plum-ink: "#6b21a8"
  plum-rule: "#d8b4fe"
  apricot-surface: "#fff3e0"
  rust-ink: "#9a3412"
  apricot-rule: "#fdba74"
typography:
  display:
    fontFamily: "Archivo, sans-serif"
    fontSize: "4.75rem"
    fontWeight: 900
    lineHeight: 0.96
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Archivo, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1.06
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Archivo, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0em"
  label:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0em"
  mono:
    fontFamily: "DM Mono, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.06em"
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  xl: "18px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "36px"
  2xl: "48px"
  section: "80px"
components:
  button-primary:
    backgroundColor: "{colors.signal-crimson}"
    textColor: "{colors.studio-white}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "13px 18px"
  button-primary-hover:
    backgroundColor: "{colors.signal-deep}"
  button-outline:
    backgroundColor: "{colors.studio-white}"
    textColor: "{colors.carbon-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "12px 17px"
  button-outline-hover:
    backgroundColor: "{colors.chalk-muted}"
  button-compact:
    backgroundColor: "{colors.studio-white}"
    textColor: "{colors.carbon-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "6px 10px"
  nav-cta:
    backgroundColor: "{colors.carbon-ink}"
    textColor: "{colors.warm-stone}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "11px 16px"
  nav-cta-hover:
    backgroundColor: "{colors.signal-crimson}"
  input-field:
    backgroundColor: "{colors.studio-white}"
    textColor: "{colors.carbon-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "11px 13px"
  status-badge-pending:
    backgroundColor: "{colors.rose-surface}"
    textColor: "{colors.oxblood-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 11px"
  status-badge-progress:
    backgroundColor: "{colors.cobalt-surface}"
    textColor: "{colors.cobalt-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 11px"
  status-badge-qc:
    backgroundColor: "{colors.plum-surface}"
    textColor: "{colors.plum-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 11px"
  status-badge-ready:
    backgroundColor: "{colors.apricot-surface}"
    textColor: "{colors.rust-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 11px"
  status-badge-completed:
    backgroundColor: "{colors.mint-surface}"
    textColor: "{colors.forest-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 11px"
  kpi-card:
    backgroundColor: "{colors.studio-white}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.lg}"
    padding: "18px 20px"
  service-card:
    backgroundColor: "{colors.warm-stone}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.sm}"
    padding: "25px 22px"
  toast-success:
    backgroundColor: "{colors.mint-surface}"
    textColor: "{colors.forest-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
---

# Design System: WashMyKicks

## Overview
**Creative North Star: "The Sneaker Lab Bench"**

WashMyKicks treats sneaker cleaning and restoration like bench craft, not a glossy storefront. Every surface borrows from a working intake counter: warm stone paper underneath, bright white work sheets framed by crisp ash hairlines, carbon black sidebars for staff and admins, and one unified crimson signal for active calls to action, selected states, and branch pins.

The system splits cleanly between customer-facing warmth and operational precision. Public pages, booking steps, and branch lookup sit on warm stone and studio white with generous margins so photography of restored pairs carries the color. Staff and admin dashboards anchor navigation in carbon black while keeping tables, photo inspection stages, and inventory meters on clean white panels that read clearly under bright shop lighting.

Decorative glass blur, gradient text, nested bordered cards, and eyebrow kickers above headings are excluded across every screen. Hierarchy comes from scale, weight, tabular numbers, and disciplined surface contrast rather than ornament.

**Key Characteristics:**
- Warm stone canvas paired with crisp studio white work panels and single-pixel ash rules.
- Carbon black structural chrome for the staff sidebar, admin sidebar, ticker, quote card, and footer.
- One unified crimson accent across public buttons, active nav states, focus rings, and branch markers.
- Three-font editorial pairing: Archivo for tight display headings and KPI numbers, DM Sans for UI copy, and DM Mono for order codes, branch indexes, and timestamps.
- Strictly accessible contrast on light and dark surfaces, with tabular numerals aligned across prices, stats, dates, and tables.

## Colors
The palette anchors a warm stone neutral ground against carbon black ink and a single crimson action color, backed by five distinct semantic status pairs for sneaker job tracking.

### Primary
- **Signal Crimson** (`#c81e1e`): Primary CTA buttons, active navigation items, active booking selections, map pins, text selection highlight, caret color, and keyboard focus outlines. Passes 5.74:1 on studio white and 5.22:1 on warm stone.
- **Signal Deep** (`#a51818`): Hover and pressed background for primary buttons and active compact controls.
- **Signal Wash** (`#fdf2f2`): Soft tint for selected sidebar items on light surfaces, active choice cards, unread notification rows, and selected locator items.
- **Signal Tint** (`#f5c2c2`): Hover and active border accent framing selected cards, badges, and interactive KPI tiles.
- **Signal Light** (`#fca5a5`): Active navigation label, logout hover, and checkmarks on carbon black backgrounds where darker reds lose legibility.

### Neutral
- **Warm Stone** (`#f5f4f1`): Root page canvas, dashboard background, service grid default fill, and search input well.
- **Studio White** (`#ffffff`): Elevated panels, tables, wizard cards, light customer sidebar, public header, and map control pills.
- **Chalk Muted** (`#f8f7f4`): Recessed non-bordered inset surfaces, table row hover states, read notification cards, and secondary input backgrounds.
- **Ash Hairline** (`#e4e1da`): Primary single-pixel borders for cards, headers, table dividers, and mobile tabs.
- **Putty Rule** (`#cfcac0`): Stronger structural borders for text inputs, outline buttons, service grid dividers, and scrollbar thumbs.
- **Carbon Ink** (`#141414`): Primary body text on light surfaces, hero dark sections, dark staff/admin sidebar, footer background, and confirmation total bar.
- **Charcoal Body** (`#524e47`): Secondary prose, lead paragraphs, sidebar links, and supporting card descriptions. Passes 8.27:1 on white.
- **Graphite Muted** (`#656058`): Metadata labels, table column headers, timestamps, breadcrumbs, and placeholders. Passes 6.24:1 on white and 5.67:1 on warm stone.
- **Obsidian Panel** (`#1e1e1e`): Elevated panels inside carbon black contexts such as RBAC preview cards and sidebar hover fills.
- **Soot Divider** (`#2a2a2a`): Horizontal and vertical hairlines inside dark sections, quote cards, and footers.
- **Pebble on Dark** (`#c2beb7`): Secondary body copy, muted labels, and footer links on carbon black surfaces. Passes 9.95:1 on carbon ink.

### Semantic Status
- **Mint Surface / Forest Ink / Mint Rule** (`#ecfdf5` / `#065f46` / `#a7f3d0`): Completed orders, open branch badges, verified OTP cards, success toasts, and allowed RBAC permissions.
- **Rose Surface / Oxblood Ink / Rose Rule** (`#fef2f2` / `#991b1b` / `#fecaca`): Pending orders, closed branch badges, error alerts, and destructive action states.
- **Amber Surface / Ochre Ink / Amber Rule** (`#fffbeb` / `#92400e` / `#fde68a`): High-priority tags, geolocation notices, and pending OTP verification badges.
- **Cobalt Surface / Cobalt Ink / Cobalt Rule** (`#eff6ff` / `#1d4ed8` / `#bfdbfe`): In-progress cleaning status, informational alerts, and user location marker dot.
- **Plum Surface / Plum Ink / Plum Rule** (`#f5f0ff` / `#6b21a8` / `#d8b4fe`): Quality-control inspection status pills.
- **Apricot Surface / Rust Ink / Apricot Rule** (`#fff3e0` / `#9a3412` / `#fdba74`): Ready-for-pickup order status pills.

### Named Rules
**The One Crimson Rule.** Keep all primary brand accents on Signal Crimson (`#c81e1e`) and its hover/tint siblings so buttons, active nav links, pins, and focus rings belong to one cohesive voice. Never mix legacy neon reds onto light surfaces.

**The Contrast Floor Rule.** Keep every piece of body, caption, and label text at 4.5:1 contrast or higher against its background. On carbon black (`#141414`), use Pebble on Dark (`#c2beb7`) for muted text and Signal Light (`#fca5a5`) for crimson accents rather than mid-grays.

**The Five-State Order Rule.** Reserve semantic blue, plum, apricot, forest green, and oxblood strictly for job lifecycle stages, open/closed availability, and alert feedback. Do not repurpose status tints as card decoration.

## Typography
**Display, Body, and Label-Mono Fonts:** Archivo (`600`, `700`, `800`, `900`) leads headlines, card titles, and large KPI figures; DM Sans (`400`, `500`, `600`, `700`) carries interface controls, body copy, and table cells; DM Mono (`400`, `500`) marks structured metadata including order codes, branch indexes, and timestamps.

### Hierarchy
- **Display** (`Archivo`, 900, `clamp(42px, 5vw, 76px)`, line-height `0.96`, tracking `-0.035em`, balanced wrap): Public hero and top-level listing headlines.
- **Headline** (`Archivo`, 800, `clamp(28px, 3.4vw, 48px)`, line-height `1.06`, tracking `-0.03em`, balanced wrap): Section headers, CTA titles, and auth panel headlines.
- **Title** (`Archivo`, 700, `17px` to `30px`, line-height `1.2`, tracking `-0.02em`): Dashboard view titles, panel headings, wizard steps, and KPI numerals.
- **Body** (`DM Sans`, 400 to 600, `13px` to `15px`, line-height `1.5` to `1.65`, measure `48ch` to `65ch`): Lead descriptions, card copy, form fields, and table values.
- **Label** (`DM Sans`, 700, `11px` to `13px`, line-height `1.3`): Buttons, form labels, status pills, table column headers (minimum `11.5px`), and mobile tab chips.
- **Mono** (`DM Mono`, 500, `10px` to `12px`, line-height `1.3`, tracking `0.04em` to `0.08em`): Order IDs (`WMK-XXXX`), branch codes (`01` to `07`), ticker strip labels, and booking summary field keys.

### Named Rules
**The Tabular Data Rule.** Apply `font-variant-numeric: tabular-nums` to prices, KPI counters, stat strips, calendar days, distances, table cells, and order codes so columns align vertically and never jitter when values update.

**The 10px Minimum Rule.** Never render readable interface copy below `10px`. Keep navigation items at `13px`, ticker and stat labels at `11px`, table headers at `11.5px`, and footer copy at `13px`.

**The No-Mono-Costume Rule.** Use DM Mono only for codes, indexes, measurements, and short structured tags. Keep headings, body paragraphs, and button labels in Archivo and DM Sans.

## Layout
Public views use full-bleed alternating surface bands (white hero, dark ticker, warm stone services grid, dark standard section, white stats strip, warm stone branches list, crimson CTA, dark footer) with `7vw` horizontal padding and a `1320px` ceiling on listing pages. The footer arranges brand details and two link columns on a balanced `2fr 1fr 1fr` desktop grid with the copyright notice flowing cleanly across `grid-column: 1 / -1`.

Dashboards run a sticky `248px` sidebar alongside a fluid main pane topped by a `68px` sticky header and a `1360px` centered content container (`padding: 36px 48px 64px` on desktop). Multi-column operational grids collapse predictably at established breakpoints: `1024px` (drawer sidebar + mobile tab strip + 2-column KPI grids), `960px` (stacked photo documentation and inventory filters), `900px` (mobile public menu, single-column auth form, stacked locator layout: search -> map -> list), `768px` (stacked hero, single-column service and branch cards, 2-column footer), `640px` (single-column KPIs, stacked before/after stage, full-width mobile buttons), `480px` (single-column footer and booking summary), and `380px` (single-column timeslots).

## Elevation & Depth
WashMyKicks relies on flat tonal layering and crisp single-pixel hairlines (`#e4e1da` and `#cfcac0`) rather than heavy drop shadows. Warm stone separates from studio white by value alone; modals, floating map overlays, mobile drawers, and hover lifts earn soft offset shadows.

**Shadow Vocabulary:**
- **shadow-sm** (`0 2px 8px rgba(20, 20, 20, 0.05)`): Subtle lift on auth forms, wizard card, hovered KPI tiles, and selected locator items.
- **shadow-md** (`0 10px 26px rgba(20, 20, 20, 0.09)`): Hero quality card, branch locator shell, floating map mode bar, right-side map controls, and mobile navigation dropdown.
- **shadow-lg** (`0 22px 52px rgba(20, 20, 20, 0.24)`): Modal dialogs, floating pin detail cards, and the slide-over mobile dashboard drawer.

### Named Rules
**The Flat-Before-Shadow Rule.** Separate grouped data inside a white card using Chalk Muted inset surfaces (`.wmk-inset-surface`) and horizontal dividers instead of placing bordered cards inside bordered cards or piling shadows inside panels.

**The Crisp-Overlay Rule.** Floating map overlays and modal backdrops use solid opaque surfaces (`#ffffff` or `rgba(20, 20, 20, 0.58)`) with clear borders and offset shadows instead of decorative backdrop blur filters.

## Shapes
Corner rounding follows a restrained geometric ramp: `6px` (`sm`) for buttons, inputs, service chips, and compact tags; `10px` (`md`) for inset blocks, alerts, toasts, booking summary bars, and locator items; `14px` (`lg`) for dashboard panels, KPI tiles, and pin cards; `18px` (`xl`) for auth cards, booking wizard container, branch locator shell, and modal dialogs; and `999px` (`pill`) for status badges, mobile tab chips, floating map mode bars, and circular avatars/calendar days.

One-sided accent bars on rounded boxes are banned. Status emphasis uses a full subtle tint and full 1px border, a leading 7px status dot (`.wmk-dot`), or a crisp Lucide icon.

## Components
**Buttons:** Direct action controls using crisp `6px` corners and bold DM Sans labels.
- Primary (`.primary`): Signal Crimson fill, white text, `13px 18px` padding, Signal Deep on hover, `1px` downward press on active, `55%` opacity when disabled.
- Outline (`.outline`): Studio White fill, Putty Rule border, Carbon Ink text, `12px 17px` padding, Carbon Ink border and Chalk Muted fill on hover.
- Compact Table Action (`.wmk-btn-xs`): `6px 10px` padding, `11.5px` bold label, supporting `.is-primary` and `.is-danger` variants.
- Icon Button (`.wmk-icon-btn`): `36px x 36px` square target with Ash Hairline border and Chalk Muted hover.
- Navigation CTA (`.nav-cta`): Carbon Ink fill with Warm Stone text, flipping to Signal Crimson on hover.
- Global keyboard focus displays a `2px` Signal Crimson outline with `2px` offset.

**Chips & Status Badges:** Compact pills announcing job state, availability, or counts.
- Order status pills (`.status-pill.status-*`): `4px 11px` padding, `999px` radius, `1px` matching border, `11px` bold label paired with a `7px` `.wmk-dot` indicator instead of emoji or Unicode bullets.
- Open/Closed branch pills (`.wmk-open-pill`): Mint Surface/Forest Ink when open, Rose Surface/Oxblood Ink when closed.
- Angle pills (`.wmk-angle-pill`): DM Mono `11px` selector tabs with `6px` radius and a `6px` crimson indicator dot when media exists.

**Cards & KPI Tiles:** Clean white content blocks framed by single-pixel Ash Hairline borders.
- Dashboard stat & KPI cards (`.dash-stats article`, `.wmk-inv-kpi-card`): `14px` radius, `18px 20px` padding, Archivo bold tabular numeral (`24px` to `26px`).
- Interactive KPI button (`.wmk-kpi-btn`): Full button reset matching `.wmk-inv-kpi-card` with left alignment, full width, pointer cursor, Signal Tint hover border, and subtle `shadow-sm` lift.
- Recessed inset block (`.wmk-inset-surface`): Borderless Chalk Muted surface (`10px` radius, `16px 18px` padding) for nested details inside `.dash-panel`.
- Service card (`.service-card`): Hairline-divided editorial grid cells shifting from Warm Stone to Studio White on hover.

**Inputs & Search:** Legible single-line controls built on Putty Rule borders and Signal Crimson focus/caret feedback.
- Shared field input (`.wmk-field-input`): Studio White fill, `6px` radius, `11px 13px` padding, Graphite Muted placeholder, Signal Crimson border on focus.
- OTP verification box (`.wmk-otp-card`, `.wmk-otp-input`): Chalk Muted block switching to Mint Surface when `.is-verified`; monospace tracked code input (`letter-spacing: 0.2em`).
- Dashboard search (`.dash-search`): Left icon pinned cleanly via direct-child selector (`> svg`), right-aligned `.wmk-search-clear-btn` (`28px x 28px`) with reserved `38px` input padding so typed text never collides.

**Navigation Chrome:** Role-scoped persistent frames adapting gracefully from desktop rail to mobile drawer and horizontal pill strip.
- Public header (`.header`): Sticky `78px` white bar (`64px` on mobile) with circular logo, DM Sans `13px` links, and Carbon Ink booking button.
- Customer sidebar (`.sidebar`): Sticky `248px` Studio White rail with Signal Wash active state.
- Staff & Admin sidebar (`.sidebar.dark-sidebar`): Sticky `248px` Carbon Ink rail with Obsidian Panel hover fills, translucent crimson active background (`rgba(200, 30, 30, 0.22)`), and Signal Light active text.
- Mobile tab strip (`.dash-mobile-tabs`): Horizontal scrollable pill strip appearing at `<=1024px` alongside the slide-over drawer.

**Signature Components:**
- **Split Before/After Stage (`.wmk-split-stage`)**: Side-by-side `410px` inspection frame on Carbon Ink background with `2px` white divider, high-contrast DM Mono corner tags, and bottom upload overlay buttons. Stacks vertically at `<=640px`.
- **Satellite Branch Locator (`.wmk-locator-shell`)**: `390px` search/list pane paired with live Leaflet map pane (`680px` desktop height), solid white pill mode switcher, circular control stack, nearest-branch banner on Carbon Ink, and `wmk-pin-card` detail sheet.
- **5-Step Booking Wizard (`.wizard-card`, `.stepper-bar`)**: Centered workflow card with circular step indicators, `.wmk-booking-summary` 4-column readout strip on Chalk Muted, circular tabular calendar days, and Carbon Ink total bar.

## Do's and Don'ts

### Do:
- **Do** use semantic `:root` tokens (`--wmk-accent`, `--wmk-ink`, `--wmk-paper`, `--wmk-dark-muted`) rather than raw scattered hex values.
- **Do** pair `Archivo` for display headings and KPI numbers with `DM Sans` for body copy and `DM Mono` for order codes, branch indexes, and timestamps.
- **Do** apply `font-variant-numeric: tabular-nums` to all prices, stats, counts, calendar days, distances, and table cells.
- **Do** render status indicators using Lucide icons or the `7px` `.wmk-dot` element inside rounded full-border pills.
- **Do** group nested details inside `.dash-panel` using borderless `.wmk-inset-surface` blocks rather than stacked bordered boxes.
- **Do** honor `@media (prefers-reduced-motion: reduce)` and keep `:focus-visible` outlines (`2px solid #c81e1e`) visible on every interactive control.
- **Do** wrap wide tables in `.wmk-table-wrap` so mobile viewports scroll horizontally without breaking page width.

### Don't:
- **Don't** reference `Inter`, `Arial Black`, or unstyled system display faces in stylesheets or font imports.
- **Don't** place eyebrow kickers above headings in modals, dashboards, or public sections.
- **Don't** use Unicode glyphs (`●`, `✓`, `★`) or emoji dots in place of crisp icons or CSS indicators.
- **Don't** drop readable copy below `10px` or use mid-gray text (`#777`, `#888`, `#9ca3af`) that fails 4.5:1 contrast.
- **Don't** add decorative `backdrop-filter` blur, gradient text, or one-sided accent bars down the edge of rounded cards.
- **Don't** nest bordered cards inside bordered cards inside `.dash-panel` or `.wmk-modal-card`.
- **Don't** mix legacy red hexes (`#ef2620`, `#dc2626`, `#ef4444`, `#d32f2f`) with Signal Crimson (`#c81e1e`).
