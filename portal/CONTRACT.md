# Portal view build contract

You are building one or more views of the **M-PESA Income Protection — Partner & Insurer Portal**
(PRD Platform 1). The foundation is finished and must not be changed:
`portal/assets/portal.css`, `core.js`, `data.js`, `app.js`, `views/dashboard.js`.
Your job is to replace assigned placeholder files under `portal/assets/views/`.

Read `portal/assets/views/dashboard.js` first — it is the reference for quality, spacing,
copy tone and API usage. Then read `portal/assets/core.js` for exact helper signatures.

## 1. File shape (every view file)

```js
/* Members — directory, profile, verification (FR-01…FR-04) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;

  function render(ctx) {           // returns an HTML string
    return '<div class="page-head">…</div>' + …;
  }

  P.views.members = {
    title: 'Members',
    render,
    mount(root) {                  // optional: wire non-delegated listeners
      // root.querySelectorAll('[data-row]')…
    }
  };

  P.action('members.open', function (d) { P.go('members', d.id); });
})();
```

- `P.views.<key>` must be assigned exactly once per file.
- `render(ctx)` receives `{ id, query }`; `ctx.id` is set for deep links like `#/members/MB-100238`.
  When `ctx.id` exists, render the **detail page** (with a back button) instead of the list,
  or render the list plus a detail drawer — detail page is preferred.
- Register every click action with `P.action('name', fn)` and reference it as
  `<button data-act="name" data-id="…">`. `fn(dataset, el, event)`.
- Use `data-go="view"` / `data-go="view" data-id="ID"` for plain navigation.

## 2. API cheat-sheet

| Helper | Purpose |
|---|---|
| `P.data` | live dataset (mutable). `P.data.partners`, `.groups`, `.members`, `.packages`, `.enrollments`, `.policies`, `.payments`, `.claims`, `.rewards`, `.rewardRules`, `.cases`, `.notifications`, `.consents`, `.audit`, `.users`, `.requirements`, `.reportSeries`, `.totals`, `.insurer`, `.TODAY` |
| `fmt.money / etb / compact / num / pct / date / dateTime / rel / initials` | number & date formatting. `fmt.etb(150)` → `150.00 ETB`, `fmt.date('2026-12-04')` → `04 Dec 2026` |
| `ui.esc(s)` | HTML-escape **all** interpolated user text |
| `ui.icon(name)` | 24px stroke icon. Names: dashboard, partners, users, layers, clipboard, shield, wallet, file, gift, chart, bell, support, book, settings, search, plus, chevron, chevronDown, arrowLeft, x, check, checkCircle, alert, info, clock, download, filter, external, eye, edit, refresh, lock, phone, mail, pin, mobile, calendar, trending, logout, swap, building, route, upload, globe, dots |
| `ui.badge(text, tone)` | tone: success, warn, danger, info, violet, brand, neutral |
| `ui.statusBadge(status)` | maps domain status strings to tones automatically |
| `ui.btn(label, {variant, size, icon, block, data, disabled})` | variant: `ghost`, `quiet`, `danger`, `soft`; size: `sm`, `lg` |
| `ui.card({title, sub, actions, body, foot, tight, cls})` | standard card |
| `ui.kpi({label, value, unit, icon, tint, delta, foot})` | tint: red/green/amber/blue/violet |
| `ui.table({columns:[{label, align, cls}], rows:[{key, cells:[{html}]}], emptyTitle})` | table inside `.table-wrap`; wrap in `ui.card({body:…, tight:true})` |
| `ui.cellMain(title, sub, {avatar, avatarCls})` | avatar + two-line cell |
| `ui.progress(pct, tone)` / `ui.progRow(pct)` | progress bars |
| `ui.callout(html, {tone, icon, title})` | inline advisory box |
| `ui.kv([[label, value], …], 'tight')` | definition grid |
| `ui.field({label, id, type, value, hint, options, placeholder, name})` | labelled input/select/textarea |
| `ui.timeline([{label, date, body, done, tone}])` | vertical timeline |
| `ui.listRows([{icon|avatar, title, sub, right}])` | compact list |
| `ui.empty(title, text)` | empty state |
| `ui.filters({key, search:{value, placeholder}, selects:[{key, value, options}], right})` | filter bar wired to `P.setFilter(key, …)` |
| `ui.tabs([{key,label,count}], active, key)` + `P.tab(key, default)` | tab bar; selection stored by `key` |
| `ui.seg([{key,label}], active, key)` | segmented control |
| `ui.pager({total, page, per, key})` | pager wired to `P.setFilter(key, {page})` |
| `ui.barChart({labels, series:[{name, values}], height})`, `ui.areaChart({labels, values, color})`, `ui.donut({segments:[{label,value,color}], centerValue, centerLabel})`, `ui.spark(values)`, `ui.funnel(steps)`, `ui.legend(segments)` | charts |
| `P.filters(viewKey, {defaults})` | read/write a view's filter state (creates `page: 1`) |
| `P.setFilter(viewKey, patch)` | update filter + re-render |
| `P.tab(key, default)` / `P.setTab(key, value)` | view-local tab state |
| `P.go(view, id)` | navigate (hash router) |
| `P.toast(msg, 'err'?)` | transient confirmation |
| `P.drawer({title, sub, body, footer, wide, onMount})` / `P.closeDrawer()` | right-side detail panel |
| `P.modal({title, sub, body, footer, wide, onMount})` / `P.closeModal()` | centred dialog |
| `P.store.patch(entity, id, changes, {action, note})` | mutate a record, append audit entry, toast, re-render |
| `P.store.add(entity, record, {action, note})` | insert at top, audit, toast, re-render |
| `P.store.log(action, entity, entityId, before, after)` | audit-only entry |

Entity keys for `store.patch`: `partners`, `groups`, `members`, `packages`, `enrollments`,
`policies`, `payments`, `claims`, `rewards`, `rewardRules`, `cases`, `notifications`.

## 3. Page skeleton (copy this)

```html
<div class="page-head">
  <div><h1>Members</h1><p>8,700 members across 8 partners. KYC, consent and cover status in one place.</p></div>
  <div class="page-actions">
    <!-- ghost buttons then one primary action -->
    <button class="btn ghost">Export</button>
    <button class="btn">Invite members</button>
  </div>
</div>
<div class="grid c4">…KPIs…</div>
<div class="grid side" style="margin-top:18px">
  <section class="card">…</section>
  <section class="card">…</section>
</div>
```

Spacing rules: `margin-top:14px` between KPI rows, `18px` between major blocks.
Cards never nest more than one level. Every table sits in a card with its own head.

## 4. Data you will use (shapes)

- **partner**: `id, name, short, type, sector, region, status, health, members, invited, enrolled,
  activePolicies, premiumMtd, conversion, growth, agreementStart, agreementEnd, renewalDue,
  channels[], commission, contact{name,role,phone,email}, owner, onboarded, docs, notes`
- **group**: `id, partnerId, name, occupation, route, members, enrolled, avgPremium`
- **member**: `id, name, phone, groupId, groupName, partnerId, partnerName, packageId, packageName,
  status, kyc, joined, consentAt, consentBy, policyId, premium, sumAssured, nextDue, autoPay,
  occupation, claims, rewards, lastPayment, paymentStatus, inviteCode?, enrollment?, note?, initials`
  Statuses seen: `Active`, `Grace`, `Lapsed`, `Cancelled`, `Invited`, `Application pending`.
  KYC: `Verified`, `Referral`, `Failed`, `Not started`.
- **package**: `id, name, tagline, version, status, premium, frequency, sumAssured, waitingPeriod,
  coverTerm, renewal, gracePeriod, commission, effectiveFrom, liveSince, enrolled, binding,
  benefits[{label,value}], exclusions[], claimDocs[], eligibility`
- **enrollment**: `id, memberId, partnerId, packageId, submitted, status, kyc, consent, sla, insurerRef,
  owner, risk, note` — statuses: `Pending review`, `Info requested`, `Approved`, `Declined`
- **policy**: `id, memberId, memberName, partnerId, packageId, packageName, premium, sumAssured, start,
  renewalDate, nextDue, autoPay, status, consentAt, consentBy, graceEnds, paidToDate, contribution,
  channel, note` — statuses: `Active`, `Pending activation`, `Grace period`, `Lapsed`, `Cancelled`
- **payment**: `id, policyId, memberId, memberName, partnerId, amount, dueDate, paidAt, status,
  mpesaRef, channel, reconciledBy, note` — statuses: `Matched`, `Unmatched`, `Failed`, `Reversed`
- **claim**: `id, policyId, memberId, memberName, partnerId, type, incident, reported, status, progress,
  insurerRef, assessor, benefit, evidence[{name,status}], timeline[{label,date,done}], description,
  rfi, payout?{amount,status,ref,date}, decisionNote?`
  Statuses: `Submitted`, `Under review`, `Info requested`, `On hold`, `Approved`, `Paid`, `Declined`
- **reward**: `id, ruleId, category, memberId, memberName, title, issued, expires, status, channel,
  ref, value, note?` — statuses: `Issued`, `Fulfilled`, `Pending`, `Expired`, `Reversed`
- **rewardRule**: `id, category, trigger, eligibility, inventory, fulfilment, expiryDays, active, issued`
- **case**: `id, memberId, memberName, topic, channel, opened, owner, sla, status, priority,
  messages[{by,at,text}]` — statuses: `Open`, `Escalated`, `Resolved`
- **notification**: `id, type, audience, title, body, channel, sent, status, reach, note?`
- **requirement**: `id, title, mobile, mobileState, portal, portalState, note` (used by PRD coverage)
- **reportSeries**: `months[], acquisition[], enrolled[], premium[], claims[], payouts[], rewards[],
  channels{App,USSD,Assisted}, sectors[{name,members,penetration}], funnel[{label,value,pct}]`
- **totals**: counts already computed (do not trust for portfolio scale; derive from `partners` when
  you need reach/premium — see `portfolio()` in dashboard.js).

## 5. Views to build (scope is fixed — cover every item)

### partners.js — Partners & associations (FR-01, onboarding steps 1–2)
List: KPIs (active partners, associations vs companies, members reached, avg conversion),
filter (search, type, sector, status), table (partner, type/sector, members, enrolled, active policies,
conversion, agreement end, status, owner), row → detail.
Detail (`ctx.id`): profile header with avatar + status + agent actions (Edit, Suspend/Reactivate,
Bulk invite), agreement card (dates, renewal due, commission, channels, documents), performance
(cards + chart of enrolled vs active), groups table, members preview, note/audit preview.
"New partner" modal (name, type, sector, region, contact, agreement dates, channels) → `store.add`.
Suspend/Reactivate → `store.patch(..., {status}, {action})`.

### groups.js — Customer groups (onboarding step 3)
KPIs (groups, members, enrolled, best conversion), filter by partner/occupation/search, table or
card grid (group, partner, occupation, route/location, members, enrolled, conversion, avg premium).
Actions: "New group" modal (partner select, name, occupation from PRD 7 segments, route, members)
→ `store.add` + audit; "Generate invitation code" action → toast + code modal (code `IP-INV-XXXX`).

### members.js — Members directory & profile (FR-02, FR-03, FR-04, FR-16)
KPIs (members, active cover, pending applications, consent coverage).
Filters: search, partner, status, KYC, package. Table (member w/ avatar, phone, partner/group,
package, KYC badge, cover status, next due, consent date). Pagination (12/page).
Detail (`ctx.id`): identity + contact, membership verification card (partner reference, method,
result — success/pending/failure — with Approve/Reject for pending), KYC & eligibility card
(checks list, result, reason, retry), consent record (timestamp, version `IP-CONSENT-v3`, channel, IP),
policy summary + link, payments preview, claims preview, rewards count, goals note (FR-16).
Actions: "Invite member" modal (name, phone, partner, group) → `store.add(members)` + audit +
invite code; "Verify membership" (approve/reject) → patch member `kyc`/status.

### products.js — Products & benefits (FR-06)
Tabs: Packages / Benefit catalogue / Reward rules (link to rewards view instead of duplicating).
Packages: cards or table (name, version, status, premium, sum assured, waiting period, enrolled,
effective date) + detail drawer with benefits table, exclusions, claim documents, eligibility.
"Edit package" / "New package" modal with fields incl. premium, sum assured, waiting period, grace
period, frequency, status → `store.patch`/`add` + audit. Publish/pause actions.
Benefit catalogue: table of benefit lines across packages with limits.
Guardrail callouts: versioning, insurer approval, disclosure text used by mobile consent screen.

### enrollments.js — Enrollment & underwriting (FR-04, FR-07)
KPIs (pending, info requested, approved this month, avg decision time).
Tabs by status (All / Pending review / Info requested / Approved / Declined) using `P.tab`.
Table (enrollment, member, partner, package, submitted, KYC, SLA, status) + pagination.
Detail (`ctx.id`): member + consent + KYC panel, package + premium summary, risk note,
decision panel (Approve / Request information / Decline with reason), timeline, audit preview.
Decision writes `store.patch('enrollments', id, {status}, {action})` **and** updates the linked
member (`status: 'Active'` on approve; `Application pending` on info; `Declined` is not a member
status — keep member `Application pending` and put reason in note). Show a confirmation modal for
decline with a reason select.

### policies.js — Policies & cover (FR-09, FR-10)
KPIs (active, in grace, lapsed, auto-pay share, sum assured in force).
Filters (search, partner, status, package). Table (policy, member, package, premium, next due,
auto-pay, status). Detail (`ctx.id`): coverage card (status, sum assured, premium, next due,
renewal date, auto-pay toggle), consent record, contribution history table (payments for policy),
lifecycle panel with actions: Renew, Enter grace, Lapse, Reinstate, Cancel (each with confirmation
modal + reason + audit + notification entry in `D.notifications`), timeline of lifecycle events.
Guardrail: rules are insurer-defined — show the configured grace period from the package.

### payments.js — Payments & reconciliation (FR-08, NFR reconciliation)
Tabs: Ledger / Exceptions / Failed. KPIs (collected MTD, matched %, exceptions, failed debits,
avg collection time). Filter (search, partner, channel, status, month).
Table (payment, member/policy, amount, due date, paid at, channel, M-PESA ref, status, reconciled by).
Row → drawer with match/unmatch actions. Exceptions: "Match to policy" modal (choose policy),
"Retry debit", "Mark reversed". A reconciliation summary card (run date, records, exceptions,
downloadable statement) + "Run reconciliation" action that toasts and logs audit.
Keep amounts coherent: sum of `payments` where status Matched.

### claims.js — Claims & payouts (FR-11, FR-12, FR-13)
KPIs (open claims, awaiting info, avg decision days, paid MTD, declined).
Tabs (All / Submitted / Under review / Info requested / On hold / Approved / Paid / Declined).
Table (claim, member, type, incident, reported, benefit, status, assessor). Detail (`ctx.id`):
claim header + progress, evidence checklist with statuses and Request/Approve actions, timeline,
RFI panel (send reminder / mark received), decision panel (Approve benefit amount / Decline with
reason), payout panel (queue payout, mark paid with reference + date → writes claim.payout and
`store.patch` status `Paid`), related payments. Every action writes audit + toast.

### rewards.js — Rewards & fulfilment (FR-14, FR-15)
Tabs: Issued rewards / Rules / Fulfilment issues.
KPIs (issued, fulfilled, pending fulfilment, reversal rate, bundle success).
Rules table (category per PRD, trigger, eligibility, inventory, fulfilment channel, expiry, active)
with toggle `store.patch('rewardRules', …)`.
Rewards table (reward, member, category, issued, expires, status, channel, ref) + filters.
Fulfilment issues: list of `status === 'Pending'` with retry action → patch to `Fulfilled` with ref,
plus reversal action with reason. Detail drawer with value, validity, terms, member link.
Callout: telecom bundle API status and expiry policy.

### notifications.js — Notifications (FR-17)
Tabs: Sent / Templates / Preferences.
Sent table (title, type, audience, channel, sent, reach, status) + resend action.
Templates: cards for enrollment, payment, coverage change, claim, reward (name, channel, copy preview,
last edited) with edit modal → toast + audit.
Preferences: per-event toggles (SMS / App) — local state in component + toast.
Show delivery health (sent/partial/failed) with a small bar chart.

### reports.js — Reports & analytics (FR-19, NFR reporting)
Date-range segmented control (QTD/6m/12m) affecting charts.
KPI strip; charts: acquisition vs enrollment (bar), premium (area), claims vs payouts (bar),
channel mix (donut), funnel, sector penetration table, partner performance table with conversion
and premium, reward fulfilment and claim decision SLA tables. "Export report" per section
(reuse `data-act="export.csv"` with `data-entity`).
Every number must come from `reportSeries`, `partners`, `payments`, `claims`, `rewards`.

### support.js — Support cases (FR-18)
KPIs (open, escalated, breached SLA, avg first response).
Filters (status, priority, owner, channel). Table (case, member, topic, channel, opened, owner, SLA,
status). Detail (`ctx.id`, also drawer): conversation thread (messages), member context, SLA timer,
actions: reply (adds message), escalate, resolve, reassign owner. New case modal → `store.add`.
Show case reference prominently (`IP-CASE-…`).

### audit.js — Audit trail (NFR reporting/audit)
KPIs (events today, admin actions, system events, retention). Filters (search actor/entity, role,
action type, date). Table (time, actor + role, action, entity, before → after). Row → drawer with
full record incl. IP/device placeholder and immutable note. Export button.

### coverage.js — PRD coverage (self-documenting parity)
Matrix from `D.requirements`: rows grouped by type (FR / Additional feature / NFR / reward category),
columns: requirement, mobile evidence (screen name + link), portal module (link), status badges.
Summary KPIs: FR count, built, partial, missing; tracker checklist (5 items); NFR table.
Include a short "how to review" card with deep links to key screens (mobile app, USSD, claims,
payments). Mobile links are `../Income Protection.html?...` and open in a new tab.
Values must reflect reality: mobile items are provided by `D.requirements`; do not overclaim —
use `mobileState` and `portalState` as given, and add the NFR rows from the audit (see
`_prd/audit-mobile.md` §1e) with honest statuses.

### settings.js — Settings
Tabs: Organisation / Users & roles / Notification templates / Channels / Data.
Organisation: insurer identity, product name, support contacts, currency, timezone, editable form
(toast + audit). Users & roles: table from `D.users` with role badges and scope; invite user modal.
Notification templates: list with edit modal. Channels: App/USSD/Partner toggles + USSD short code
field (e.g. `*848*55#`), partner channel enablement. Data: dataset summary, "reset demo data"
(reload), export links, prototype disclaimer.

## 6. Rules

1. **Do not modify** foundation files or any file outside your assigned view files.
2. No external libraries, no build step, no fetch. Plain ES5-compatible browser JS (the shell
   already runs `'use strict'`).
3. All text interpolated from data must pass through `ui.esc()`.
4. Buttons must be `<button type="button">` (use `ui.btn` where possible).
5. Prefer real interactions over dead buttons: every action either mutates via `P.store`, opens a
   drawer/modal, toasts, or navigates.
6. Keep copy in the product's voice: concise, operational, sentence case, ETB amounts, dates like
   `04 Dec 2026`. Refer to PRD IDs (FR-07) only in the coverage/settings views.
7. No purple/blue gradients, no dark mode, no emoji. Accent red `var(--Primary)` is for primary
   buttons, active nav and single-series charts only.
8. Every view must be reachable from the nav key it registers; titles match the nav labels.
9. `node --check portal/assets/views/<file>.js` must pass. Also check there are no obvious runtime
   errors by keeping to the API above (do not call undefined helpers).
10. Do not use `innerHTML` in `mount` to re-render; mutate through `P.store` (which re-renders) or
    `P.render()`.

## 7. Definition of done for each view

- Page head (title + one-sentence subtitle), KPI strip where it adds signal.
- Primary list with filters + pagination (or a well-organised card grid for products/rules).
- Deep-linkable detail (where specified) with actionable panels that really mutate data.
- Empty states for filtered lists.
- No console errors; no unescaped data; no dead primary buttons.
- Consistent spacing: `.view` handles page padding; use `.grid` + `.card` only.
