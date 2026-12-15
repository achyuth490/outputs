const toast = document.querySelector('.toast');
const API_BASE = (window.THREADLINE_API_URL || '').replace(/\/$/, '');
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

document.querySelectorAll('.nav-item').forEach((item) => {
  item.addEventListener('click', (event) => {
    const href = item.getAttribute('href');
    if (href && href.startsWith('#')) {
      const target = document.querySelector(href);
      if (target) {
        event.preventDefault();
        document.querySelectorAll('.nav-item').forEach((nav) => nav.classList.remove('active'));
        item.classList.add('active');
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (!['#overview', '#journeys', '#friction', '#recovery'].includes(href)) {
          showToast('This workspace is ready to connect to your customer data.');
        }
      }
    }
  });
});

document.querySelector('#dateButton').addEventListener('click', () => showToast('Showing the last 7 days of journey activity.'));
document.querySelector('#journeyDetails').addEventListener('click', () => showToast('Journey map opened for all customer sessions.'));
document.querySelector('#exploreInsight').addEventListener('click', () => {
  document.querySelector('#friction').scrollIntoView({ behavior: 'smooth', block: 'center' });
  showToast('Shipping clarity is the top friction signal this week.');
});
document.querySelector('#seeAllFriction').addEventListener('click', () => showToast('Showing the 12 friction patterns detected this week.'));
document.querySelector('#seeAllActions').addEventListener('click', () => showToast('There are 7 recovery opportunities ready to review.'));

document.querySelectorAll('.op-arrow').forEach((button) => {
  button.addEventListener('click', () => {
    const detail = button.closest('.opportunity').querySelector('.action-detail');
    const isOpening = detail.hidden;
    detail.hidden = !isOpening;
    button.textContent = isOpening ? '↙' : '↗';
    button.setAttribute('aria-expanded', String(isOpening));
  });
});

const investigation = document.querySelector('#investigationModal');
let activeSessionId = 'S-2841';
async function loadSession(sessionId) {
  const timeline = document.querySelector('#sessionTimeline');
  timeline.innerHTML = '<p class="intro">Loading saved journey and analyzing signals…</p>';
  try {
    const response = await fetch(`${API_BASE}/api/sessions/${encodeURIComponent(sessionId)}/analysis`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not load session');
    const { session, analysis } = result;
    activeSessionId = session.id;
    document.querySelector('#sessionAvatar').textContent = session.initials;
    document.querySelector('#sessionSummary').textContent = `Sample customer · Session #${session.id}`;
    document.querySelector('#sessionMeta').textContent = `${session.customerType} · ${session.product} · $${session.price}`;
    timeline.innerHTML = session.events.map((event) => `<div class="timeline-event"><i class="timeline-pin ${event.type === 'friction' ? 'alert' : event.type === 'end' ? 'end' : 'done'}"></i><span class="event-time">${event.time}</span><div><strong>${event.name}</strong><span>${event.detail}</span></div></div>`).join('');
    document.querySelector('#confidenceLabel').textContent = `LIKELY FRICTION · ${analysis.confidence}% CONFIDENCE · DEMO RULES`;
    document.querySelector('#causeTitle').textContent = analysis.cause;
    document.querySelector('#evidenceCount').textContent = `${analysis.signals.length} signals`;
    document.querySelector('#explanationText').textContent = analysis.explanation;
    document.querySelector('#evidenceTags').innerHTML = analysis.signals.map((signal) => `<span>✳ ${signal}</span>`).join('');
    document.querySelector('#actionTitle').textContent = analysis.actionTitle;
    document.querySelector('#actionMessage').textContent = `“${analysis.message}”`;
    document.querySelector('#approvedState').hidden = true;
    const approve = document.querySelector('#approveAction');
    approve.disabled = false;
    approve.innerHTML = 'Approve recovery <span>→</span>';
  } catch {
    timeline.innerHTML = '<p class="intro">Could not reach the local server. Start it with <code>npm start</code> and refresh.</p>';
  }
}
const openInvestigation = () => {
  investigation.hidden = false;
  document.body.style.overflow = 'hidden';
  document.querySelector('[data-close-investigation]').focus();
  loadSession(activeSessionId);
};
const closeInvestigation = () => {
  investigation.hidden = true;
  document.body.style.overflow = '';
  document.querySelector('#runAnalysis').focus();
};
document.querySelector('#runAnalysis').addEventListener('click', openInvestigation);
document.querySelector('#sessionPicker').addEventListener('change', (event) => loadSession(event.target.value));
fetch(`${API_BASE}/api/sessions`).then((response) => response.json()).then(({ sessions }) => {
  const picker = document.querySelector('#sessionPicker');
  picker.innerHTML = sessions.map((session) => `<option value="${session.id}">${session.id}</option>`).join('');
  if (sessions.some((session) => session.id === activeSessionId)) picker.value = activeSessionId;
}).catch(() => showToast('Start the local server with npm start to load sample sessions.'));
document.querySelectorAll('[data-close-investigation]').forEach((button) => button.addEventListener('click', closeInvestigation));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !investigation.hidden) closeInvestigation();
});
document.querySelector('#approveAction').addEventListener('click', async () => {
  const button = document.querySelector('#approveAction');
  button.disabled = true;
  try {
    const response = await fetch(`${API_BASE}/api/recoveries`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessionId: activeSessionId, action: document.querySelector('#actionTitle').textContent, message: document.querySelector('#actionMessage').textContent }) });
    if (!response.ok) throw new Error('Save failed');
    document.querySelector('#approvedState').hidden = false;
    button.textContent = 'Approved';
  } catch {
    button.disabled = false;
    showToast('Could not save. Check that the local server is running.');
  }
});
document.querySelector('#editAction').addEventListener('click', () => {
  const message = document.querySelector('#actionMessage');
  const revised = window.prompt('Edit the suggested recovery message:', message.textContent);
  if (revised && revised.trim()) message.textContent = revised.trim();
});


// Customers navigation: list the available sample journeys and open them in the investigator.
(() => {
  let section=document.querySelector('#customers');
  if(!section){section=document.createElement('section');section.id='customers';section.className='customers-section';section.innerHTML='<div class="section-head"><div><div class="section-kicker">CUSTOMER JOURNEYS</div><h2>Customers</h2><p class="section-subtitle">Search sample shoppers and open a journey investigation.</p></div><label class="customer-search">⌕ <input id="customerSearch" type="search" placeholder="Search customers or products"></label></div><div class="customer-table"><div class="customer-table-head"><span>SESSION</span><span>CUSTOMER TYPE</span><span>PRODUCT</span><span>CART VALUE</span><span>ACTION</span></div><div id="customerRows"><p class="customer-empty">Loading customers…</p></div></div>';document.querySelector('.content').insertBefore(section,document.querySelector('.footer'));}
  const style=document.createElement('style');style.textContent='.customers-section{border-top:1px solid #e9eae5;margin-top:28px;padding-top:22px;scroll-margin-top:75px}.customer-search{background:white;border:1px solid #e9eae5;border-radius:7px;padding:8px}.customer-search input{border:0;outline:0;font:11px var(--font);width:180px}.customer-table{background:#fff;border:1px solid #e9eae5;border-radius:8px;overflow:hidden}.customer-table-head,.customer-row{display:grid;grid-template-columns:1fr 1.2fr 1.5fr .8fr .9fr;gap:10px;padding:12px 14px;align-items:center}.customer-table-head{background:#fafaf7;color:#858b82;font-size:8px;font-weight:700}.customer-row{border-top:1px solid #f0f1ed;color:#62695f;font-size:10px}.customer-row button{border:0;border-radius:5px;background:#eef3ed;color:#526f55;padding:7px;cursor:pointer}.customer-empty{padding:14px;color:#858b82;font-size:10px}.profile{position:relative}.profile-menu{position:absolute;bottom:45px;left:0;width:190px;background:#fff;border:1px solid #e9eae5;border-radius:8px;padding:10px;box-shadow:0 8px 24px #2222;z-index:5}.profile-menu[hidden]{display:none}.profile-menu strong,.profile-menu span{display:block;font-size:10px}.profile-menu span{color:#82877f;margin:4px 0}.profile-menu button{display:block;width:100%;border:0;background:none;text-align:left;padding:8px;cursor:pointer;font:10px var(--font)}';document.head.append(style);
  const profile=document.querySelector('.profile'),profileButton=profile.querySelector('.dots');let menu=document.querySelector('#profileMenu');if(!menu){menu=document.createElement('div');menu.id='profileMenu';menu.className='profile-menu';menu.hidden=true;menu.innerHTML='<strong>Alex Morgan</strong><span>Admin · Studio Goods</span><button data-profile-action="Account details">Account details</button><button data-profile-action="Workspace settings">Workspace settings</button><button data-profile-action="Sign out">Sign out</button>';profile.append(menu);}
  profileButton.setAttribute('aria-expanded','false');profileButton.addEventListener('click',()=>{menu.hidden=!menu.hidden;profileButton.setAttribute('aria-expanded',String(!menu.hidden));});menu.addEventListener('click',e=>{const b=e.target.closest('[data-profile-action]');if(!b)return;menu.hidden=true;showToast(`${b.dataset.profileAction}: sample workspace profile`);});document.addEventListener('click',e=>{if(!e.target.closest('.profile'))menu.hidden=true;});
  const search=document.querySelector('#customerSearch'),rows=document.querySelector('#customerRows');let customers=[];function render(){const q=search.value.toLowerCase(),items=customers.filter(s=>`${s.id} ${s.customerType} ${s.product}`.toLowerCase().includes(q));rows.innerHTML=items.length?items.map(s=>`<div class="customer-row"><strong>#${s.id}</strong><span>${s.customerType}</span><span>${s.product}</span><span>$${Number(s.price).toFixed(2)}</span><button data-session-id="${s.id}">View journey →</button></div>`).join(''):'<p class="customer-empty">No matching sessions found.</p>'; }
  search.addEventListener('input',render);rows.addEventListener('click',e=>{const b=e.target.closest('[data-session-id]');if(!b)return;const picker=document.querySelector('#sessionPicker');if(picker)picker.value=b.dataset.sessionId;document.querySelector('#runAnalysis').click();});fetch(`${API_BASE}/api/sessions`).then(r=>r.json()).then(data=>{customers=data.sessions||[];render();}).catch(()=>{rows.innerHTML='<p class="customer-empty">Could not load customer sessions. Refresh and try again.</p>';});
})();

document.querySelector('#customerRows').addEventListener('click',e=>{const b=e.target.closest('[data-session-id]');if(b)activeSessionId=b.dataset.sessionId;},true);


// Keep profile options reachable on compact screens where the dots button is hidden.
const profileAvatar = document.querySelector('.profile .user-avatar');
if (profileAvatar) {
  profileAvatar.setAttribute('role', 'button');
  profileAvatar.setAttribute('tabindex', '0');
  profileAvatar.setAttribute('aria-label', 'Open profile options');
  profileAvatar.style.cursor = 'pointer';
  profileAvatar.addEventListener('click', () => document.querySelector('.profile .dots').click());
  profileAvatar.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); document.querySelector('.profile .dots').click(); } });
}
