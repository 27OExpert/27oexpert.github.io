// Use the same document for both sections. Native fragment links handle history.
function syncNavigation() {
  const active = ['#research', '#miscellaneous'].includes(location.hash) ? location.hash : '#about';
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  document.querySelector('footer a').hash = active;
  document.querySelector('.skip-link').hash = active;
}
syncNavigation();
window.addEventListener('hashchange', syncNavigation);

// Move the original articles so an open summary stays open in either view.
const timeline = document.querySelector('#by-time');
const topics = document.querySelector('#by-topic');
const papers = [...topics.querySelectorAll('article')].map(paper => ({
  paper,
  group: paper.parentElement,
  timeOrder: Number(paper.dataset.timeOrder || 0),
  date: paper.querySelector('time').dateTime
}));
// Explicit ordering applies only within the same displayed month in By time.
const chronological = [...papers].sort((a, b) =>
  b.date.slice(0, 7).localeCompare(a.date.slice(0, 7)) ||
  a.timeOrder - b.timeOrder ||
  b.date.localeCompare(a.date)
);
const groups = [...topics.querySelectorAll('[data-group]')];
const filters = document.querySelectorAll('[data-filter]');
const views = document.querySelectorAll('[data-view]');
const message = document.querySelector('.result-message');

let byTopic = new URLSearchParams(location.search).get('view') !== 'time';
let category = 'publication';

function updateList() {
  for (const button of views) {
    button.setAttribute('aria-pressed', (button.dataset.view === 'topic') === byTopic);
  }
  for (const button of filters) {
    button.setAttribute('aria-pressed', button.dataset.filter === category);
  }

  let count = 0;
  for (const { paper, group } of byTopic ? papers : chronological) {
    const parent = byTopic ? group : timeline;
    if (parent !== paper.parentElement) parent.append(paper);
    paper.querySelector('h3').setAttribute('aria-level', byTopic ? '4' : '3');
    paper.hidden = paper.dataset.category !== category;
    if (!paper.hidden) count++;
  }

  timeline.hidden = byTopic;
  topics.hidden = !byTopic;
  for (const group of groups) group.hidden = !group.querySelector('article:not([hidden])');

  document.querySelector('.publication-note').hidden = category !== 'publication' || !count;
  document.querySelector('.draft-note').hidden = category !== 'draft';
  message.classList.toggle('sr-only', count > 0);
  message.textContent = count
    ? count + (count === 1 ? ' paper' : ' papers') + (byTopic ? ' by topic.' : ' by time.')
    : (category === 'draft' ? 'No working drafts posted yet.' : 'No publications yet.');
}

for (const button of filters) {
  button.addEventListener('click', () => {
    category = button.dataset.filter;
    updateList();
  });
}
for (const button of views) {
  button.addEventListener('click', () => {
    byTopic = button.dataset.view === 'topic';
    updateList();
  });
}

updateList();
document.querySelector('.view-options').hidden = false;
document.querySelector('.status-options').hidden = false;
