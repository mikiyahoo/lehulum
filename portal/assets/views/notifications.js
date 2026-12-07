/* Notifications — delivery status, templates and channel preferences (FR-17) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;

  const TYPES = ['Enrollment', 'Payment', 'Policy', 'Claim', 'Reward'];
  const TYPE_TONE = { Enrollment: 'info', Payment: 'brand', Policy: 'violet', Claim: 'warn', Reward: 'success' };
  const PER_PAGE = 8;
  const AUDIENCES = [
    '12,480 active members',
    'Grace-period members (23)',
    'Invited members (612)',
    'Claimants (14)',
    'Qualifying members (86)',
    'Referrers (57)'
  ];

  /* Template library — edits persist in this module for the session (reset on reload). */
  let TEMPLATES = [
    {
      id: 'enrollment', name: 'Enrollment update', event: 'Enrollment', version: 'v4',
      channels: ['SMS', 'App'], lastEdited: '2026-11-27',
      copy: 'Your income protection application {ref} is now {status}. {nextStep} Reply HELP for support.'
    },
    {
      id: 'payment', name: 'Premium reminder', event: 'Payment', version: 'v6',
      channels: ['SMS', 'App', 'USSD'], lastEdited: '2026-11-30',
      copy: 'Your contribution of {amount} ETB for policy {policy} is due on {dueDate}. Pay through M-PESA to stay covered.'
    },
    {
      id: 'coverage', name: 'Coverage change', event: 'Policy', version: 'v3',
      channels: ['SMS', 'App'], lastEdited: '2026-11-22',
      copy: 'Your cover {policy} is now {status}. {nextStep} Pay {amount} ETB to keep protection active.'
    },
    {
      id: 'claim', name: 'Claim status update', event: 'Claim', version: 'v5',
      channels: ['SMS', 'App', 'USSD'], lastEdited: '2026-12-02',
      copy: 'Claim {claimRef} is {status}. {nextStep} Track the decision and payout in the M-PESA app.'
    },
    {
      id: 'reward', name: 'Reward issued', event: 'Reward', version: 'v3',
      channels: ['SMS', 'App'], lastEdited: '2026-11-20',
      copy: 'You have earned {reward}. It is valid until {expiry}. Dial *848*55# to check your rewards.'
    },
    {
      id: 'consent', name: 'Consent receipt', event: 'Consent', version: 'v1',
      channels: ['SMS', 'App'], lastEdited: '2026-08-14',
      copy: 'Consent recorded for {policy} on {date}. Disclosure version IP-CONSENT-v3. Keep this message as your receipt.'
    },
    {
      id: 'renewal', name: 'Renewal reminder', event: 'Renewal', version: 'v2',
      channels: ['SMS', 'App', 'USSD'], lastEdited: '2026-11-05',
      copy: 'Your cover {policy} renews on {renewalDate}. Premium {amount} ETB. No action is needed if auto-pay is on.'
    }
  ];

  const PREF_EVENTS = [
    { id: 'enrollment', label: 'Enrollment updates', desc: 'Application received, information requested, approved or declined.' },
    { id: 'payment', label: 'Payment reminders', desc: 'Three days before a contribution is due.' },
    { id: 'receipt', label: 'Payment confirmations', desc: 'M-PESA receipt, matched policy and reconciliation result.' },
    { id: 'coverage', label: 'Coverage changes', desc: 'Grace start, lapse, reinstatement and cancellation notices.' },
    { id: 'claim', label: 'Claim updates', desc: 'Evidence requests, decision and payout status.' },
    { id: 'reward', label: 'Reward fulfilment', desc: 'Bundle issued, fulfilled, expired or reversed.' },
    { id: 'renewal', label: 'Renewal reminders', desc: '30 and 7 days before the policy renewal date.' }
  ];

  function prefDefaults() {
    const out = {};
    PREF_EVENTS.forEach(function (e) { out[e.id] = { sms: true, app: true, ussd: false }; });
    out.payment.ussd = true;
    out.claim.ussd = true;
    return out;
  }
  let PREFS = prefDefaults();

  /* ---------- helpers ---------------------------------------------------- */
  function nowStamp() {
    return D.TODAY + ' ' + new Date().toTimeString().slice(0, 5);
  }

  function truncate(s, n) {
    const t = String(s === null || s === undefined ? '' : s);
    return t.length > n ? t.slice(0, n - 1).trim() + '…' : t;
  }

  function audienceCount(text) {
    const m = String(text || '').match(/([\d,]+)/);
    return m ? Number(m[1].replace(/,/g, '')) : 0;
  }

  function channelParts(channel) {
    return String(channel || '').split('+').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function chTone(ch) {
    return ch === 'SMS' ? 'brand' : ch === 'App' ? 'info' : ch === 'USSD' ? 'violet' : 'neutral';
  }

  function chBadge(ch) {
    return ui.badge(ch, chTone(ch));
  }

  function stateFilters() {
    const f = P.filters('notifications', {});
    if (f.q === undefined) {
      f.q = ''; f.type = ''; f.channel = ''; f.status = ''; f.page = 1;
    }
    return f;
  }

  function nextNotifId() {
    let max = 770;
    D.notifications.forEach(function (n) {
      const m = String(n.id).match(/^NT-(\d+)$/);
      if (m) max = Math.max(max, Number(m[1]));
    });
    return 'NT-' + (max + 1);
  }

  function delivery() {
    const audience = D.notifications.reduce(function (s, n) { return s + audienceCount(n.audience); }, 0);
    const reach = D.notifications.reduce(function (s, n) { return s + (Number(n.reach) || 0); }, 0);
    return { audience: audience, reach: reach, rate: audience ? (reach / audience) * 100 : 0 };
  }

  function health() {
    function rowsFor(type) { return D.notifications.filter(function (x) { return x.type === type; }); }
    function share(status) {
      return TYPES.map(function (t) {
        const rows = rowsFor(t);
        if (!rows.length) return 0;
        return Math.round((rows.filter(function (x) { return x.status === status; }).length / rows.length) * 100);
      });
    }
    return { labels: TYPES, sent: share('Sent'), partial: share('Partial'), failed: share('Failed') };
  }

  /* ---------- Sent ------------------------------------------------------- */
  function renderSent() {
    const f = stateFilters();
    const q = String(f.q || '').toLowerCase();
    const filtered = D.notifications.filter(function (n) {
      if (f.type && n.type !== f.type) return false;
      if (f.channel && channelParts(n.channel).indexOf(f.channel) < 0) return false;
      if (f.status && n.status !== f.status) return false;
      if (q) {
        const hay = [n.id, n.title, n.body, n.audience, n.type, n.channel, n.status, n.note || ''].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    const page = Math.max(1, Number(f.page) || 1);
    const pageRows = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    const stats = delivery();
    const failed = D.notifications.filter(function (n) { return n.status === 'Failed'; }).length;
    const sentToday = D.notifications.filter(function (n) { return String(n.sent).indexOf(D.TODAY) === 0; }).length;
    const last = D.notifications.slice().sort(function (a, b) { return String(b.sent).localeCompare(String(a.sent)); })[0];

    const kpis = '<div class="grid c4">' +
      ui.kpi({ label: 'Sent today', value: sentToday, icon: 'bell', tint: 'red', foot: last ? 'Last send ' + fmt.dateTime(last.sent) : 'No sends recorded' }) +
      ui.kpi({ label: 'Delivery rate', value: fmt.pct(stats.rate, 1), icon: 'checkCircle', tint: 'green', foot: fmt.num(stats.reach) + ' of ' + fmt.num(stats.audience) + ' recipients' }) +
      ui.kpi({ label: 'Failed sends', value: failed, icon: 'alert', tint: 'amber', foot: failed ? 'Resend from the table' : 'No failures in the log' }) +
      ui.kpi({ label: 'Members reached', value: fmt.num(stats.reach), icon: 'users', tint: 'blue', foot: D.notifications.length + ' sends · ' + TYPES.length + ' event types' }) +
      '</div>';

    const filters = ui.filters({
      key: 'notifications',
      search: { value: f.q, placeholder: 'Search notifications…' },
      selects: [
        { key: 'type', value: f.type, options: [{ value: '', label: 'All types' }].concat(TYPES.map(function (t) { return { value: t, label: t }; })) },
        { key: 'channel', value: f.channel, options: [{ value: '', label: 'All channels' }, { value: 'SMS', label: 'SMS' }, { value: 'App', label: 'App' }, { value: 'USSD', label: 'USSD' }] },
        { key: 'status', value: f.status, options: [{ value: '', label: 'All statuses' }, { value: 'Sent', label: 'Sent' }, { value: 'Partial', label: 'Partial' }, { value: 'Failed', label: 'Failed' }] }
      ],
      right: '<span class="small muted">' + filtered.length + ' of ' + D.notifications.length + '</span>' +
        ui.btn('Clear', { variant: 'quiet', size: 'sm', icon: 'filter', data: { act: 'notifications.filters.clear' } })
    });

    const rows = pageRows.map(function (n) {
      const actions = ui.btn('', {
        variant: 'quiet', size: 'sm', icon: 'eye', title: 'Open details', attrs: 'aria-label="Open details"',
        data: { act: 'notifications.open', id: n.id }
      }) + (n.status === 'Failed'
        ? ' ' + ui.btn('Resend', { variant: 'soft', size: 'sm', icon: 'refresh', data: { act: 'notifications.resend', id: n.id } })
        : '');
      return '<tr class="clickable" data-act="notifications.open" data-id="' + ui.esc(n.id) + '">' +
        '<td>' + ui.cellMain(ui.esc(n.title), ui.esc(truncate(n.body, 78))) + '</td>' +
        '<td>' + ui.badge(n.type, TYPE_TONE[n.type] || 'neutral') + '</td>' +
        '<td class="small"><div style="max-width:170px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + ui.esc(n.audience) + '">' + ui.esc(n.audience) + '</div></td>' +
        '<td><div class="tag-list">' + channelParts(n.channel).map(chBadge).join(' ') + '</div></td>' +
        '<td class="nowrap small">' + fmt.dateTime(n.sent) + '</td>' +
        '<td class="right">' + fmt.num(n.reach) + '</td>' +
        '<td>' + ui.statusBadge(n.status) + '</td>' +
        '<td class="right nowrap">' + actions + '</td>' +
        '</tr>';
    }).join('');

    const table = '<div class="table-wrap"><table class="tbl"><thead><tr>' +
      '<th>Notification</th><th>Type</th><th>Audience</th><th>Channel</th><th>Sent</th><th class="right">Reach</th><th>Status</th><th class="right">Actions</th>' +
      '</tr></thead><tbody>' +
      (pageRows.length ? rows : '<tr><td colspan="8">' + ui.empty('No notifications match', 'Adjust the type, channel, status or search term.') + '</td></tr>') +
      '</tbody></table></div>';

    const tableCard = '<section class="card">' +
      '<div class="card-head"><div><h3>Sent notifications</h3><small>Newest first · delivery status from the SMS and App gateways</small></div>' +
      '<div class="spacer">' + ui.badge(filtered.length + ' shown', 'plain') + '</div></div>' +
      '<div class="card-body" style="padding-bottom:8px">' + filters + '</div>' +
      table +
      '<div class="card-foot" style="display:block">' + ui.pager({ total: filtered.length, page: page, per: PER_PAGE, key: 'notifications' }) + '</div>' +
      '</section>';

    const h = health();
    const healthCard = '<section class="card">' +
      '<div class="card-head"><div><h3>Delivery health</h3><small>Share of messages by status and type</small></div>' +
      '<div class="spacer">' + ui.badge('Current log', 'plain') + '</div></div>' +
      '<div class="card-body">' +
      ui.barChart({
        labels: h.labels,
        series: [
          { name: 'Sent', values: h.sent },
          { name: 'Partial', values: h.partial },
          { name: 'Failed', values: h.failed }
        ],
        height: 190
      }) +
      '<div style="margin-top:10px">' + ui.legend([
        { label: 'Sent', color: '#FE353D' },
        { label: 'Partial', color: '#FFB3B6' },
        { label: 'Failed', color: '#FFD9DB' }
      ]) + '</div>' +
      '<div class="stat-strip" style="margin-top:14px">' +
      '<div><small>Sent</small><b>' + D.notifications.filter(function (n) { return n.status === 'Sent'; }).length + '</b></div>' +
      '<div><small>Partial</small><b>' + D.notifications.filter(function (n) { return n.status === 'Partial'; }).length + '</b></div>' +
      '<div><small>Failed</small><b>' + D.notifications.filter(function (n) { return n.status === 'Failed'; }).length + '</b></div>' +
      '</div>' +
      '</div>' +
      '<div class="card-foot"><span class="note">Bars show each type\'s share by status; totals are message counts. Failed sends stay listed until resent.</span></div>' +
      '</section>';

    const rulesCard = '<div class="card pad" style="align-self:start">' +
      ui.callout('SMS and in-app delivery receipts are recorded per send. USSD messages appear inside the member\'s next session, so reach is reported on session start rather than handset delivery.', { tone: 'info', icon: 'info', title: 'Delivery rules' }) +
      '<div class="row" style="margin-top:12px"><span class="note">Preferences drive the default channel mix.</span><span class="spacer"></span>' +
      ui.btn('Channel preferences', { variant: 'ghost', size: 'sm', icon: 'bell', data: { act: 'notifications.openPrefs' } }) + '</div>' +
      '</div>';

    return kpis +
      '<div style="margin-top:18px">' + tableCard + '</div>' +
      '<div class="grid side-even" style="margin-top:18px">' + healthCard + rulesCard + '</div>';
  }

  /* ---------- Templates -------------------------------------------------- */
  function templateCard(t) {
    const sms = t.channels.indexOf('SMS') >= 0;
    const parts = Math.max(1, Math.ceil(t.copy.length / 160));
    return '<section class="card">' +
      '<div class="card-head"><div><h3>' + ui.esc(t.name) + '</h3><small>' + ui.esc(t.event) + ' event · ' + ui.esc(t.version) + '</small></div>' +
      '<div class="spacer">' + ui.btn('Edit', { variant: 'ghost', size: 'sm', icon: 'edit', data: { act: 'notifications.template.edit', id: t.id } }) + '</div></div>' +
      '<div class="card-body">' +
      '<div class="tag-list" style="margin-bottom:10px">' + t.channels.map(chBadge).join(' ') + '</div>' +
      '<div style="background:var(--Field);border:1px solid var(--Field-Border);border-radius:12px;padding:11px 13px;font-size:12.5px;line-height:1.55;min-height:76px">' + ui.esc(truncate(t.copy, 148)) + '</div>' +
      '<div class="row" style="margin-top:10px;flex-wrap:wrap"><span class="note">Last edited ' + fmt.date(t.lastEdited) + '</span>' +
      '<span class="spacer"></span><span class="note">' + t.copy.length + ' characters' + (sms ? ' · ' + parts + ' SMS part' + (parts === 1 ? '' : 's') : '') + '</span></div>' +
      '</div>' +
      '</section>';
  }

  function renderTemplates() {
    return '<div class="card pad" style="margin-bottom:14px">' +
      ui.callout('Approved copy for every event. Editing a template updates this prototype only and writes an audit entry; production releases are versioned by the notification service.', { tone: 'info', icon: 'info', title: 'Template library' }) +
      '</div>' +
      '<div class="grid c3">' + TEMPLATES.map(templateCard).join('') + '</div>' +
      '<div class="note" style="margin-top:14px">Placeholders in braces are replaced at send time: {ref}, {status}, {nextStep}, {amount}, {policy}, {dueDate}, {claimRef}, {reward}, {expiry}, {date} and {renewalDate}.</div>';
  }

  /* ---------- Preferences ------------------------------------------------ */
  function renderPreferences() {
    const channels = ['sms', 'app', 'ussd'];
    const onCount = PREF_EVENTS.reduce(function (s, e) {
      return s + channels.filter(function (ch) { return PREFS[e.id][ch]; }).length;
    }, 0);
    const total = PREF_EVENTS.length * channels.length;

    const rows = PREF_EVENTS.map(function (e) {
      return '<tr><td><b>' + ui.esc(e.label) + '</b><div class="note" style="margin-top:2px">' + ui.esc(e.desc) + '</div></td>' +
        channels.map(function (ch) {
          return '<td style="text-align:center">' +
            '<input type="checkbox" data-pref="' + e.id + ':' + ch + '" ' + (PREFS[e.id][ch] ? 'checked' : '') +
            ' aria-label="' + ui.esc(ch.toUpperCase() + ' for ' + e.label) + '"' +
            ' style="width:18px;height:18px;accent-color:var(--Primary);cursor:pointer">' +
            '</td>';
        }).join('') + '</tr>';
    }).join('');

    const table = '<div class="table-wrap"><table class="tbl"><thead><tr>' +
      '<th>Event</th><th style="text-align:center">SMS</th><th style="text-align:center">App</th><th style="text-align:center">USSD</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';

    const card = '<section class="card">' +
      '<div class="card-head"><div><h3>Event preferences</h3><small>Default channel set for each notification event</small></div>' +
      '<div class="spacer">' + ui.badge(onCount + ' of ' + total + ' channels on', 'plain') + ' ' +
      ui.btn('Reset', { variant: 'ghost', size: 'sm', icon: 'refresh', data: { act: 'notifications.prefs.reset' } }) + '</div></div>' +
      table +
      '<div class="card-foot" style="display:block">' + ui.callout('Preferences are member-level in production: each member chooses channels, with the association default used until they change it. This grid edits the workspace defaults for the prototype only; every change is audited.', { tone: 'warn', icon: 'users', title: 'Member-level in production' }) + '</div>' +
      '</section>';

    return card +
      '<div class="grid side-even" style="margin-top:18px">' +
      '<div class="card pad">' + ui.callout('SMS remains the fallback for members without an app session. USSD messages are shown inside the next USSD session and are not stored on the handset.', { tone: 'info', icon: 'phone', title: 'Channel fallback' }) + '</div>' +
      '<div class="card pad">' + ui.callout('Consent receipts and payment confirmations repeat the policy reference and the disclosure version (IP-CONSENT-v3) so the member has a durable record.', { tone: 'success', icon: 'lock', title: 'Transactional records' }) + '</div>' +
      '</div>';
  }

  /* ---------- View ------------------------------------------------------- */
  function render() {
    const tab = P.tab('notifications.tab', 'sent');
    const body = tab === 'templates' ? renderTemplates() : tab === 'preferences' ? renderPreferences() : renderSent();

    const head = '<div class="page-head">' +
      '<div><h1>Notifications</h1><p>Event-based SMS, App and USSD messaging for ' + ui.esc(D.insurer.name) + '. Delivery status, approved template copy and channel defaults for enrollment, payments, cover changes, claims and rewards.</p></div>' +
      '<div class="page-actions">' +
      ui.btn('Export CSV', { variant: 'ghost', icon: 'download', data: { act: 'export.csv', entity: 'notifications' } }) +
      ui.btn('Compose', { icon: 'plus', data: { act: 'notifications.compose' } }) +
      '</div>' +
      '</div>';

    const tabs = ui.tabs([
      { key: 'sent', label: 'Sent', count: D.notifications.length },
      { key: 'templates', label: 'Templates', count: TEMPLATES.length },
      { key: 'preferences', label: 'Preferences', count: PREF_EVENTS.length }
    ], tab, 'notifications.tab');

    return head + tabs + '<div style="margin-top:18px">' + body + '</div>';
  }

  function mount(root) {
    /* Keep the filter search usable across re-renders (the router rebuilds the view). */
    const search = root.querySelector('[data-filter="notifications:q"]');
    if (search) {
      search.addEventListener('input', function () { searchFocus = true; });
      if (searchFocus) {
        searchFocus = false;
        search.focus();
        const v = search.value;
        try { search.setSelectionRange(v.length, v.length); } catch (err) { /* non-fatal */ }
      }
    } else {
      searchFocus = false;
    }

    /* Preference toggles are real inputs; state lives in the module object. */
    root.querySelectorAll('[data-pref]').forEach(function (el) {
      el.addEventListener('change', function () {
        const parts = String(el.getAttribute('data-pref') || '').split(':');
        const id = parts[0], ch = parts[1];
        if (!PREFS[id] || !ch) return;
        const on = !!el.checked;
        PREFS[id][ch] = on;
        const ev = PREF_EVENTS.filter(function (x) { return x.id === id; })[0];
        P.store.log('Updated notification preference', 'preference', id + ':' + ch, on ? 'Off' : 'On', on ? 'On' : 'Off');
        P.toast((ev ? ev.label : id) + ' · ' + ch.toUpperCase() + (on ? ' enabled' : 'disabled'));
        P.render();
      });
    });
  }
  let searchFocus = false;

  P.views.notifications = { title: 'Notifications', render: render, mount: mount };

  /* ---------- Actions ---------------------------------------------------- */
  P.action('notifications.open', function (d) {
    const n = D.notifications.filter(function (x) { return x.id === d.id; })[0];
    if (!n) return;
    const aud = audienceCount(n.audience);
    const rate = aud ? Math.min(100, Math.round(((Number(n.reach) || 0) / aud) * 100)) : 0;
    const missed = Math.max(0, aud - (Number(n.reach) || 0));

    const body = '<div class="tag-list">' + ui.statusBadge(n.status) + ' ' + ui.badge(n.type, TYPE_TONE[n.type] || 'neutral') + ' ' + channelParts(n.channel).map(chBadge).join(' ') + '</div>' +
      '<div style="background:var(--Field);border:1px solid var(--Field-Border);border-radius:12px;padding:14px 16px">' +
      '<div class="note" style="margin-bottom:4px">Message body</div>' +
      '<div style="font-size:13px;line-height:1.6">' + ui.esc(n.body) + '</div>' +
      '</div>' +
      ui.kv([
        ['Audience', ui.esc(n.audience)],
        ['Sent', fmt.dateTime(n.sent)],
        ['Reach', fmt.num(n.reach) + ' of ' + fmt.num(aud) + ' recipients'],
        ['Delivery rate', rate + '%'],
        ['Channel', ui.esc(n.channel)],
        ['Reference', ui.esc(n.id)]
      ], 'tight') +
      '<div><div class="row" style="margin-bottom:6px"><b style="font-size:12.5px">Delivery</b><span class="spacer small muted">' + rate + '%</span></div>' +
      ui.progress(rate) +
      '<div class="note" style="margin-top:6px">' + (missed ? fmt.num(missed) + ' recipients did not receive this message.' : 'All targeted recipients were reached.') + '</div></div>' +
      (n.note ? ui.callout(ui.esc(n.note), { tone: 'warn', icon: 'alert', title: 'Delivery note' }) : '') +
      '<div class="note">Every send writes an audit entry with actor and timestamp. Delivery figures in this prototype come from the seed dataset.</div>';

    const footer = ui.btn('Close', { variant: 'ghost', attrs: 'data-act="notifications.closeDrawer"' }) +
      '<span class="spacer"></span>' +
      ui.btn('Templates', { variant: 'ghost', icon: 'clipboard', data: { act: 'notifications.openTemplates' } }) +
      (n.status === 'Failed' ? ' ' + ui.btn('Resend', { icon: 'refresh', data: { act: 'notifications.resend', id: n.id } }) : '');

    P.drawer({ title: ui.esc(n.title), sub: ui.esc(n.id + ' · ' + n.type + ' · ' + n.channel), body: body, footer: footer });
  });

  P.action('notifications.closeDrawer', function () { P.closeDrawer(); });

  P.action('notifications.resend', function (d) {
    const n = D.notifications.filter(function (x) { return x.id === d.id; })[0];
    if (!n) return;
    const aud = audienceCount(n.audience) || Number(n.reach) || 0;
    const rec = {
      id: nextNotifId(),
      type: n.type,
      audience: n.audience,
      title: n.title,
      body: n.body,
      channel: n.channel,
      sent: nowStamp(),
      status: 'Sent',
      reach: aud,
      note: 'Resent from ' + n.id + ' by ' + P.state.user.name + '.'
    };
    P.closeDrawer();
    P.store.add('notifications', rec, { action: 'Resent notification', note: 'Resent to ' + fmt.num(aud) + ' recipients' });
  });

  P.action('notifications.compose', function () {
    const body = '<div class="form-grid">' +
      ui.field({ label: 'Event type', id: 'compose-type', value: 'Payment', options: TYPES }) +
      ui.field({ label: 'Audience', id: 'compose-audience', value: AUDIENCES[0], options: AUDIENCES }) +
      ui.field({ label: 'Channel', id: 'compose-channel', value: 'SMS + App', options: ['SMS + App', 'SMS', 'App'] }) +
      ui.field({ label: 'Title', id: 'compose-title', value: '', placeholder: 'Premium due reminder' }) +
      '<div class="full">' + ui.field({ label: 'Message', id: 'compose-body', type: 'textarea', value: '', placeholder: 'Your income protection contribution is due on 15 Dec 2026.' }) + '</div>' +
      '</div>' +
      '<div class="note" style="margin-top:10px">Sends are logged to the audit trail and appear at the top of the sent list. Delivery is simulated.</div>';
    const footer = ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
      ui.btn('Send notification', { icon: 'bell', data: { act: 'notifications.compose.send' } });
    P.modal({ title: 'Compose notification', sub: 'Send an event message to a member audience.', body: body, footer: footer });
  });

  P.action('notifications.compose.send', function () {
    const type = (document.getElementById('compose-type') || {}).value || '';
    const audience = (document.getElementById('compose-audience') || {}).value || '';
    const channel = (document.getElementById('compose-channel') || {}).value || '';
    const title = String((document.getElementById('compose-title') || {}).value || '').trim();
    const text = String((document.getElementById('compose-body') || {}).value || '').trim();
    if (!title) { P.toast('A message title is required', 'err'); return; }
    if (!text) { P.toast('A message body is required', 'err'); return; }
    const rec = {
      id: nextNotifId(),
      type: type,
      audience: audience,
      title: title,
      body: text,
      channel: channel,
      sent: nowStamp(),
      status: 'Sent',
      reach: audienceCount(audience),
      note: 'Composed in the portal by ' + P.state.user.name + '.'
    };
    P.closeModal();
    P.store.add('notifications', rec, { action: 'Sent notification', note: 'Sent to ' + audience });
  });

  P.action('notifications.template.edit', function (d) {
    const t = TEMPLATES.filter(function (x) { return x.id === d.id; })[0];
    if (!t) return;
    const body = '<div class="form-grid">' +
      ui.field({ label: 'Template name', id: 'tpl-name', value: t.name }) +
      '<div class="field"><label>Channels</label><div class="tag-list" style="gap:16px;padding:9px 0">' +
      ['SMS', 'App', 'USSD'].map(function (ch) {
        return '<label class="check"><input type="checkbox" id="tpl-ch-' + ch.toLowerCase() + '" ' + (t.channels.indexOf(ch) >= 0 ? 'checked' : '') + '> ' + ch + '</label>';
      }).join('') +
      '</div><small>At least one channel must stay enabled.</small></div>' +
      '<div class="full">' + ui.field({
        label: 'Message copy', id: 'tpl-copy', type: 'textarea', value: t.copy,
        hint: '160 characters per SMS part. Placeholders in braces are replaced at send time.'
      }) + '</div>' +
      '</div>' +
      '<div class="note" style="margin-top:10px">Edits apply to the prototype template record and are versioned on save.</div>';
    const footer = ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
      ui.btn('Save template', { icon: 'check', data: { act: 'notifications.template.save', id: t.id } });
    P.modal({ title: 'Edit template', sub: ui.esc(t.name + ' · ' + t.event + ' event'), body: body, footer: footer });
  });

  P.action('notifications.template.save', function (d) {
    const t = TEMPLATES.filter(function (x) { return x.id === d.id; })[0];
    if (!t) return;
    const name = String((document.getElementById('tpl-name') || {}).value || '').trim();
    const copy = String((document.getElementById('tpl-copy') || {}).value || '').trim();
    const channels = ['SMS', 'App', 'USSD'].filter(function (ch) {
      const el = document.getElementById('tpl-ch-' + ch.toLowerCase());
      return el && el.checked;
    });
    if (!name) { P.toast('A template name is required', 'err'); return; }
    if (!copy) { P.toast('Message copy cannot be empty', 'err'); return; }
    if (!channels.length) { P.toast('Select at least one channel', 'err'); return; }

    const before = truncate(t.copy, 90);
    const oldVersion = parseInt(String(t.version).replace(/[^0-9]/g, ''), 10) || 0;
    t.name = name;
    t.copy = copy;
    t.channels = channels;
    t.lastEdited = D.TODAY;
    t.version = 'v' + (oldVersion + 1);

    P.closeModal();
    P.store.log('Updated notification template', 'template', t.id, before, truncate(t.copy, 90));
    P.toast('Template saved · ' + t.version);
    P.render();
  });

  P.action('notifications.prefs.reset', function () {
    PREFS = prefDefaults();
    P.store.log('Reset notification preferences', 'preference', 'all', 'Custom channel mix', 'Workspace defaults');
    P.toast('Notification preferences reset');
    P.render();
  });

  P.action('notifications.filters.clear', function () {
    P.setFilter('notifications', { q: '', type: '', channel: '', status: '', page: 1 });
  });

  P.action('notifications.openTemplates', function () {
    P.closeDrawer();
    P.setTab('notifications.tab', 'templates');
  });

  P.action('notifications.openPrefs', function () {
    P.setTab('notifications.tab', 'preferences');
  });
})();
