# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Sneaker owners and customers (primary):** Everyday wearers and collectors in Metro Manila, Rizal, and Cavite who want to locate a nearby WashMyKicks shop, check published rates, book a drop-off slot, verify their email via one-time code, track repair status by Job Order ID, view pickup alerts, and leave reviews.
- **Branch staff and sneaker technicians (secondary):** Counter and workshop staff assigned to a specific branch who intake pairs, record condition assessments, upload 4-angle before-and-after photos, update job order stages, check branch customer lists, and track branch consumables stock.
- **Administrators (secondary):** Operations leads managing all 7 branches, the services catalog (add, edit, archive, restore), inventory levels across branches, CRM customer loyalty tiers, specialist assignments, daily revenue and operations reports (with Excel exports), audit logs, user account status, and RBAC settings.

## Product Purpose

WashMyKicks is a web application for sneaker cleaning, repair, restoration, and protection across 7 Philippine branches. It connects public drop-off booking and live order tracking with internal branch assessment, 4-angle documentation, inventory control, and executive reporting.

Success means customers can book a drop-off and track their pair without calling the counter, staff can document each pair's condition and progress at their assigned branch, and administrators can monitor cross-branch job orders, consumables, and revenue from live records.

## Positioning

Customers drop off shoes in person and pay at the shop only after a technician inspects the pair, backed by 4-angle before-and-after photo documentation (left side, right side, toe box, sole), a 5-stage Job Order status timeline, and automated email notifications from booking through pickup readiness.

## Operating Context

- Seven active retail branches open daily from 10:00 AM to 8:00 PM:
  1. Pasig City (Flagship Store): West Capitol Dr., Brgy. Kapitolyo, Pasig City
  2. San Juan City: 300 Col. Bonny Serrano Ave., San Juan City
  3. Quezon City: Tomas Morato Ave. cor. Scout Lozano, Quezon City
  4. Pateros: 402 G. De Borja St., Brgy. Aguho, Pateros
  5. Montalban, Rizal: E. Rodriguez Hwy, Montalban, Rizal
  6. Morong, Rizal: 2nd Floor A5R Commercial Space Rental, Manila East Road, Morong, Rizal
  7. Bacoor, Cavite: Cerritos Trails Molino 3, Bacoor, Cavite
- Devices: desktop browsers for branch counters and admin back-office; mobile browsers for customers locating shops, booking drop-offs, and checking order status.
- Fulfillment artifacts: Job Order IDs (`WMK-YYYY-XXXX`), 6-digit email OTP verification codes, 4-angle intake and completion photographs, Gmail SMTP status emails, and `.xlsx` Excel workbooks exported from Staff and Admin dashboards.

## Capabilities and Constraints

- **Confirmed service catalog:** Basic Cleaning (PHP 350, 2-3 days), Deep Cleaning (PHP 650, 3-5 days), Restoration (From PHP 1,200, 7-14 days), Shoe Repair (From PHP 800, 5-10 days), Shoe Protection (PHP 280, 1 day).
- **Order lifecycle:** `Pending Assessment`, `In Progress`, `Quality Check`, `Ready for Pickup`, `Completed`.
- **Booking constraints:** Drop-off slots cap at 2 pairs per branch, date, and time slot (`10:00 AM` through `06:30 PM`). Past dates and months are blocked. Public bookings require a valid 6-digit email OTP code or an authenticated session.
- **No online payment processing:** Customers pay at the branch counter after inspection.
- **Role-based portals and routes:** Dedicated URLs for public pages (`/`, `/services`, `/track`, `/branches`, `/book`, `/reviews`, `/about`), logins (`/login`, `/staff/login`, `/admin/login`), and dashboards (`/customer/dashboard`, `/staff/dashboard`, `/admin/dashboard`). Self-registration is restricted strictly to Customer accounts; Staff and Admin accounts are provisioned by HQ.
- **Technical stack:** React 18, TypeScript (strict mode), Vite 6, Tailwind CSS, Lucide icons, Leaflet maps, Supabase (PostgreSQL, Auth, Storage buckets `before-photos` and `after-photos`), Vercel serverless functions (`/api/customer-bookings`, `/api/booking-otp`, `/api/available-slots`, `/api/notifications`, `/api/backup`), and Gmail SMTP via Nodemailer.
- **Backward compatibility:** Legacy Supabase rows may store branch prefixes with en dashes or spaces (`Wash My Kicks`) and booking requests separated by em dashes; parsers and comparisons must accept both legacy and current formats.
- **Fallback behavior:** An encrypted SHA-256 local vault fallback exists in `src/lib/api.ts` for when Supabase is unreachable or paused, though production data authority is Supabase PostgreSQL.
- **Confirmed open gap:** There are strictly 7 active branches (01 to 07); no 8th branch location is confirmed. The old footer newsletter form had no backend endpoint and is omitted until an email list backend exists.

## Brand Commitments

- Brand name is strictly `WashMyKicks` (one word, no spaces).
- Branch names follow the format `WashMyKicks - <Branch>` (short display names strip the prefix).
- Copy stays direct, concrete, and shop-focused: active voice, plain counter language, zero em dashes across UI copy, emails, toasts, placeholders, and documentation.
- Existing logo asset at `washmykicks-logo.jpg` must be preserved.

## Evidence on Hand

- `src/main.tsx`, `src/data/catalog.ts`, `src/components/BranchLocatorMap.tsx`, `src/components/OperationsModules.tsx`: confirmed branch list, service catalog, RBAC matrix, and portal workflows.
- `src/lib/database.types.ts`, `src/lib/api.ts`, `api/customer-bookings.ts`: confirmed 7-module ERD schema and serverless API contracts.
- `washmykicks-logo.jpg`: confirmed brand mark asset.
- `QA_CHECKLIST.md`: internal functional QA checklist (note: several older lines in `QA_CHECKLIST.md` still mention legacy 5-step wizard text and coming-soon branches that were superseded by the 7 active branches and single-page booking form).
- **Unverified or hardcoded figures (do not treat as independently verified claims):** Homepage and About pages currently include marketing figures (`12K+` pairs cleaned, `2,800+` Metro Manila pairs, `4.9/5` shop rating, `96%` repeat customers) and three seeded customer review entries (`initialReviews` in `src/data/catalog.ts`). No live database query backs those headline counts yet; future work should not fabricate additional metrics or testimonials.

## Product Principles

1. **Transparency at the counter:** Show pricing ranges, turnaround estimates, 4-angle photos, and live job stages before asking customers to pay or pick up.
2. **One job order, every portal:** Keep public tracking, Customer Portal, Staff Portal, and Admin Portal synchronized around a single Job Order ID and status flow.
3. **Branch-scoped operations:** Keep staff tools focused on their assigned shop while giving administrators full visibility across all 7 branches.
4. **Honest states over placeholders:** Display real empty states when no orders, reviews, inventory items, or audit entries exist instead of fabricated demo rows.
5. **Fast drop-off scheduling:** Let customers choose branch, service, pair details, slot, and email verification on one clear booking page without account creation blocking them.

## Accessibility & Inclusion

- Target WCAG AA readability (at least 4.5:1 contrast for body and secondary copy) across public pages, forms, tables, and dark/light dashboard chrome.
- Full keyboard operability for navigation, interactive cards/banners, branch locator items, documentation rows, and modals (`Escape` to close, proper dialog roles and titles).
- Explicit `aria-label` attributes on icon-only buttons, status indicators that do not rely on Unicode emojis or glyphs alone, and `prefers-reduced-motion` support.
- Responsive layouts across desktop counter screens and mobile phones without horizontal page overflow.
