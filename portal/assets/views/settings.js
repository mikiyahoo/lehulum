/* Settings — organisation identity, access, channels and demo data */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;

  /* Navigation modules and the access rules they follow.
     Mirrors ROLE_ACCESS in assets/app.js — read-only here, never modified. */
  const MODULES = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'partners', label: 'Partners & associations' },
    { key: 'groups', label: 'Customer groups' },
    { key: 'members', label: 'Members' },
    { key: 'products', label: 'Products & benefits' },
    { key: 'enrollments', label: 'Enrollments' },
    { key: 'policies', label: 'Policies & cover' },
    { key: 'payments', label: 'Payments & recon' },
    { key: 'claims', label: 'Claims' },
    { key: 'rewards', label: 'Rewards & fulfilment' },
    { key: 'notifications', label: 'Notifications' },
    { key: 'reports', label: 'Reports & analytics' },
    { key: 'support', label: 'Support cases' },
    { key: 'audit', label: 'Audit trail' },
    { key: 'coverage', label: 'PRD coverage' },
    { key: 'settings', label: 'Settings' }
  ];

  const ROLE_ACCESS = {
    'Insurer Admin': '*',
    'Underwriting': ['dashboard', 'enrollments', 'claims', 'policies', 'members', 'coverage'],
    'Finance': ['dashboard', 'payments', 'policies', 'reports', 'audit', 'coverage'],
    'M-PESA Partnerships': ['dashboard', 'partners', 'groups', 'members', 'reports', 'audit', 'coverage'],
    'Partner Manager': ['dashboard', 'partners', 'groups', 'members', 'enrollments', 'policies', 'payments', 'rewards', 'reports', 'support', 'coverage'],
    'Support': ['dashboard', 'members', 'policies', 'claims', 'support', 'notifications', 'coverage']
  };

  const ROLE_TONE = {
    'Insurer Admin': 'brand', 'Underwriting': 'info', 'M-PESA Partnerships': 'violet',
    'Finance': 'success', 'Partner Manager': 'warn', 'Support': 'neutral'
  };
  const ROLE_AVATAR = {
    'Insurer Admin': '', 'Underwriting': 'blue', 'M-PESA Partnerships': 'violet',
    'Finance': 'green', 'Partner Manager': 'amber', 'Support': ''
  };

  const DATASETS = [
    { key: 'partners', label: 'Partners & associations', note: 'Agreements, channels and owners' },
    { key: 'groups', label: 'Customer groups', note: 'Occupation, route and location' },
    { key: 'members', label: 'Members', note: 'Identity, KYC, consent and cover' },
    { key: 'packages', label: 'Packages', note: 'Benefits, limits and versions' },
    { key: 'enrollments', label: 'Enrollments', note: 'Underwriting queue and decisions' },
    { key: 'policies', label: 'Policies', note: 'Cover status and lifecycle' },
    { key: 'payments', label: 'Payments', note: 'M-PESA collection and reconciliation' },
    { key: 'claims', label: 'Claims', note: 'Evidence, decision and payout' },
    { key: 'rewards', label: 'Rewards', note: 'Issued rewards and fulfilment' },
    { key: 'rewardRules', label: 'Reward rules', note: 'Triggers, eligibility and expiry' },
    { key: 'cases', label: 'Support cases', note: 'Ownership, SLA and messages' },
    { key: 'notifications', label: 'Notifications', note: 'Sends, reach and delivery status' },
    { key: 'consents', label: 'Consent records', note: 'Timestamp, channel and version' },
    { key: 'audit', label: 'Audit trail', note: 'Actor, action and before/after' },
    { key: 'users', label: 'Users', note: 'Directory, roles and scopes' }
  ];

  /* ---------- Session-scoped settings state ------------------------------ */
  function defaultOrg() {
    return {
      name: D.insurer.name,
      product: D.insurer.product,
      supportPhone: '+251 911 500 700',
      supportEmail: 'support@nyalainsurance.et',
      currency: 'ETB',
      timezone: 'Africa/Nairobi',
      slaEnrollHours: 4,
      slaClaimDays: 5,
      slaPayoutDays: 3,
      slaSupportHours: 2
    };
  }

  function defaultChannels() {
    return {
      app: true,
      ussd: true,
      partner: true,
      ussdCode: '*848*55#',
      partnerTypes: { Association: true, Cooperative: true, Company: true }
    };
  }

  let ORG = defaultOrg();
  let ORG_SAVED_AT = '—';
  let CHANNELS = defaultChannels();

  /* ---------- helpers ---------------------------------------------------- */
  function nowStamp() {
    return D.TODAY + ' ' + new Date().toTimeString().slice(0, 5);
  }

  function val(id) {
    const el = document.getElementById(id);
    return el ? String(el.value).trim() : '';
  }

  function numVal(id) {
    const n = parseInt(val(id), 10);
    return isNaN(n) ? null : n;
  }

  function hasAccess(role, key) {
    const rule = ROLE_ACCESS[role];
    return rule === '*' || (Array.isArray(rule) && rule.indexOf(key) >= 0);
  }

  function channelOn(key) {
    if (key.indexOf('partner:') === 0) return !!CHANNELS.partnerTypes[key.slice(8)];
    return !!CHANNELS[key];
  }

  function setChannelOn(key, on) {
    if (key.indexOf('partner:') === 0) CHANNELS.partnerTypes[key.slice(8)] = on;
    else CHANNELS[key] = on;
  }

  function channelLabel(key) {
    if (key === 'app') return 'M-PESA App';
    if (key === 'ussd') return 'USSD';
    if (key === 'partner') return 'Partner channel';
    if (key.indexOf('partner:') === 0) return key.slice(8) + ' partners';
    return key;
  }

  function statusBadge(on) {
    return ui.badge(on ? 'Enabled' : 'Disabled', on ? 'success' : 'danger');
  }

  /* ---------- Organisation ----------------------------------------------- */
  function renderOrg() {
    const form = '<div class="form-grid">' +
      ui.field({ label: 'Insurer name', id: 'org-name', value: ORG.name, hint: 'Legal entity shown to members on disclosures and receipts.' }) +
      ui.field({ label: 'Product name', id: 'org-product', value: ORG.product, hint: 'Commercial name used in the member app and portal.' }) +
      ui.field({ label: 'Support phone', id: 'org-phone', value: ORG.supportPhone, type: 'tel', hint: 'Shown on the help screen and support cases.' }) +
      ui.field({ label: 'Support email', id: 'org-email', value: ORG.supportEmail, type: 'email', hint: 'Receives escalations from the support desk.' }) +
      ui.field({
        label: 'Currency', id: 'org-currency', value: ORG.currency,
        options: [{ value: 'ETB', label: 'ETB · Ethiopian Birr' }, { value: 'USD', label: 'USD · US dollar' }],
        hint: 'ETB is the pilot currency; amounts and formatters stay in ETB in this build.'
      }) +
      ui.field({
        label: 'Timezone', id: 'org-tz', value: ORG.timezone,
        options: [
          { value: 'Africa/Nairobi', label: 'Africa/Nairobi · EAT' },
          { value: 'Africa/Addis_Ababa', label: 'Africa/Addis_Ababa' },
          { value: 'UTC', label: 'UTC' }
        ],
        hint: 'Used for SLA timers, scheduled sends and audit timestamps.'
      }) +
      '</div>' +
      '<div style="margin:18px 0 12px"><b style="font-size:13px">Service level targets</b>' +
      '<div class="note">Applied to queues, timers and escalation rules across the portal.</div></div>' +
      '<div class="form-grid">' +
      ui.field({ label: 'Enrollment decision (hours)', id: 'org-sla-enroll', type: 'number', min: 1, value: ORG.slaEnrollHours, hint: 'Underwriting queue target.' }) +
      ui.field({ label: 'Claim decision (days)', id: 'org-sla-claim', type: 'number', min: 1, value: ORG.slaClaimDays, hint: 'Claims desk target after evidence is complete.' }) +
      ui.field({ label: 'Payout release (days)', id: 'org-sla-payout', type: 'number', min: 1, value: ORG.slaPayoutDays, hint: 'Wallet disbursement after approval.' }) +
      ui.field({ label: 'Support first response (hours)', id: 'org-sla-support', type: 'number', min: 1, value: ORG.slaSupportHours, hint: 'Member support and partner desk.' }) +
      '</div>';

    const card = ui.card({
      title: 'Organisation profile',
      sub: 'Identity, support contacts and service levels used across the portal',
      body: form,
      foot: '<span class="note">Session-scoped: reload restores the seed values. Every save writes an audit entry.</span>' +
        '<span class="spacer"></span>' +
        ui.btn('Discard', { variant: 'ghost', data: { act: 'settings.org.discard' } }) +
        ' ' + ui.btn('Save changes', { icon: 'check', data: { act: 'settings.org.save' } })
    });

    const snapshot = '<section class="card">' +
      '<div class="card-head"><div><h3>Workspace snapshot</h3><small>What members see on disclosures, receipts and the help screen</small></div></div>' +
      '<div class="card-body">' +
      '<div class="row" style="gap:12px;margin-bottom:14px">' +
      '<span class="avatar sq lg">' + ui.esc(fmt.initials(ORG.name)) + '</span>' +
      '<div><b style="font-size:14px">' + ui.esc(ORG.name) + '</b>' +
      '<small class="muted" style="display:block">' + ui.esc(ORG.product) + '</small></div>' +
      '</div>' +
      ui.kv([
        ['Insurer code', ui.esc(D.insurer.code)],
        ['Product code', ui.esc(D.insurer.productCode)],
        ['Consent version', 'IP-CONSENT-v3'],
        ['Currency', ui.esc(ORG.currency)],
        ['Timezone', ui.esc(ORG.timezone)],
        ['Directory', D.users.length + ' users'],
        ['Partners', D.partners.length + ' on register'],
        ['Last saved', ORG_SAVED_AT === '—' ? 'Not saved this session' : fmt.dateTime(ORG_SAVED_AT)]
      ], 'tight') +
      '</div>' +
      '<div class="card-foot">' + ui.badge('Prototype environment', 'plain') +
      '<span class="spacer"></span>' +
      ui.btn('Audit trail', { variant: 'quiet', size: 'sm', icon: 'book', data: { go: 'audit' } }) +
      '</div>' +
      '</section>';

    const localization = ui.card({
      title: 'Localization',
      sub: 'NFR · approved languages, terminology and formats',
      body: ui.callout('English is the only shipped locale in this prototype. Dates render as 04 Dec 2026, amounts as 150.00 ETB and the workspace clock is East Africa Time. The repository already carries an EN–AM translation asset that can be reused for templates and disclosures.', { tone: 'warn', icon: 'globe', title: 'Localization gap' }) +
        '<div class="note" style="margin-top:12px">This form covers currency and timezone only; translated copy needs a locale file and review before it can ship.</div>'
    });

    const auditNote = ui.card({
      title: 'Change control',
      sub: 'Who changed what, and what reloads',
      body: ui.callout('Saving writes the actor, the previous value and the new value to the audit trail. Nothing is persisted to a server in this prototype, so reloading the page restores the seed data for every tab.', { tone: 'info', icon: 'lock', title: 'Audited, session-scoped' })
    });

    return '<div class="grid side">' +
      card +
      '<div class="stack">' + snapshot + localization + auditNote + '</div>' +
      '</div>';
  }

  /* ---------- Users & roles ---------------------------------------------- */
  function renderUsers() {
    const invited = D.users.filter(function (u) { return u.status === 'Invited'; }).length;
    const activeToday = D.users.filter(function (u) { return /^Today/.test(String(u.last)); }).length;

    const stats = '<div class="card pad" style="margin-bottom:14px"><div class="stat-strip">' +
      '<div><small>Team members</small><b>' + D.users.length + '</b></div>' +
      '<div><small>Roles configured</small><b>' + D.roles.length + '</b></div>' +
      '<div><small>Pending invitations</small><b>' + invited + '</b></div>' +
      '<div><small>Active today</small><b>' + activeToday + '</b></div>' +
      '<div><small>Partner-scoped seats</small><b>' + D.users.filter(function (u) { return u.role === 'Partner Manager'; }).length + '</b></div>' +
      '</div></div>';

    const rows = D.users.map(function (u) {
      return '<tr>' +
        '<td>' + ui.cellMain(ui.esc(u.name), ui.esc(u.email), { avatar: u.name, avatarCls: ROLE_AVATAR[u.role] || '' }) + '</td>' +
        '<td>' + ui.badge(u.role, ROLE_TONE[u.role] || 'neutral') + '</td>' +
        '<td class="small">' + ui.esc(u.scope) + '</td>' +
        '<td>' + ui.statusBadge(u.status) + '</td>' +
        '<td class="nowrap small">' + ui.esc(u.last) + '</td>' +
        '<td class="right">' + ui.btn('Edit role', { variant: 'quiet', size: 'sm', icon: 'edit', data: { act: 'settings.user.role', email: u.email } }) + '</td>' +
        '</tr>';
    }).join('');

    const table = '<section class="card">' +
      '<div class="card-head"><div><h3>Users &amp; roles</h3><small>Everyone who can sign in, with their role and data scope</small></div>' +
      '<div class="spacer">' + ui.btn('Invite user', { icon: 'plus', data: { act: 'settings.invite' } }) + '</div></div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr>' +
      '<th>User</th><th>Role</th><th>Scope</th><th>Status</th><th>Last active</th><th class="right">Actions</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="card-foot"><span class="note">Directory changes are audited. Roles take effect at the next sign-in; the signed-in session is switched from the account menu.</span></div>' +
      '</section>';

    const header = '<tr><th>Module</th>' + D.roles.map(function (role) {
      const n = D.users.filter(function (u) { return u.role === role; }).length;
      return '<th style="text-align:center;text-transform:none;letter-spacing:0">' + ui.esc(role) +
        '<div class="note" style="font-weight:400;margin-top:2px">' + n + ' user' + (n === 1 ? '' : 's') + (role === P.state.user.role ? ' · you' : '') + '</div></th>';
    }).join('') + '</tr>';

    const matrixRows = MODULES.map(function (m) {
      return '<tr><td><b style="font-weight:600">' + ui.esc(m.label) + '</b></td>' +
        D.roles.map(function (role) {
          return '<td style="text-align:center">' + (hasAccess(role, m.key)
            ? '<span title="Access" aria-label="Access" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--Success)"></span>'
            : '<span class="muted" title="No access" aria-label="No access">·</span>') + '</td>';
        }).join('') + '</tr>';
    }).join('');

    const matrix = '<section class="card" style="margin-top:18px">' +
      '<div class="card-head"><div><h3>Role access matrix</h3><small>Which modules each role can open · mirrors ROLE_ACCESS in assets/app.js</small></div>' +
      '<div class="spacer">' + ui.badge('Navigation rules', 'plain') + '</div></div>' +
      '<div class="table-wrap"><table class="tbl"><thead>' + header + '</thead><tbody>' + matrixRows + '</tbody></table></div>' +
      '<div class="card-foot">' + ui.callout('A green dot means the role can open the module. This build only hides navigation and routes; production must enforce the same rules server-side on every request.', { tone: 'info', icon: 'lock', title: 'Authorisation' }) + '</div>' +
      '</section>';

    return stats + table + matrix;
  }

  /* ---------- Channels --------------------------------------------------- */
  function channelCard(o) {
    return '<section class="card">' +
      '<div class="card-head"><div class="row" style="gap:11px"><span class="kpi-ic">' + P.icon(o.icon) + '</span>' +
      '<div><h3>' + o.title + '</h3><small>' + o.sub + '</small></div></div>' +
      '<div class="spacer">' + statusBadge(o.on) + '</div></div>' +
      '<div class="card-body">' + o.body + '</div>' +
      (o.foot ? '<div class="card-foot">' + o.foot + '</div>' : '') +
      '</section>';
  }

  function toggleRow(title, desc, key, on) {
    return '<div class="row" style="align-items:flex-start"><div style="flex:1;min-width:0">' +
      '<b style="font-size:13px">' + title + '</b>' +
      '<div class="note" style="margin-top:2px">' + desc + '</div></div>' +
      ui.btn(on ? 'Disable' : 'Enable', { variant: 'ghost', size: 'sm', icon: 'swap', data: { act: 'settings.channel.toggle', channel: key } }) +
      '</div>';
  }

  function renderChannels() {
    const mix = { App: 0, USSD: 0, Assisted: 0 };
    D.consents.forEach(function (c) { mix[c.channel] = (mix[c.channel] || 0) + 1; });
    const mixTotal = D.consents.length || 1;

    const appCard = channelCard({
      icon: 'mobile', title: 'M-PESA App', sub: 'Smartphone journey · discovery to claims', on: CHANNELS.app,
      body: toggleRow('App channel', 'Registration, consent, contributions, claims and reward tracking in the M-PESA Super App.', 'app', CHANNELS.app),
      foot: '<span class="note">' + Math.round((mix.App / mixTotal) * 100) + '% of consent records in this dataset were captured in the app.</span>'
    });

    const ussdCard = channelCard({
      icon: 'phone', title: 'USSD', sub: 'Feature-phone journey · low bandwidth', on: CHANNELS.ussd,
      body: toggleRow('USSD channel', 'Enrollment, cover status, payments, claims and callback requests for members without a smartphone.', 'ussd', CHANNELS.ussd) +
        '<hr class="hr" style="margin:14px 0">' +
        ui.field({ label: 'USSD short code', id: 'ussd-code', value: CHANNELS.ussdCode, placeholder: '*848*55#', hint: 'Format *NNN*NN#. The menu itself is served by the USSD gateway.' }) +
        '<div class="row" style="margin-top:10px">' + ui.badge('Gateway menu · USSD-MENU-v4', 'plain') +
        '<span class="spacer"></span>' +
        ui.btn('Save code', { variant: 'ghost', icon: 'check', data: { act: 'settings.channel.code' } }) +
        '</div>',
      foot: '<span class="note">Short code changes apply to new sessions only; active sessions finish on the gateway.</span>'
    });

    const partnerRows = Object.keys(CHANNELS.partnerTypes).map(function (type) {
      const total = D.partners.filter(function (p) { return p.type === type; }).length;
      const on = !!CHANNELS.partnerTypes[type];
      return '<div class="row" style="padding:9px 0;border-top:1px solid var(--Border-Soft)">' +
        '<div style="flex:1;min-width:0"><b style="font-size:12.5px">' + ui.esc(type) + '</b>' +
        '<div class="note">' + total + ' partner' + (total === 1 ? '' : 's') + ' on the register</div></div>' +
        ui.btn(on ? 'Disable' : 'Enable', { variant: 'ghost', size: 'sm', icon: 'swap', data: { act: 'settings.channel.toggle', channel: 'partner:' + type } }) +
        '</div>';
    }).join('');

    const partnerCard = channelCard({
      icon: 'building', title: 'Partner channel', sub: 'Assisted registration and servicing', on: CHANNELS.partner,
      body: toggleRow('Partner-assisted channel', 'Partner desks can register members, raise cases and reconcile contributions within their scope.', 'partner', CHANNELS.partner) +
        '<div class="note" style="margin-top:12px">Enable by partner type. The master switch gates all types.</div>' +
        partnerRows,
      foot: '<span class="note">Commission and permitted acquisition channels stay on each partner agreement.</span>'
    });

    const mixCard = '<section class="card">' +
      '<div class="card-head"><div><h3>Channel mix</h3><small>Consent records by channel in this dataset</small></div></div>' +
      '<div class="card-body">' +
      ['App', 'USSD', 'Assisted'].map(function (ch) {
        const n = mix[ch] || 0;
        const pct = Math.round((n / mixTotal) * 100);
        return '<div style="padding:6px 0">' +
          '<div class="row" style="margin-bottom:5px"><span style="font-size:12.5px;font-weight:600">' + ch + '</span>' +
          '<span class="spacer muted small">' + n + ' consent' + (n === 1 ? '' : 's') + ' · ' + pct + '%</span></div>' +
          ui.progress(pct) +
          '</div>';
      }).join('') +
      '<div class="note" style="margin-top:8px">Based on ' + D.consents.length + ' consent records with a captured channel (FR-05).</div>' +
      '</div>' +
      '</section>';

    const templatesCard = ui.card({
      title: 'Notification templates',
      sub: 'App, SMS and USSD copy for every event',
      body: '<div class="note">Template copy for enrollment, payment, coverage change, claim, reward, consent and renewal events lives in Notifications → Templates, where every edit is versioned and audited.</div>',
      foot: '<span class="spacer"></span>' + ui.btn('Open templates', { variant: 'ghost', size: 'sm', icon: 'edit', data: { act: 'settings.openTemplates' } })
    });

    const gatewayCard = ui.card({
      title: 'How channels are served',
      sub: 'Gateway ownership and prototype boundaries',
      body: ui.callout('USSD menu content, session state and PIN capture are served by the USSD gateway. This portal stores the short code and channel enablement only; menu copy is versioned on the gateway (USSD-MENU-v4) and is not editable here.', { tone: 'info', icon: 'mobile', title: 'USSD content is gateway-owned' }) +
        '<div class="note" style="margin-top:12px">App releases ship through the M-PESA Super App pipeline. Partner-assisted journeys use the partner desk; no channel configuration here calls a live gateway.</div>' +
        '<div class="note" style="margin-top:8px">Every channel change writes an audit entry and applies to this session only; reload restores the seed configuration.</div>'
    });

    return '<div class="grid side">' +
      '<div class="stack">' + appCard + ussdCard + partnerCard + '</div>' +
      '<div class="stack">' + mixCard + templatesCard + gatewayCard + '</div>' +
      '</div>';
  }

  /* ---------- Data ------------------------------------------------------- */
  function renderData() {
    const counts = {};
    let total = 0;
    DATASETS.forEach(function (d) {
      counts[d.key] = (D[d.key] || []).length;
      total += counts[d.key];
    });

    const kpis = '<div class="grid c4">' +
      ui.kpi({ label: 'Datasets', value: DATASETS.length, icon: 'layers', tint: 'blue', foot: 'Seed tables in assets/data.js' }) +
      ui.kpi({ label: 'Records', value: fmt.num(total), icon: 'clipboard', tint: 'red', foot: 'Counted live from Portal.data' }) +
      ui.kpi({ label: 'Audit entries', value: fmt.num(D.audit.length), icon: 'book', tint: 'violet', foot: 'Seed records plus this session' }) +
      ui.kpi({ label: 'Seed date', value: fmt.date(D.TODAY), icon: 'calendar', tint: 'amber', foot: 'Prototype clock · 04 Dec 2026' }) +
      '</div>';

    const rows = DATASETS.map(function (d) {
      return '<tr><td>' + ui.cellMain(ui.esc(d.label), ui.esc(d.note)) + '</td>' +
        '<td class="nowrap small muted">' + ui.esc(d.key) + '</td>' +
        '<td class="right">' + fmt.num(counts[d.key]) + '</td>' +
        '<td class="right">' + ui.btn('CSV', { variant: 'quiet', size: 'sm', icon: 'download', data: { act: 'export.csv', entity: d.key } }) + '</td>' +
        '</tr>';
    }).join('');

    const table = '<section class="card" style="margin-top:18px">' +
      '<div class="card-head"><div><h3>Dataset summary</h3><small>Every table exposed to the views through Portal.data</small></div>' +
      '<div class="spacer">' + ui.badge(fmt.num(total) + ' records', 'plain') + '</div></div>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr>' +
      '<th>Dataset</th><th>Key</th><th class="right">Records</th><th class="right">Export</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="card-foot"><span class="note">Exports are generated in the browser as CSV from the live in-memory data.</span></div>' +
      '</section>';

    const reset = '<section class="card">' +
      '<div class="card-head"><div><h3>Reset demo data</h3><small>Restore the seed dataset</small></div></div>' +
      '<div class="card-body">' +
      ui.callout('Reloading discards every edit made in this session: organisation settings, invitations, role changes, channel configuration, template copy and notification preferences.', { tone: 'warn', icon: 'alert', title: 'Destructive action' }) +
      '<div class="note" style="margin-top:10px">The seed data is recreated from assets/data.js. No server call is made and no customer data is touched.</div>' +
      '</div>' +
      '<div class="card-foot"><span class="note">Confirmation required</span><span class="spacer"></span>' +
      ui.btn('Reset demo data', { variant: 'danger', icon: 'refresh', data: { act: 'settings.data.reset' } }) +
      '</div>' +
      '</section>';

    const disclaimer = ui.card({
      title: 'Prototype disclaimer',
      sub: 'What this build does not do',
      body: ui.listRows([
        { icon: 'info', title: 'Mock data only', sub: 'Seed records live in assets/data.js; no live customer data is read or written.' },
        { icon: 'shield', title: 'No live insurer calls', sub: 'Eligibility, quotes, claim decisions and payouts are simulated states.' },
        { icon: 'wallet', title: 'No real payments', sub: 'M-PESA premium debits, reversals and wallet payouts are not initiated here.' },
        { icon: 'gift', title: 'No bundle awards', sub: 'Telecom rewards are recorded and retried, not fulfilled through a live gateway.' },
        { icon: 'refresh', title: 'No server persistence', sub: 'Edits are session-scoped; reload restores the seed dataset and audit seed.' }
      ]) +
        '<div class="note" style="margin-top:10px">Every save still writes an audit entry so the review flow matches production behaviour.</div>'
    });

    return kpis + table +
      '<div class="grid side-even" style="margin-top:18px">' + reset + disclaimer + '</div>';
  }

  /* ---------- View ------------------------------------------------------- */
  function render() {
    const tab = P.tab('settings.tab', 'org');
    const body = tab === 'users' ? renderUsers()
      : tab === 'channels' ? renderChannels()
        : tab === 'data' ? renderData()
          : renderOrg();

    const head = '<div class="page-head">' +
      '<div><h1>Settings</h1><p>Organisation identity, user access, channel configuration and the demo dataset for the M-PESA Income Protection proposition.</p></div>' +
      '<div class="page-actions">' +
      ui.btn('Templates', { variant: 'ghost', icon: 'edit', data: { act: 'settings.openTemplates' } }) +
      ui.btn('Audit trail', { variant: 'ghost', icon: 'book', data: { go: 'audit' } }) +
      ui.btn('PRD coverage', { variant: 'ghost', icon: 'checkCircle', data: { go: 'coverage' } }) +
      '</div>' +
      '</div>';

    const tabs = ui.tabs([
      { key: 'org', label: 'Organisation' },
      { key: 'users', label: 'Users & roles', count: D.users.length },
      { key: 'channels', label: 'Channels', count: 3 },
      { key: 'data', label: 'Data' }
    ], tab, 'settings.tab');

    return head + tabs + '<div style="margin-top:18px">' + body + '</div>';
  }

  P.views.settings = { title: 'Settings', render: render };

  /* ---------- Organisation actions --------------------------------------- */
  P.action('settings.org.save', function () {
    const name = val('org-name');
    const product = val('org-product');
    const phone = val('org-phone');
    const email = val('org-email');
    const currency = val('org-currency');
    const timezone = val('org-tz');
    const slaEnroll = numVal('org-sla-enroll');
    const slaClaim = numVal('org-sla-claim');
    const slaPayout = numVal('org-sla-payout');
    const slaSupport = numVal('org-sla-support');

    if (!name) { P.toast('Insurer name is required', 'err'); return; }
    if (!product) { P.toast('Product name is required', 'err'); return; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { P.toast('Enter a valid support email', 'err'); return; }
    if (slaEnroll === null || slaClaim === null || slaPayout === null || slaSupport === null ||
      slaEnroll < 1 || slaClaim < 1 || slaPayout < 1 || slaSupport < 1) {
      P.toast('Service level targets must be at least 1', 'err'); return;
    }

    const before = ORG.name + ' · ' + ORG.supportEmail + ' · enrollment ' + ORG.slaEnrollHours + 'h · claim ' + ORG.slaClaimDays + 'd';
    ORG = {
      name: name, product: product, supportPhone: phone, supportEmail: email,
      currency: currency, timezone: timezone,
      slaEnrollHours: slaEnroll, slaClaimDays: slaClaim, slaPayoutDays: slaPayout, slaSupportHours: slaSupport
    };
    ORG_SAVED_AT = nowStamp();
    D.insurer.name = ORG.name;
    D.insurer.product = ORG.product;
    const after = ORG.name + ' · ' + ORG.supportEmail + ' · enrollment ' + ORG.slaEnrollHours + 'h · claim ' + ORG.slaClaimDays + 'd';

    P.store.log('Updated organisation settings', 'settings', 'ORG-1', before, after);
    P.toast('Organisation settings saved');
    P.render();
  });

  P.action('settings.org.discard', function () {
    P.render();
    P.toast('Reverted to saved values');
  });

  /* ---------- Users actions ---------------------------------------------- */
  P.action('settings.invite', function () {
    const body = '<div class="form-grid">' +
      ui.field({ label: 'Full name', id: 'invite-name', value: '', placeholder: 'e.g. Meron Assefa' }) +
      ui.field({ label: 'Work email', id: 'invite-email', value: '', type: 'email', placeholder: 'name@nyalainsurance.et' }) +
      ui.field({ label: 'Role', id: 'invite-role', value: 'Underwriting', options: D.roles }) +
      ui.field({
        label: 'Scope', id: 'invite-scope', value: 'Assigned partner portfolio',
        options: [
          'All partners · all products',
          'Assigned partner portfolio',
          'Enrollment & claims decisions',
          'Payments & reconciliation',
          'Support cases',
          'Own partner only · own members'
        ]
      }) +
      '</div>' +
      '<div class="note" style="margin-top:10px">The invitee appears as Invited until their first sign-in. Module access follows the role matrix on the Users tab.</div>';
    const footer = ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
      ui.btn('Send invitation', { icon: 'mail', data: { act: 'settings.invite.send' } });
    P.modal({ title: 'Invite user', sub: 'Add a colleague to the portal directory.', body: body, footer: footer });
  });

  P.action('settings.invite.send', function () {
    const name = val('invite-name');
    const email = val('invite-email');
    const role = val('invite-role');
    const scope = val('invite-scope');

    if (!name) { P.toast('Full name is required', 'err'); return; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { P.toast('Enter a valid work email', 'err'); return; }
    if (D.roles.indexOf(role) < 0) { P.toast('Choose one of the configured roles', 'err'); return; }
    if (D.users.some(function (u) { return String(u.email).toLowerCase() === email.toLowerCase(); })) {
      P.toast('That email is already in the directory', 'err'); return;
    }

    const user = {
      id: 'USR-' + (100 + D.users.length + 1),
      name: name,
      email: email,
      role: role,
      scope: scope,
      initials: fmt.initials(name),
      status: 'Invited',
      last: '—'
    };
    P.closeModal();
    P.store.add('users', user, { action: 'Invited user', note: 'Invitation sent to ' + email });
  });

  P.action('settings.user.role', function (d) {
    const u = D.users.filter(function (x) { return x.email === d.email; })[0];
    if (!u) return;
    const body = ui.field({
      label: 'Role', id: 'user-role', value: u.role, options: D.roles,
      hint: 'Takes effect at the next sign-in. At least one Insurer Admin must remain.'
    }) +
      '<div class="note" style="margin-top:10px">' + ui.esc(u.name) + ' · ' + ui.esc(u.email) + '</div>';
    const footer = ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
      ui.btn('Save role', { icon: 'check', data: { act: 'settings.user.role.save', email: u.email } });
    P.modal({ title: 'Change role', sub: 'Assign a configured role and scope.', body: body, footer: footer });
  });

  P.action('settings.user.role.save', function (d) {
    const u = D.users.filter(function (x) { return x.email === d.email; })[0];
    if (!u) return;
    const role = val('user-role');
    if (D.roles.indexOf(role) < 0) { P.toast('Choose one of the configured roles', 'err'); return; }
    if (u.role === role) { P.closeModal(); P.toast('Role unchanged'); return; }
    if (u.role === 'Insurer Admin' && role !== 'Insurer Admin' && D.users.filter(function (x) { return x.role === 'Insurer Admin'; }).length <= 1) {
      P.toast('Keep at least one Insurer Admin', 'err'); return;
    }
    const before = u.role;
    u.role = role;
    P.closeModal();
    P.store.log('Changed user role', 'user', u.email, before, role);
    P.toast('Role updated · ' + role);
    P.render();
  });

  /* ---------- Channel actions -------------------------------------------- */
  P.action('settings.channel.toggle', function (d) {
    const key = d.channel;
    if (!key) return;
    const was = channelOn(key);
    setChannelOn(key, !was);
    P.store.log('Updated channel configuration', 'channel', key, was ? 'Enabled' : 'Disabled', was ? 'Disabled' : 'Enabled');
    P.toast(channelLabel(key) + (was ? ' disabled' : ' enabled'));
    P.render();
  });

  P.action('settings.channel.code', function () {
    const code = val('ussd-code');
    if (!/^\*\d{1,4}(\*\d{1,4})?#$/.test(code)) { P.toast('Enter a short code like *848*55#', 'err'); return; }
    if (code === CHANNELS.ussdCode) { P.toast('Short code unchanged'); return; }
    const before = CHANNELS.ussdCode;
    CHANNELS.ussdCode = code;
    P.store.log('Updated USSD short code', 'channel', 'ussd-code', before, code);
    P.toast('USSD short code updated');
    P.render();
  });

  P.action('settings.openTemplates', function () {
    P.setTab('notifications.tab', 'templates');
    P.go('notifications');
  });

  /* ---------- Data actions ----------------------------------------------- */
  P.action('settings.data.reset', function () {
    if (!window.confirm('Reset the prototype? All demo data, organisation settings, invitations, role changes, channel configuration, templates and preferences from this session will be discarded and the portal will reload from the seed dataset.')) return;
    P.store.log('Reset demo data', 'settings', 'demo', 'Session state', 'Seed dataset');
    P.toast('Reloading demo data…');
    setTimeout(function () { location.reload(); }, 320);
  });
})();
