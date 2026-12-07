/* Rewards — categories, rules, fulfilment issues and reward detail (FR-14, FR-15) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;
  const esc = ui.esc;

  const TAB_KEY = 'rewards.tab';
  const FILTER_KEY = 'rewards';
  const PER_PAGE = 10;
  const TODAY_LABEL = fmt.date(D.TODAY);
  const CATEGORIES = [
    'Welcome benefit',
    'Consistency milestone',
    'Renewal recognition',
    'Referral reward',
    'Occupation-based offer',
    'Financial-goal reward'
  ];
  const REWARD_STATUSES = ['Issued', 'Fulfilled', 'Pending', 'Expired', 'Reversed'];
  const REVERSE_REASONS = [
    'Member cancelled the policy',
    'Duplicate award',
    'Member not eligible at issue',
    'Bundle could not be delivered',
    'Issued in error',
    'Other'
  ];

  function findReward(id) {
    return D.rewards.find(function (r) { return r.id === id; }) || null;
  }
  function findRule(id) {
    return D.rewardRules.find(function (r) { return r.id === id; }) || null;
  }
  function daysUntil(iso) {
    if (!iso) return 9999;
    const d = new Date(String(iso) + 'T00:00:00');
    const today = new Date(D.TODAY + 'T00:00:00');
    if (isNaN(d)) return 9999;
    return Math.round((d - today) / 86400000);
  }
  function isTerminal(r) {
    return ['Fulfilled', 'Expired', 'Reversed'].indexOf(r.status) >= 0;
  }
  function nextBundleRef(channel) {
    const prefix = channel === 'Telecom bundle' ? 'ETC-' : 'RWD-';
    const used = {};
    D.rewards.forEach(function (r) { if (r.ref && r.ref !== '—') used[r.ref] = true; });
    let n = 455990;
    while (used[prefix + n]) n++;
    return prefix + n;
  }
  function nextRuleId() {
    let n = D.rewardRules.length + 1;
    while (D.rewardRules.some(function (r) { return r.id === 'RW-R' + n; })) n++;
    return 'RW-R' + n;
  }

  function expiryCell(r) {
    const days = daysUntil(r.expires);
    const date = esc(fmt.date(r.expires));
    if (isTerminal(r)) return '<span class="small muted">' + date + '</span>';
    if (days < 0) return ui.badge('Expired', 'danger');
    if (days === 0) {
      return '<b style="color:var(--Danger);font-size:12px">expires today</b><small class="muted" style="display:block">' + date + '</small>';
    }
    if (days <= 7) {
      return '<b style="color:var(--Danger);font-size:12px">expires in ' + days + ' day' + (days === 1 ? '' : 's') + '</b><small class="muted" style="display:block">' + date + '</small>';
    }
    if (days <= 30) {
      return '<b style="color:#92400E;font-size:12px">expires in ' + days + ' days</b><small class="muted" style="display:block">' + date + '</small>';
    }
    return '<span style="font-size:12.5px">' + date + '</span><small class="muted" style="display:block">in ' + days + ' days</small>';
  }

  function ruleToggle(rule) {
    return '<button type="button" class="chip' + (rule.active ? ' on' : '') + '" data-act="rewards.rule.toggle" data-id="' + esc(rule.id) + '" aria-pressed="' + (rule.active ? 'true' : 'false') + '" title="' + (rule.active ? 'Pause rule' : 'Activate rule') + '">' +
      '<span style="width:6px;height:6px;border-radius:50%;background:' + (rule.active ? 'var(--Primary)' : '#C9C9D2') + '"></span>' +
      (rule.active ? 'Active' : 'Paused') + '</button>';
  }

  /* --------------------------------------------------------------- issued */
  function issuedTab(f) {
    const q = String(f.q || '').trim().toLowerCase();
    const filtered = D.rewards.filter(function (r) {
      if (f.category && r.category !== f.category) return false;
      if (f.status && r.status !== f.status) return false;
      if (!q) return true;
      return (r.id + ' ' + r.title + ' ' + r.memberName + ' ' + r.category + ' ' + String(r.ref)).toLowerCase().indexOf(q) >= 0;
    });

    const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const page = Math.max(1, Math.min(Number(f.page) || 1, pages));
    const slice = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

    let rows = '';
    slice.forEach(function (r) {
      rows += '<tr class="clickable" data-act="rewards.open" data-id="' + esc(r.id) + '">' +
        '<td>' + ui.cellMain(esc(r.title), esc(r.id + ' · ' + r.ruleId)) + '</td>' +
        '<td>' + ui.cellMain(esc(r.memberName), esc(r.memberId), { avatar: r.memberName }) + '</td>' +
        '<td>' + ui.badge(r.category, 'neutral') + '</td>' +
        '<td class="nowrap"><span class="small">' + esc(fmt.date(r.issued)) + '</span></td>' +
        '<td>' + expiryCell(r) + '</td>' +
        '<td>' + ui.statusBadge(r.status) + '</td>' +
        '<td>' + ui.badge(r.channel, r.channel === 'Telecom bundle' ? 'info' : 'neutral') + '</td>' +
        '<td><span class="mono small">' + (r.ref && r.ref !== '—' ? esc(r.ref) : '<span class="muted">—</span>') + '</span></td>' +
        '</tr>';
    });
    if (!slice.length) {
      rows = '<tr><td colspan="8">' + ui.empty('No rewards match these filters', 'Clear the search or choose another category to see the register.') + '</td></tr>';
    }

    return ui.card({
      title: 'Reward register',
      sub: 'Issued awards across the six PRD categories. Near-expiry awards are flagged.',
      actions: ui.badge(filtered.length + ' awards', 'plain'),
      tight: true,
      body: '<div style="padding:12px 14px 4px">' +
        ui.filters({
          key: FILTER_KEY,
          search: { value: f.q, placeholder: 'Search reward or member…' },
          selects: [
            { key: 'category', value: f.category, options: [{ value: '', label: 'All categories' }].concat(CATEGORIES) },
            { key: 'status', value: f.status, options: [{ value: '', label: 'All statuses' }].concat(REWARD_STATUSES) }
          ]
        }) +
        '</div>' +
        '<div class="table-wrap"><table class="tbl">' +
          '<thead><tr><th>Reward</th><th>Member</th><th>Category</th><th>Issued</th><th>Expires</th><th>Status</th><th>Channel</th><th>Reference</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table></div>' +
        '<div style="padding:0 14px 6px">' + ui.pager({ total: filtered.length, page: page, per: PER_PAGE, key: FILTER_KEY }) + '</div>',
      foot: ui.callout('Telecom bundle awarding is an approved capability. Bundle awards are sent through the approved bundle API; failures stay Pending and are retried rather than silently reissued.', { tone: 'info', icon: 'mobile', title: 'Bundle fulfilment' })
    });
  }

  /* ---------------------------------------------------------------- rules */
  function rulesTab() {
    const active = D.rewardRules.filter(function (r) { return r.active; }).length;
    const telecom = D.rewardRules.filter(function (r) { return r.fulfilment === 'Telecom bundle API'; }).length;
    const vouchers = D.rewardRules.filter(function (r) { return r.fulfilment !== 'Telecom bundle API'; }).length;
    const issued = D.rewardRules.reduce(function (s, r) { return s + (Number(r.issued) || 0); }, 0);

    let rows = D.rewardRules.map(function (rule) {
      return '<tr>' +
        '<td>' + ui.cellMain(esc(rule.category), esc(rule.id)) + '</td>' +
        '<td><span class="small">' + esc(rule.trigger) + '</span></td>' +
        '<td><span class="small">' + esc(rule.eligibility) + '</span></td>' +
        '<td><span class="small">' + esc(rule.inventory) + '</span></td>' +
        '<td>' + ui.badge(rule.fulfilment, rule.fulfilment === 'Telecom bundle API' ? 'info' : 'neutral') + '</td>' +
        '<td class="nowrap"><span class="small">' + (rule.expiryDays ? rule.expiryDays + ' days' : 'No expiry') + '</span></td>' +
        '<td class="right">' + fmt.num(rule.issued) + '</td>' +
        '<td>' + ruleToggle(rule) + '</td>' +
        '</tr>';
    }).join('');

    return ui.card({
      title: 'Reward rules',
      sub: 'Six approved categories. Rule changes apply to future awards; in-flight rewards keep their original expiry.',
      actions: ui.badge(active + ' active', 'success'),
      tight: true,
      body: '<div style="padding:14px 14px 8px"><div class="stat-strip">' +
          '<div><small>Active rules</small><b>' + active + ' of ' + D.rewardRules.length + '</b></div>' +
          '<div><small>Telecom bundle rules</small><b>' + telecom + '</b></div>' +
          '<div><small>Voucher &amp; promo rules</small><b>' + vouchers + '</b></div>' +
          '<div><small>Awards issued</small><b>' + fmt.num(issued) + '</b></div>' +
        '</div></div>' +
        '<div class="table-wrap"><table class="tbl">' +
          '<thead><tr><th>Category</th><th>Trigger</th><th>Eligibility</th><th>Inventory</th><th>Fulfilment</th><th>Expiry</th><th class="right">Issued</th><th>Active</th></tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table></div>',
      foot: ui.callout('Rule changes are audited and only affect new awards. Pausing a rule stops new issues; it does not expire rewards already in the member wallet. Telecom rules require the approved bundle capability to activate.', { tone: 'info', icon: 'info', title: 'Rule governance' })
    });
  }

  /* ---------------------------------------------------------- issues tab */
  function issueCard(r) {
    const rule = findRule(r.ruleId);
    const days = daysUntil(r.expires);
    const expiry = days < 0 ? 'Expired' : days === 0 ? 'Expires today' : 'Expires in ' + days + ' days';
    const gatewayIssue = /timeout|gateway|api/i.test(r.note || '');
    const failCopy = gatewayIssue
      ? 'The bundle gateway did not return a reference. Retry the award through the approved bundle API, or reverse it with a reason.'
      : 'Delivery is waiting on an eligibility or activation confirmation. Retry once the condition is met, or reverse the award with a reason.';
    return ui.card({
      title: esc(r.title),
      sub: esc(r.memberName) + ' · ' + esc(r.category),
      actions: ui.statusBadge(r.status),
      body: '' +
        ui.kv([
          ['Reward', '<span class="mono">' + esc(r.id) + '</span>'],
          ['Value', esc(r.value)],
          ['Channel', ui.badge(r.channel, r.channel === 'Telecom bundle' ? 'info' : 'neutral')],
          ['Rule', esc(rule ? rule.id + ' · ' + rule.category : r.ruleId)],
          ['Issued', esc(fmt.date(r.issued))],
          ['Validity', esc(fmt.date(r.expires)) + ' · ' + esc(expiry)]
        ]) +
        (r.note ? '<p class="note" style="margin-top:12px">' + esc(r.note) + '</p>' : '') +
        '<div style="margin-top:12px">' + ui.callout(failCopy, { tone: 'warn', icon: 'alert', title: gatewayIssue ? 'Bundle gateway issue' : 'Fulfilment pending' }) + '</div>',
      foot: '<div class="btn-row">' +
        ui.btn('Retry fulfilment', { variant: 'soft', size: 'sm', icon: 'refresh', data: { act: 'rewards.retry', id: r.id } }) +
        ui.btn('Reverse', { variant: 'danger', size: 'sm', icon: 'swap', data: { act: 'rewards.reverse', id: r.id } }) +
        '<span class="spacer"></span><span class="note">Retries return a bundle reference</span>' +
        '</div>'
    });
  }

  function issuesTab() {
    const pending = D.rewards.filter(function (r) { return r.status === 'Pending'; });
    const recent = D.rewards.filter(function (r) { return r.status === 'Reversed' || r.status === 'Expired'; })
      .slice()
      .sort(function (a, b) { return String(b.issued).localeCompare(String(a.issued)); });

    const cards = pending.length
      ? '<div class="grid c2">' + pending.map(issueCard).join('') + '</div>'
      : ui.card({ body: ui.empty('No fulfilment issues', 'Every reward has a delivery outcome. Failed bundle awards appear here for retry or reversal.') });

    let recentRows = recent.map(function (r) {
      return '<tr class="clickable" data-act="rewards.open" data-id="' + esc(r.id) + '">' +
        '<td>' + ui.cellMain(esc(r.title), esc(r.id)) + '</td>' +
        '<td>' + ui.cellMain(esc(r.memberName), esc(r.category), { avatar: r.memberName }) + '</td>' +
        '<td>' + ui.statusBadge(r.status) + '</td>' +
        '<td><span class="small muted">' + esc(r.note || (r.status === 'Expired' ? 'Validity lapsed before fulfilment.' : 'Award withdrawn.')) + '</span></td>' +
        '<td class="nowrap"><span class="small">' + esc(fmt.date(r.issued)) + '</span></td>' +
        '</tr>';
    }).join('');
    if (!recent.length) {
      recentRows = '<tr><td colspan="5">' + ui.empty('No closed issues', 'Reversed and expired rewards will be listed here.') + '</td></tr>';
    }

    return '' +
      ui.callout('Bundle awarding is an approved telecom capability. The bundle API returns a delivery status for every award; failures stay Pending, are retried automatically, and can be retried manually here or reversed with a reason. No reward is marked fulfilled without a confirmed bundle reference.', { tone: 'info', icon: 'mobile', title: 'Telecom bundle fulfilment' }) +
      '<div style="margin-top:14px">' + cards + '</div>' +
      '<div style="margin-top:18px">' + ui.card({
        title: 'Recently closed issues',
        sub: 'Reversed and expired rewards, with the reason recorded on the award',
        actions: ui.badge(recent.length + ' records', 'plain'),
        tight: true,
        body: '<div class="table-wrap"><table class="tbl">' +
          '<thead><tr><th>Reward</th><th>Member</th><th>Status</th><th>Reason / note</th><th>Issued</th></tr></thead>' +
          '<tbody>' + recentRows + '</tbody>' +
        '</table></div>'
      }) + '</div>';
  }

  /* --------------------------------------------------------------- detail */
  function openReward(id) {
    const r = findReward(id);
    if (!r) { P.toast('Reward not found', 'err'); return; }
    const rule = findRule(r.ruleId);
    const days = daysUntil(r.expires);
    const telecom = r.channel === 'Telecom bundle';
    const validity = days < 0
      ? 'Expired ' + fmt.date(r.expires)
      : fmt.date(r.expires) + (days === 0 ? ' · today' : days <= 30 ? ' · in ' + days + ' days' : '');

    const steps = [{ label: 'Issued', date: fmt.date(r.issued), done: true }];
    if (r.status === 'Fulfilled') {
      steps.push({ label: 'Fulfilled', date: 'Delivered to the member', done: true, tone: 'green' });
    } else if (r.status === 'Reversed') {
      steps.push({ label: 'Reversed', date: r.note || 'Award withdrawn', done: true });
    } else if (r.status === 'Expired') {
      steps.push({ label: 'Expired', date: 'Validity lapsed ' + fmt.date(r.expires), done: true });
    } else if (r.status === 'Pending') {
      steps.push({ label: 'Fulfilment pending', date: 'Awaiting the bundle gateway', done: false });
    } else {
      steps.push({ label: 'Fulfilled', date: 'Awaiting delivery', done: false });
    }
    steps.push({
      label: 'Validity',
      date: fmt.date(r.expires),
      done: days < 0,
      badge: days < 0 && r.status !== 'Fulfilled' ? ui.badge('Expired', 'danger') : ''
    });

    const terms = 'Awarded under the ' + (rule ? rule.category : r.category) + ' rule (' + (rule ? rule.id : r.ruleId) + '). Valid until ' + fmt.date(r.expires) + '. ' +
      (telecom ? 'Credited to the member M-PESA number; allow up to 15 minutes for delivery. ' : '') +
      'Non-transferable and has no cash value. Reversal applies if cover is cancelled or the award was made in error.';

    const body = '' +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' + ui.badge(r.category, 'brand') + ui.statusBadge(r.status) + ui.badge(r.channel, 'neutral') + '</div>' +
      ui.kv([
        ['Reward ID', '<span class="mono">' + esc(r.id) + '</span>'],
        ['Member', esc(r.memberName) + ' · ' + esc(r.memberId)],
        ['Value', esc(r.value)],
        ['Validity', esc(validity)],
        ['Issued', esc(fmt.date(r.issued))],
        ['Channel', esc(r.channel)],
        ['Reference', r.ref && r.ref !== '—' ? '<span class="mono">' + esc(r.ref) + '</span>' : ui.badge('Pending', 'warn')],
        ['Rule', rule ? esc(rule.id + ' · ' + rule.category) : esc(r.ruleId)]
      ]) +
      '<div><div style="font-size:11px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:var(--On-Surface-Low);margin-bottom:8px">Terms and validity</div>' +
        '<p class="note">' + esc(terms) + '</p></div>' +
      '<div><div style="font-size:11px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:var(--On-Surface-Low);margin-bottom:8px">Status</div>' +
        ui.timeline(steps) + '</div>' +
      (telecom ? ui.callout('Bundle awarded through the approved telecom bundle API to the member M-PESA number. Delivery status is returned by the gateway; failures stay Pending and are retried.' +
        '<div style="margin-top:6px">' + (r.ref && r.ref !== '—' ? 'Reference <b>' + esc(r.ref) + '</b>' : 'Reference not yet issued — the award stays Pending.') + '</div>', { tone: 'info', icon: 'mobile', title: 'Telecom bundle' }) : '');

    let footer = ui.btn('Member profile', { variant: 'ghost', icon: 'users', data: { act: 'rewards.member', id: r.memberId } });
    if (r.status === 'Pending') {
      footer += ui.btn('Retry fulfilment', { variant: 'soft', icon: 'refresh', data: { act: 'rewards.retry', id: r.id } }) +
        ui.btn('Reverse', { variant: 'danger', icon: 'swap', data: { act: 'rewards.reverse', id: r.id } });
    } else if (r.status === 'Issued') {
      footer += ui.btn('Reverse', { variant: 'danger', icon: 'swap', data: { act: 'rewards.reverse', id: r.id } });
    }

    P.drawer({
      title: esc(r.title),
      sub: esc(r.id) + ' · ' + esc(r.memberName),
      wide: false,
      body: body,
      footer: footer
    });
  }

  /* --------------------------------------------------------------- render */
  function render() {
    const tab = P.tab(TAB_KEY, 'issued');
    const f = P.filters(FILTER_KEY, { q: '', category: '', status: '', page: 1 });

    const total = D.rewards.length;
    const fulfilled = D.rewards.filter(function (r) { return r.status === 'Fulfilled'; }).length;
    const pending = D.rewards.filter(function (r) { return r.status === 'Pending'; }).length;
    const reversed = D.rewards.filter(function (r) { return r.status === 'Reversed'; }).length;
    const telecom = D.rewards.filter(function (r) { return r.channel === 'Telecom bundle'; });
    const deliveredBundles = telecom.filter(function (r) { return r.status === 'Fulfilled'; }).length;
    const reversalRate = total ? Math.round((reversed / total) * 1000) / 10 : 0;
    const bundleRate = telecom.length ? Math.round((deliveredBundles / telecom.length) * 1000) / 10 : 0;

    const tabs = [
      { key: 'issued', label: 'Issued rewards', count: total },
      { key: 'rules', label: 'Rules', count: D.rewardRules.length },
      { key: 'issues', label: 'Fulfilment issues', count: pending }
    ];

    let content;
    if (tab === 'rules') content = rulesTab();
    else if (tab === 'issues') content = issuesTab();
    else content = issuedTab(f);

    return '' +
      '<div class="page-head">' +
        '<div><h1>Rewards &amp; fulfilment</h1><p>Six approved reward categories, configurable rules and telecom bundle fulfilment. ' + total + ' awards issued across ' + D.rewardRules.length + ' rules, with expiry and reversal handling.</p></div>' +
        '<div class="page-actions">' +
          ui.btn('Export rewards', { variant: 'ghost', icon: 'download', data: { act: 'export.csv', entity: 'rewards' } }) +
          ui.btn('New rule', { icon: 'plus', data: { act: 'rewards.rule.new' } }) +
        '</div>' +
      '</div>' +

      '<div class="grid c5">' +
        ui.kpi({ label: 'Rewards issued', value: String(total), icon: 'gift', tint: 'red', foot: '6 approved categories' }) +
        ui.kpi({ label: 'Fulfilled', value: String(fulfilled), icon: 'checkCircle', tint: 'green', foot: Math.round((fulfilled / (total || 1)) * 100) + '% of all awards' }) +
        ui.kpi({ label: 'Pending fulfilment', value: String(pending), icon: 'clock', tint: 'amber', foot: 'Telecom gateway retry queue' }) +
        ui.kpi({ label: 'Reversal rate', value: String(reversalRate), unit: '%', icon: 'swap', tint: 'violet', foot: reversed + ' reversed of ' + total + ' awards' }) +
        ui.kpi({ label: 'Bundle success', value: String(bundleRate), unit: '%', icon: 'mobile', tint: 'blue', foot: deliveredBundles + ' of ' + telecom.length + ' bundle awards delivered' }) +
      '</div>' +

      '<div style="margin-top:20px">' + ui.tabs(tabs, tab, TAB_KEY) + '</div>' +
      '<div style="margin-top:14px">' + content + '</div>';
  }

  /* -------------------------------------------------------------- actions */
  P.action('rewards.open', function (d) {
    openReward(d.id);
  });

  P.action('rewards.member', function (d) {
    P.closeDrawer();
    P.go('members', d.id);
  });

  P.action('rewards.rule.toggle', function (d) {
    const rule = findRule(d.id);
    if (!rule) return;
    const next = !rule.active;
    P.store.patch('rewardRules', rule.id, { active: next }, {
      action: next ? 'Activated reward rule' : 'Paused reward rule',
      note: rule.category + (next ? ' rule activated' : ' rule paused')
    });
  });

  P.action('rewards.rule.new', function () {
    P.modal({
      title: 'New reward rule',
      sub: 'New rules start paused until commercial and insurer approval is recorded.',
      body: '<div class="form-grid">' +
        ui.field({ label: 'Category', id: 'rr-category', options: CATEGORIES }) +
        ui.field({ label: 'Fulfilment channel', id: 'rr-fulfilment', options: ['Telecom bundle API', 'Voucher code', 'Promo code', 'Credit engine flag'] }) +
        '<div class="full">' + ui.field({ label: 'Trigger', id: 'rr-trigger', placeholder: 'e.g. 3 consecutive on-time contributions' }) + '</div>' +
        '<div class="full">' + ui.field({ label: 'Eligibility', id: 'rr-eligibility', placeholder: 'e.g. Active cover for 3 months' }) + '</div>' +
        '<div class="full">' + ui.field({ label: 'Inventory', id: 'rr-inventory', placeholder: 'e.g. Voice bundle 100 min' }) + '</div>' +
        ui.field({ label: 'Expiry (days)', id: 'rr-expiry', type: 'number', min: 0, step: '1', value: '30', hint: '0 = no expiry' }) +
        '</div>',
      footer: ui.btn('Cancel', { variant: 'ghost', data: { close: '1' } }) +
        ui.btn('Create rule', { icon: 'plus', data: { act: 'rewards.rule.create' } })
    });
  });

  P.action('rewards.rule.create', function () {
    const val = function (id) {
      const el = document.getElementById(id);
      return el && el.value ? el.value.trim() : '';
    };
    const category = val('rr-category');
    const trigger = val('rr-trigger');
    const eligibility = val('rr-eligibility');
    const inventory = val('rr-inventory');
    const fulfilment = val('rr-fulfilment');
    const expiryDays = Number(val('rr-expiry')) || 0;

    if (!trigger) { P.toast('Enter the rule trigger', 'err'); return; }
    if (!inventory) { P.toast('Enter the reward inventory', 'err'); return; }

    P.closeModal();
    P.store.add('rewardRules', {
      id: nextRuleId(),
      category: category,
      trigger: trigger,
      eligibility: eligibility || 'All active members',
      inventory: inventory,
      fulfilment: fulfilment,
      expiryDays: expiryDays,
      active: false,
      issued: 0
    }, { action: 'Created reward rule', note: 'Rule created as paused · ' + category });
  });

  P.action('rewards.retry', function (d) {
    const r = findReward(d.id);
    if (!r) return;
    if (r.status !== 'Pending') { P.toast('Only pending rewards can be retried', 'err'); return; }
    const ref = nextBundleRef(r.channel);
    P.closeDrawer();
    P.store.patch('rewards', r.id, {
      status: 'Fulfilled',
      ref: ref,
      note: 'Retry succeeded · bundle confirmed ' + TODAY_LABEL + '.'
    }, { action: 'Retried reward fulfilment', note: 'Reward delivered · ' + ref });
  });

  P.action('rewards.reverse', function (d) {
    const r = findReward(d.id);
    if (!r) return;
    if (r.status === 'Reversed') { P.toast('This reward is already reversed', 'err'); return; }

    P.closeDrawer();
    P.modal({
      title: 'Reverse reward',
      sub: esc(r.title) + ' · ' + esc(r.memberName),
      body: ui.callout('Reversing withdraws the award in the member app and closes the fulfilment. The reason is stored on the reward and in the audit trail.', { tone: 'warn', icon: 'alert', title: 'Reversal is final' }) +
        '<div style="margin-top:14px">' +
          ui.field({ label: 'Reversal reason', id: 'rw-reason', options: [{ value: '', label: 'Select a reason' }].concat(REVERSE_REASONS) }) +
        '</div>' +
        '<div style="margin-top:10px">' +
          ui.field({ label: 'Note', id: 'rw-note', type: 'textarea', placeholder: 'Optional context for the member and audit record' }) +
        '</div>',
      footer: ui.btn('Cancel', { variant: 'ghost', data: { close: '1' } }) +
        ui.btn('Confirm reversal', { variant: 'danger', icon: 'swap', data: { act: 'rewards.reverse.confirm', id: r.id } })
    });
  });

  P.action('rewards.reverse.confirm', function (d) {
    const r = findReward(d.id);
    if (!r) return;
    const reasonEl = document.getElementById('rw-reason');
    const noteEl = document.getElementById('rw-note');
    const reason = reasonEl ? reasonEl.value : '';
    const note = noteEl ? noteEl.value.trim() : '';
    if (!reason) { P.toast('Select a reversal reason', 'err'); return; }

    P.closeModal();
    P.store.patch('rewards', r.id, {
      status: 'Reversed',
      note: 'Reversed ' + TODAY_LABEL + ': ' + reason + (note ? ' — ' + note : '')
    }, { action: 'Reversed reward award', note: 'Reward reversed · ' + reason });
  });

  P.views.rewards = {
    title: 'Rewards & fulfilment',
    render: render
  };
})();
