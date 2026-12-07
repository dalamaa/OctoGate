import { CONDITION_TYPES, decide, presets } from './demo-rules.mjs';

(function runPublicDemo() {
  const storageKey = 'octogate.publicDemo.v2';
  const names = { atlas: 'Atlas', nova: 'Nova', orion: 'Orion' };
  const strategies = { atlas: 'Momentum', nova: 'Mean reversion', orion: 'Periodic buying' };
  let ids = Object.keys(names);
  const money = cents => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
  const safe = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  function avatarArt(style) {
    const index = Math.max(1, Math.min(5, Number(style) || 1)) - 1;
    const antenna = ['M24 12V5m-4 0h8', 'M24 12V4m0 0 5 4', 'M24 12V5m0 0-5 4', 'M18 12 15 5m15 7 3-7', 'M24 12V4m-5 3 5-3 5 3'][index];
    const eyes = ['<circle cx="17" cy="25" r="2"/><circle cx="31" cy="25" r="2"/>', '<path d="M14 25h7m6 0h7"/>', '<circle cx="17" cy="25" r="3"/><circle cx="31" cy="25" r="3"/>', '<path d="m14 26 4-3 4 3m4 0 4-3 4 3"/>', '<rect x="14" y="22" width="8" height="6" rx="2"/><rect x="26" y="22" width="8" height="6" rx="2"/>'][index];
    return `<svg class="robot-illustration" viewBox="0 0 48 48" fill="none" focusable="false"><path d="${antenna}" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="5" y="17" width="38" height="27" rx="9" fill="currentColor" opacity=".18"/><rect x="7" y="14" width="34" height="26" rx="8" fill="white" stroke="currentColor" stroke-width="2"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round">${eyes}<path d="M19 33h10"/></g><path d="M3 23v8m42-8v8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
  }
  const fresh = () => ({ version: 2, reserveCents: 300000, ruleEnabled: true, robots: Object.fromEntries(['atlas', 'nova', 'orion'].map((id, index) => [id, { name: ['Atlas', 'Nova', 'Orion'][index], description: ['Momentum', 'Mean reversion', 'Periodic buying'][index], avatar: index + 1, capitalCents: 100000, basisCents: 100000, limitCents: 25000, asset: 'WOKB', active: true, exitOnly: false, revoked: false, protections: {}, outcomes: [] }])), rules: [], inputs: { day: 'Tuesday', hour: 12, btc: 90000, eth: 3000, available: 3000, portfolio: 6000, weeklyReturn: 0, priceAgeMinutes: 0, valuationAgeMinutes: 0, drawdown: {}, spending: {}, weeklySpending: {}, active: { atlas: true, nova: true, orion: true } }, previous: { btc: 90000 }, activity: [] });
  function load() {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (value?.version !== 2 || !value.robots || !['atlas', 'nova', 'orion'].every(id => value.robots[id]) || !Number.isSafeInteger(value.reserveCents) || value.reserveCents < 0 || !Array.isArray(value.activity) || !Array.isArray(value.rules) || !value.inputs || !value.previous || !value.inputs.active) return fresh();
      ids = Object.keys(value.robots).filter(id => /^[a-z0-9-]{1,48}$/.test(id));
      if (!ids.every(id => Number.isSafeInteger(value.robots[id].capitalCents) && value.robots[id].capitalCents >= 0 && Number.isSafeInteger(value.robots[id].limitCents) && value.robots[id].limitCents > 0 && ['WOKB', 'USDT0', 'both'].includes(value.robots[id].asset))) return fresh();
      for (const id of ids) { names[id] = String(value.robots[id].name || id).slice(0, 40); strategies[id] = String(value.robots[id].description || 'Independent strategy').slice(0, 100); value.robots[id].tags = Array.isArray(value.robots[id].tags) ? value.robots[id].tags.map(tag => String(tag).slice(0, 30)).slice(0, 5) : []; value.robots[id].avatar = [1, 2, 3, 4, 5].includes(Number(value.robots[id].avatar)) ? Number(value.robots[id].avatar) : 1; value.robots[id].basisCents ??= value.robots[id].capitalCents; value.robots[id].protections ||= {}; value.robots[id].outcomes ||= []; }
      value.activity = value.activity.slice(0, 24).filter(entry => entry && typeof entry.text === 'string' && typeof entry.time === 'string' && entry.text.length < 200);
      value.rules = value.rules.filter(rule => rule && typeof rule.name === 'string' && Array.isArray(rule.targets) && Array.isArray(rule.conditions)).slice(0, 100);
      return value;
    } catch { return fresh(); }
  }
  let state = load();
  let pendingCapital = null;
  let testScenario = 'current';
  const $ = selector => document.querySelector(selector);
  const sections = [['overview', 'Overview'], ['robots', 'Connected robots'], ['allocate', 'Allocate capital'], ['protections', 'Individual protections'], ['conditions', 'Trading conditions'], ['automation', 'Global automation'], ['test', 'Test your rules'], ['activity', 'Recent activity']];
  let activeSection = 'overview';
  function selectSection(id, focus = false) {
    if (!sections.some(([key]) => key === id)) return;
    activeSection = id;
    document.querySelectorAll('[data-demo-pane]').forEach(node => { node.hidden = node.dataset.demoPane !== id; });
    document.querySelectorAll('[data-section]').forEach(button => { button.setAttribute('aria-current', button.dataset.section === id ? 'step' : 'false'); });
    $('#demo-section-select').value = id;
    const index = sections.findIndex(([key]) => key === id);
    $('#demo-step-count').textContent = `${index + 1} of ${sections.length}`;
    $('#demo-previous').disabled = index === 0;
    $('#demo-next').disabled = index === sections.length - 1;
    if (focus) { $('#explore').scrollIntoView({ block: 'start' }); document.querySelector(`[data-demo-pane="${id}"] h2`)?.setAttribute('tabindex', '-1'); document.querySelector(`[data-demo-pane="${id}"] h2`)?.focus({ preventScroll: true }); }
  }
  $('#demo-navigation').innerHTML = sections.map(([id, label], index) => `<button type="button" data-section="${id}" aria-current="${index === 0 ? 'step' : 'false'}"><span>${index + 1}</span>${label}</button>`).join('');
  $('#demo-section-select').innerHTML = sections.map(([id, label]) => `<option value="${id}">${label}</option>`).join('');
  $('#demo-navigation').addEventListener('click', event => { const button = event.target.closest('[data-section]'); if (button) selectSection(button.dataset.section, true); });
  $('#demo-section-select').addEventListener('change', event => selectSection(event.target.value, true));
  $('#demo-previous').addEventListener('click', () => selectSection(sections[sections.findIndex(([id]) => id === activeSection) - 1]?.[0], true));
  $('#demo-next').addEventListener('click', () => selectSection(sections[sections.findIndex(([id]) => id === activeSection) + 1]?.[0], true));
  selectSection('overview');
  function persist() { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* A private browser can still use this page in memory. */ } }
  function notice(text, kind = 'success') { const local = activeSection === 'automation' && !$('#rule-builder').hidden ? '#builder-feedback' : { robots: '#robots-feedback', allocate: '#capital-feedback', protections: '#controls-feedback', conditions: '#conditions-feedback', automation: '#automation-feedback', test: '#order-feedback' }[activeSection]; const global = $('#demo-message'); global.hidden = Boolean(local); global.textContent = text; global.dataset.kind = kind; if (local) { $(local).textContent = text; $(local).dataset.kind = kind; } }
  function record(text) { state.activity.unshift({ text, time: new Date().toISOString() }); state.activity = state.activity.slice(0, 24); persist(); render(); }
  function amountFrom(form, field = 'amount') { const value = Number(new FormData(form).get(field)); const cents = Math.round(value * 100); return Number.isSafeInteger(cents) && cents > 0 ? cents : null; }
  function render() {
    const allocated = ids.reduce((sum, id) => sum + state.robots[id].capitalCents, 0);
    document.querySelector('#demo-summary').innerHTML = `<article class="showcase-card"><h3>Total portfolio</h3><strong class="amount">${money(allocated + state.reserveCents)}</strong><span class="state">Available plus independently allocated funds</span></article><article class="showcase-card"><h3>Available funds</h3><strong class="amount">${money(state.reserveCents)}</strong><span class="state">Not accessible to connected robots</span></article><article class="showcase-card"><h3>Connected robots</h3><strong class="amount">${ids.length}</strong><span class="state">Each has its own simulated capital and controls</span></article>`;
    $('#demo-context').textContent = `Demo mode · Simulated portfolio ${money(allocated + state.reserveCents)} · Available ${money(state.reserveCents)} · ${ids.length} connected robots`;
    $('#demo-sidebar-summary').textContent = `Available funds ${money(state.reserveCents)} · ${ids.length} robots`;
    document.querySelector('#demo-robots').innerHTML = ids.map(id => {
      const robot = state.robots[id];
      const status = robot.revoked ? 'Credential revoked' : robot.active ? 'Entries enabled' : 'Entries paused';
      const note = id === 'nova' && state.ruleEnabled ? 'Waits while Atlas is active' : id === 'orion' ? 'Independent of Atlas and Nova' : 'Customer-defined strategy';
      return `<article class="showcase-card"><div class="showcase-identity"><span class="showcase-avatar avatar-${Number(robot.avatar) || 1}" aria-hidden="true">${avatarArt(robot.avatar)}</span><div><h3>${safe(names[id])}</h3><p>${safe(strategies[id])}</p></div></div>${robot.tags?.length ? `<p class="showcase-tags">${robot.tags.map(tag => `<span class="tag neutral">${safe(tag)}</span>`).join(' ')}</p>` : ''}<strong class="amount">${money(robot.capitalCents)}</strong><span class="state">Allocated capital · ${status} · Maximum trade size ${money(robot.limitCents)} · ${robot.asset === 'both' ? 'WOKB / USDT0' : robot.asset}</span><p>${note}</p><div class="button-row"><button class="button secondary" type="button" data-demo-action="toggle" data-robot="${id}" ${robot.revoked ? 'disabled' : ''}>${robot.active ? 'Pause new trades' : 'Resume new trades'}</button><button class="button ghost" type="button" data-demo-action="identity" data-robot="${id}">Edit identity</button><button class="button danger" type="button" data-demo-action="revoke" data-robot="${id}" ${robot.revoked ? 'disabled' : ''}>Revoke API access</button></div></article>`;
    }).join('');
    document.querySelector('#rule-state').textContent = state.ruleEnabled ? 'Rule active: Nova entries wait until Atlas is inactive.' : 'Rule off: Nova does not wait for Atlas.';
    document.querySelector('#rule-form [name="enabled"]').checked = state.ruleEnabled;
    document.querySelector('#demo-activity').innerHTML = state.activity.length ? state.activity.map(entry => `<li>${safe(entry.text)} <time datetime="${safe(entry.time)}">${safe(new Date(entry.time).toLocaleTimeString())}</time></li>`).join('') : '<li>No activity yet. Try Nova, Orion, and then pause Atlas.</li>';
    renderLab();
  }
  function refreshOptions() {
    for (const select of document.querySelectorAll('#capital-robot, #controls-robot, #order-robot')) {
      const selected = select.value;
      select.replaceChildren();
      for (const id of ids) { const option = document.createElement('option'); option.value = id; option.textContent = `${names[id]} · ${strategies[id]}`; select.appendChild(option); }
      if (ids.includes(selected)) select.value = selected;
    }
    const targets = $('#lab-targets'); const selected = [...targets.querySelectorAll('input:checked')].map(option => option.value);
    targets.innerHTML = `<label class="robot-choice"><input type="checkbox" value="all" ${selected.includes('all') ? 'checked' : ''}><span class="robot-choice-copy"><span class="showcase-avatar avatar-1" aria-hidden="true">${avatarArt(1)}</span><span><strong>All robots</strong><small>Every current robot</small></span></span></label>` + ids.map(id => `<label class="robot-choice"><input type="checkbox" value="${id}" ${selected.includes(id) ? 'checked' : ''}><span class="robot-choice-copy"><span class="showcase-avatar avatar-${Number(state.robots[id].avatar) || 1}" aria-hidden="true">${avatarArt(state.robots[id].avatar)}</span><span><strong>${safe(names[id])}</strong><small>${safe(strategies[id] || 'Independent strategy')}</small></span></span></label>`).join('');
  }
  refreshOptions();
  $('#lab-targets').addEventListener('change', event => {
    if (!event.target.matches('input')) return;
    const all = $('#lab-targets input[value="all"]');
    if (event.target.value === 'all' && event.target.checked) $('#lab-targets input:not([value="all"])').forEach(input => { input.checked = false; });
    if (event.target.value !== 'all' && event.target.checked && all) all.checked = false;
  });
  document.querySelector('#order-robot').value = 'nova';
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  $('#controls-days').innerHTML = weekdays.map((day, index) => `<label><input type="checkbox" name="day:${index}" value="${index}"> ${day}</label>`).join('');
  function showControls() {
    const form = document.querySelector('#controls-form');
    const robot = state.robots[form.elements.robot.value];
    if (!robot) return;
    const p = robot.protections || {};
    form.elements.limit.value = (robot.limitCents / 100).toFixed(2);
    form.elements.asset.value = robot.asset;
    form.elements.exitOnly.checked = robot.exitOnly;
    for (const [field, key, cents] of [['minCapital', 'minCapitalCents', true], ['minCapitalPercent', 'minCapitalPercent', false], ['maxLossFromStartPercent', 'maxLossFromStartPercent', false], ['maxConsecutiveLosses', 'maxConsecutiveLosses', false], ['maxDailyLoss', 'maxDailyLossCents', true], ['maxWeeklyLoss', 'maxWeeklyLossCents', true], ['maxDailySpend', 'maxDailySpendCents', true], ['maxWeeklySpend', 'maxWeeklySpendCents', true]]) form.elements[field].value = p[key] ? String(cents ? p[key] / 100 : p[key]) : '';
    form.elements.startHour.value = p.startHour === undefined ? '' : String(p.startHour);
    form.elements.endHour.value = p.endHour === undefined ? '' : String(p.endHour);
    weekdays.forEach((_, index) => { form.elements[`day:${index}`].checked = p.days?.includes(index) ?? false; });
    const configured = [p.minCapitalCents && `Minimum capital ${money(p.minCapitalCents)}`, p.minCapitalPercent && `Minimum capital ${p.minCapitalPercent}% of net contributions`, p.maxLossFromStartPercent && `Loss from start ${p.maxLossFromStartPercent}%`, p.maxConsecutiveLosses && `${p.maxConsecutiveLosses} consecutive losses`, p.maxDailyLossCents && `Daily loss ${money(p.maxDailyLossCents)}`, p.maxWeeklyLossCents && `Weekly loss ${money(p.maxWeeklyLossCents)}`, p.maxDailySpendCents && `Daily spending ${money(p.maxDailySpendCents)}`, p.maxWeeklySpendCents && `Weekly spending ${money(p.maxWeeklySpendCents)}`, p.days?.length && `Trading days: ${p.days.map(day => weekdays[day]).join(', ')}`, p.startHour !== undefined && `Hours ${p.startHour}:00–${p.endHour}:00 UTC`].filter(Boolean);
    $('#controls-summary').innerHTML = `<div class="demo-summary-identity"><span class="showcase-avatar avatar-${Number(robot.avatar) || 1}" aria-hidden="true">${avatarArt(robot.avatar)}</span><div><strong>${safe(names[form.elements.robot.value])}</strong><span>${safe(strategies[form.elements.robot.value] || 'Independent strategy')}</span></div></div><div class="demo-summary-metrics"><span><small>Allocated capital</small><strong>${money(robot.capitalCents)}</strong></span><span><small>Current simulated capital</small><strong>${money(robot.capitalCents)}</strong></span><span><small>Protection status</small><strong>${configured.length ? 'Configured' : 'Open'}</strong></span></div><p class="field-help">${configured.length ? safe(configured.join(' · ')) : 'No additional protections set.'} Capital floors use net contributions as the reference.</p>`;
  }
  document.querySelector('#controls-robot').addEventListener('change', showControls);
  document.querySelector('#capital-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget; const data = new FormData(form); const id = data.get('robot'); const amount = amountFrom(form); const direction = event.submitter?.value;
    if (!ids.includes(id) || !amount) return notice('Enter a positive amount of virtual capital.', 'error');
    if (direction !== 'allocate' && direction !== 'withdraw') return;
    if (direction === 'allocate' && amount > state.reserveCents) return notice('Available funds are too low for that allocation.', 'error');
    if (direction === 'withdraw' && amount > state.robots[id].capitalCents) return notice(`${names[id]} has less virtual capital than that.`, 'error');
    pendingCapital = { id, amount, direction };
    $('#capital-review').textContent = `${direction === 'allocate' ? 'Allocate' : 'Recover'} ${money(amount)} ${direction === 'allocate' ? 'from available funds to' : 'from'} ${names[id]}${direction === 'withdraw' ? ' back to available funds' : ''}. After confirmation: ${names[id]} ${money(state.robots[id].capitalCents + (direction === 'allocate' ? amount : -amount))}; available funds ${money(state.reserveCents + (direction === 'allocate' ? -amount : amount))}. Simulated funds only; no wallet transaction.`;
    $('#capital-confirm').textContent = direction === 'allocate' ? 'Confirm allocation' : 'Confirm recovery';
    $('#capital-dialog').showModal();
  });
  $('#capital-cancel').addEventListener('click', () => { pendingCapital = null; $('#capital-dialog').close(); });
  $('#capital-confirm').addEventListener('click', () => {
    if (!pendingCapital) return;
    const { id, amount, direction } = pendingCapital;
    pendingCapital = null;
    $('#capital-dialog').close();
    if (!ids.includes(id)) return notice('Robot unavailable. No balance changed.', 'error');
    if (direction === 'allocate' && amount > state.reserveCents) return notice('Available funds changed. Review the allocation again.', 'error');
    if (direction === 'withdraw' && amount > state.robots[id].capitalCents) return notice('Robot capital changed. Review the recovery again.', 'error');
    state.reserveCents += direction === 'allocate' ? -amount : amount;
    state.robots[id].capitalCents += direction === 'allocate' ? amount : -amount;
    state.robots[id].basisCents = Math.max(0, (state.robots[id].basisCents ?? 0) + (direction === 'allocate' ? amount : -amount));
    state.inputs.available = state.reserveCents / 100;
    record(direction === 'allocate' ? `Alex allocated ${money(amount)} to ${names[id]}.` : `Alex recovered ${money(amount)} from ${names[id]} to available funds.`);
    showControls();
    notice(`${direction === 'allocate' ? 'Allocated' : 'Recovered'} ${money(amount)} ${direction === 'allocate' ? 'to' : 'from'} ${names[id]}. Available funds: ${money(state.reserveCents)}. No transaction occurred.`);
  });
  document.querySelector('#controls-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget; const id = form.elements.robot.value; const limit = amountFrom(form, 'limit');
    if (!ids.includes(id) || !limit) return notice('Enter a positive maximum trade size.', 'error');
    const optional = [['minCapital', 'minCapitalCents', 100], ['minCapitalPercent', 'minCapitalPercent', 1], ['maxLossFromStartPercent', 'maxLossFromStartPercent', 1], ['maxConsecutiveLosses', 'maxConsecutiveLosses', 1], ['maxDailyLoss', 'maxDailyLossCents', 100], ['maxWeeklyLoss', 'maxWeeklyLossCents', 100], ['maxDailySpend', 'maxDailySpendCents', 100], ['maxWeeklySpend', 'maxWeeklySpendCents', 100]];
    const protections = {};
    for (const [field, key, factor] of optional) { const raw = form.elements[field].value.trim(); if (!raw) continue; const value = Number(raw) * factor; if (!Number.isFinite(value) || value < 0 || (factor === 100 && !Number.isSafeInteger(Math.round(value))) || (field === 'maxConsecutiveLosses' && (!Number.isInteger(value) || value < 1)) || (field.endsWith('Percent') && value > 100)) return notice(`Check the ${field.replace(/([A-Z])/g, ' $1').toLowerCase()} value.`, 'error'); protections[key] = factor === 100 ? Math.round(value) : value; }
    const days = weekdays.map((_, index) => index).filter(index => form.elements[`day:${index}`].checked);
    if (days.length) protections.days = days;
    const start = form.elements.startHour.value; const end = form.elements.endHour.value;
    if ((start === '') !== (end === '')) return notice('Set both trading hours or leave both blank.', 'error');
    if (start !== '') { if (Number(start) === Number(end)) return notice('Trading start and end hours must differ.', 'error'); protections.startHour = Number(start); protections.endHour = Number(end); }
    const robot = state.robots[id]; robot.limitCents = limit; robot.asset = form.elements.asset.value; robot.exitOnly = form.elements.exitOnly.checked;
    robot.protections = protections;
    record(`Alex set ${names[id]}'s maximum trade size to ${money(limit)}, allowed ${robot.asset === 'both' ? 'WOKB and USDT0' : robot.asset}${robot.exitOnly ? ', and chose exit-only mode' : ''}.`);
    showControls();
    notice(`${names[id]}'s simulated protections saved. The next order check will use them.`);
  });
  document.querySelector('#rule-form').addEventListener('submit', event => {
    event.preventDefault(); state.ruleEnabled = event.currentTarget.elements.enabled.checked;
    record(state.ruleEnabled ? 'Alex required Nova to wait while Atlas is active.' : 'Alex removed Nova’s illustrative Atlas condition.');
    $('#rule-feedback').textContent = state.ruleEnabled ? 'Coordination saved: Nova waits while Atlas is active.' : 'Coordination saved: Nova no longer waits for Atlas.';
    notice('Simulated coordination rule saved.');
  });
  document.querySelector('#order-form').addEventListener('submit', event => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); const id = data.get('robot'); const amount = amountFrom(form); const asset = data.get('asset'); const exit = data.get('exit') === 'on';
    if (!ids.includes(id) || !amount) return notice('Enter a positive order amount.', 'error');
    const { inputs, scenario } = currentTestContext();
    const decision = decide({ robotId: id, amountCents: amount, asset, exit, robots: state.robots, rules: state.rules, inputs, previous: state.previous, scenario });
    const reason = decision.reasons[0] || (!exit && id === 'nova' && state.ruleEnabled && state.robots.atlas.active ? 'Atlas is active and Nova must wait' : null);
    if (reason) {
      record(`${names[id]} ${exit ? 'exit' : 'entry'} rejected: ${reason}. No trade occurred.`);
      return notice(`${names[id]} rejected: ${reason}. No trade occurred.`, 'error');
    }
    record(`${names[id]} ${exit ? 'exit' : 'entry'} for ${money(amount)} ${asset} allowed in the browser demo. No trade or fill occurred.`);
    notice(`${names[id]} allowed in this simulated decision. No transaction was sent.${decision.actions.length ? ` Separate action request: ${decision.actions.join('; ')}` : ''}`);
  });
  document.querySelector('#demo-robots').addEventListener('click', event => {
    const button = event.target.closest('[data-demo-action]'); if (!button) return;
    const id = button.dataset.robot; if (!ids.includes(id) || state.robots[id].revoked) return;
    if (button.dataset.demoAction === 'toggle') {
      state.robots[id].active = !state.robots[id].active;
      state.inputs.active[id] = state.robots[id].active;
      renderLabInputs();
      record(`Alex ${state.robots[id].active ? 'resumed' : 'paused'} ${names[id]}’s illustrative entries.`);
      notice(`${names[id]} ${state.robots[id].active ? 'resumed' : 'paused'} in this browser.`);
    } else if (button.dataset.demoAction === 'identity') {
      const form = $('#identity-form'); form.elements.robotId.value = id; form.elements.name.value = names[id]; form.elements.description.value = strategies[id]; form.elements.tags.value = (state.robots[id].tags || []).join(', '); form.elements.avatar.value = String(state.robots[id].avatar || 1); $('#identity-dialog').showModal();
    } else if (button.dataset.demoAction === 'revoke') {
      $('#revoke-form').elements.robotId.value = id; $('#revoke-description').textContent = `Revoke ${names[id]}'s simulated API access?`; $('#revoke-dialog').showModal();
    }
  });
  document.querySelector('#reset-demo').addEventListener('click', () => { state = fresh(); ids = ['atlas', 'nova', 'orion']; testScenario = 'current'; walkthroughIndex = 0; $('#test-scenario').value = 'current'; for (const id of ids) { names[id] = state.robots[id].name; strategies[id] = state.robots[id].description; } refreshOptions(); persist(); render(); renderSteps(); showControls(); renderLabInputs(); selectSection('overview', true); notice('Demo reset to Alex’s starting portfolio.'); });
  document.querySelectorAll('[data-close-dialog]').forEach(button => button.addEventListener('click', () => $('#' + button.dataset.closeDialog).close()));
  const parseTags = value => String(value).split(',').map(tag => tag.trim()).filter(Boolean).slice(0, 5);
  $('#identity-form').addEventListener('submit', event => { event.preventDefault(); const form = event.currentTarget; const id = form.elements.robotId.value; if (!ids.includes(id)) return; const name = form.elements.name.value.trim(); if (!name) return; names[id] = name; strategies[id] = form.elements.description.value.trim() || 'Independent strategy'; Object.assign(state.robots[id], { name, description: strategies[id], tags: parseTags(form.elements.tags.value), avatar: Number(form.elements.avatar.value) }); $('#identity-dialog').close(); refreshOptions(); record(`${name}'s identity was updated.`); notice(`${name}'s simulated identity and avatar were saved.`); });
  $('#revoke-form').addEventListener('submit', event => { event.preventDefault(); const id = event.currentTarget.elements.robotId.value; if (!ids.includes(id)) return; state.robots[id].revoked = true; $('#revoke-dialog').close(); record(`Alex revoked ${names[id]}'s simulated API access. New requests are blocked.`); notice(`${names[id]} API access revoked in this browser. Reset to restore it.`); });
  $('#add-robot-form').addEventListener('submit', event => { event.preventDefault(); const form = event.currentTarget; const name = form.elements.name.value.trim(); if (!name) return; const id = `robot-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`; const description = form.elements.description.value.trim() || 'Independent strategy'; names[id] = name; strategies[id] = description; ids.push(id); state.robots[id] = { name, description, tags: parseTags(form.elements.tags.value), avatar: Number(form.elements.avatar.value), capitalCents: 0, basisCents: 0, limitCents: 25000, asset: 'WOKB', active: true, exitOnly: false, revoked: false, protections: {}, outcomes: [] }; state.inputs.active[id] = true; form.reset(); refreshOptions(); renderLabInputs(); record(`${name} connected with a separate simulated balance. Allocate funds to let it request trades.`); notice(`${name} added. You can allocate available funds now.`); });

  let walkthroughIndex = 0;
  function renderSteps() {
    const steps = [
      ['Connect independent robots', 'Atlas, Nova and Orion start with separate identities and capital.', 'Explore robots', '#demo-robots'],
      ['Allocate without sharing access', 'Three allocations of $1,000 leave $3,000 available and outside robot reach.', 'View funds', '#demo-summary'],
      ['Set individual controls', 'Choose a maximum trade size and allowed asset for one robot.', 'Edit controls', '#controls-form'],
      ['Try a permitted request', 'Orion can request a $50 WOKB trade under its own limits.', 'Try Orion', 'orion'],
      ['Try an oversized request', 'A $300 request exceeds the default $250 maximum trade size.', 'Try $300', 'oversized'],
      ['Try an unauthorized asset', 'USDT0 is not on the default WOKB-only permission list.', 'Try USDT0', 'asset'],
      ['Coordinate independent strategies', 'Nova waits while Atlas is active; Orion remains independent.', 'Try Nova', 'nova'],
      ['Change the condition', 'Pause Atlas new trades, then Nova becomes eligible.', 'Pause Atlas', 'pause-atlas'],
      ['Try Nova again', 'The same request is now eligible if its other protections still pass.', 'Try Nova again', 'nova'],
      ['Keep exits available', 'Pause new trades without automatically closing external positions.', 'Try qualifying exit', 'exit'],
      ['Revoke access', 'API access and on-chain executor permissions are separate in live mode.', 'Review revocation', 'revoke'],
      ['Recover capital', 'Withdraw independently allocated funds back to available funds.', 'Recover funds', '#capital-form']
    ];
    const [title, description, label, action] = steps[walkthroughIndex];
    $('#demo-steps').innerHTML = `<article class="showcase-step"><span class="step-number">${walkthroughIndex + 1}</span><div><h3>${title}</h3><p>${description}</p></div><button class="button secondary" type="button" data-step="${action}">${label}</button></article><div class="demo-walk-actions"><button class="button secondary" type="button" data-walk-nav="-1" ${walkthroughIndex === 0 ? 'disabled' : ''}>Previous example</button><span>Example ${walkthroughIndex + 1} of ${steps.length}</span><button class="button secondary" type="button" data-walk-nav="1" ${walkthroughIndex === steps.length - 1 ? 'disabled' : ''}>Next example</button></div>`;
  }
  $('#demo-steps').addEventListener('click', event => {
    const walk = event.target.closest('[data-walk-nav]');
    if (walk) { walkthroughIndex = Math.max(0, Math.min(11, walkthroughIndex + Number(walk.dataset.walkNav))); renderSteps(); return; }
    const button = event.target.closest('[data-step]'); if (!button) return;
    const step = button.dataset.step;
    if (step.startsWith('#')) { const pane = $(step)?.closest('[data-demo-pane]')?.dataset.demoPane; if (pane) selectSection(pane, true); return; }
    if (step === 'pause-atlas') { selectSection('robots', true); const target = $('#demo-robots [data-demo-action="toggle"][data-robot="atlas"]'); if (state.robots.atlas.active) target.click(); else notice('Atlas is already paused. Try Nova again.'); return; }
    if (step === 'revoke') { selectSection('robots', true); $('#demo-robots [data-demo-action="revoke"][data-robot="orion"]').click(); return; }
    selectSection('test', true);
    const form = $('#order-form'); form.elements.robot.value = step === 'oversized' || step === 'asset' ? 'orion' : step === 'exit' ? 'atlas' : step;
    form.elements.amount.value = step === 'oversized' ? '300' : '50'; form.elements.asset.value = step === 'asset' ? 'USDT0' : 'WOKB'; form.elements.exit.checked = step === 'exit'; form.requestSubmit(); $('#order-feedback').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  const labFields = [['day', 'Day', 'select'], ['hour', 'Hour (UTC)', 'number'], ['btc', 'BTC price ($)', 'number'], ['eth', 'ETH price ($)', 'number'], ['available', 'Available funds ($)', 'number'], ['portfolio', 'Portfolio value ($)', 'number'], ['weeklyReturn', 'Weekly return (%)', 'number'], ['priceAgeMinutes', 'Market data age (minutes)', 'number'], ['valuationAgeMinutes', 'Valuation age (minutes)', 'number']];
  function renderLabInputs() {
    const field = ([key, label, type]) => `<label>${label}${type === 'select' ? `<select name="${key}">${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => `<option ${state.inputs.day === day ? 'selected' : ''}>${day}</option>`).join('')}</select>` : `<input name="${key}" type="number" step="any" value="${Number(state.inputs[key]) || 0}">`}</label>`;
    $('#lab-portfolio-inputs').innerHTML = labFields.slice(0, 7).map(field).join('');
    $('#lab-robot-inputs').innerHTML = ids.map(id => `<fieldset class="showcase-lab-robot"><legend><span class="showcase-avatar avatar-${Number(state.robots[id].avatar) || 1}" aria-hidden="true">${avatarArt(state.robots[id].avatar)}</span><span>${safe(names[id])}</span></legend><label>Realized profit / loss ($)<input type="number" step="0.01" name="outcome:${id}" placeholder="Optional"></label><label>Spent today ($)<input type="number" min="0" step="0.01" name="spending:${id}" value="${Number(state.inputs.spending?.[id]) || 0}"></label><label>Spent this week ($)<input type="number" min="0" step="0.01" name="weeklySpending:${id}" value="${Number(state.inputs.weeklySpending?.[id]) || 0}"></label><label class="inline-check"><input type="checkbox" name="active:${id}" ${state.inputs.active?.[id] ?? state.robots[id].active ? 'checked' : ''}> Active for coordination</label></fieldset>`).join('');
    $('#lab-advanced-inputs').innerHTML = labFields.slice(7).map(field).join('') + `<label>Previous BTC price (USD)<input name="previousBtc" type="number" step="any" value="${Number(state.previous.btc) || 0}"></label>` + ids.map(id => `<label>${safe(names[id])} drawdown observation (%)<input type="number" step="any" name="drawdown:${id}" value="${Number(state.inputs.drawdown?.[id]) || 0}"></label>`).join('');
  }
  function addConditionRow(condition = { type: 'day', operator: 'is', value: 'Monday' }) {
    const row = document.createElement('div'); row.className = 'showcase-condition-row';
    row.innerHTML = `<label>Observation<select class="condition-type">${Object.entries(CONDITION_TYPES).map(([key, spec]) => `<option value="${key}" ${condition.type === key ? 'selected' : ''}>${spec.label}</option>`).join('')}</select></label><span class="condition-source-wrap"></span><label>Comparison<select class="condition-operator"></select></label><label>Threshold<span class="condition-value-wrap"></span></label><button class="button ghost" type="button" data-remove-condition>Remove</button>`;
    $('#lab-condition-rows').appendChild(row);
    function sync(value = condition.value, operator = condition.operator) {
      const spec = CONDITION_TYPES[row.querySelector('.condition-type').value];
      const op = row.querySelector('.condition-operator'); op.innerHTML = spec.operators.map(item => `<option value="${item}">${item.replaceAll('-', ' ')}</option>`).join(''); op.value = spec.operators.includes(operator) ? operator : spec.operators[0];
      const sourceWrap = row.querySelector('.condition-source-wrap');
      if (spec.source === 'robot' && row.querySelector('.condition-type').value !== 'active') sourceWrap.innerHTML = `<label>Monitored robot<select class="condition-source">${ids.map(id => `<option value="${id}" ${condition.monitoredRobotId === id ? 'selected' : ''}>${safe(names[id])}</option>`).join('')}</select></label>`;
      else sourceWrap.innerHTML = '';
      const wrap = row.querySelector('.condition-value-wrap');
      if (spec.unit === 'day') wrap.innerHTML = `<select class="condition-value">${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => `<option>${day}</option>`).join('')}</select>`;
      else if (spec.unit === 'robot') wrap.innerHTML = `<select class="condition-value">${ids.map(id => `<option value="${id}">${safe(names[id])}</option>`).join('')}</select>`;
      else wrap.innerHTML = `<input class="condition-value" type="number" step="any" required>`;
      wrap.querySelector('.condition-value').value = value;
      previewRule();
    }
    row.querySelector('.condition-type').addEventListener('change', () => sync()); sync();
    row.addEventListener('change', previewRule);
  }
  function ruleFromForm() {
    const form = $('#lab-rule-form');
    const existing = state.rules.find(rule => rule.id === form.elements.editId.value);
    const selected = [...$('#lab-targets').querySelectorAll('input:checked')].map(input => input.value);
    return { id: form.elements.editId.value || crypto.randomUUID(), name: form.elements.name.value.trim(), targets: selected.includes('all') ? [...ids] : selected, effect: form.elements.effect.value, match: form.elements.match.value, enabled: existing?.enabled ?? true, conditions: [...$('#lab-condition-rows').children].map(row => ({ type: row.querySelector('.condition-type').value, operator: row.querySelector('.condition-operator').value, value: row.querySelector('.condition-value').value, ...(row.querySelector('.condition-source') ? { monitoredRobotId: row.querySelector('.condition-source').value } : {}) })) };
  }
  function describeCondition(condition) {
    const spec = CONDITION_TYPES[condition.type];
    if (!spec) return condition.type;
    const operator = { is: 'is', 'is-not': 'is not', 'at-least': 'reaches', above: 'is above', below: 'is below', 'crosses-below': 'crosses below' }[condition.operator] || condition.operator;
    if (condition.type === 'active') return `${names[condition.value] || condition.value} ${condition.operator === 'is-not' ? 'is inactive' : 'is active'}`;
    const monitored = spec.source === 'robot' ? `${names[condition.monitoredRobotId] || condition.monitoredRobotId || 'selected robot'}’s ` : '';
    const value = spec.unit === 'usd' ? money(Number(condition.value) * 100) : spec.unit === 'percent' ? `${condition.value}%` : condition.value;
    return `${monitored}${spec.label.replace(/^Robot /, '')} ${operator} ${value}`;
  }
  function previewRule() {
    const rule = ruleFromForm();
    const targets = rule.targets.map(id => names[id] || id).join(' and ');
    const joiner = rule.match === 'any' ? ' OR ' : ' AND ';
    const action = rule.effect === 'deny' ? 'restrict new trades' : rule.effect === 'only-if' ? 'permit new trades only' : 'request compatible position closure';
    $('#lab-preview').textContent = rule.name && rule.targets.length && rule.conditions.length ? `${rule.effect === 'only-if' ? 'Only permit' : 'When'} ${rule.conditions.map(describeCondition).join(joiner)}, ${action} for ${targets}. Other financial protections always apply.` : 'Add a name, affected robot and condition to preview the rule.';
  }
  function renderLab() {
    $('#lab-rules').innerHTML = state.rules.length ? state.rules.map(rule => `<article class="showcase-rule"><div><strong>${safe(rule.name)}</strong><p>${safe(rule.targets.map(id => names[id] || id).join(', '))} · ${rule.effect === 'request-close' ? 'Action request, not fill' : rule.effect === 'only-if' ? 'Only if' : 'Restrict'} · ${rule.match.toUpperCase()} conditions · ${rule.enabled ? 'Enabled' : 'Disabled'}</p></div><div class="button-row"><button class="button secondary" type="button" data-rule-action="edit" data-rule-id="${safe(rule.id)}">Edit</button><button class="button secondary" type="button" data-rule-action="toggle" data-rule-id="${safe(rule.id)}">${rule.enabled ? 'Disable' : 'Enable'}</button><button class="button ghost" type="button" data-rule-action="remove" data-rule-id="${safe(rule.id)}">Remove</button></div></article>`).join('') : '<p>No global rules yet. Add an example or create your own.</p>';
    const { inputs, scenario } = currentTestContext();
    $('#lab-outcomes').innerHTML = ids.map(id => { const result = decide({ robotId: id, amountCents: 5000, asset: 'WOKB', exit: false, robots: state.robots, rules: state.rules, inputs, previous: state.previous, scenario }); const reasons = [...result.reasons]; if (id === 'nova' && state.ruleEnabled && inputs.active?.atlas) reasons.push('Nova waits while Atlas is active'); return `<article class="showcase-card"><h4>${safe(names[id])}</h4><strong>${reasons.length ? 'Restricted' : 'Eligible for a $50 WOKB request'}</strong><p>${safe(reasons.join('; ') || 'All current controls permit this request.')}</p>${result.actions.map(action => `<p class="showcase-action">${safe(action)}</p>`).join('')}</article>`; }).join('');
  }
  function currentTestContext() {
    const inputs = { ...state.inputs, active: { ...state.inputs.active } };
    const scenario = {};
    if (testScenario === 'monday') inputs.day = 'Monday';
    if (testScenario === 'btc') inputs.btc = 79000;
    if (testScenario === 'atlas-capital') scenario.capital = { atlas: 350 };
    if (testScenario === 'nova-losses') scenario.streak = { nova: 5 };
    if (testScenario === 'weekly-return') inputs.weeklyReturn = 21;
    inputs.robotFacts = Object.fromEntries(ids.map(id => {
      const robot = state.robots[id];
      const outcomes = Array.isArray(robot.outcomes) ? robot.outcomes : [];
      const dayStart = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
      const weekStart = dayStart - ((new Date().getUTCDay() + 6) % 7) * 86400000;
      const lossesSince = start => -outcomes.filter(item => Date.parse(item.time) >= start && item.amountCents < 0).reduce((sum, item) => sum + item.amountCents, 0) / 100;
      const ordered = outcomes.slice().reverse();
      const firstNonLoss = ordered.findIndex(item => item.amountCents >= 0);
      const capital = scenario.capital?.[id] ?? robot.capitalCents / 100;
      const basis = Math.max(0, Number(robot.basisCents ?? robot.capitalCents) / 100);
      return [id, { capital, capitalPercent: basis ? capital / basis * 100 : 0, lossFromStart: basis ? Math.max(0, (basis - capital) / basis * 100) : 0, consecutiveLosses: scenario.streak?.[id] ?? (firstNonLoss < 0 ? ordered.length : firstNonLoss), dailyLoss: lossesSince(dayStart), weeklyLoss: lossesSince(weekStart), drawdown: Number(inputs.drawdown?.[id] || 0), spending: Number(inputs.spending?.[id] || 0), weeklySpending: Number(inputs.weeklySpending?.[id] || 0) }];
    }));
    return { inputs, scenario };
  }
  function initLab() {
    renderSteps(); renderLabInputs();
    const examples = presets(ids); $('#lab-preset').innerHTML = examples.map((item, index) => `<option value="${index}">${safe(item.name)}</option>`).join('');
    $('#apply-test-scenario').addEventListener('click', () => { testScenario = $('#test-scenario').value; renderLab(); notice(`${$('#test-scenario').selectedOptions[0].textContent} scenario evaluated. Saved balances and outcomes were not changed.`); });
    $('#open-rule-builder').addEventListener('click', () => { $('#rule-builder').hidden = false; $('#lab-rule-form [name="name"]').focus(); });
    addConditionRow(); previewRule();
    $('#lab-add-condition').addEventListener('click', () => addConditionRow());
    $('#lab-condition-rows').addEventListener('click', event => { if (event.target.closest('[data-remove-condition]') && $('#lab-condition-rows').children.length > 1) { event.target.closest('.showcase-condition-row').remove(); previewRule(); } });
    $('#lab-rule-form').addEventListener('input', previewRule);
    $('#lab-rule-form').addEventListener('submit', event => { event.preventDefault(); const rule = ruleFromForm(); if (!rule.name || !rule.targets.length || !rule.conditions.length) return notice('Give the rule a name, affected robot and condition.', 'error'); if (rule.conditions.some(item => item.type === 'active' && rule.targets.includes(item.value))) return notice('A robot cannot depend on its own active state. Choose a different robot.', 'error'); const index = state.rules.findIndex(item => item.id === rule.id); if (index < 0) state.rules.push(rule); else state.rules[index] = rule; persist(); renderLab(); $('#lab-rule-form').reset(); $('#lab-rule-form').elements.editId.value = ''; $('#lab-condition-rows').replaceChildren(); addConditionRow(); $('#rule-builder').hidden = true; record(`Alex saved global rule ${rule.name}.`); notice(`${rule.name} saved and applied to simulated decisions.`); });
    $('#lab-cancel-edit').addEventListener('click', () => { $('#lab-rule-form').reset(); $('#lab-rule-form').elements.editId.value = ''; $('#lab-condition-rows').replaceChildren(); addConditionRow(); $('#rule-builder').hidden = true; });
    $('#add-preset').addEventListener('click', () => { const preset = presets(ids)[Number($('#lab-preset').value)]; if (!preset) return; const rule = { ...preset, id: crypto.randomUUID() }; state.rules.push(rule); record(`Alex added the ${rule.name} global rule.`); notice(`${rule.name} added. Check it in Test your rules.`); });
    $('#lab-rules').addEventListener('click', event => { const button = event.target.closest('[data-rule-action]'); if (!button) return; const rule = state.rules.find(item => item.id === button.dataset.ruleId); if (!rule) return; if (button.dataset.ruleAction === 'remove') state.rules = state.rules.filter(item => item !== rule); else if (button.dataset.ruleAction === 'toggle') rule.enabled = !rule.enabled; else { const form = $('#lab-rule-form'); $('#rule-builder').hidden = false; form.elements.editId.value = rule.id; form.elements.name.value = rule.name; form.elements.effect.value = rule.effect; form.elements.match.value = rule.match; $('#lab-targets').querySelectorAll('input').forEach(input => { input.checked = input.value !== 'all' && rule.targets.includes(input.value); }); $('#lab-condition-rows').replaceChildren(); rule.conditions.forEach(addConditionRow); form.scrollIntoView({ block: 'start' }); previewRule(); return; } persist(); renderLab(); record(`Alex ${button.dataset.ruleAction === 'remove' ? 'removed' : rule.enabled ? 'enabled' : 'disabled'} global rule ${rule.name}.`); notice(`${rule.name} ${button.dataset.ruleAction === 'remove' ? 'removed' : rule.enabled ? 'enabled' : 'disabled'}.`); });
    $('#conditions-form').addEventListener('submit', event => {
      event.preventDefault(); const data = new FormData(event.currentTarget); const next = { ...state.inputs, drawdown: {}, spending: {}, weeklySpending: {}, active: {} };
      for (const [key] of labFields) next[key] = key === 'day' ? data.get(key) : Number(data.get(key));
      for (const id of ids) {
        next.drawdown[id] = Number(data.get(`drawdown:${id}`)); next.spending[id] = Number(data.get(`spending:${id}`)); next.weeklySpending[id] = Number(data.get(`weeklySpending:${id}`)); next.active[id] = data.has(`active:${id}`);
        const raw = String(data.get(`outcome:${id}`) || '').trim();
        if (raw) { const amount = Math.round(Number(raw) * 100); if (!Number.isSafeInteger(amount) || state.robots[id].capitalCents + amount < 0) return notice(`Check ${names[id]}'s outcome. Capital cannot become negative.`, 'error'); }
      }
      for (const id of ids) { const raw = String(data.get(`outcome:${id}`) || '').trim(); if (raw) { const amount = Math.round(Number(raw) * 100); state.robots[id].capitalCents += amount; state.robots[id].outcomes.push({ amountCents: amount, time: new Date().toISOString() }); state.robots[id].outcomes = state.robots[id].outcomes.slice(-100); const input = event.currentTarget.elements[`outcome:${id}`]; input.value = ''; record(`Recorded ${names[id]}'s simulated ${amount < 0 ? 'loss' : 'non-loss outcome'} of ${money(Math.abs(amount))}. Not a confirmed fill.`); } }
      state.previous.btc = Number(data.get('previousBtc')); state.inputs = next; testScenario = 'current'; $('#test-scenario').value = 'current';
      const key = `${state.previous.btc}:${state.inputs.btc}:${state.rules.filter(rule => rule.enabled && rule.effect === 'request-close').map(rule => rule.id).join(',')}`;
      const actions = ids.flatMap(id => decide({ robotId: id, amountCents: 5000, asset: 'WOKB', exit: false, robots: state.robots, rules: state.rules, inputs: state.inputs, previous: state.previous }).actions.map(action => `${names[id]}: ${action}`));
      state.actionKeys ||= []; if (actions.length && !state.actionKeys.includes(key)) { state.actionKeys.push(key); state.actionKeys = state.actionKeys.slice(-30); actions.forEach(record); }
      persist(); render(); showControls(); notice(actions.length ? 'A simulated action request was triggered. No close or fill occurred.' : 'Conditions applied. Test your rules to see each robot’s decision.');
    });
  }
  initLab(); render(); showControls();
})();
