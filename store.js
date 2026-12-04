export const STORAGE_KEY = 'request-journal-v1';

export const categories = {
  equipment: 'Оборудование',
  software: 'Программы',
  access: 'Доступ',
  other: 'Другое',
};

export const priorities = { low: 'Низкий', normal: 'Обычный', high: 'Высокий' };
export const statuses = { new: 'Новая', inProgress: 'В работе', closed: 'Закрыта' };

const examples = [
  {
    id: 104, title: 'Не работает принтер в переговорной', requester: 'Административный отдел',
    description: 'Принтер отображается в списке устройств, но документы остаются в очереди печати.',
    category: 'equipment', priority: 'high', status: 'new', createdAt: '2026-12-03T08:30:00Z',
  },
  {
    id: 103, title: 'Доступ к общей папке отдела', requester: 'Отдел закупок',
    description: 'Требуется доступ на чтение к папке с шаблонами договоров для нового сотрудника.',
    category: 'access', priority: 'normal', status: 'inProgress', createdAt: '2026-12-02T10:15:00Z',
  },
  {
    id: 102, title: 'Обновление офисного пакета', requester: 'Бухгалтерия',
    description: 'Нужно обновить офисные программы на компьютере для подготовки отчётности.',
    category: 'software', priority: 'low', status: 'closed', createdAt: '2026-12-01T10:00:00Z',
  },
  {
    id: 101, title: 'Гарнитура для видеозвонков', requester: 'Отдел обучения',
    description: 'Нужна гарнитура для рабочего места в учебной аудитории.',
    category: 'equipment', priority: 'normal', status: 'new', createdAt: '2026-11-30T13:00:00Z',
  },
];

function readState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) {
    return { nextId: 105, records: examples.map((record) => ({ ...record })) };
  }
  return JSON.parse(saved);
}

function editState(change) {
  const update = () => {
    const state = readState();
    const result = change(state);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return result;
  };
  return navigator.locks ? navigator.locks.request(STORAGE_KEY, update) : Promise.resolve().then(update);
}

function readFields(input) {
  const title = input.title.trim();
  const requester = input.requester.trim();
  const description = input.description.trim();
  if (!title || !requester || !description) {
    throw new Error('Заполните тему, заявителя и описание.');
  }
  if (title.length > 100 || requester.length > 80 || description.length > 1500) {
    throw new Error('Сократите текст в полях формы.');
  }
  if (!Object.hasOwn(categories, input.category) || !Object.hasOwn(priorities, input.priority)
      || !Object.hasOwn(statuses, input.status)) {
    throw new Error('Проверьте категорию, приоритет и статус.');
  }
  return { title, requester, description, category: input.category, priority: input.priority, status: input.status };
}

export function listRequests() {
  return readState().records;
}

export function getRequest(id) {
  const request = listRequests().find((record) => record.id === id);
  if (!request) throw new Error('Заявка не найдена.');
  return request;
}

export async function createRequest(input) {
  const fields = readFields(input);
  return editState((state) => {
    const record = { ...fields, id: state.nextId, createdAt: new Date().toISOString() };
    state.nextId += 1;
    state.records.unshift(record);
    return record;
  });
}

export async function updateRequest(id, input) {
  const fields = readFields(input);
  return editState((state) => {
    const index = state.records.findIndex((record) => record.id === id);
    if (index === -1) throw new Error('Заявка не найдена.');
    const record = { ...state.records[index], ...fields };
    state.records[index] = record;
    return record;
  });
}

export async function deleteRequest(id) {
  return editState((state) => {
    const index = state.records.findIndex((record) => record.id === id);
    if (index === -1) throw new Error('Заявка уже удалена.');
    state.records.splice(index, 1);
  });
}
