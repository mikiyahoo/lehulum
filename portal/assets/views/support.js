/* Support cases — queue, conversation, ownership and SLA (FR-18) */
(function () {
  'use strict';
  const P = window.Portal, ui = P.ui, fmt = P.fmt, D = P.data;

  const STATUSES = ['Open', 'Escalated', 'Resolved'];
  const PRIORITIES = ['High', 'Medium', 'Low'];
  const CHANNELS = ['App', 'USSD', 'Assisted'];
  const MONTHS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };

  /* Filter state is created once; render only reads it (P.filters merges defaults on every call). */
  P.filters('support', { status: 'All', priority: 'All', owner: 'All', channel: 'All' });
  function filters() { return P.filters('support'); }

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function sum(arr) { return (arr || []).reduce(function (a, b) { return a + b; }, 0); }

  function owners() {
    const seen = {};
    D.cases.forEach(function (c) { if (c.owner) seen[c.owner] = 1; });
    return Object.keys(seen).sort();
  }

  function parseMessageStamp(stamp, opened) {
    const m = /^(\d{1,2})\s+([A-Z][a-z]{2})\s+(\d{1,2}):(\d{2})$/.exec(String(stamp || '').trim());
    if (!m || !MONTHS[m[2]]) return null;
    const year = String(opened || D.TODAY).slice(0, 4);
    const d = new Date(year + '-' + pad(MONTHS[m[2]]) + '-' + pad(Number(m[1])) + 'T' + pad(Number(m[3])) + ':' + pad(Number(m[4])) + ':00');
    return isNaN(d) ? null : d;
  }

  function firstResponseHours(c) {
    const first = (c.messages || []).find(function (m) { return m.by !== 'Member'; });
    if (!first) return null;
    const opened = new Date(String(c.opened).replace(' ', 'T'));
    const reply = parseMessageStamp(first.at, c.opened);
    if (isNaN(opened) || !reply) return null;
    return Math.max(0, (reply - opened) / 3600000);
  }

  function hoursLabel(hours) {
    if (hours === null || hours === undefined) return '—';
    if (hours < 1) return Math.max(1, Math.round(hours * 60)) + 'm';
    return (hours < 10 ? hours.toFixed(1) : String(Math.round(hours))) + 'h';
  }

  function avgFirstResponse() {
    const values = D.cases.map(firstResponseHours).filter(function (v) { return v !== null; });
    return values.length ? sum(values) / values.length : null;
  }

  function respondedCount() {
    return D.cases.filter(function (c) { return firstResponseHours(c) !== null; }).length;
  }

  function ageHours(c) {
    const opened = new Date(String(c.opened).replace(' ', 'T'));
    if (isNaN(opened)) return 0;
    return Math.max(0, (new Date(D.TODAY + 'T09:30:00') - opened) / 3600000);
  }

  function ageLabel(c) {
    const h = ageHours(c);
    if (h < 24) return Math.round(h) + 'h';
    return (h / 24).toFixed(1) + 'd';
  }

  function slaBadge(sla) {
    if (sla === 'Breached') return ui.badge(sla, 'danger');
    if (sla === 'Resolved') return ui.badge(sla, 'success');
    if (/^(\d+)h/.test(sla)) return ui.badge(sla, 'warn');
    return ui.badge(sla, 'info');
  }

  function priorityBadge(priority) {
    const tone = priority === 'High' ? 'danger' : (priority === 'Medium' ? 'warn' : 'neutral');
    return ui.badge(priority, tone);
  }

  function byInitials(by) {
    return String(by || '?').replace(/·/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2)
      .map(function (w) { return w[0]; }).join('').toUpperCase();
  }

  function nowClock() { return new Date().toTimeString().slice(0, 5); }
  function nowStamp() {
    const parts = fmt.date(D.TODAY).split(' ');
    return parts[0] + ' ' + parts[1] + ' ' + nowClock();
  }

  function memberOf(c) { return D.members.find(function (m) { return m.id === c.memberId; }); }

  function filteredCases() {
    const f = filters();
    return D.cases.filter(function (c) {
      return (f.status === 'All' || c.status === f.status) &&
        (f.priority === 'All' || c.priority === f.priority) &&
        (f.owner === 'All' || c.owner === f.owner) &&
        (f.channel === 'All' || c.channel === f.channel);
    }).sort(function (a, b) { return String(b.opened).localeCompare(String(a.opened)); });
  }

  function selectOptions(allLabel, values) {
    return [{ value: 'All', label: allLabel }].concat(values.map(function (v) { return { value: v, label: v }; }));
  }

  /* ---------- list ------------------------------------------------------ */
  function kpiStrip() {
    const open = D.cases.filter(function (c) { return c.status === 'Open'; }).length;
    const escalated = D.cases.filter(function (c) { return c.status === 'Escalated'; }).length;
    const breached = D.cases.filter(function (c) { return c.sla === 'Breached' && c.status !== 'Resolved'; }).length;
    const avg = avgFirstResponse();
    return '<div class="grid c4">' +
      ui.kpi({
        label: 'Open cases', value: fmt.num(open), icon: 'support', tint: 'red',
        foot: (open + escalated) + ' active · ' + D.cases.length + ' total'
      }) +
      ui.kpi({
        label: 'Escalated', value: fmt.num(escalated), icon: 'alert', tint: 'amber',
        foot: escalated ? 'With insurer operations' : 'Nothing escalated'
      }) +
      ui.kpi({
        label: 'Breached SLA', value: fmt.num(breached), icon: 'clock', tint: 'red',
        foot: 'Past the case response target'
      }) +
      ui.kpi({
        label: 'Avg first response', value: hoursLabel(avg), icon: 'trending', tint: 'green',
        foot: respondedCount() + ' cases with a staff reply'
      }) +
      '</div>';
  }

  function caseTable(list) {
    if (!list.length) {
      return '<div class="table-wrap"><table class="tbl"><thead><tr><th>Case</th><th>Member</th><th>Topic</th><th>Channel</th><th>Opened</th><th>Owner</th><th>SLA</th><th>Status</th></tr></thead>' +
        '<tbody><tr><td colspan="8">' + ui.empty('No cases match these filters', 'Reset a filter or open a new case.') + '</td></tr></tbody></table></div>';
    }
    const rows = list.map(function (c) {
      const m = memberOf(c);
      return '<tr class="clickable" data-go="support" data-id="' + ui.esc(c.id) + '">' +
        '<td class="nowrap">' + ui.cellMain('<span class="mono">' + ui.esc(c.id) + '</span>', priorityBadge(c.priority)) + '</td>' +
        '<td>' + ui.cellMain(ui.esc(c.memberName), ui.esc(m ? m.phone : '—'), { avatar: c.memberName }) + '</td>' +
        '<td><b style="font-size:12.5px">' + ui.esc(c.topic) + '</b></td>' +
        '<td>' + ui.badge(c.channel, 'neutral') + '</td>' +
        '<td class="nowrap"><span style="font-size:12px">' + fmt.dateTime(c.opened) + '</span></td>' +
        '<td><span style="font-size:12px">' + ui.esc(c.owner) + '</span></td>' +
        '<td>' + slaBadge(c.sla) + '</td>' +
        '<td>' + ui.statusBadge(c.status) + '</td>' +
        '</tr>';
    }).join('');
    return '<div class="table-wrap"><table class="tbl"><thead><tr>' +
      '<th>Case</th><th>Member</th><th>Topic</th><th>Channel</th><th>Opened</th><th>Owner</th><th>SLA</th><th>Status</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  /* ---------- detail ---------------------------------------------------- */
  function notFound(id) {
    return '<div class="page-head"><div><h1>Case not found</h1><p>' + ui.esc(id) + ' is not in the support queue.</p></div>' +
      '<div class="page-actions">' + ui.btn('All cases', { variant: 'ghost', icon: 'arrowLeft', data: { go: 'support' } }) + '</div></div>' +
      ui.card({ body: ui.empty('No such case', 'The reference may have been mistyped. Use the case queue to find it.') });
  }

  function conversationCard(c) {
    const messages = c.messages || [];
    const bubbles = messages.length ? messages.map(function (m) {
      const isMember = m.by === 'Member';
      return '<div style="display:flex;gap:10px;' + (isMember ? '' : 'flex-direction:row-reverse;') + '">' +
        ui.av(m.by, { cls: isMember ? 'green' : 'violet', initials: byInitials(m.by) }) +
        '<div style="max-width:78%;background:' + (isMember ? 'var(--Field)' : 'var(--Primary-Light)') +
          ';border:1px solid ' + (isMember ? 'var(--Border-Soft)' : '#FFD5D7') + ';border-radius:12px;padding:10px 12px">' +
          '<div class="row" style="gap:8px;flex-wrap:wrap"><b style="font-size:12px">' + ui.esc(m.by) + '</b>' +
          '<span class="muted small">' + ui.esc(m.at) + '</span></div>' +
          '<div style="font-size:12.5px;line-height:1.55;margin-top:3px">' + ui.esc(m.text) + '</div>' +
        '</div></div>';
    }).join('') : ui.empty('No messages yet', 'Send the first reply to start the thread.');

    return ui.card({
      title: 'Conversation',
      sub: messages.length + ' message' + (messages.length === 1 ? '' : 's') + ' · ' + ui.esc(c.channel) + ' case',
      body: '<div class="stack" style="gap:12px">' + bubbles + '</div>'
    });
  }

  function replyCard(c) {
    return ui.card({
      title: 'Reply',
      sub: 'Replies are appended to the thread and written to the audit trail',
      body:
        ui.field({
          label: 'Reply to ' + ui.esc(c.memberName),
          id: 'case-reply', type: 'textarea',
          placeholder: 'Type the response the member will see…'
        }) +
        '<div class="row wrap" style="margin-top:10px">' +
          '<label class="check"><input type="checkbox" id="case-resolve"> <span>Mark resolved after sending</span></label>' +
          '<span class="spacer"></span>' +
          ui.btn('Send reply', { icon: 'mail', data: { act: 'support.reply', id: c.id } }) +
        '</div>'
    });
  }

  function memberCard(c) {
    const m = memberOf(c);
    if (!m) {
      return ui.card({ title: 'Member context', sub: ui.esc(c.memberId), body: ui.empty('Member record missing', 'The member linked to this case could not be loaded.') });
    }
    const policy = m.policyId
      ? '<a class="link mono" href="#/policies/' + ui.esc(m.policyId) + '">' + ui.esc(m.policyId) + '</a>'
      : '—';
    return ui.card({
      title: 'Member context',
      sub: ui.esc(m.id) + ' · ' + ui.esc(m.occupation || 'Member'),
      actions: ui.btn('Profile', { variant: 'ghost', size: 'sm', icon: 'external', data: { go: 'members', id: m.id } }),
      body:
        '<div class="row" style="gap:11px;margin-bottom:14px">' +
          ui.av(m.name, { cls: 'lg' }) +
          '<div style="min-width:0"><b style="font-size:14px">' + ui.esc(m.name) + '</b>' +
          '<div class="note">' + ui.esc(m.partnerName || 'Individual') + '</div></div>' +
        '</div>' +
        ui.kv([
          ['Policy', policy],
          ['Phone', '<span class="mono">' + ui.esc(m.phone) + '</span>'],
          ['KYC', ui.statusBadge(m.kyc)],
          ['Cover', ui.statusBadge(m.status)],
          ['Package', ui.esc(m.packageName)],
          ['Group', ui.esc(m.groupName)]
        ], 'tight')
    });
  }

  function slaCard(c) {
    const last = (c.messages || [])[(c.messages || []).length - 1];
    return ui.card({
      title: 'SLA & ownership',
      body:
        '<div class="row" style="margin-bottom:14px;align-items:flex-start">' +
          '<div><div class="note">SLA status</div><div style="margin-top:4px">' + slaBadge(c.sla) + '</div></div>' +
          '<span class="spacer"></span>' +
          '<div style="text-align:right"><div class="note">Open for</div><b>' + ageLabel(c) + '</b></div>' +
        '</div>' +
        ui.kv([
          ['Owner', ui.esc(c.owner)],
          ['Priority', priorityBadge(c.priority)],
          ['Opened', fmt.dateTime(c.opened)],
          ['First response', hoursLabel(firstResponseHours(c))],
          ['Messages', String((c.messages || []).length)],
          ['Last activity', last ? ui.esc(last.at) : '—']
        ], 'tight') +
        (c.sla === 'Breached' && c.status !== 'Resolved'
          ? '<div style="margin-top:14px">' + ui.callout('The response target is breached. Escalate to the insurer operations desk and record a recovery note in the thread.', { tone: 'warn', icon: 'alert', title: 'SLA breach' }) + '</div>'
          : '')
    });
  }

  function detail(id) {
    const c = P.store.find('cases', id);
    if (!c) return notFound(id);

    const actions =
      ui.btn('All cases', { variant: 'ghost', icon: 'arrowLeft', data: { go: 'support' } }) +
      ui.btn('Reassign', { variant: 'ghost', icon: 'users', data: { act: 'support.reassign', id: c.id } }) +
      (c.status === 'Open' ? ui.btn('Escalate', { variant: 'ghost', icon: 'alert', data: { act: 'support.escalate', id: c.id } }) : '') +
      (c.status !== 'Resolved' ? ui.btn('Resolve case', { icon: 'check', data: { act: 'support.resolve', id: c.id } }) : '');

    return '' +
      '<div class="page-head">' +
        '<div>' +
          '<div class="row wrap" style="gap:10px;margin-bottom:4px">' +
            '<h1 style="line-height:1.1">' + ui.esc(c.id) + '</h1>' +
            ui.statusBadge(c.status) +
            priorityBadge(c.priority) +
          '</div>' +
          '<p>' + ui.esc(c.topic) + ' · ' + ui.esc(c.channel) + ' · opened ' + fmt.dateTime(c.opened) + ' · owned by ' + ui.esc(c.owner) + '</p>' +
        '</div>' +
        '<div class="page-actions">' + actions + '</div>' +
      '</div>' +
      '<div class="grid side">' +
        '<div class="stack">' + conversationCard(c) + replyCard(c) + '</div>' +
        '<div class="stack">' + memberCard(c) + slaCard(c) + '</div>' +
      '</div>';
  }

  /* ---------- page ------------------------------------------------------ */
  function render(ctx) {
    if (ctx && ctx.id) return detail(ctx.id);

    const f = filters();
    const list = filteredCases();
    const per = 10;
    const pages = Math.max(1, Math.ceil(list.length / per));
    const page = Math.min(Math.max(1, Number(f.page) || 1), pages);
    const shown = list.slice((page - 1) * per, page * per);

    return '' +
      '<div class="page-head">' +
        '<div><h1>Support cases</h1><p>Case reference, ownership and SLA for every member conversation. Cases arrive from the app, USSD and partner desks; replies and decisions write to the audit trail.</p></div>' +
        '<div class="page-actions">' +
          ui.btn('New case', { icon: 'plus', data: { act: 'support.new' } }) +
        '</div>' +
      '</div>' +
      kpiStrip() +
      '<div style="margin-top:18px">' +
        ui.filters({
          key: 'support',
          selects: [
            { key: 'status', value: f.status, options: selectOptions('All statuses', STATUSES) },
            { key: 'priority', value: f.priority, options: selectOptions('All priorities', PRIORITIES) },
            { key: 'owner', value: f.owner, options: selectOptions('All owners', owners()) },
            { key: 'channel', value: f.channel, options: selectOptions('All channels', CHANNELS) }
          ],
          right: '<span class="small muted">' + list.length + ' of ' + D.cases.length + ' cases</span>'
        }) +
      '</div>' +
      '<div style="margin-top:12px">' +
        ui.card({
          title: 'Case queue', sub: 'Most recently opened first · ' + list.length + ' matching case' + (list.length === 1 ? '' : 's'),
          tight: true,
          body: caseTable(shown) + '<div style="padding:0 14px 8px">' +
            ui.pager({ total: list.length, page: page, per: per, key: 'support' }) + '</div>'
        }) +
      '</div>';
  }

  /* ---------- actions --------------------------------------------------- */
  P.action('support.reply', function (d) {
    const c = P.store.find('cases', d.id);
    if (!c) return;
    const ta = document.getElementById('case-reply');
    const text = ta ? ta.value.trim() : '';
    if (!text) {
      P.toast('Write a reply before sending', 'err');
      if (ta) ta.focus();
      return;
    }
    const resolved = !!(document.getElementById('case-resolve') || {}).checked;
    const nextStatus = resolved ? 'Resolved' : c.status;
    const messages = (c.messages || []).concat([{ by: P.state.user.name, at: nowStamp(), text: text }]);
    P.store.patch('cases', d.id, { messages: messages, status: nextStatus }, {
      action: resolved ? 'Replied and resolved support case' : 'Replied to support case',
      note: resolved ? 'Reply sent · case resolved' : 'Reply sent',
      beforeKey: 'status', after: nextStatus, afterKey: 'status'
    });
  });

  P.action('support.escalate', function (d) {
    const c = P.store.find('cases', d.id);
    if (!c) return;
    if (c.status === 'Resolved') { P.toast('Resolved cases cannot be escalated', 'err'); return; }
    if (c.status === 'Escalated') { P.toast('Case is already escalated'); return; }
    const messages = (c.messages || []).concat([{
      by: 'Insurer · Operations', at: nowStamp(),
      text: 'Case escalated to insurer operations. Priority set to High.'
    }]);
    P.store.patch('cases', d.id, { status: 'Escalated', priority: 'High', messages: messages }, {
      action: 'Escalated support case',
      note: 'Case escalated · priority High',
      beforeKey: 'status', after: 'Escalated', afterKey: 'status'
    });
  });

  P.action('support.resolve', function (d) {
    const c = P.store.find('cases', d.id);
    if (!c) return;
    if (c.status === 'Resolved') { P.toast('Case is already resolved'); return; }
    P.modal({
      title: 'Resolve case',
      sub: ui.esc(c.id) + ' · ' + ui.esc(c.memberName),
      body:
        ui.callout('Resolving closes the case for the member and records the decision, actor and previous status in the audit trail.', { tone: 'info', icon: 'info', title: 'Closure' }) +
        '<div style="margin-top:12px">' +
          ui.field({ label: 'Closure note', id: 'case-resolution', type: 'textarea', placeholder: 'Optional note appended to the thread…' }) +
        '</div>',
      footer:
        ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Resolve case', { icon: 'check', data: { act: 'support.resolve.save', id: c.id } })
    });
  });

  P.action('support.resolve.save', function (d) {
    const c = P.store.find('cases', d.id);
    if (!c) return;
    const noteEl = document.getElementById('case-resolution');
    const note = noteEl ? noteEl.value.trim() : '';
    const messages = (c.messages || []).concat([{
      by: P.state.user.name, at: nowStamp(),
      text: note ? 'Case resolved. ' + note : 'Case resolved.'
    }]);
    P.store.patch('cases', d.id, { status: 'Resolved', messages: messages }, {
      action: 'Resolved support case',
      note: 'Case ' + d.id + ' resolved',
      beforeKey: 'status', after: 'Resolved', afterKey: 'status'
    });
    P.closeModal();
  });

  P.action('support.reassign', function (d) {
    const c = P.store.find('cases', d.id);
    if (!c) return;
    P.modal({
      title: 'Reassign case',
      sub: ui.esc(c.id) + ' · ' + ui.esc(c.memberName),
      body: ui.field({
        label: 'Owner', id: 'reassign-owner', options: owners(), value: c.owner,
        hint: 'Choose the desk that will carry the conversation and SLA.'
      }),
      footer:
        ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Reassign', { icon: 'users', data: { act: 'support.reassign.save', id: c.id } })
    });
  });

  P.action('support.reassign.save', function (d) {
    const sel = document.getElementById('reassign-owner');
    const owner = sel ? sel.value : '';
    if (!owner) { P.toast('Choose an owner', 'err'); return; }
    P.store.patch('cases', d.id, { owner: owner }, {
      action: 'Reassigned support case',
      note: 'Case assigned to ' + owner,
      beforeKey: 'owner', after: owner, afterKey: 'owner'
    });
    P.closeModal();
  });

  function channelFor(member) {
    const by = String(member.consentBy || '');
    if (by.indexOf('USSD') >= 0) return 'USSD';
    if (by.indexOf('Assisted') >= 0) return 'Assisted';
    return 'App';
  }

  function ownerFor(topic) {
    const t = String(topic || '').toLowerCase();
    if (/claim/.test(t)) return 'Insurer · Claims desk';
    if (/payment|debit|premium|refund/.test(t)) return 'M-PESA Ops · Wallet';
    if (/kyc|identity|fayda|verification/.test(t)) return 'M-PESA Ops · KYC';
    if (/reward|bundle|coupon|voucher/.test(t)) return 'M-PESA Ops · Rewards';
    if (/enrol|underwrit|eligib/.test(t)) return 'Insurer · Underwriting';
    return 'Insurer · Service desk';
  }

  function nextCaseId() {
    let max = 4474;
    D.cases.forEach(function (c) {
      const m = /^IP-CASE-(\d+)$/.exec(c.id);
      if (m) max = Math.max(max, Number(m[1]));
    });
    return 'IP-CASE-' + String(max + 1).padStart(4, '0');
  }

  P.action('support.new', function () {
    const memberOptions = D.members.slice().sort(function (a, b) {
      return a.name.localeCompare(b.name);
    }).map(function (m) {
      return { value: m.id, label: m.name + ' · ' + m.phone };
    });

    P.modal({
      title: 'New support case',
      sub: 'The case opens with the member’s first message and is assigned by topic.',
      wide: true,
      body:
        '<div class="stack" style="gap:12px">' +
          ui.field({ label: 'Find member', id: 'nc-search', placeholder: 'Name, phone or member ID' }) +
          ui.field({ label: 'Member', id: 'nc-member', options: memberOptions }) +
          '<div class="form-grid">' +
            ui.field({ label: 'Topic', id: 'nc-topic', placeholder: 'e.g. Payment · failed debit' }) +
            ui.field({ label: 'Priority', id: 'nc-priority', options: PRIORITIES, value: 'Medium' }) +
          '</div>' +
          ui.field({ label: 'Description', id: 'nc-desc', type: 'textarea', placeholder: 'What does the member need?', hint: 'Becomes the first message in the thread.' }) +
        '</div>',
      footer:
        ui.btn('Cancel', { variant: 'ghost', attrs: 'data-close="1"' }) +
        ui.btn('Open case', { icon: 'plus', data: { act: 'support.new.save' } }),
      onMount: function (wrap) {
        const search = wrap.querySelector('#nc-search');
        const sel = wrap.querySelector('#nc-member');
        if (!search || !sel) return;
        search.addEventListener('input', function () {
          const q = this.value.trim().toLowerCase();
          const hits = D.members.filter(function (m) {
            return !q || (m.name + ' ' + m.phone + ' ' + m.id).toLowerCase().indexOf(q) >= 0;
          });
          sel.textContent = '';
          hits.forEach(function (m) {
            const opt = document.createElement('option');
            opt.value = m.id;
            opt.textContent = m.name + ' · ' + m.phone;
            sel.appendChild(opt);
          });
        });
      }
    });
  });

  P.action('support.new.save', function () {
    const memberEl = document.getElementById('nc-member');
    const topicEl = document.getElementById('nc-topic');
    const priorityEl = document.getElementById('nc-priority');
    const descEl = document.getElementById('nc-desc');
    const member = memberEl ? D.members.find(function (m) { return m.id === memberEl.value; }) : null;
    const topic = topicEl ? topicEl.value.trim() : '';
    const priority = priorityEl ? priorityEl.value : 'Medium';
    const description = descEl ? descEl.value.trim() : '';

    if (!member) { P.toast('Choose a member', 'err'); return; }
    if (!topic) { P.toast('Add a topic for the case', 'err'); if (topicEl) topicEl.focus(); return; }

    const id = nextCaseId();
    const sla = priority === 'High' ? '8h left' : (priority === 'Medium' ? '2d left' : '3d left');
    const rec = {
      id: id,
      memberId: member.id,
      memberName: member.name,
      topic: topic,
      channel: channelFor(member),
      opened: D.TODAY + ' ' + nowClock(),
      owner: ownerFor(topic),
      sla: sla,
      status: 'Open',
      priority: priority,
      messages: [{ by: 'Member', at: nowStamp(), text: description || topic }]
    };
    P.closeModal();
    P.store.add('cases', rec, { action: 'Opened support case', note: 'Case ' + id + ' opened' });
    P.go('support', id);
  });

  P.views.support = { title: 'Support cases', render };
})();
