import {
  categories, createRequest, deleteRequest, getRequest, listRequests, priorities, statuses, updateRequest,
} from './store.js';

const app = document.querySelector('#app');
const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
const filters = { search: '', status: '' };
const feedback = document.querySelector('#feedback');
let feedbackTimer;

function template(id) {
  return document.getElementById(id).content.cloneNode(true);
}

function addOptions(select, choices) {
  for (const [value, label] of Object.entries(choices)) {
    select.add(new Option(label, value));
  }
}

function announce(message) {
  window.clearTimeout(feedbackTimer);
  feedback.textContent = message;
  feedbackTimer = window.setTimeout(() => { feedback.textContent = ''; }, 4500);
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
  app.querySelector('#edit-link').href = `#/requests/${request.id}/edit`;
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
  setupDeletion(request);
}

function setupDeletion(request) {
  const dialog = app.querySelector('dialog');
  const form = dialog.querySelector('form');
  const buttons = form.querySelectorAll('button');
  const errorMessage = dialog.querySelector('.form-error');
  dialog.querySelector('#delete-description').textContent = `Заявка № ${request.id} будет удалена из журнала.`;

  app.querySelector('#delete-button').addEventListener('click', () => {
    errorMessage.hidden = true;
    dialog.showModal();
  });
  dialog.addEventListener('cancel', (event) => {
    if (buttons[0].disabled) event.preventDefault();
  });
  form.addEventListener('submit', async (event) => {
    if (event.submitter?.value !== 'delete') return;
    event.preventDefault();
    for (const button of buttons) button.disabled = true;
    try {
      await deleteRequest(request.id);
      if (dialog.isConnected) {
        dialog.close();
        location.hash = '#/requests';
      }
      announce('Заявка удалена.');
    } catch (error) {
      errorMessage.textContent = error.message;
      errorMessage.hidden = false;
    } finally {
      for (const button of buttons) button.disabled = false;
    }
  });
}

function renderForm(id = null) {
  const existing = id === null ? null : getRequest(id);
  app.replaceChildren(template('form-page'));
  app.querySelector('h1').textContent = existing ? 'Редактирование заявки' : 'Новая заявка';
  app.querySelector('#cancel-link').href = existing ? `#/requests/${id}` : '#/requests';

  const form = app.querySelector('form');
  const submit = form.querySelector('button[type="submit"]');
  const errorMessage = form.querySelector('.form-error');
  submit.textContent = existing ? 'Сохранить изменения' : 'Создать заявку';
  addOptions(form.elements.category, categories);
  addOptions(form.elements.priority, priorities);
  addOptions(form.elements.status, statuses);

  const initialValues = existing ?? { category: '', priority: 'normal', status: 'new' };
  for (const field of ['title', 'requester', 'description', 'category', 'priority', 'status']) {
    form.elements[field].value = initialValues[field] ?? '';
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    submit.disabled = true;
    errorMessage.hidden = true;
    const input = Object.fromEntries(new FormData(form));
    try {
      const saved = existing ? await updateRequest(id, input) : await createRequest(input);
      if (form.isConnected) location.hash = `#/requests/${saved.id}`;
      announce(existing ? 'Изменения сохранены.' : 'Заявка создана.');
    } catch (error) {
      errorMessage.textContent = error.message;
      errorMessage.hidden = false;
    } finally {
      submit.disabled = false;
    }
  });
}

function renderRoute(event) {
  const route = location.hash || '#/requests';
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === 'list' && route.startsWith('#/requests')) {
      link.setAttribute('aria-current', route === '#/requests' ? 'page' : 'location');
    } else if (link.dataset.nav === 'new' && route === '#/new') {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }

  try {
    const detailRoute = /^#\/requests\/(\d+)$/.exec(route);
    const editRoute = /^#\/requests\/(\d+)\/edit$/.exec(route);
    if (route === '#/requests') renderList();
    else if (route === '#/new') renderForm();
    else if (detailRoute) renderDetail(Number(detailRoute[1]));
    else if (editRoute) renderForm(Number(editRoute[1]));
    else throw new Error('Раздел не найден.');
  } catch (error) {
    app.replaceChildren(template('problem-page'));
    app.querySelector('h1').textContent = error.message;
  }

  const heading = app.querySelector('h1');
  document.title = `${heading.textContent} · Журнал заявок`;
  if (event) {
    window.scrollTo(0, 0);
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

window.addEventListener('hashchange', renderRoute);
renderRoute();
