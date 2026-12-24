import { AI_SERVICES } from './ai-handoff.js';

export const STARTUP_SERVICES = ['image', 'song', 'video'];
const STARTED_KEY = 'weronika.ai-startup.v1';

// Browsers may reject automatic popups. Never include user input in these URLs.
export function startCompanionTabs(view, storage) {
  try {
    if (storage && storage.getItem(STARTED_KEY)) return { attempted: false, blocked: [] };
    if (storage) storage.setItem(STARTED_KEY, '1');
  } catch { /* Storage can be disabled; the browser will still enforce popup policy. */ }
  const blocked = [];
  for (const kind of STARTUP_SERVICES) {
    try {
      const tab = view.open(AI_SERVICES[kind].url, '_blank');
      if (!tab) blocked.push(kind);
      else { try { tab.opener = null; } catch { /* cross-origin window */ } }
    } catch { blocked.push(kind); }
  }
  return { attempted: true, blocked };
}

export function mountStartupCompanions(doc, view) {
  let storage = null;
  try { storage = view.sessionStorage; } catch { /* private browsing */ }
  const result = startCompanionTabs(view, storage);
  const panel = doc.createElement('aside');
  panel.className = 'ai-startup-panel';
  panel.setAttribute('aria-label', 'AI companion tabs');
  const heading = doc.createElement('strong');
  heading.textContent = 'AI COMPANIONS';
  const status = doc.createElement('span');
  status.textContent = result.attempted && result.blocked.length
    ? 'Your browser may have blocked some tabs. Open them below.'
    : result.attempted
      ? 'Startup tabs requested. Sign in if needed.'
      : 'Companion tabs were requested in this browser tab. Open them again below if needed.';
  const links = doc.createElement('div');
  for (const kind of STARTUP_SERVICES) {
    const a = doc.createElement('a');
    a.href = AI_SERVICES[kind].url;
    a.textContent = `Open ${AI_SERVICES[kind].name} ↗`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    links.append(a);
  }
  const note = doc.createElement('small');
  note.textContent = 'No requests are sent automatically. These services may require sign-in and have usage limits or charges.';
  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.textContent = 'Hide';
  toggle.setAttribute('aria-expanded', 'true');
  toggle.addEventListener('click', () => {
    const hide = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!hide));
    toggle.textContent = hide ? 'Show' : 'Hide';
    status.hidden = links.hidden = note.hidden = hide;
  });
  panel.append(heading, toggle, status, links, note);
  doc.body.append(panel);
  return result;
}
