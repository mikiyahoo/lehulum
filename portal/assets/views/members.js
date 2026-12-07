/* Members — directory, profile, verification and KYC (FR-02, FR-03, FR-04, FR-16) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;

  const KEY = 'members.filters';
  const PER = 12;
  const STATUSES = ['Active', 'Grace', 'Lapsed', 'Cancelled', 'Invited', 'Application pending'];
  const KYCS = ['Verified', 'Referral', 'Failed', 'Not started'];

  function filterState() {
    if (!P.state.filters[KEY]) P.filters(KEY, { q: '', partner: '', status: '', kyc: '', package: '', page: 1 });
    return P.state.filters[KEY];
  }

  function statusTone(status) {
    return {
      Active: 'success', Grace: 'warn', Lapsed: 'danger', Cancelled: 'neutral',
      Invited: 'info', 'Application pending': 'warn'
    }[status] || 'neutral';
  }

  function statusBadge(status) { return ui.badge(status, statusTone(status)); }

  function kycTone(kyc) {
    return { Verified: 'success', Referral: 'warn', Failed: 'danger', 'Not started': 'neutral' }[kyc] || 'neutral';
  }

  function phoneFmt(phone) {
    const p = String(phone || '').replace(/\s+/g, '');
    return /^0\d{9}$/.test(p) ? p.slice(0, 4) + ' ' + p.slice(4, 7) + ' ' + p.slice(7) : String(phone || '—');
  }

  function filtered(f) {
    const q = String(f.q || '').trim().toLowerCase();
    return D.members.filter(function (m) {
      if (q) {
        const hay = [m.name, m.id, m.phone, m.partnerName, m.groupName, m.packageName, m.policyId, m.occupation, m.kyc, m.status].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      if (f.partner === 'none') { if (m.partnerId) return false; }
      else if (f.partner && m.partnerId !== f.partner) return false;
      if (f.status && m.status !== f.status) return false;
      if (f.kyc && m.kyc !== f.kyc) return false;
      if (f.package && m.packageId !== f.package) return false;
      return true;
    });
  }

  function nextMemberId() {
    let max = 100237;
    D.members.forEach(function (m) {
      const mt = /^MB-(\d+)$/.exec(m.id);
      if (mt) max = Math.max(max, Number(mt[1]));
    });
    return 'MB-' + (max + 1);
  }

  function nextInviteCode() {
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

  function stamp() {
    return D.TODAY + ' ' + new Date().toTimeString().slice(0, 5);
  }

  function stampLabel(iso) {
    if (!iso || iso === '—') return '—';
    return String(iso).indexOf(' ') >= 0 ? fmt.dateTime(iso) : fmt.date(iso);
  }

  function memberById(id) {
    return D.members.filter(m => m.id === id)[0] || null;
  }

  function consentOf(m) {
    return D.consents.filter(c => c.memberId === m.id)[0] || null;
  }

  function verification(m) {
    const enrollment = m.enrollment ? D.enrollments.filter(e => e.id === m.enrollment)[0] : null;
    const partner = m.partnerId ? D.partners.filter(p => p.id === m.partnerId)[0] : null;
    const group = m.groupId ? D.groups.filter(g => g.id === m.groupId)[0] : null;
    const invited = m.status === 'Invited' || m.kyc === 'Not started';
    const key = m.kyc === 'Verified' ? 'success' : (m.kyc === 'Failed' ? 'failure' : 'pending');
    const tone = key === 'success' ? 'success' : (key === 'failure' ? 'danger' : 'warn');
    const reference = partner
      ? partner.id + ' · ' + partner.short + (group ? ' / ' + group.name : '')
      : 'Individual · no association reference';
    const method = invited
      ? 'Invitation code ' + (m.inviteCode || '—')
      : (partner ? 'Association reference' : 'App self-registration');
    const checked = invited ? m.inviteSent : (m.kycCheckedAt || m.consentAt || m.joined);
    let reason;
    if (key === 'success') reason = 'Membership matched the association register and identity checks passed.';
    else if (key === 'failure') reason = m.note || 'Identity or membership could not be verified.';
    else if (invited) reason = 'Invitation sent on ' + fmt.date(m.inviteSent) + '. Verification starts when the member accepts in the app.';
    else reason = (enrollment && enrollment.note) || m.note || 'Referred to underwriting for manual review.';
    return {
      key: key, tone: tone, label: key === 'success' ? 'Verified' : (key === 'failure' ? 'Failed' : 'Pending'),
      invited: invited, enrollment: enrollment, partner: partner, group: group,
      reference: reference, method: method, checked: checked, reason: reason,
      sla: enrollment ? enrollment.sla : null
    };
  }

  function kycChecks(m) {
    const notStarted = m.kyc === 'Not started';
    const failed = m.kyc === 'Failed';
    const referral = m.kyc === 'Referral';
    const fayda = notStarted ? 'Not run' : failed ? 'Fail' : referral ? 'Referral' : 'Pass';
    const age = notStarted ? 'Not run' : failed ? 'Fail' : 'Pass';
    const occupation = notStarted ? 'Not run' : (m.occupation && m.occupation !== '—' ? 'Pass' : 'Fail');
    const wallet = notStarted ? 'Not run' : failed ? 'Not run' : referral ? 'Pending' : 'Pass';
    const rows = [
      {
        icon: 'shield', label: 'Fayda identity', state: fayda,
        detail: failed ? 'Fayda ID could not be matched to the member record' : referral ? 'Photo match below threshold — manual review' : notStarted ? 'No identity check yet' : 'National ID matched'
      },
      {
        icon: 'calendar', label: 'Age 18–65', state: age,
        detail: failed ? 'Date of birth could not be confirmed against Fayda' : notStarted ? 'Not evaluated' : 'Within the approved age band'
      },
      {
        icon: 'building', label: 'Occupation eligible', state: occupation,
        detail: notStarted ? 'Occupation captured, rules not run' : (m.occupation || '—') + (occupation === 'Pass' ? ' is on the approved segment list' : ' is not on the approved list')
      },
      {
        icon: 'mobile', label: 'M-PESA wallet active', state: wallet,
        detail: failed ? 'Not checked after identity failure' : referral ? 'Check runs after identity resolves' : notStarted ? 'Not checked' : 'Wallet active on ' + phoneFmt(m.phone)
      }
    ];
    const tone = { Pass: 'success', Fail: 'danger', Referral: 'warn', Pending: 'warn', 'Not run': 'neutral' };
    return rows.map(function (r) {
      return '<div class="list-row"><span class="li-ic">' + ui.icon(r.icon) + '</span>' +
        '<div class="li-main"><b>' + r.label + '</b><small>' + ui.esc(r.detail) + '</small></div>' +
        '<div class="li-right">' + ui.badge(r.state, tone[r.state]) + '</div></div>';
    }).join('');
  }

  /* ---------- List ------------------------------------------------------ */

  function list() {
    const f = filterState();
    const all = filtered(f);
    const pages = Math.max(1, Math.ceil(all.length / PER));
    const page = Math.min(Math.max(1, Number(f.page) || 1), pages);
    const rows = all.slice((page - 1) * PER, page * PER);
    const total = D.members.length;
    const reach = D.partners.reduce((s, p) => s + p.members, 0);
    const active = D.members.filter(m => m.status === 'Active').length;
    const pending = D.members.filter(m => m.status === 'Application pending').length;
    const invited = D.members.filter(m => m.status === 'Invited').length;
    const referrals = D.members.filter(m => m.kyc === 'Referral').length;
    const consented = D.members.filter(m => m.consentAt).length;
    const coverage = Math.round((consented / total) * 100);
    const activeFilters = !!(f.q || f.partner || f.status || f.kyc || f.package);

    const filters = ui.filters({
      key: KEY,
      search: { value: f.q || '', placeholder: 'Search name or phone…' },
      selects: [
        {
          key: 'partner', value: f.partner || '',
          options: [{ value: '', label: 'All partners' }, { value: 'none', label: 'Individual · no partner' }]
            .concat(D.partners.map(p => ({ value: p.id, label: p.short })))
        },
        { key: 'status', value: f.status || '', options: [{ value: '', label: 'All cover statuses' }].concat(STATUSES.map(s => ({ value: s, label: s }))) },
        { key: 'kyc', value: f.kyc || '', options: [{ value: '', label: 'All KYC states' }].concat(KYCS.map(k => ({ value: k, label: k }))) },
        { key: 'package', value: f.package || '', options: [{ value: '', label: 'All packages' }].concat(D.packages.map(p => ({ value: p.id, label: p.name }))) }
      ],
      right: activeFilters ? ui.btn('Reset', { variant: 'quiet', size: 'sm', icon: 'refresh', data: { act: 'members.clearFilters' } }) : ''
    });

    const table = ui.table({
      columns: [
        { label: 'Member' }, { label: 'Partner / group' }, { label: 'Package' },
        { label: 'KYC' }, { label: 'Cover status' }, { label: 'Next due' }, { label: 'Consent' }
      ],
      rows: rows.map(function (m) {
        return {
          key: m.id,
          cells: [
            { html: ui.cellMain(ui.esc(m.name), ui.esc(m.id + ' · ' + phoneFmt(m.phone)), { avatar: m.name }) },
            { html: '<b style="font-weight:600">' + ui.esc(m.partnerName) + '</b><small class="muted" style="display:block">' + ui.esc(m.groupName) + '</small>' },
            { html: ui.esc(m.packageName || '—') },
            { html: ui.badge(m.kyc, kycTone(m.kyc)) },
            { html: statusBadge(m.status) },
            { html: (m.nextDue && m.nextDue !== '—' ? fmt.date(m.nextDue) + '<small class="muted" style="display:block">' + fmt.rel(m.nextDue) + '</small>' : '<span class="muted">—</span>') },
            { html: (m.consentAt ? fmt.date(m.consentAt) : '<span class="muted">—</span>') }
          ]
        };
      }),
      onRow: true,
      emptyTitle: 'No members match these filters',
      emptyText: 'Try a different search, partner, cover status, KYC state or package.'
    });

    return '' +
      '<div class="page-head">' +
        '<div><h1>Members</h1><p>Working sample of ' + total + ' member records across ' + D.partners.length + ' partner records. Partner records report ' + fmt.num(reach) + ' members reached. KYC, consent and cover status in one place.</p></div>' +
        '<div class="page-actions">' +
          ui.btn('Export CSV', { variant: 'ghost', icon: 'download', data: { act: 'export.csv', entity: 'members' } }) +
          ui.btn('Invite member', { icon: 'plus', data: { act: 'members.invite' } }) +
        '</div>' +
      '</div>' +

      '<div class="grid c4">' +
        ui.kpi({ label: 'Members in sample', value: fmt.num(total), icon: 'users', tint: 'red', foot: fmt.num(reach) + ' portfolio reach · partner records' }) +
        ui.kpi({ label: 'Active cover', value: fmt.num(active), icon: 'shield', tint: 'green', foot: 'of ' + total + ' sample profiles' }) +
        ui.kpi({ label: 'Pending applications', value: fmt.num(pending), icon: 'clipboard', tint: 'amber', foot: invited + ' invited · ' + referrals + ' KYC referral' + (referrals === 1 ? '' : 's') }) +
        ui.kpi({ label: 'Consent coverage', value: coverage, unit: '%', icon: 'lock', tint: 'blue', foot: consented + ' of ' + total + ' consent records on file' }) +
      '</div>' +

      '<section class="card" style="margin-top:18px">' +
        '<div class="card-head"><div><h3>Members directory</h3><small>' + all.length + ' of ' + total + ' sample records · 12 per page</small></div>' +
          '<div class="spacer">' + ui.btn('Customer groups', { variant: 'ghost', size: 'sm', icon: 'route', data: { go: 'groups' } }) + '</div></div>' +
        '<div class="card-body" style="padding-bottom:4px">' + filters + '</div>' +
        table +
        '<div style="padding:2px 16px 6px">' + ui.pager({ total: all.length, page: page, per: PER, key: KEY }) + '</div>' +
        '<div class="card-foot"><span class="note">This directory is a working sample of ' + total + ' records. Portfolio reach of ' + fmt.num(reach) + ' comes from partner member counts, not from this list.</span></div>' +
      '</section>';
  }

  /* ---------- Detail ---------------------------------------------------- */

  function detail(m) {
    const v = verification(m);
    const consent = consentOf(m);
    const partner = v.partner;
    const group = v.group;
    const enrollment = v.enrollment;
    const policy = m.policyId ? D.policies.filter(p => p.id === m.policyId)[0] : null;
    const pkg = m.packageId ? D.packages.filter(p => p.id === m.packageId)[0] : null;
    const payments = D.payments.filter(p => p.memberId === m.id);
    const claims = D.claims.filter(c => c.memberId === m.id);
    const rewards = D.rewards.filter(r => r.memberId === m.id);
    const supportCase = D.cases.filter(c => c.memberId === m.id)[0] || null;

    const headerActions = (function () {
      let h = '';
      if (m.status === 'Invited') {
        h += ui.btn('Copy invite code', { variant: 'ghost', icon: 'clipboard', data: { act: 'members.copyCode', code: m.inviteCode || '' } });
        h += ui.btn('Resend invitation', { icon: 'mail', data: { act: 'members.resendInvite', id: m.id } });
      } else if (v.key === 'failure') {
        if (enrollment) h += ui.btn('Open enrollment', { variant: 'ghost', icon: 'clipboard', data: { go: 'enrollments', id: enrollment.id } });
        h += ui.btn('Retry KYC checks', { icon: 'refresh', data: { act: 'members.kycRetry', id: m.id } });
      } else if (v.key === 'pending') {
        if (enrollment) h += ui.btn('Open enrollment', { variant: 'ghost', icon: 'clipboard', data: { go: 'enrollments', id: enrollment.id } });
        h += ui.btn('Verify membership', { icon: 'shield', data: { act: 'members.verify', id: m.id } });
      } else {
        if (policy) h += ui.btn('Open policy', { icon: 'shield', data: { go: 'policies', id: policy.id } });
        if (group) h += ui.btn('Open group', { variant: 'ghost', icon: 'route', data: { go: 'groups', id: group.id } });
      }
      return h;
    })();

    let alertHtml = '';
    if (m.status === 'Grace') {
      alertHtml = ui.callout('Payment failed and the grace period is running. Cover ends ' + fmt.date(m.graceEnds) + ' unless a contribution is received.', { tone: 'warn', icon: 'alert', title: 'In grace period' });
    } else if (m.status === 'Lapsed') {
      alertHtml = ui.callout('Cover lapsed. ' + ui.esc(m.note || ''), { tone: 'warn', icon: 'alert', title: 'Policy lapsed' });
    } else if (m.status === 'Cancelled') {
      alertHtml = ui.callout(ui.esc(m.note || 'Membership cancelled.'), { tone: 'info', icon: 'info', title: 'Cancelled' });
    } else if (m.status === 'Invited') {
      alertHtml = ui.callout('Invitation sent ' + fmt.date(m.inviteSent) + '. The member must accept and complete identity checks before an application can start.', { tone: 'info', icon: 'mail', title: 'Invitation outstanding' });
    } else if (m.status === 'Application pending') {
      alertHtml = ui.callout('Application ' + ui.esc(m.enrollment || '') + ' is with underwriting. ' + (m.kyc === 'Referral' ? 'The membership referral needs a decision first.' : 'Cover activates on approval.'), { tone: 'warn', icon: 'clock', title: 'Application pending' });
    }

    /* Verification card */
    const statePill = function (key, label) {
      return ui.badge(label, v.key === key ? v.tone : 'neutral');
    };
    const stateRow = '<div class="tag-list" style="margin-bottom:10px">' +
      statePill('success', 'Success') + statePill('pending', 'Pending') + statePill('failure', 'Failure') +
      '</div><div class="note" style="margin-bottom:12px">PRD membership verification states. The current state is driven by the recorded KYC result and application status.</div>';

    const calloutTone = v.key === 'success' ? 'success' : (v.key === 'failure' ? '' : (v.invited ? 'info' : 'warn'));
    const calloutTitle = v.key === 'success' ? 'Success · membership verified'
      : (v.key === 'failure' ? 'Failure · verification rejected'
        : (v.invited ? 'Pending · invitation not accepted' : 'Pending · manual review'));
    const stateCallout = ui.callout(ui.esc(v.reason), { tone: calloutTone, icon: v.key === 'success' ? 'checkCircle' : (v.key === 'failure' ? 'alert' : 'clock'), title: calloutTitle });

    const timeline = ui.timeline([
      {
        label: 'Invitation or association reference',
        date: v.invited ? 'Invitation sent ' + fmt.date(m.inviteSent) : 'Captured at registration',
        done: true
      },
      {
        label: 'Membership lookup',
        date: v.invited ? 'Awaiting member acceptance' : ui.esc(v.reference),
        done: !v.invited
      },
      {
        label: 'Verification decision',
        date: v.key === 'success' ? stampLabel(v.checked) : (v.key === 'failure' ? 'Rejected · ' + stampLabel(v.checked) : (v.invited ? 'Not started' : 'Pending review' + (v.sla !== null ? ' · SLA ' + v.sla + 'h' : ''))),
        done: v.key === 'success',
        badge: ui.badge(v.label, v.tone)
      }
    ]);

    let verifyFoot;
    if (v.invited) {
      verifyFoot = ui.btn('Copy invite code', { variant: 'ghost', size: 'sm', icon: 'clipboard', data: { act: 'members.copyCode', code: m.inviteCode || '' } }) +
        ui.btn('Resend invitation', { size: 'sm', icon: 'mail', data: { act: 'members.resendInvite', id: m.id } });
    } else if (v.key === 'pending') {
      verifyFoot = ui.btn('Approve membership', { size: 'sm', icon: 'checkCircle', data: { act: 'members.approve', id: m.id } }) +
        ui.btn('Reject', { variant: 'ghost', size: 'sm', icon: 'x', data: { act: 'members.reject', id: m.id } }) +
        '<span class="spacer"></span><span class="note">Decision is written to the audit trail</span>';
    } else if (v.key === 'failure') {
      verifyFoot = ui.btn('Retry checks', { size: 'sm', icon: 'refresh', data: { act: 'members.kycRetry', id: m.id } });
    } else {
      verifyFoot = '<span class="note">Verified ' + stampLabel(v.checked) + '</span><span class="spacer"></span>' +
        (enrollment ? ui.btn('Open enrollment', { variant: 'ghost', size: 'sm', data: { go: 'enrollments', id: enrollment.id } }) : '');
    }

    const verificationCard =
      '<section class="card">' +
        '<div class="card-head"><div><h3>Membership verification</h3><small>Association membership and the recorded identity result</small></div>' +
          '<div class="spacer">' + ui.badge(v.label, v.tone) + '</div></div>' +
        '<div class="card-body">' +
          stateRow + stateCallout +
          '<div style="margin-top:14px">' + ui.kv([
            ['Association reference', ui.esc(v.reference)],
            ['Method', ui.esc(v.method)],
            ['Result', ui.badge(v.label, v.tone)],
            ['Checked', stampLabel(v.checked)]
          ], 'tight') + '</div>' +
          '<div style="margin-top:14px">' + timeline + '</div>' +
          (supportCase && v.key !== 'success'
            ? '<div class="row" style="margin-top:4px"><span class="note">Support case ' + ui.esc(supportCase.id) + ' tracks this referral.</span><span class="spacer"></span>' +
              ui.btn('Open case', { variant: 'ghost', size: 'sm', data: { go: 'support', id: supportCase.id } }) + '</div>'
            : '') +
        '</div>' +
        '<div class="card-foot">' + verifyFoot + '</div>' +
      '</section>';

    /* Details card */
    const detailsCard =
      '<section class="card">' +
        '<div class="card-head"><div><h3>Member details</h3><small>Identity, association and contact</small></div></div>' +
        '<div class="card-body">' +
          ui.kv([
            ['Member ID', '<span class="mono">' + ui.esc(m.id) + '</span>'],
            ['Phone', ui.esc(phoneFmt(m.phone))],
            ['Occupation', ui.esc(m.occupation || '—')],
            ['Partner', ui.esc(v.partner ? v.partner.short : 'Individual')],
            ['Group', ui.esc(group ? group.name : '—')],
            ['Joined', m.joined && m.joined !== '—' ? fmt.date(m.joined) : '—'],
            ['Invite code', m.inviteCode ? '<span class="mono">' + ui.esc(m.inviteCode) + '</span>' : '—'],
            ['Enrollment', enrollment ? '<span class="mono">' + ui.esc(enrollment.id) + '</span> · ' + ui.badge(enrollment.status, enrollment.status === 'Approved' ? 'success' : 'warn') : '—']
          ], 'tight') +
        '</div>' +
        '<div class="card-foot">' +
          (partner ? ui.btn('Open partner', { variant: 'ghost', size: 'sm', data: { go: 'partners', id: partner.id } }) : '') +
          (group ? ui.btn('Open group', { variant: 'ghost', size: 'sm', data: { go: 'groups', id: group.id } }) : '') +
          '<span class="spacer"></span><span class="note">Joined ' + (m.joined && m.joined !== '—' ? fmt.date(m.joined) : '—') + '</span>' +
        '</div>' +
      '</section>';

    /* KYC card */
    const retryBtn = (m.kyc === 'Referral' || m.kyc === 'Failed')
      ? ui.btn('Retry checks', { variant: 'ghost', size: 'sm', icon: 'refresh', data: { act: 'members.kycRetry', id: m.id } })
      : '';
    const kycCard =
      '<section class="card">' +
        '<div class="card-head"><div><h3>KYC &amp; eligibility</h3><small>Checks behind the identity result</small></div>' +
          '<div class="spacer">' + ui.badge(m.kyc, kycTone(m.kyc)) + '</div></div>' +
        '<div class="card-body">' +
          '<div class="list">' + kycChecks(m) + '</div>' +
          '<hr class="hr" style="margin:14px 0">' +
          ui.kv([
            ['Result', ui.badge(m.kyc, kycTone(m.kyc))],
            ['Reason', ui.esc(m.note || (m.kyc === 'Verified' ? 'All checks passed.' : 'Referral reasons recorded in the enrollment queue.'))],
            ['Package rules', pkg ? ui.esc(pkg.eligibility) : '—']
          ], 'tight') +
          '<div class="note" style="margin-top:10px">Rules are insurer-defined. A referral needs manual review; a failed check blocks cover until corrected.</div>' +
        '</div>' +
        '<div class="card-foot">' + (retryBtn || '<span class="note">No action required</span>') +
          '<span class="spacer"></span>' +
          (enrollment ? ui.btn('Open enrollment', { variant: 'quiet', size: 'sm', data: { go: 'enrollments', id: enrollment.id } }) : '') +
        '</div>' +
      '</section>';

    /* Consent card */
    const consentBody = consent
      ? ui.kv([
        ['Timestamp', fmt.dateTime(consent.at)],
        ['Version', ui.badge(consent.version, 'brand')],
        ['Channel', ui.badge(consent.channel, 'info')],
        ['Channel basis', ui.esc(consent.basis)],
        ['IP address', ui.esc(consent.ip)],
        ['Disclosures', ui.esc(consent.disclosures)],
        ['Policy reference', consent.policyId ? '<span class="mono">' + ui.esc(consent.policyId) + '</span>' : '—']
      ], 'tight') +
        '<div style="margin-top:12px">' + ui.callout('The member accepted version ' + ui.esc(consent.version) + ' before enrollment. A new disclosure version requires fresh consent.', { tone: 'success', icon: 'lock', title: 'Consent on file' }) + '</div>'
      : ui.empty('No consent on file', 'Consent is captured in the app before enrollment.') +
        '<div style="margin-top:12px">' + ui.callout('Enrollment cannot bind without a timestamped consent record.', { tone: 'warn', icon: 'alert' }) + '</div>';
    const consentCard =
      '<section class="card">' +
        '<div class="card-head"><div><h3>Consent record</h3><small>Timestamp, version, channel and IP address</small></div>' +
          '<div class="spacer">' + ui.badge(consent ? 'On file' : 'Missing', consent ? 'success' : 'warn') + '</div></div>' +
        '<div class="card-body">' + consentBody + '</div>' +
        '<div class="card-foot"><span class="note">Consent version IP-CONSENT-v3 is the current approved wording.</span></div>' +
      '</section>';

    /* Policy card */
    let policyBody;
    if (policy) {
      policyBody = ui.kv([
        ['Policy reference', '<span class="mono">' + ui.esc(policy.id) + '</span>'],
        ['Package', ui.esc(policy.packageName)],
        ['Premium', fmt.etb(policy.premium, { decimals: 0 }) + ' · monthly'],
        ['Sum assured', fmt.etb(policy.sumAssured, { decimals: 0 })],
        ['Start', fmt.date(policy.start)],
        ['Renewal date', fmt.date(policy.renewalDate)],
        ['Next due', policy.nextDue && policy.nextDue !== '—' ? fmt.date(policy.nextDue) + ' <span class="muted small">(' + fmt.rel(policy.nextDue) + ')</span>' : '—'],
        ['Auto-pay', policy.autoPay ? ui.badge('On', 'success') : ui.badge('Off', 'neutral')],
        ['Paid to date', fmt.date(policy.paidToDate)],
        ['Contributions', fmt.etb(policy.contribution, { decimals: 0 }) + ' lifetime']
      ], 'tight');
    } else {
      policyBody = ui.empty('No policy issued', m.status === 'Invited' ? 'A policy is created after the member accepts and enrolls.' : 'Cover has not been activated for this member.') +
        (enrollment ? '<div style="margin-top:12px">' + ui.callout('Enrollment ' + ui.esc(enrollment.id) + ' is ' + ui.esc(enrollment.status.toLowerCase()) + '.', { tone: 'info', icon: 'clipboard' }) + '</div>' : '');
    }
    const policyCard =
      '<section class="card">' +
        '<div class="card-head"><div><h3>Policy &amp; cover</h3><small>Authoritative insurer status</small></div>' +
          '<div class="spacer">' + (policy ? ui.statusBadge(policy.status) : ui.badge('Not issued', 'neutral')) + '</div></div>' +
        '<div class="card-body">' + policyBody + '</div>' +
        '<div class="card-foot">' +
          (policy ? ui.btn('Open policy', { variant: 'ghost', size: 'sm', icon: 'shield', data: { go: 'policies', id: policy.id } }) : '') +
          (enrollment ? ui.btn('Open enrollment', { variant: 'ghost', size: 'sm', icon: 'clipboard', data: { go: 'enrollments', id: enrollment.id } }) : '') +
          '<span class="spacer"></span><span class="note">Lifecycle actions live in Policies &amp; cover.</span>' +
        '</div>' +
      '</section>';

    /* Rewards & goals card */
    const rewardList = rewards.length
      ? '<div class="stat-strip" style="margin-bottom:6px">' +
        '<div><small>Rewards issued</small><b>' + rewards.length + '</b></div>' +
        '<div><small>Fulfilled</small><b>' + rewards.filter(r => r.status === 'Fulfilled').length + '</b></div>' +
        '<div><small>Pending</small><b>' + rewards.filter(r => r.status === 'Pending').length + '</b></div>' +
        '</div>' +
        '<div class="list">' + rewards.slice(0, 3).map(function (r) {
          return '<div class="list-row"><span class="li-ic">' + ui.icon('gift') + '</span>' +
            '<div class="li-main"><b>' + ui.esc(r.title) + '</b><small>' + ui.esc(r.category) + ' · expires ' + fmt.date(r.expires) + '</small></div>' +
            '<div class="li-right">' + ui.statusBadge(r.status) + '</div></div>';
        }).join('') + '</div>'
      : '<div class="note">No rewards issued to this member in the sample.</div>';

    const rewardsCard =
      '<section class="card">' +
        '<div class="card-head"><div><h3>Rewards &amp; goals</h3><small>Earned benefits and the savings-product boundary</small></div></div>' +
        '<div class="card-body">' + rewardList +
          '<hr class="hr" style="margin:14px 0">' +
          ui.callout('Goal tracking runs in the mobile app. Any monetary savings sit in a separate approved savings product — goal balances, contributions and withdrawal instructions are not held or synced by this portal.', { tone: 'info', icon: 'info', title: 'Goals are not synced here' }) +
        '</div>' +
        '<div class="card-foot">' +
          ui.btn('Open rewards', { variant: 'ghost', size: 'sm', icon: 'gift', data: { go: 'rewards' } }) +
          '<span class="spacer"></span><span class="note">Goal data is owned by the savings product, not the insurer portal.</span>' +
        '</div>' +
      '</section>';

    /* Payments preview */
    const paymentsCard =
      '<section class="card">' +
        '<div class="card-head"><div><h3>Payments</h3><small>' + (payments.length > 4 ? 'Latest 4 of ' + payments.length + ' contribution records' : payments.length + ' contribution record' + (payments.length === 1 ? '' : 's') + ' in the sample') + '</small></div>' +
          '<div class="spacer">' + ui.btn('Open payments', { variant: 'ghost', size: 'sm', data: { go: 'payments' } }) + '</div></div>' +
        '<div class="card-body tight">' +
          (payments.length
            ? '<div class="list">' + payments.slice(0, 4).map(function (pay) {
              return '<div class="list-row"><span class="li-ic">' + ui.icon('wallet') + '</span>' +
                '<div class="li-main"><b>' + fmt.etb(pay.amount, { decimals: 0 }) + '</b><small>Due ' + fmt.date(pay.dueDate) + ' · ' + ui.esc(pay.mpesaRef || '—') + '</small></div>' +
                '<div class="li-right">' + ui.statusBadge(pay.status) + '</div></div>';
            }).join('') + '</div>'
            : ui.empty('No payments yet', 'Contributions appear here once the policy is active.')) +
        '</div>' +
        '<div class="card-foot"><span class="note">Matched M-PESA contributions are reconciled to ' + (policy ? ui.esc(policy.id) : 'the policy') + '.</span></div>' +
      '</section>';

    /* Claims preview */
    const claimsCard =
      '<section class="card">' +
        '<div class="card-head"><div><h3>Claims</h3><small>' + (claims.length > 4 ? 'Latest 4 of ' + claims.length + ' claims' : claims.length + ' claim' + (claims.length === 1 ? '' : 's') + ' in the sample') + '</small></div>' +
          '<div class="spacer">' + ui.btn('Open claims', { variant: 'ghost', size: 'sm', data: { go: 'claims' } }) + '</div></div>' +
        '<div class="card-body tight">' +
          (claims.length
            ? '<div class="list">' + claims.slice(0, 4).map(function (c) {
              return '<div class="list-row"><span class="li-ic">' + ui.icon('file') + '</span>' +
                '<div class="li-main"><b>' + ui.esc(c.id) + '</b><small>' + ui.esc(c.type) + ' · ' + fmt.date(c.incident) + ' · ' + fmt.etb(c.benefit, { decimals: 0 }) + '</small></div>' +
                '<div class="li-right">' + ui.statusBadge(c.status) + ' ' +
                ui.btn('Open', { variant: 'quiet', size: 'sm', data: { go: 'claims', id: c.id } }) + '</div></div>';
            }).join('') + '</div>'
            : ui.empty('No claims filed', 'Claim history appears here once a claim is reported.')) +
        '</div>' +
        '<div class="card-foot"><span class="note">Claims are decided by the insurer; payouts are reconciled in Claims.</span></div>' +
      '</section>';

    return '' +
      '<div class="row" style="margin-bottom:12px">' +
        ui.btn('All members', { variant: 'quiet', size: 'sm', icon: 'arrowLeft', data: { go: 'members' } }) +
        '<span class="muted small">' + ui.esc(m.id) + '</span>' +
      '</div>' +

      '<div class="page-head">' +
        '<div><div class="row" style="align-items:flex-start;gap:14px">' +
          ui.av(m.name, { cls: 'lg' }) +
          '<div><h1>' + ui.esc(m.name) + '</h1>' +
            '<p>' + statusBadge(m.status) + ' <span class="muted">' + ui.esc(m.id + ' · ' + phoneFmt(m.phone) + ' · joined ' + (m.joined && m.joined !== '—' ? fmt.date(m.joined) : '—')) + '</span></p>' +
          '</div>' +
        '</div></div>' +
        '<div class="page-actions">' + headerActions + '</div>' +
      '</div>' +

      (alertHtml ? '<div style="margin-bottom:18px">' + alertHtml + '</div>' : '') +

      '<div class="grid c4">' +
        ui.kpi({ label: 'Monthly premium', value: fmt.num(m.premium), unit: 'ETB', icon: 'wallet', tint: 'red', foot: (policy ? ui.esc(policy.status) : 'Not yet paying') }) +
        ui.kpi({ label: 'Sum assured', value: fmt.compact(m.sumAssured), unit: 'ETB', icon: 'shield', tint: 'green', foot: ui.esc(m.packageName || 'No package') }) +
        ui.kpi({ label: 'Next due', value: m.nextDue && m.nextDue !== '—' ? fmt.date(m.nextDue) : '—', icon: 'calendar', tint: 'amber', foot: m.nextDue && m.nextDue !== '—' ? fmt.rel(m.nextDue) : 'No payment scheduled' }) +
        ui.kpi({ label: 'Rewards', value: rewards.length, icon: 'gift', tint: 'blue', foot: 'Issued in the sample' }) +
      '</div>' +

      '<div class="grid side" style="margin-top:18px">' + verificationCard + detailsCard + '</div>' +
      '<div class="grid side" style="margin-top:18px">' + kycCard + consentCard + '</div>' +
      '<div class="grid side" style="margin-top:18px">' + policyCard + rewardsCard + '</div>' +
      '<div class="grid side-even" style="margin-top:18px">' + paymentsCard + claimsCard + '</div>';
  }

  /* ---------- Modals & actions ----------------------------------------- */

  P.action('members.invite', function () {
    const partnerOptions = [{ value: '', label: 'No partner · self-registration' }]
      .concat(D.partners.map(p => ({ value: p.id, label: p.short + ' · ' + p.id })));
    const individualGroups = D.groups.filter(g => !g.partnerId);
    const initialGroups = individualGroups.length
      ? individualGroups.map(g => ({ value: g.id, label: g.name }))
      : [{ value: '', label: 'No group — assign later' }];
    P.modal({
      title: 'Invite a member',
      sub: 'The member starts as Invited with KYC not started. Registration and consent happen in the app.',
      wide: true,
      body: '<div class="form-grid">' +
        '<div class="full">' + ui.field({ label: 'Full name', id: 'mi-name', placeholder: 'e.g. Selam Bekele' }) + '</div>' +
        '<div class="field"><label for="mi-phone">Phone number</label>' +
          '<input id="mi-phone" type="tel" inputmode="numeric" placeholder="0712345678" autocomplete="off">' +
          '<small class="note">M-PESA number, 07 followed by 8 digits.</small>' +
          '<small class="err" id="mi-phone-err" style="display:none">Enter a valid M-PESA number: 07 followed by 8 digits.</small></div>' +
        ui.field({ label: 'Partner', id: 'mi-partner', options: partnerOptions, value: '' }) +
        ui.field({ label: 'Customer group', id: 'mi-group', options: initialGroups, value: '' }) +
        '<div class="full">' + ui.callout('Prototype: the member record, invite code and audit entry are created. No SMS is sent from this build.', { tone: 'info', icon: 'info', title: 'What happens' }) + '</div>' +
        '</div>',
      footer: '<button type="button" class="btn ghost" data-close="1">Cancel</button>' +
        ui.btn('Send invitation', { icon: 'mail', data: { act: 'members.inviteSubmit' } }),
      onMount(wrap) {
        const phone = wrap.querySelector('#mi-phone');
        const err = wrap.querySelector('#mi-phone-err');
        const phoneError = 'Enter a valid M-PESA number: 07 followed by 8 digits.';
        phone.addEventListener('input', function () {
          phone.style.borderColor = '';
          err.textContent = phoneError;
          err.style.display = 'none';
        });
        const partner = wrap.querySelector('#mi-partner');
        const group = wrap.querySelector('#mi-group');
        partner.addEventListener('change', function () {
          const pid = partner.value;
          const gs = pid ? D.groups.filter(g => g.partnerId === pid) : D.groups.filter(g => !g.partnerId);
          group.innerHTML = (gs.length ? gs : []).map(function (g) {
            return '<option value="' + ui.esc(g.id) + '">' + ui.esc(g.name) + '</option>';
          }).join('') + '<option value="">No group — assign later</option>';
        });
      }
    });
  });

  P.action('members.inviteSubmit', function () {
    const root = document.querySelector('.modal-wrap');
    if (!root) return;
    const name = String((root.querySelector('#mi-name') || {}).value || '').trim();
    const phoneEl = root.querySelector('#mi-phone');
    const phoneErr = root.querySelector('#mi-phone-err');
    const phone = String((phoneEl || {}).value || '').trim();
    if (!name) { P.toast('Enter the member name', 'err'); return; }
    if (!/^07\d{8}$/.test(phone)) {
      if (phoneErr) {
        phoneErr.textContent = 'Enter a valid M-PESA number: 07 followed by 8 digits.';
        phoneErr.style.display = 'block';
      }
      if (phoneEl) { phoneEl.style.borderColor = 'var(--Danger)'; phoneEl.focus(); }
      return;
    }
    if (D.members.some(m => m.phone === phone)) {
      if (phoneErr) {
        phoneErr.textContent = 'A member with this phone number already exists.';
        phoneErr.style.display = 'block';
      }
      if (phoneEl) { phoneEl.style.borderColor = 'var(--Danger)'; phoneEl.focus(); }
      return;
    }
    const partnerId = String((root.querySelector('#mi-partner') || {}).value || '') || null;
    const groupId = String((root.querySelector('#mi-group') || {}).value || '') || null;
    const group = groupId ? D.groups.filter(g => g.id === groupId)[0] : null;
    const partner = partnerId ? D.partners.filter(p => p.id === partnerId)[0] : null;
    const id = nextMemberId();
    const code = nextInviteCode();
    const record = {
      id: id, name: name, phone: phone, groupId: group ? group.id : null,
      groupName: group ? group.name : '—',
      partnerId: partner ? partner.id : (group ? group.partnerId : null),
      partnerName: partner ? partner.short : (group && group.partnerId ? (D.partners.filter(p => p.id === group.partnerId)[0] || {}).short : 'Individual'),
      packageId: 'PKG-ESS', packageName: 'Essential',
      status: 'Invited', kyc: 'Not started', joined: '—', consentAt: null, consentBy: '—',
      policyId: null, premium: 150, sumAssured: 50000, nextDue: '—', autoPay: false,
      occupation: group ? group.occupation : '—', claims: 0, rewards: 0,
      lastPayment: '—', paymentStatus: '—', inviteCode: code, inviteSent: D.TODAY,
      note: 'Invited from the portal on ' + fmt.date(D.TODAY) + '. KYC and consent are completed in the app.',
      initials: fmt.initials(name)
    };
    P.store.add('members', record, { action: 'Invited member', note: 'Invitation created · ' + code });
    P.closeModal();
    P.go('members', id);
  });

  P.action('members.verify', function (d) {
    const m = memberById(d.id);
    if (!m) return;
    const v = verification(m);
    P.modal({
      title: 'Verify membership · ' + m.name,
      sub: 'Confirm the association reference and recorded identity result before approving.',
      body: '<div class="stack" style="gap:14px">' +
        ui.callout(ui.esc(v.reason), { tone: 'warn', icon: 'clock', title: 'Pending manual review' }) +
        ui.kv([
          ['Member', ui.esc(m.name) + ' · ' + ui.esc(m.id)],
          ['Association reference', ui.esc(v.reference)],
          ['Method', ui.esc(v.method)],
          ['KYC result', ui.badge(m.kyc, kycTone(m.kyc))],
          ['Enrollment SLA', v.sla !== null ? v.sla + 'h' : '—']
        ], 'tight') +
        ui.callout('Approving confirms membership only. Cover still requires an underwriting decision in Enrollments.', { tone: 'info', icon: 'info', title: 'Scope of this decision' }) +
        '</div>',
      footer: '<button type="button" class="btn ghost" data-close="1">Close</button>' +
        ui.btn('Reject', { variant: 'ghost', icon: 'x', data: { act: 'members.reject', id: m.id } }) +
        ui.btn('Approve membership', { icon: 'checkCircle', data: { act: 'members.approve', id: m.id } })
    });
  });

  P.action('members.approve', function (d) {
    const m = memberById(d.id);
    if (!m) return;
    const changes = {
      kyc: 'Verified',
      kycCheckedAt: stamp(),
      note: 'Membership verified manually on ' + fmt.date(D.TODAY) + '. Cover remains subject to the underwriting decision.'
    };
    if (m.status === 'Application pending') changes.status = 'Application pending';
    P.store.patch('members', m.id, changes, {
      action: 'Approved membership verification',
      beforeKey: 'kyc', after: 'Verified', afterKey: 'kyc',
      note: 'Membership verified · awaiting enrollment decision'
    });
    P.closeModal();
  });

  P.action('members.reject', function (d) {
    const m = memberById(d.id);
    if (!m) return;
    P.modal({
      title: 'Reject membership verification',
      sub: 'Record the reason. The member stays in the application queue with a failed KYC result so underwriting can see why.',
      body: '<div class="stack" style="gap:14px">' +
        ui.field({
          label: 'Reason', id: 'mr-reason',
          options: ['Fayda mismatch', 'Not a member of the association', 'Duplicate record', 'Incomplete identity document', 'Other']
        }) +
        ui.field({ label: 'Note', id: 'mr-note', type: 'textarea', placeholder: 'Optional context for the audit trail.' }) +
        ui.callout('This records a failure and does not cancel the member. Underwriting still owns the enrollment decision.', { tone: 'warn', icon: 'alert' }) +
        '</div>',
      footer: '<button type="button" class="btn ghost" data-close="1">Cancel</button>' +
        ui.btn('Reject verification', { variant: 'danger', data: { act: 'members.rejectNow', id: m.id } })
    });
  });

  P.action('members.rejectNow', function (d) {
    const m = memberById(d.id);
    const root = document.querySelector('.modal-wrap');
    if (!m || !root) return;
    const reason = String((root.querySelector('#mr-reason') || {}).value || 'Verification rejected');
    const note = String((root.querySelector('#mr-note') || {}).value || '').trim();
    const text = 'Membership verification rejected on ' + fmt.date(D.TODAY) + ' — ' + reason + (note ? ' (' + note + ')' : '') + '.';
    P.store.patch('members', m.id, { kyc: 'Failed', kycCheckedAt: stamp(), note: text }, {
      action: 'Rejected membership verification',
      beforeKey: 'kyc', after: 'Failed', afterKey: 'kyc',
      note: 'Membership verification rejected'
    });
    P.closeModal();
  });

  P.action('members.kycRetry', function (d) {
    const m = memberById(d.id);
    if (!m) return;
    const next = m.kyc === 'Failed' ? 'Referral' : m.kyc;
    P.store.patch('members', m.id, {
      kyc: next,
      kycAttempts: (m.kycAttempts || 1) + 1,
      kycCheckedAt: stamp(),
      note: 'KYC re-check requested on ' + fmt.date(D.TODAY) + ' · attempt ' + ((m.kycAttempts || 1) + 1) + (next === 'Referral' ? ' · referral queued for manual review.' : ' · awaiting identity response.')
    }, {
      action: 'Requested KYC re-check',
      beforeKey: 'kyc', after: next, afterKey: 'kyc',
      note: next === 'Referral' ? 'Re-check queued for manual review · SLA 18h' : 'KYC re-check queued'
    });
  });

  P.action('members.resendInvite', function (d) {
    const m = memberById(d.id);
    if (!m) return;
    P.store.patch('members', m.id, { inviteSent: D.TODAY }, {
      action: 'Re-queued invitation',
      beforeKey: 'inviteSent', after: D.TODAY, afterKey: 'inviteSent',
      note: 'Invitation re-queued for ' + phoneFmt(m.phone) + ' · prototype does not send SMS'
    });
  });

  P.action('members.copyCode', function (d) {
    const code = d.code || '';
    if (!code) { P.toast('No invite code on this member', 'err'); return; }
    function fallback() { P.toast('Copy unavailable — select ' + code + ' manually', 'err'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(function () {
        P.toast('Invite code copied · ' + code);
      }).catch(fallback);
    } else fallback();
  });

  P.action('members.clearFilters', function () {
    P.setFilter(KEY, { q: '', partner: '', status: '', kyc: '', package: '', page: 1 });
  });

  /* ---------- View ------------------------------------------------------ */

  function render(ctx) {
    if (ctx && ctx.id) {
      const m = memberById(ctx.id);
      if (!m) {
        return '<div class="page-head"><div><h1>Member not found</h1><p>No member record matches ' + ui.esc(ctx.id) + '.</p></div>' +
          '<div class="page-actions">' + ui.btn('All members', { variant: 'ghost', icon: 'arrowLeft', data: { go: 'members' } }) + '</div></div>' +
          ui.empty('Unknown member', 'Pick a member from the directory to continue.');
      }
      return detail(m);
    }
    return list();
  }

  P.views.members = {
    title: 'Members',
    render,
    mount(root) {
      root.querySelectorAll('tr[data-row]').forEach(function (tr) {
        tr.addEventListener('click', function (e) {
          if (e.target.closest('button, a, input, select')) return;
          const key = tr.getAttribute('data-row');
          if (key) P.go('members', key);
        });
      });
    }
  };
})();
