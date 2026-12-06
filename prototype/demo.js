(function runPublicDemo() {
  const storageKey = 'octogate.publicDemo.v1';
  const names = { atlas: 'Atlas', nova: 'Nova', orion: 'Orion' };
  const strategies = { atlas: 'Momentum', nova: 'Mean reversion', orion: 'Periodic buying' };
  const ids = Object.keys(names);
  const money = cents => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
  const safe = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const fresh = () => ({ version: 1, reserveCents: 300000, ruleEnabled: true, robots: Object.fromEntries(ids.map(id => [id, { capitalCents: 100000, limitCents: 25000, asset: 'WOKB', active: true, exitOnly: false, revoked: false }])), activity: [] });
  function load() {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (value?.version !== 1 || !ids.every(id => value.robots?.[id]) || !Number.isSafeInteger(value.reserveCents) || value.reserveCents < 0 || value.reserveCents > 100000000 || !Array.isArray(value.activity)) return fresh();
      if (!ids.every(id => Number.isSafeInteger(value.robots[id].capitalCents) && value.robots[id].capitalCents >= 0 && value.robots[id].capitalCents <= 100000000 && Number.isSafeInteger(value.robots[id].limitCents) && value.robots[id].limitCents > 0 && ['WOKB', 'USDT0', 'both'].includes(value.robots[id].asset))) return fresh();
      value.activity = value.activity.slice(0, 24).filter(entry => entry && typeof entry.text === 'string' && typeof entry.time === 'string' && entry.text.length < 200);
      return value;
    } catch { return fresh(); }
  }
  let state = load();
  function persist() { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* A private browser can still use this page in memory. */ } }
  function notice(text, kind = 'success') { const node = document.querySelector('#demo-message'); node.textContent = text; node.dataset.kind = kind; }
  function record(text) { state.activity.unshift({ text, time: new Date().toISOString() }); state.activity = state.activity.slice(0, 24); persist(); render(); }
  function amountFrom(form, field = 'amount') { const value = Number(new FormData(form).get(field)); const cents = Math.round(value * 100); return Number.isSafeInteger(cents) && cents > 0 && cents <= 100000000 ? cents : null; }
  function render() {
    const allocated = ids.reduce((sum, id) => sum + state.robots[id].capitalCents, 0);
    document.querySelector('#demo-summary').innerHTML = `<article class="showcase-card"><h3>Illustrative total</h3><strong class="amount">${money(allocated + state.reserveCents)}</strong><span class="state">Reserve plus three independent virtual balances</span></article><article class="showcase-card"><h3>Unallocated reserve</h3><strong class="amount">${money(state.reserveCents)}</strong><span class="state">Available for a new illustrative allocation</span></article><article class="showcase-card"><h3>Robot accounts</h3><strong class="amount">3</strong><span class="state">One strategy, one virtual balance, one set of controls each</span></article>`;
    document.querySelector('#demo-robots').innerHTML = ids.map(id => {
      const robot = state.robots[id];
      const status = robot.revoked ? 'Credential revoked' : robot.active ? 'Entries enabled' : 'Entries paused';
      const note = id === 'nova' && state.ruleEnabled ? 'Entry waits while Atlas is active' : id === 'orion' ? 'Independent of Atlas and Nova' : 'Momentum reference strategy';
      return `<article class="showcase-card"><h3>${names[id]}</h3><p>${strategies[id]}</p><strong class="amount">${money(robot.capitalCents)}</strong><span class="state">${status} · Maximum order ${money(robot.limitCents)} · ${robot.asset === 'both' ? 'WOKB / USDT0' : robot.asset}</span><p>${note}</p><div class="button-row"><button class="button secondary" type="button" data-demo-action="toggle" data-robot="${id}" ${robot.revoked ? 'disabled' : ''}>${robot.active ? 'Pause entries' : 'Resume entries'}</button><button class="button ghost" type="button" data-demo-action="revoke" data-robot="${id}" ${robot.revoked ? 'disabled' : ''}>Revoke credential</button></div></article>`;
    }).join('');
    document.querySelector('#rule-state').textContent = state.ruleEnabled ? 'Rule active: Nova entries wait until Atlas is inactive.' : 'Rule off: Nova does not wait for Atlas.';
    document.querySelector('#rule-form [name="enabled"]').checked = state.ruleEnabled;
    document.querySelector('#demo-activity').innerHTML = state.activity.length ? state.activity.map(entry => `<li>${safe(entry.text)} <time datetime="${safe(entry.time)}">${safe(new Date(entry.time).toLocaleTimeString())}</time></li>`).join('') : '<li>No activity yet. Try Nova, Orion, and then pause Atlas.</li>';
  }
  ids.forEach(id => {
    for (const select of document.querySelectorAll('#capital-robot, #controls-robot, #order-robot')) {
      const option = document.createElement('option'); option.value = id; option.textContent = `${names[id]} · ${strategies[id]}`; select.appendChild(option);
    }
  });
  document.querySelector('#order-robot').value = 'nova';
  function showControls() {
    const form = document.querySelector('#controls-form');
    const robot = state.robots[form.elements.robot.value];
    form.elements.limit.value = (robot.limitCents / 100).toFixed(2);
    form.elements.asset.value = robot.asset;
    form.elements.exitOnly.checked = robot.exitOnly;
  }
  document.querySelector('#controls-robot').addEventListener('change', showControls);
  document.querySelector('#capital-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget; const data = new FormData(form); const id = data.get('robot'); const amount = amountFrom(form); const direction = event.submitter?.value;
    if (!ids.includes(id) || !amount) return notice('Enter a positive amount of virtual capital.', 'error');
    if (direction === 'allocate') {
      if (amount > state.reserveCents) return notice('The illustrative reserve is too small for that allocation.', 'error');
      state.reserveCents -= amount; state.robots[id].capitalCents += amount;
      record(`Alex allocated ${money(amount)} of virtual capital to ${names[id]}.`);
    } else {
      if (amount > state.robots[id].capitalCents) return notice(`${names[id]} has less virtual capital than that.`, 'error');
      state.robots[id].capitalCents -= amount; state.reserveCents += amount;
      record(`Alex withdrew ${money(amount)} of virtual capital from ${names[id]} to the illustrative reserve.`);
    }
    notice('Virtual balances updated in this browser only.');
  });
  document.querySelector('#controls-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget; const id = form.elements.robot.value; const limit = amountFrom(form, 'limit');
    if (!ids.includes(id) || !limit) return notice('Enter a positive maximum order.', 'error');
    const robot = state.robots[id]; robot.limitCents = limit; robot.asset = form.elements.asset.value; robot.exitOnly = form.elements.exitOnly.checked;
    record(`Alex set ${names[id]}'s virtual order limit to ${money(limit)}, allowed ${robot.asset === 'both' ? 'WOKB and USDT0' : robot.asset}${robot.exitOnly ? ', and chose exit-only mode' : ''}.`);
    notice(`${names[id]}'s illustrative controls saved.`);
  });
  document.querySelector('#rule-form').addEventListener('submit', event => {
    event.preventDefault(); state.ruleEnabled = event.currentTarget.elements.enabled.checked;
    record(state.ruleEnabled ? 'Alex required Nova to wait while Atlas is active.' : 'Alex removed Nova’s illustrative Atlas condition.');
    notice('Illustrative coordination rule saved.');
  });
  document.querySelector('#order-form').addEventListener('submit', event => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); const id = data.get('robot'); const amount = amountFrom(form); const asset = data.get('asset'); const exit = data.get('exit') === 'on';
    if (!ids.includes(id) || !amount) return notice('Enter a positive order amount.', 'error');
    const robot = state.robots[id];
    const reason = robot.revoked ? 'its credential was revoked' : amount > robot.capitalCents ? 'it exceeds isolated virtual capital' : amount > robot.limitCents ? 'it exceeds that robot’s order limit' : robot.asset !== 'both' && asset !== robot.asset ? `${asset} is not an allowed asset` : !exit && !robot.active ? 'entries are paused' : !exit && robot.exitOnly ? 'the robot is exit-only' : !exit && id === 'nova' && state.ruleEnabled && state.robots.atlas.active ? 'Atlas is active and Nova must wait' : null;
    if (reason) {
      record(`${names[id]} ${exit ? 'exit' : 'entry'} rejected: ${reason}. No trade occurred.`);
      return notice(`${names[id]} rejected: ${reason}. No trade occurred.`, 'error');
    }
    record(`${names[id]} ${exit ? 'exit' : 'entry'} for ${money(amount)} ${asset} allowed in the browser demo. No trade or fill occurred.`);
    notice(`${names[id]} allowed in this simulated decision. No transaction was sent.`);
  });
  document.querySelector('#demo-robots').addEventListener('click', event => {
    const button = event.target.closest('[data-demo-action]'); if (!button) return;
    const id = button.dataset.robot; if (!ids.includes(id) || state.robots[id].revoked) return;
    if (button.dataset.demoAction === 'toggle') {
      state.robots[id].active = !state.robots[id].active;
      record(`Alex ${state.robots[id].active ? 'resumed' : 'paused'} ${names[id]}’s illustrative entries.`);
      notice(`${names[id]} ${state.robots[id].active ? 'resumed' : 'paused'} in this browser.`);
    } else if (button.dataset.demoAction === 'revoke') {
      state.robots[id].revoked = true;
      record(`Alex revoked ${names[id]}’s illustrative credential. New orders are blocked.`);
      notice(`${names[id]} credential revoked in this browser. Reset the demo to restore it.`);
    }
  });
  document.querySelector('#reset-demo').addEventListener('click', () => { state = fresh(); persist(); render(); showControls(); notice('Demo reset to Alex’s starting portfolio.'); });
  render(); showControls();
})();
