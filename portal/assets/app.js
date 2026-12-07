/* ==========================================================================
   M-PESA Income Protection — Portal shell, navigation & router
   ========================================================================== */
(function () {
  'use strict';

  const P = window.Portal;
  const { ui, icon, fmt, go } = P;

  /* ---------- Navigation ------------------------------------------------- */
  const NAV = [
    { group: 'Overview', items: [{ key: 'dashboard', label: 'Dashboard', icon: 'dashboard' }] },
    {
      group: 'Acquisition', items: [
        { key: 'partners', label: 'Partners & associations', icon: 'partners' },
        { key: 'groups', label: 'Customer groups', icon: 'route' },
        { key: 'members', label: 'Members', icon: 'users' }
      ]
    },
    { group: 'Proposition', items: [{ key: 'products', label: 'Products & benefits', icon: 'layers' }] },
    {
      group: 'Servicing', items: [
        { key: 'enrollments', label: 'Enrollments', icon: 'clipboard', count: 'enrollments' },
        { key: 'policies', label: 'Policies & cover', icon: 'shield' },
        { key: 'payments', label: 'Payments & recon', icon: 'wallet', count: 'payments' },
        { key: 'claims', label: 'Claims', icon: 'file', count: 'claims' }
      ]
    },
    {
      group: 'Growth', items: [
        { key: 'rewards', label: 'Rewards & fulfilment', icon: 'gift', count: 'rewards' },
        { key: 'notifications', label: 'Notifications', icon: 'bell' }
      ]
    },
    {
      group: 'Governance', items: [
        { key: 'reports', label: 'Reports & analytics', icon: 'chart' },
        { key: 'support', label: 'Support cases', icon: 'support', count: 'cases' },
        { key: 'audit', label: 'Audit trail', icon: 'book' },
        { key: 'coverage', label: 'PRD coverage', icon: 'checkCircle' },
        { key: 'settings', label: 'Settings', icon: 'settings' }
      ]
    }
  ];

  const ROLE_ACCESS = {
    'Insurer Admin': '*',
    'Underwriting': ['dashboard', 'enrollments', 'claims', 'policies', 'members', 'coverage'],
    'Finance': ['dashboard', 'payments', 'policies', 'reports', 'audit', 'coverage'],
    'M-PESA Partnerships': ['dashboard', 'partners', 'groups', 'members', 'reports', 'audit', 'coverage'],
    'Partner Manager': ['dashboard', 'partners', 'groups', 'members', 'enrollments', 'policies', 'payments', 'rewards', 'reports', 'support', 'coverage'],
    'Support': ['dashboard', 'members', 'policies', 'claims', 'support', 'notifications', 'coverage']
  };

  function allowed(key) {
    const role = P.state.user.role;
    const list = ROLE_ACCESS[role];
    return list === '*' || (list && list.indexOf(key) >= 0);
  }

  function counts() {
    const d = P.data;
    return {
      enrollments: d.enrollments.filter(e => e.status === 'Pending review' || e.status === 'Info requested').length,
      payments: d.payments.filter(p => p.status === 'Unmatched' || p.status === 'Reversed').length,
      claims: d.claims.filter(c => ['Submitted', 'Under review', 'Info requested', 'On hold'].includes(c.status)).length,
      rewards: d.rewards.filter(r => r.status === 'Pending').length,
      cases: d.cases.filter(c => c.status === 'Open' || c.status === 'Escalated').length
    };
  }

  /* ---------- Shell ------------------------------------------------------ */
  function shell() {
    return '<div class="shell">' +
      '<aside class="sidebar">' +
        '<div class="brand"><span class="brand-mark">M</span><div class="brand-txt"><strong>M-PESA</strong><small>Income Protection Portal</small></div></div>' +
        '<nav class="nav" id="nav"></nav>' +
        '<div class="sidebar-foot"><div class="sidebar-note"><b>Partner &amp; Insurer Portal</b><br>Manage the proposition, acquisition and servicing. ' +
          '<a class="link" href="../Income Protection.html?flow=approved" target="_blank" rel="noopener">Open member app ↗</a></div></div>' +
      '</aside>' +
      '<div class="main">' +
        '<header class="topbar">' +
          '<div class="crumbs" id="crumbs"></div>' +
          '<label class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
          '<input type="search" id="globalSearch" placeholder="Search members, policies, claims…" autocomplete="off"><kbd>⌘K</kbd></label>' +
          '<button class="icon-btn" id="bellBtn" title="Notifications" aria-label="Notifications">' + icon('bell') + '<span class="dot"></span></button>' +
          '<button class="who" id="whoBtn" title="Switch role or sign out">' +
            '<span class="avatar" id="whoAvatar">HD</span>' +
            '<span class="who-txt"><strong id="whoName">Hiwot Dereje</strong><small id="whoRole">Insurer Admin</small></span>' +
            icon('chevronDown') + '</button>' +
        '</header>' +
        '<main class="view" id="view" tabindex="-1"></main>' +
      '</div>' +
    '</div>' +
    '<div class="palette-wrap" id="paletteWrap"><div class="palette"><input id="paletteInput" placeholder="Search members, policies, claims, partners…" autocomplete="off"><div class="palette-list" id="paletteList"></div></div></div>';
  }

  function renderNav() {
    const c = counts();
    const nav = document.getElementById('nav');
    if (!nav) return;
    nav.innerHTML = NAV.map(group => {
      const items = group.items.filter(it => allowed(it.key));
      if (!items.length) return '';
      return '<div class="nav-group"><div class="nav-label">' + group.group + '</div>' +
        items.map(it => {
          const active = P.state.route.name === it.key ? ' active' : '';
          const n = it.count ? c[it.count] : 0;
          return '<button class="nav-item' + active + '" data-go="' + it.key + '">' + icon(it.icon) +
            '<span>' + it.label + '</span>' + (n ? '<span class="count' + (it.count === 'payments' || it.count === 'cases' ? ' alert' : '') + '">' + n + '</span>' : '') + '</button>';
        }).join('') + '</div>';
    }).join('');
  }

  function renderWho() {
    const u = P.state.user;
    const nameEl = document.getElementById('whoName');
    if (!nameEl) return;
    nameEl.textContent = u.name;
    document.getElementById('whoRole').textContent = u.role;
    document.getElementById('whoAvatar').textContent = u.initials;
  }

  function crumbs(view) {
    const section = (NAV.find(g => g.items.some(i => i.key === P.state.route.name)) || {}).group || 'Overview';
    return '<span>Income Protection</span>' + icon('chevron') + '<span>' + section + '</span>' + icon('chevron') +
      '<b>' + (view && view.title ? view.title : P.state.route.name) + '</b>';
  }

  /* ---------- Router ----------------------------------------------------- */
  function render() {
    const route = P.state.route;
    const def = P.views[route.name];
    const viewEl = document.getElementById('view');
    if (!viewEl) return;

    if (!allowed(route.name)) {
      viewEl.innerHTML = '<div class="page-head"><div><h1>Not available for this role</h1><p>Signed in as ' + ui.esc(P.state.user.role) + '. Switch role from the account menu to continue.</p></div>' +
        '<div class="page-actions">' + ui.btn('Go to dashboard', { variant: 'ghost', icon: 'dashboard', data: { go: 'dashboard' } }) + '</div></div>' +
        '<div class="card pad">' + ui.callout('Authorization is enforced on the server for production. This prototype demonstrates role-scoped navigation and actions.', { tone: 'info', title: 'Role-based access' }) + '</div>';
      document.body.className = 'view-fallback';
      renderNav();
      document.getElementById('crumbs').innerHTML = crumbs({ title: 'Restricted' });
      return;
    }

    if (!def) {
      const r = P.raw.requirements;
      viewEl.innerHTML = '<div class="page-head"><div><h1>Page not found</h1><p>The view "' + ui.esc(route.name) + '" is not registered.</p></div></div>' + ui.empty('Nothing at this route', 'Use the navigation to continue.');
      return;
    }

    document.getElementById('crumbs').innerHTML = crumbs(def);
    document.title = def.title + ' · M-PESA Income Protection Portal';
    viewEl.innerHTML = def.render({ id: route.id, query: route.query });
    if (def.mount) def.mount(viewEl);
    renderNav();
    renderWho();
  }

  /* ---------- Actions registry & delegation ------------------------------ */
  P.actions = P.actions || {};
  P.action = function (name, fn) { P.actions[name] = fn; };

  P.tab = function (key, fallback) {
    P._tabs = P._tabs || {};
    if (P._tabs[key] === undefined) P._tabs[key] = fallback;
    return P._tabs[key];
  };
  P.setTab = function (key, val) { P._tabs = P._tabs || {}; P._tabs[key] = val; P.render(); };

  function debounce(fn, ms) {
    let t;
    return function () { const args = arguments, self = this; clearTimeout(t); t = setTimeout(() => fn.apply(self, args), ms); };
  }

  function boot() {
    document.body.innerHTML = shell();
    P.state.route = P.parseHash();
    renderNav();
    renderWho();
    render();

    /* delegated navigation + tabs + paging + actions */
    document.addEventListener('click', function (e) {
      const actEl = e.target.closest('[data-act]');
      if (actEl) {
        const fn = P.actions[actEl.dataset.act];
        if (fn) { e.preventDefault(); e.stopPropagation(); fn(actEl.dataset, actEl, e); }
        return;
      }
      const goEl = e.target.closest('[data-go]');
      if (goEl) { e.preventDefault(); go(goEl.dataset.go, goEl.dataset.id); return; }
      const tabEl = e.target.closest('[data-tab]');
      if (tabEl) { P.setTab(tabEl.dataset.tabkey || (P.state.route.name + '.tab'), tabEl.dataset.tab); return; }
      const segEl = e.target.closest('[data-seg]');
      if (segEl) { P.setTab(segEl.dataset.segkey || (P.state.route.name + '.seg'), segEl.dataset.seg); return; }
      const pageEl = e.target.closest('[data-page]');
      if (pageEl) { const [k, n] = pageEl.dataset.page.split(':'); P.setFilter(k, { page: Number(n) }); return; }
      if (e.target.closest('#bellBtn')) { openNotifications(); return; }
      if (e.target.closest('#whoBtn')) { openAccount(); return; }
      if (e.target.classList && e.target.classList.contains('palette-wrap')) closePalette();
    });

    document.addEventListener('input', debounce(function (e) {
      const f = e.target.closest('[data-filter]');
      if (f) {
        const [key, name] = f.dataset.filter.split(':');
        P.setFilter(key, { [name]: f.value });
      }
    }, 220));

    document.addEventListener('change', function (e) {
      const f = e.target.closest('[data-filter]');
      if (f) { const [key, name] = f.dataset.filter.split(':'); P.setFilter(key, { [name]: e.target.value === '' ? '' : e.target.value }); }
      const row = e.target.closest('[data-row]');
      if (row && row.dataset.row && e.target.type !== 'checkbox') { /* handled by row click */ }
    });

    /* Global search / palette */
    const input = document.getElementById('globalSearch');
    input.addEventListener('focus', openPalette);
    input.addEventListener('input', function () { openPalette(); renderPalette(this.value); });
    document.getElementById('paletteInput').addEventListener('input', function () { renderPalette(this.value); });

    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
      if (e.key === 'Escape') { closePalette(); P.closeDrawer(); P.closeModal(); }
    });
  }

  /* ---------- Palette ---------------------------------------------------- */
  let paletteFocus = null;
  function corpus() {
    const d = P.data;
    const out = [];
    d.members.forEach(m => out.push({ type: 'Member', label: m.name, sub: m.phone + ' · ' + m.policyId, go: 'members/' + m.id, icon: 'users' }));
    d.policies.forEach(p => out.push({ type: 'Policy', label: p.id, sub: p.memberName + ' · ' + p.status, go: 'policies/' + p.id, icon: 'shield' }));
    d.claims.forEach(c => out.push({ type: 'Claim', label: c.id, sub: c.memberName + ' · ' + c.status, go: 'claims/' + c.id, icon: 'file' }));
    d.partners.forEach(p => out.push({ type: 'Partner', label: p.name, sub: p.id + ' · ' + p.region, go: 'partners/' + p.id, icon: 'partners' }));
    d.enrollments.forEach(en => out.push({ type: 'Enrollment', label: en.id, sub: en.status, go: 'enrollments/' + en.id, icon: 'clipboard' }));
    d.cases.forEach(cs => out.push({ type: 'Case', label: cs.id, sub: cs.memberName + ' · ' + cs.topic, go: 'support/' + cs.id, icon: 'support' }));
    return out;
  }
  function openPalette() {
    document.getElementById('paletteWrap').classList.add('show');
    paletteFocus = document.getElementById('paletteInput');
    paletteFocus.focus();
    renderPalette(paletteFocus.value);
  }
  function closePalette() { document.getElementById('paletteWrap').classList.remove('show'); }
  function renderPalette(q) {
    const list = document.getElementById('paletteList');
    const query = String(q || '').trim().toLowerCase();
    const hits = corpus().filter(x => !query || (x.label + ' ' + x.sub + ' ' + x.type).toLowerCase().indexOf(query) >= 0).slice(0, 24);
    list.innerHTML = hits.length ? hits.map(h => '<div class="palette-item" data-go="' + h.go.split('/')[0] + '" data-id="' + h.go.split('/')[1] + '">' +
      icon(h.icon) + '<span><b style="font-weight:650">' + ui.esc(h.label) + '</b> <span class="muted small">' + ui.esc(h.sub) + '</span></span><small>' + h.type + '</small></div>').join('')
      : '<div class="palette-empty">No matches for “' + ui.esc(query) + '”. Try a name, policy or claim reference.</div>';
  }

  /* ---------- Notifications drawer -------------------------------------- */
  function openNotifications() {
    const items = P.data.notifications;
    P.drawer({
      title: 'Notifications',
      sub: 'Event-based SMS and in-app messages (FR-17)',
      footer: ui.btn('Open notification settings', { variant: 'ghost', icon: 'settings', data: { go: 'notifications' } }) + '<span class="spacer"></span>' + ui.btn('Mark all read', { variant: 'soft', icon: 'check', attrs: 'data-act="notifications.readAll"' }),
      body: '<div class="list">' + items.map(n => '<div class="list-row" style="align-items:flex-start">' +
        '<span class="li-ic">' + icon(n.type === 'Payment' ? 'wallet' : n.type === 'Claim' ? 'file' : n.type === 'Reward' ? 'gift' : n.type === 'Policy' ? 'shield' : 'clipboard') + '</span>' +
        '<div class="li-main"><b>' + ui.esc(n.title) + '</b><small>' + ui.esc(n.body) + '</small><small style="margin-top:4px">' + ui.esc(n.channel) + ' · ' + fmt.dateTime(n.sent) + ' · ' + fmt.num(n.reach) + ' reached</small></div>' +
        '<div class="li-right">' + ui.statusBadge(n.status) + '</div></div>').join('') + '</div>' +
        '<div class="note" style="margin-top:12px">Templates are managed in Settings → Notification templates.</div>'
    });
    P.state.unread = 0;
  }

  /* ---------- Account / role switcher ----------------------------------- */
  function openAccount() {
    const users = P.data.users;
    P.modal({
      title: 'Signed in as ' + ui.esc(P.state.user.name),
      sub: 'Switch role to see how the portal scopes access (authorization is enforced server-side in production).',
      wide: false,
      body: '<div class="stack" style="gap:8px">' + users.map(u =>
        '<button class="list-row" style="width:100%;text-align:left;background:none;border:0;border-radius:10px;padding:10px 12px;border:1px solid ' + (u.role === P.state.user.role && u.name === P.state.user.name ? 'var(--Primary)' : 'var(--Border)') + '" data-act="account.signin" data-name="' + ui.esc(u.name) + '" data-role="' + ui.esc(u.role) + '">' +
        ui.av(u.name) + '<span class="li-main"><b>' + ui.esc(u.name) + '</b><small>' + ui.esc(u.role) + ' · ' + ui.esc(u.scope) + '</small></span>' +
        '<span class="li-right">' + ui.badge(u.status, 'success') + '</span></button>').join('') + '</div>',
      footer: ui.btn('Sign out', { variant: 'ghost', icon: 'logout', attrs: 'data-act="account.signout"' }) + '<span class="spacer"></span>' + ui.btn('Close', { variant: 'ghost', attrs: 'data-close="1"' })
    });
  }

  P.action('account.signin', function (d) {
    const u = P.data.users.find(x => x.name === d.name && x.role === d.role);
    if (!u) return;
    P.state.user = { name: u.name, role: u.role, initials: u.initials, scope: u.scope };
    P.closeModal();
    if (!allowed(P.state.route.name)) go('dashboard');
    else render();
    P.toast('Now signed in as ' + u.role);
  });

  P.action('account.signout', function () {
    P.state.user = { name: 'Hiwot Dereje', role: 'Insurer Admin', initials: 'HD', scope: 'All partners · all products' };
    P.closeModal();
    go('dashboard');
    P.toast('Signed back in as Insurer Admin (prototype)');
  });

  /* Fallback invitation action — view modules may override this name. */
  P.action('members.invite', function () {
    const partners = P.data.partners.filter(x => x.status === 'Active');
    P.modal({
      title: 'Invite members',
      sub: 'Send an association invitation. The member receives an SMS with an invitation code.',
      body: '<div class="form-grid">' +
        ui.field({ label: 'Full name', id: 'invName', placeholder: 'As shown on Fayda ID' }) +
        ui.field({ label: 'M-PESA number', id: 'invPhone', placeholder: '07•• ••• •••', hint: '10 digits, starting 07' }) +
        ui.field({ label: 'Partner / association', id: 'invPartner', options: partners.map(x => ({ value: x.id, label: x.short })) }) +
        ui.field({ label: 'Customer group', id: 'invGroup', options: P.data.groups.map(g => ({ value: g.id, label: g.name })) }) +
        '</div>' + ui.callout('Invitations expire after 14 days. Members can also register individually in the app.', { tone: 'info', icon: 'info' }),
      footer: ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) + ui.btn('Send invitation', { icon: 'plus', attrs: 'data-act="members.invite.send"' }),
      onMount(el) {
        const partnerSel = el.querySelector('#invPartner');
        const groupSel = el.querySelector('#invGroup');
        partnerSel.addEventListener('change', () => {
          const opts = P.data.groups.filter(g => g.partnerId === partnerSel.value);
          groupSel.innerHTML = (opts.length ? opts : P.data.groups).map(g => '<option value="' + g.id + '">' + ui.esc(g.name) + '</option>').join('');
        });
      }
    });
  });

  P.action('members.invite.send', function () {
    const name = (document.getElementById('invName') || {}).value || '';
    const phone = ((document.getElementById('invPhone') || {}).value || '').replace(/\D/g, '');
    if (!name.trim() || !/^07\d{8}$/.test(phone)) { P.toast('Enter a name and a 10-digit number starting 07.', 'err'); return; }
    const groupId = (document.getElementById('invGroup') || {}).value;
    const group = P.data.groups.find(g => g.id === groupId) || P.data.groups[0];
    const pkg = P.data.packages.find(x => x.id === 'PKG-ESS');
    const id = 'MB-' + (100300 + P.data.members.length);
    P.store.add('members', {
      id, name: name.trim(), phone, groupId: group.id, groupName: group.name, partnerId: group.partnerId,
      partnerName: (P.data.partners.find(x => x.id === group.partnerId) || {}).short || 'Individual',
      packageId: pkg.id, packageName: pkg.name, status: 'Invited', kyc: 'Not started', joined: '—',
      consentAt: null, consentBy: '—', policyId: null, premium: pkg.premium, sumAssured: pkg.sumAssured,
      nextDue: '—', autoPay: false, occupation: group.occupation, claims: 0, rewards: 0,
      lastPayment: '—', paymentStatus: '—', inviteCode: 'IP-INV-' + (7800 + P.data.members.length),
      inviteSent: '04 Dec 2026', note: 'Invited by ' + P.state.user.name + ' from the portal.'
    }, { action: 'Invited member', note: 'Invitation sent to ' + name.trim() });
    P.closeModal();
  });

  P.action('notifications.readAll', function () {
    P.state.unread = 0;
    P.closeDrawer();
    P.toast('All notifications marked read');
  });

  P.action('export.csv', function (d) {
    const rows = P.data[d.entity];
    if (!rows) return;
    const flat = rows.map(r => {
      const o = {};
      Object.keys(r).forEach(k => { o[k] = typeof r[k] === 'object' ? JSON.stringify(r[k]) : r[k]; });
      return o;
    });
    const heads = Object.keys(flat[0]);
    const csv = [heads.join(',')].concat(flat.map(r => heads.map(h => '"' + String(r[h] === undefined ? '' : r[h]).replace(/"/g, '""') + '"').join(','))).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'm-pesa-ip-' + d.entity + '.csv';
    a.click();
    P.toast('Export started · ' + rows.length + ' records');
  });

  P.action('open.mobile', function () {
    window.open('../Income Protection.html?flow=approved', '_blank', 'noopener');
  });

  window.PortalApp = { render: render, boot: boot, NAV: NAV, allowed: allowed };
  document.addEventListener('DOMContentLoaded', boot);
})();
