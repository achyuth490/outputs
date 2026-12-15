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
