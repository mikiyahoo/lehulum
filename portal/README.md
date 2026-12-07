# M-PESA Income Protection — Partner & Insurer Portal

The web back office for the M-PESA Income Protection proposition (PRD **Platform 1**), built as a
companion to the mobile prototype so the same proposition can be operated end to end: partners and
members are onboarded here, products and disclosures are configured here, enrollments are decided
here, and premium collection, claims, payouts, rewards and support are serviced here.

Open `portal/index.html` in a browser (or the App Hub → **IP · Web Portal** group in `index.html`).
No build step, no server, no dependencies — it runs from the file system.

## Information architecture

Routes are hash-based (`portal/index.html#/members/MB-100238`); every list row deep-links to a
detail page or drawer, and every route is bookmarkable.

| Group | Module | Route | What it does |
|---|---|---|---|
| Overview | Dashboard | `#/dashboard` | Portfolio KPIs, acquisition trend, channel mix, operational queues, partner and product performance |
| Acquisition | Partners & associations | `#/partners` | Partner register, agreements, permitted channels, suspend/reactivate, bulk invitation (FR-01) |
| Acquisition | Customer groups | `#/groups` | Occupation/route groups, conversion, invitation-code generation |
| Acquisition | Members | `#/members` | Directory, membership verification, KYC state, consent record, policy/claims/rewards context (FR-02…FR-04) |
| Proposition | Products & benefits | `#/products` | Packages, benefit limits, exclusions, claim documents, disclosure version used by the app (FR-06) |
| Servicing | Enrollments | `#/enrollments` | Underwriting queue with approve / request information / decline, SLA and cascade to member and policy (FR-07) |
| Servicing | Policies & cover | `#/policies` | Coverage, contributions, consent, auto-pay, renew / grace / lapse / reinstate / cancel (FR-09, FR-10) |
| Servicing | Payments & reconciliation | `#/payments` | M-PESA ledger, match to policy, exceptions, failed debits, reconciliation run (FR-08, NFR reconciliation) |
| Servicing | Claims | `#/claims` | Evidence checklist, RFI, decision, payout queue and payout confirmation (FR-11…FR-13) |
| Growth | Rewards & fulfilment | `#/rewards` | Six PRD reward categories, rules, expiry, bundle fulfilment retry and reversal (FR-14, FR-15) |
| Growth | Notifications | `#/notifications` | Event messages, delivery status, templates, preferences (FR-17) |
| Governance | Reports & analytics | `#/reports` | Acquisition, premium, claims, channel, funnel, partner, sector, SLA and reward reporting (FR-19) |
| Governance | Support cases | `#/support` | Case threads, ownership, SLA, escalation, resolution, new case (FR-18) |
| Governance | Audit trail | `#/audit` | Append-only log of consent, enrollment, payment, claim, reward and admin actions |
| Governance | PRD coverage | `#/coverage` | Requirement-by-requirement map between the mobile app and this portal, plus a review walkthrough |
| Governance | Settings | `#/settings` | Organisation, users & roles, channels (App/USSD/partner), dataset and prototype boundary |

Roles are enforced in navigation and actions: **Insurer Admin** (all), **Underwriting**,
**Finance**, **M-PESA Partnerships**, **Partner Manager** and **Support**. Switch role from the
account menu (top right) to see scoping. Production authorization belongs on the server; this
prototype demonstrates the intended scoping.

## Design

The portal reuses the mobile app's language rather than inventing a second one: Switzer, M-PESA red
`#FE353D`, the same surface/border/field tokens, 16–18 px cards, soft shadows and the same status
semantics. Layout is desktop-first (sidebar + topbar + content), collapsing to an icon rail below
1100 px and single column below 860 px. Charts are inline SVG (no chart library).

## Data layer

`portal/assets/data.js` is a deterministic, internally consistent snapshot (partners → groups →
members → policies → payments → claims → rewards → cases → audit), designed so the same entities the
mobile app shows exist here: policy `IP-2026-8410`, claim `IP-CLM-408219`, the Essential package at
150 ETB / month, consent `IP-CONSENT-v3`.

`portal/assets/core.js` exposes the store (`Portal.store.patch/add`), formatters, UI kit, charts and
overlays. Views are registered in `portal/assets/views/*.js` and only depend on that API, so the
mock data can be replaced with API calls without touching the views.

## Mobile parity added with this build

The mobile prototype was audited against the PRD (`_prd/audit-mobile.md`) and extended to close the
outcome states that were missing, so the portal has something real to service:

- **Onboarding:** invitation code / association reference → membership verification with
  success/pending/failure → package comparison → versioned disclosure and timestamped consent →
  enrollment status (pending / confirmed / declined / failed).
- **Payment:** premium authorisation with an M-PESA PIN pad, insufficient-balance path, receipt with
  transaction reference and reconciliation against the policy.
- **Coverage:** manage cover with next due date, contribution history, grace/lapse/cancelled states,
  cancellation request and renewal.
- **Claims:** required-evidence checklist, claim tracking with insurer RFI, decision, and payout
  status with a "not received" route to support.
- **Rewards:** all six PRD categories, reward detail with expiry, terms and telecom-bundle delivery
  status/retry.
- **Support & notifications:** topic-based case creation with reference, owner, SLA and escalation,
  plus an insurance inbox with channel tags and deep links.
- **Trackers:** recurring payments gained mandate authorisation, execution history and failed-debit
  retry; the claim card is driven by the live claim reference; goals gained the required separate
  savings-product disclosure and a funding flow; reminders gained event categories, filters and
  correct deep links; customer support is reachable from the tracker.
- **USSD channel:** `Income Protection USSD.html` simulates the feature-phone journey (dial
  `*848*55#`, enrol with an association code, choose a package, authorise by PIN, check cover, pay,
  claim, request a callback).

## Verification

- 24 portal routes (16 modules + 8 deep links) rendered in headless Chrome with **zero console
  errors or exceptions** and no mojibake (`_prd` QA harness, not shipped).
- 12 interaction checks: routing, member detail, enrollment approval cascade (member → Active,
  policy → Active, three audit entries), claim deep link with actions, global search, error-free run.
- Mobile screens deep-linked and rendered across flows (`?flow=partner|individual|approved` plus
  `?screen=`); inline scripts syntax-checked; screenshot review of every new screen.

## Prototype boundaries

Mock data only, reset on reload. No live insurer eligibility call, no real M-PESA debit, no bundle
award, no SMS/email delivery, no file storage. USSD is a simulated session, not a telco gateway.
Audit immutability, role enforcement and reconciliation controls are demonstrated in the UI and
must be enforced server-side in a production build.
