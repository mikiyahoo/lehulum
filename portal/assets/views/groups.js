/* Customer groups — occupation segments, invitation codes and enrollment (onboarding step 3) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;

  const KEY = 'groups.filters';
  const OCCUPATIONS = ['Transport and delivery', 'Trade and small business', 'Agriculture', 'Manual work and labor',
    'Community and personal services', 'Salaried employment', 'Skilled work', 'Mixed'];

  function filterState() {
    if (!P.state.filters[KEY]) P.filters(KEY, { q: '', partner: '', occupation: '', page: 1 });
    return P.state.filters[KEY];
  }

  function partnerOf(g) {
    return g.partnerId ? D.partners.filter(p => p.id === g.partnerId)[0] : null;
  }

  function partnerName(g) {
    const p = partnerOf(g);
    return p ? p.short : 'Individual · no partner';
  }

  function conversion(g) {
    return g.members ? Math.round((g.enrolled / g.members) * 100) : 0;
  }

  function convTone(pct) {
    return pct >= 50 ? 'success' : pct >= 25 ? 'info' : 'warn';
  }

  function filtered(f) {
    const q = String(f.q || '').trim().toLowerCase();
    return D.groups.filter(function (g) {
      if (q) {
        const hay = [g.name, g.id, g.occupation, g.route, partnerName(g)].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      if (f.partner === 'none') { if (g.partnerId) return false; }
      else if (f.partner && g.partnerId !== f.partner) return false;
      if (f.occupation && g.occupation !== f.occupation) return false;
      return true;
    });
  }

  function nextGroupId() {
    let max = 200;
    D.groups.forEach(function (g) {
      const m = /^GRP-(\d+)$/.exec(g.id);
      if (m) max = Math.max(max, Number(m[1]));
    });
    return 'GRP-' + (max + 1);
  }

  function addDays(iso, n) {
    const d = new Date(iso + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  function inviteCode() {
    let max = 7740;
    D.members.forEach(function (m) {
      const mt = /IP-INV-(\d+)/.exec(m.inviteCode || '');
      if (mt) max = Math.max(max, Number(mt[1]));
    });
    D.audit.forEach(function (a) {
      if (a.action === 'Generated invitation code') {
        const mt = /IP-INV-(\d+)/.exec(a.after || '');
        if (mt) max = Math.max(max, Number(mt[1]));
      }
    });
    return 'IP-INV-' + (max + 1);
  }

  function generatedCodes(g) {
    return D.audit.filter(a => a.action === 'Generated invitation code' && a.entityId === g.id);
  }

  /* ---------- Cards & tables ------------------------------------------- */

  function groupCard(g) {
    const pct = conversion(g);
    return '<section class="card">' +
      '<div class="card-head"><div><h3>' + ui.esc(g.name) + '</h3><small>' + ui.esc(partnerName(g)) + ' · ' + ui.esc(g.occupation) + '</small></div>' +
        '<div class="spacer">' + ui.badge(pct + '% converted', convTone(pct)) + '</div></div>' +
      '<div class="card-body">' +
        '<div class="row" style="margin-bottom:12px"><span class="li-ic">' + ui.icon('pin') + '</span>' +
          '<div style="min-width:0"><b style="display:block;font-size:12.5px">' + ui.esc(g.route) + '</b><small class="muted">Route / location</small></div></div>' +
        '<div class="stat-strip">' +
          '<div><small>Members</small><b>' + fmt.num(g.members) + '</b></div>' +
          '<div><small>Enrolled</small><b>' + fmt.num(g.enrolled) + '</b></div>' +
          '<div><small>Avg premium</small><b>' + fmt.etb(g.avgPremium, { decimals: 0 }) + '</b></div>' +
        '</div>' +
        '<div style="margin-top:14px">' + ui.progress(pct) + '</div>' +
        '<div class="note" style="margin-top:5px">' + pct + '% of members enrolled</div>' +
      '</div>' +
      '<div class="card-foot">' +
        ui.btn('Open group', { variant: 'ghost', size: 'sm', data: { go: 'groups', id: g.id } }) +
        '<span class="spacer"></span>' +
        ui.btn('Invitation code', { variant: 'soft', size: 'sm', icon: 'mail', data: { act: 'groups.code', id: g.id } }) +
      '</div>' +
      '</section>';
  }

  function list() {
    const f = filterState();
    const rows = filtered(f);
    const layout = P.tab('groups.layout', 'grid');
    const members = D.groups.reduce((s, g) => s + g.members, 0);
    const enrolled = D.groups.reduce((s, g) => s + g.enrolled, 0);
    const best = D.groups.slice().sort((a, b) => conversion(b) - conversion(a))[0];
    const withPartner = D.groups.filter(g => g.partnerId).length;
    const activeFilters = !!(f.q || f.partner || f.occupation);

    const filters = ui.filters({
      key: KEY,
      search: { value: f.q || '', placeholder: 'Search group or route…' },
      selects: [
        {
          key: 'partner', value: f.partner || '',
          options: [{ value: '', label: 'All partners' }, { value: 'none', label: 'Individual · no partner' }]
            .concat(D.partners.map(p => ({ value: p.id, label: p.short })))
        },
        {
          key: 'occupation', value: f.occupation || '',
          options: [{ value: '', label: 'All occupations' }].concat(OCCUPATIONS.map(o => ({ value: o, label: o })))
        }
      ],
      right: activeFilters ? ui.btn('Reset', { variant: 'quiet', size: 'sm', icon: 'refresh', data: { act: 'groups.clearFilters' } }) : ''
    });

    let body;
    if (layout === 'table') {
      body = '<section class="card" style="margin-top:14px">' +
        '<div class="card-head"><div><h3>Group register</h3><small>' + rows.length + ' of ' + D.groups.length + ' groups</small></div></div>' +
        ui.table({
          columns: [
            { label: 'Group' }, { label: 'Partner' }, { label: 'Occupation' }, { label: 'Route / location' },
            { label: 'Members', align: 'right' }, { label: 'Enrolled', align: 'right' },
            { label: 'Conversion', align: 'right' }, { label: 'Avg premium', align: 'right' }
          ],
          rows: rows.map(function (g) {
            const pct = conversion(g);
            return {
              key: g.id,
              cells: [
                { html: ui.cellMain(ui.esc(g.name), ui.esc(g.id)) },
                { html: ui.esc(partnerName(g)) },
                { html: ui.esc(g.occupation) },
                { html: ui.esc(g.route) },
                { html: fmt.num(g.members) },
                { html: fmt.num(g.enrolled) },
                { html: '<b>' + pct + '%</b>' },
                { html: fmt.etb(g.avgPremium, { decimals: 0 }) }
              ]
            };
          }),
          onRow: true,
          emptyTitle: 'No groups match these filters',
          emptyText: 'Try a different search, partner or occupation.'
        }) +
        '<div class="card-foot"><span class="small muted">Route-based groups let partner desks target invitations by location.</span></div>' +
        '</section>';
    } else if (!rows.length) {
      body = '<div class="card" style="margin-top:14px">' + ui.empty('No groups match these filters', 'Try a different search, partner or occupation.') + '</div>';
    } else {
      body = '<div class="grid c3" style="margin-top:14px">' + rows.map(groupCard).join('') + '</div>';
    }

    return '' +
      '<div class="page-head">' +
        '<div><h1>Customer groups</h1><p>Occupation and route-based groups across ' + D.partners.length + ' partner records plus self-registration. Invitations, enrollment and conversion at group level.</p></div>' +
        '<div class="page-actions">' +
          ui.seg([{ key: 'grid', label: 'Cards' }, { key: 'table', label: 'Table' }], layout, 'groups.layout') +
          ui.btn('New group', { icon: 'plus', data: { act: 'groups.new' } }) +
        '</div>' +
      '</div>' +

      '<div class="grid c4">' +
        ui.kpi({ label: 'Customer groups', value: D.groups.length, icon: 'route', tint: 'red', foot: withPartner + ' with a partner · ' + (D.groups.length - withPartner) + ' self-registration' }) +
        ui.kpi({ label: 'Members in groups', value: fmt.num(members), icon: 'users', tint: 'blue', foot: 'Sum of group membership' }) +
        ui.kpi({ label: 'Enrolled', value: fmt.num(enrolled), icon: 'trending', tint: 'green', foot: Math.round((enrolled / members) * 100) + '% aggregate conversion' }) +
        ui.kpi({ label: 'Best conversion', value: conversion(best), unit: '%', icon: 'chart', tint: 'violet', foot: ui.esc(best.name) }) +
      '</div>' +

      '<div style="margin-top:18px">' + filters + '</div>' +
      body;
  }

  /* ---------- Detail ---------------------------------------------------- */

  function detail(g) {
    const p = partnerOf(g);
    const members = D.members.filter(m => m.groupId === g.id);
    const codes = generatedCodes(g);
    const pct = conversion(g);
    const headroom = Math.max(0, g.members - g.enrolled);

    return '' +
      '<div class="row" style="margin-bottom:12px">' +
        ui.btn('All groups', { variant: 'quiet', size: 'sm', icon: 'arrowLeft', data: { go: 'groups' } }) +
        '<span class="muted small">' + ui.esc(g.id) + '</span>' +
      '</div>' +

      '<div class="page-head">' +
        '<div><div class="row" style="align-items:flex-start;gap:14px">' +
          ui.av(g.name, { cls: 'lg sq' }) +
          '<div><h1>' + ui.esc(g.name) + '</h1>' +
            '<p>' + (p ? ui.statusBadge(p.status) + ' ' : '') + '<span class="muted">' + ui.esc(partnerName(g) + ' · ' + g.occupation + ' · ' + g.route) + '</span></p></div>' +
        '</div></div>' +
        '<div class="page-actions">' +
          ui.btn('Edit group', { variant: 'ghost', icon: 'edit', data: { act: 'groups.edit', id: g.id } }) +
          ui.btn('Invitation code', { icon: 'mail', data: { act: 'groups.code', id: g.id } }) +
        '</div>' +
      '</div>' +

      (p && p.status === 'Suspended'
        ? '<div style="margin-bottom:18px">' + ui.callout('The partner agreement is suspended. Invitation codes can still be generated for reference, but acquisition is paused.', { tone: 'warn', icon: 'alert', title: 'Partner suspended' }) + '</div>'
        : (!p ? '<div style="margin-bottom:18px">' + ui.callout('This group is self-registration only — members join from the app or USSD without a partner reference.', { tone: 'info', icon: 'info', title: 'No partner attached' }) + '</div>' : '')) +

      '<div class="grid c4">' +
        ui.kpi({ label: 'Members', value: fmt.num(g.members), icon: 'users', tint: 'red', foot: 'Group membership' }) +
        ui.kpi({ label: 'Enrolled', value: fmt.num(g.enrolled), icon: 'trending', tint: 'green', foot: pct + '% conversion' }) +
        ui.kpi({ label: 'Unenrolled headroom', value: fmt.num(headroom), icon: 'mail', tint: 'amber', foot: 'Eligible for invitation' }) +
        ui.kpi({ label: 'Average premium', value: fmt.etb(g.avgPremium, { decimals: 0 }), icon: 'wallet', tint: 'blue', foot: 'Monthly contribution' }) +
      '</div>' +

      '<div class="grid side" style="margin-top:18px">' +
        '<section class="card">' +
          '<div class="card-head"><div><h3>Invitation &amp; onboarding</h3><small>Codes for this group, logged in the audit trail</small></div>' +
            '<div class="spacer">' + ui.badge(headroom + ' to invite', headroom ? 'info' : 'neutral') + '</div></div>' +
          '<div class="card-body">' +
            '<div class="stat-strip">' +
              '<div><small>Unenrolled members</small><b>' + fmt.num(headroom) + '</b></div>' +
              '<div><small>Codes generated</small><b>' + fmt.num(codes.length) + '</b></div>' +
              '<div><small>Enrollment rate</small><b>' + pct + '%</b></div>' +
            '</div>' +
            '<div class="row" style="margin-top:16px">' +
              ui.btn('Generate invitation code', { icon: 'mail', data: { act: 'groups.code', id: g.id } }) +
              ui.btn('View group members', { variant: 'ghost', icon: 'users', data: { act: 'groups.viewMembers', id: g.id } }) +
            '</div>' +
            '<div class="note" style="margin-top:12px">Codes are intended for one member each and expire after 14 days. This prototype records the code and audit entry; it does not enforce redemption or send SMS.</div>' +
            '<hr class="hr" style="margin:16px 0">' +
            '<div class="small muted" style="font-weight:650;text-transform:uppercase;letter-spacing:.3px;margin-bottom:6px">Recent codes</div>' +
            (codes.length
              ? '<div class="list">' + codes.slice(0, 5).map(function (a) {
                return '<div class="list-row"><span class="li-ic">' + ui.icon('lock') + '</span>' +
                  '<div class="li-main"><b>' + ui.esc(a.after || '—') + '</b><small>' + ui.esc(a.actor) + ' · ' + fmt.dateTime(a.at) + '</small></div>' +
                  '<div class="li-right small muted">Expires ' + fmt.date(addDays(D.TODAY, 14)) + '</div></div>';
              }).join('') + '</div>'
              : '<div class="note">No invitation codes generated for this group yet.</div>') +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card-head"><div><h3>Group context</h3><small>Reference data used for targeting</small></div></div>' +
          '<div class="card-body">' +
            ui.kv([
              ['Group ID', ui.esc(g.id)],
              ['Partner', ui.esc(partnerName(g))],
              ['Occupation', ui.esc(g.occupation)],
              ['Route / location', ui.esc(g.route)],
              ['Members', fmt.num(g.members)],
              ['Enrolled', fmt.num(g.enrolled)],
              ['Average premium', fmt.etb(g.avgPremium, { decimals: 0 })]
            ], 'tight') +
          '</div>' +
          (p ? '<div class="card-foot">' + ui.btn('Open partner', { variant: 'ghost', size: 'sm', icon: 'partners', data: { go: 'partners', id: p.id } }) +
            '<span class="spacer"></span><span class="note">' + ui.esc(p.type) + ' · ' + ui.esc(p.region) + '</span></div>' : '') +
        '</section>' +
      '</div>' +

      '<section class="card" style="margin-top:18px">' +
        '<div class="card-head"><div><h3>Member sample</h3><small>' + members.length + ' member records in this group</small></div>' +
          '<div class="spacer">' + (members.length ? ui.btn('View in members', { variant: 'ghost', size: 'sm', data: { act: 'groups.viewMembers', id: g.id } }) : '') + '</div></div>' +
        (members.length
          ? ui.table({
            columns: [
              { label: 'Member' }, { label: 'Package' }, { label: 'KYC' }, { label: 'Cover status' }, { label: 'Joined' }, { label: '' }
            ],
            rows: members.slice(0, 6).map(function (m) {
              return {
                key: m.id,
                cells: [
                  { html: ui.cellMain(ui.esc(m.name), ui.esc(m.id + ' · ' + m.phone), { avatar: m.name }) },
                  { html: ui.esc(m.packageName || '—') },
                  { html: ui.statusBadge(m.kyc) },
                  { html: ui.statusBadge(m.status) },
                  { html: fmt.date(m.joined) },
                  { html: ui.btn('Open', { variant: 'quiet', size: 'sm', data: { go: 'members', id: m.id } }) }
                ]
              };
            })
          })
          : '<div class="card-body">' + ui.empty('No members in this sample', 'Members appear here once they register through the invitation.') + '</div>') +
        '<div class="card-foot"><span class="note">Member records are a working sample; group totals above come from the group record.</span></div>' +
      '</section>';
  }

  /* ---------- Modals & actions ----------------------------------------- */

  P.action('groups.new', function () {
    const partnerOptions = [{ value: '', label: 'Individual · self-registration (no partner)' }]
      .concat(D.partners.map(p => ({ value: p.id, label: p.short + ' · ' + p.id })));
    P.modal({
      title: 'New customer group',
      sub: 'Group by occupation and route so invitations and conversion can be tracked together.',
      wide: true,
      body: '<div class="form-grid">' +
        '<div class="full">' + ui.field({ label: 'Group name', id: 'ng-name', placeholder: 'e.g. Bajaj Drivers · Bole' }) + '</div>' +
        ui.field({ label: 'Partner', id: 'ng-partner', options: partnerOptions }) +
        ui.field({ label: 'Occupation', id: 'ng-occupation', options: OCCUPATIONS, value: OCCUPATIONS[0] }) +
        ui.field({ label: 'Route / location', id: 'ng-route', placeholder: 'e.g. Bole · Airport corridor' }) +
        ui.field({ label: 'Members', id: 'ng-members', type: 'number', min: 1, value: 50, hint: 'Expected membership for this group.' }) +
        '<div class="full">' + ui.callout('Groups do not change partner member totals. They define how invitations, occupation and route are grouped for campaigns.', { tone: 'info', icon: 'info', title: 'How groups are used' }) + '</div>' +
        '</div>',
      footer: '<button type="button" class="btn ghost" data-close="1">Cancel</button>' +
        ui.btn('Create group', { data: { act: 'groups.newSubmit' } })
    });
  });

  P.action('groups.newSubmit', function () {
    const root = document.querySelector('.modal-wrap');
    if (!root) return;
    const name = String((root.querySelector('#ng-name') || {}).value || '').trim();
    const members = Math.round(Number(String((root.querySelector('#ng-members') || {}).value || 0)) || 0);
    if (!name) { P.toast('Enter a group name', 'err'); return; }
    if (members < 1) { P.toast('Members must be at least 1', 'err'); return; }
    const partnerId = String((root.querySelector('#ng-partner') || {}).value || '') || null;
    const id = nextGroupId();
    const record = {
      id: id, partnerId: partnerId, name: name,
      occupation: String((root.querySelector('#ng-occupation') || {}).value || OCCUPATIONS[0]),
      route: String((root.querySelector('#ng-route') || {}).value || '').trim() || '—',
      members: members, enrolled: 0, avgPremium: 150
    };
    P.store.add('groups', record, { action: 'Created customer group', note: 'Group created · ' + id });
    P.closeModal();
    P.go('groups', id);
  });

  P.action('groups.edit', function (d) {
    const g = D.groups.filter(x => x.id === d.id)[0];
    if (!g) return;
    P.modal({
      title: 'Edit ' + g.name,
      sub: 'Membership totals are managed by the register; this edits the targeting metadata.',
      body: '<div class="form-grid">' +
        '<div class="full">' + ui.field({ label: 'Group name', id: 'eg-name', value: g.name }) + '</div>' +
        ui.field({ label: 'Occupation', id: 'eg-occupation', options: OCCUPATIONS, value: g.occupation }) +
        ui.field({ label: 'Route / location', id: 'eg-route', value: g.route }) +
        '</div>',
      footer: '<button type="button" class="btn ghost" data-close="1">Cancel</button>' +
        ui.btn('Save changes', { data: { act: 'groups.editSubmit', id: g.id } })
    });
  });

  P.action('groups.editSubmit', function (d) {
    const root = document.querySelector('.modal-wrap');
    const g = D.groups.filter(x => x.id === d.id)[0];
    if (!root || !g) return;
    const name = String((root.querySelector('#eg-name') || {}).value || '').trim();
    if (!name) { P.toast('Enter a group name', 'err'); return; }
    P.store.patch('groups', g.id, {
      name: name,
      occupation: String((root.querySelector('#eg-occupation') || {}).value || g.occupation),
      route: String((root.querySelector('#eg-route') || {}).value || g.route)
    }, {
      action: 'Updated customer group', beforeKey: 'name', after: name, afterKey: 'name',
      note: 'Group details updated'
    });
    P.closeModal();
  });

  P.action('groups.code', function (d) {
    const g = D.groups.filter(x => x.id === d.id)[0];
    if (!g) return;
    const p = partnerOf(g);
    const code = inviteCode();
    P.store.log('Generated invitation code', 'groups', g.id, '', code);
    P.render();
    P.modal({
      title: 'Invitation code · ' + g.name,
      sub: 'Share the code with unenrolled members. Each member redeems it once in the app or USSD flow.',
      body: '<div style="text-align:center;padding:6px 0 18px">' +
          '<div class="small muted" style="font-weight:650;text-transform:uppercase;letter-spacing:.5px">Invitation code</div>' +
          '<div id="invite-code-value" style="font-size:36px;font-weight:700;letter-spacing:2px;margin:10px 0 6px">' + ui.esc(code) + '</div>' +
          ui.badge('Expires in 14 days', 'plain') +
        '</div>' +
        ui.kv([
          ['Group', ui.esc(g.name)],
          ['Partner', ui.esc(partnerName(g))],
          ['Occupation', ui.esc(g.occupation)],
          ['Unenrolled members', fmt.num(Math.max(0, g.members - g.enrolled))],
          ['Expires', fmt.date(addDays(D.TODAY, 14))],
          ['Generated by', ui.esc(P.state.user.name + ' · ' + P.state.user.role)]
        ], 'tight') +
        '<div style="margin-top:14px">' + ui.callout('Prototype: generating a code writes an audit entry. No SMS is sent and codes are not stored on the group record.', { tone: 'info', icon: 'info', title: 'What happens' }) + '</div>' +
        (p && p.status === 'Suspended' ? '<div style="margin-top:12px">' + ui.callout('This partner is suspended. Do not distribute the code until acquisition resumes.', { tone: 'warn', icon: 'alert' }) + '</div>' : ''),
      footer: '<button type="button" class="btn ghost" data-close="1">Close</button>' +
        ui.btn('Generate another', { variant: 'ghost', icon: 'refresh', data: { act: 'groups.code', id: g.id } }) +
        ui.btn('Copy code', { icon: 'clipboard', data: { act: 'groups.codeCopy', code: code } })
    });
  });

  P.action('groups.codeCopy', function (d) {
    const code = d.code || '';
    if (!code) return;
    function fallback() { P.toast('Copy unavailable — select ' + code + ' manually', 'err'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(function () {
        P.toast('Invitation code copied · ' + code);
      }).catch(fallback);
    } else fallback();
  });

  P.action('groups.viewMembers', function (d) {
    const g = D.groups.filter(x => x.id === d.id)[0];
    if (!g) return;
    P.setFilter('members.filters', { q: g.name, partner: g.partnerId || '', status: '', kyc: '', package: '', page: 1 });
    P.go('members');
  });

  P.action('groups.clearFilters', function () {
    P.setFilter(KEY, { q: '', partner: '', occupation: '', page: 1 });
  });

  /* ---------- View ------------------------------------------------------ */

  function render(ctx) {
    if (ctx && ctx.id) {
      const g = D.groups.filter(x => x.id === ctx.id)[0];
      if (!g) {
        return '<div class="page-head"><div><h1>Group not found</h1><p>No customer group matches ' + ui.esc(ctx.id) + '.</p></div>' +
          '<div class="page-actions">' + ui.btn('All groups', { variant: 'ghost', icon: 'arrowLeft', data: { go: 'groups' } }) + '</div></div>' +
          ui.empty('Unknown group', 'Pick a group from the register to continue.');
      }
      return detail(g);
    }
    return list();
  }

  P.views.groups = {
    title: 'Customer groups',
    render,
    mount(root) {
      root.querySelectorAll('tr[data-row]').forEach(function (tr) {
        tr.addEventListener('click', function (e) {
          if (e.target.closest('button, a, input, select')) return;
          const key = tr.getAttribute('data-row');
          if (key) P.go('groups', key);
        });
      });
    }
  };
})();
