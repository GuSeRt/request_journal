import { categories, getRequest, listRequests, priorities, statuses } from './store.js';

const app = document.querySelector('#app');
const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
const filters = { search: '', status: '' };

function template(id) {
  return document.getElementById(id).content.cloneNode(true);
}

function addOptions(select, choices) {
  for (const [value, label] of Object.entries(choices)) {
    select.add(new Option(label, value));
  }
}

function setBadge(element, kind, value, label) {
  element.textContent = label;
  element.classList.add(`${kind}-${value}`);
}

function renderRow(request) {
  const row = template('request-row');
  const title = row.querySelector('.request-link');
  title.href = `#/requests/${request.id}`;
  title.textContent = request.title;
  row.querySelector('.reference').textContent = `№ ${request.id}`;
  row.querySelector('.requester').textContent = request.requester;
  row.querySelector('.category').textContent = categories[request.category];
  row.querySelector('.date').textContent = dateFormat.format(new Date(request.createdAt));
  setBadge(row.querySelector('.priority .badge'), 'priority', request.priority, priorities[request.priority]);
  setBadge(row.querySelector('.status .badge'), 'status', request.status, statuses[request.status]);
  return row;
}

function renderList() {
  const requests = listRequests();
  app.replaceChildren(template('list-page'));

  const counts = { all: requests.length, new: 0, inProgress: 0, closed: 0 };
  for (const request of requests) counts[request.status] += 1;
  for (const counter of app.querySelectorAll('[data-count]')) {
    counter.textContent = counts[counter.dataset.count];
  }

  const search = app.querySelector('#search');
  const status = app.querySelector('#status-filter');
  const rows = app.querySelector('tbody');
  const empty = app.querySelector('.empty-state');
  addOptions(status, statuses);
  search.value = filters.search;
  status.value = filters.status;

  const refresh = () => {
    filters.search = search.value;
    filters.status = status.value;
    const query = filters.search.trim().toLocaleLowerCase('ru');
    const matching = requests.filter((request) => (
      (!filters.status || request.status === filters.status)
      && `${request.title} ${request.requester}`.toLocaleLowerCase('ru').includes(query)
    ));
    rows.replaceChildren(...matching.map(renderRow));
    empty.hidden = matching.length > 0;
    empty.textContent = requests.length ? 'По заданным условиям ничего не найдено.' : 'Заявок пока нет.';
  };

  search.addEventListener('input', refresh);
  status.addEventListener('change', refresh);
  refresh();
}

function renderDetail(id) {
  const request = getRequest(id);
  app.replaceChildren(template('detail-page'));
  app.querySelector('h1').textContent = request.title;
  app.querySelector('#request-number').textContent = `Заявка № ${request.id}`;
  const details = {
    requester: request.requester,
    category: categories[request.category],
    date: dateFormat.format(new Date(request.createdAt)),
    description: request.description,
  };
  for (const [field, value] of Object.entries(details)) {
    app.querySelector(`[data-detail="${field}"]`).textContent = value;
  }
  setBadge(app.querySelector('[data-detail="priority"]'), 'priority', request.priority, priorities[request.priority]);
  setBadge(app.querySelector('[data-detail="status"]'), 'status', request.status, statuses[request.status]);
}

function renderRoute() {
  const route = location.hash || '#/requests';
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === 'list' && route.startsWith('#/requests')) {
      link.setAttribute('aria-current', route === '#/requests' ? 'page' : 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }

  try {
    const detailRoute = /^#\/requests\/(\d+)$/.exec(route);
    if (route === '#/requests') renderList();
    else if (detailRoute) renderDetail(Number(detailRoute[1]));
    else throw new Error('Раздел не найден.');
  } catch (error) {
    app.replaceChildren(template('problem-page'));
    app.querySelector('h1').textContent = error.message;
  }

  document.title = `${app.querySelector('h1').textContent} · Журнал заявок`;
}

window.addEventListener('hashchange', renderRoute);
renderRoute();
