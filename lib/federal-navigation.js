/** Each source has its own numbering; never match unrelated indicators by name. */
export function buildFederalDetailCatalog(control, metricIds, { includeRegional = false } = {}) {
  const regionalIds = new Set(metricIds);
  return ['agreement', 'collegium'].flatMap(source => (control[source] ?? [])
    .filter(row => row.type !== 'Компонент' && (includeRegional || !regionalIds.has(row.regionalId)))
    .map(row => ({ key: `federal:${source}:${row.id}`, source, row })));
}

export function federalMetricTarget(row, source, metricIds) {
  return row.regionalId && metricIds.includes(row.regionalId)
    ? row.regionalId : `federal:${source}:${row.id}`;
}

/** Converts the compact URL form (agreement:24) into a catalog key safely. */
export function federalDetailKeyFromUrl(value, catalog) {
  if (typeof value !== 'string') return null;
  const match = /^(agreement|collegium):([^:]+)$/.exec(value);
  if (!match) return null;
  const [source, id] = match.slice(1);
  const candidates = [id];
  // Коллегия хранит номера как 1.24, а внешний навигатор использует
  // короткое 24. Более детальные номера (например, 1.1.1) не меняем.
  if (source === 'collegium' && /^\d+$/.test(id)) candidates.push(`1.${id}`);
  const key = candidates
    .map(candidate => `federal:${source}:${candidate}`)
    .find(candidate => catalog.some(item => item.key === candidate));
  return key ?? null;
}

/** Converts a catalog key back into the compact URL form. */
export function federalDetailUrlValue(key) {
  const match = /^federal:(agreement|collegium):([^:]+)$/.exec(key ?? '');
  if (!match) return null;
  const [source, id] = match.slice(1);
  const shortId = source === 'collegium' && /^1\.\d+$/.test(id) ? id.slice(2) : id;
  return `${source}:${shortId}`;
}

const agreementRegularIds = new Set(['17', '16', '31', '32', '30', '33', '2', '3', '10', '37', '38', '39']);
const contractIds = new Set(['5', '6', '8', '11', '12', '13', '14', '21', '23']);
const collegiumRegularIds = new Set([
  '1.3', '1.4', '1.5', '1.6', '1.7', '1.8', '1.9', '1.10', '1.11', '1.12',
  '1.13', '1.14', '1.17', '1.19', '1.20', '1.23', '1.24',
]);

const shortFederalNames = {
  'agreement:1': 'Взаимодействие с ГИС ОМС и ЕГИСЗ',
  'agreement:2': 'Медицинские свидетельства о рождении',
  'agreement:3': 'Медицинские свидетельства о смерти',
  'agreement:4': 'Исследования КТ и МРТ в ЕГИСЗ',
  'agreement:5': 'Передача сведений в РСОСЗ',
  'agreement:6': 'Виды СЭМД для ФРЛОЗ',
  'agreement:7': 'Виды СЭМД в тестовой среде РЭМД',
  'agreement:8': 'Передача сведений в ФРЛЛО',
  'agreement:9': 'Интеграция с ФРМО и ФРМР',
  'agreement:10': 'СЭМД для электронной медкнижки',
  'agreement:11': 'Заключение частного охранника',
  'agreement:12': 'Заключение частного детектива',
  'agreement:13': 'Аннулирование заключения детектива',
  'agreement:14': 'Аннулирование заключения охранника',
  'agreement:15': 'Медицинское заключение для водителей',
  'agreement:16': 'Прикрепление через ЕПГУ за 2 рабочих дня',
  'agreement:17': 'Прикрепление через ЕПГУ: финальный статус',
  'agreement:18': 'Технические ошибки записи через ЕПГУ',
  'agreement:19': 'Витрина НСУД для записи к врачу',
  'agreement:20': 'Дистанционная запись к врачу',
  'agreement:21': 'Анкеты при записи на диспансеризацию',
  'agreement:22': 'Регистрация СЭМД в течение одного дня',
  'agreement:23': 'Заказ справок онлайн через ЕПГУ',
  'agreement:24': 'Виды СЭМД, доступные на ЕПГУ',
  'agreement:25': 'Граждане, использующие услуги ЕПГУ',
  'agreement:26': 'Доступность ЭМД пользователям ЕПГУ',
  'agreement:29': 'Доля ошибок регистрации СЭМД в РЭМД',
  'agreement:30': 'Амбулаторный эпикриз',
  'agreement:31': 'Диспансеризация и профосмотры: СЭМД 228',
  'agreement:32': 'Выписной эпикриз стационара',
  'agreement:33': 'Карта вызова скорой помощи',
  'agreement:34': 'Справки о постановке на учёт по беременности',
  'agreement:35': 'Протоколы консилиума онкологов',
  'agreement:36': 'Доступ к ЭМД в ФАП и ФП',
  'agreement:37': 'Извещение об инфекционном заболевании',
  'agreement:38': 'Выписка из протокола врачебной комиссии',
  'agreement:39': 'Льготный рецепт',
  'agreement:40': 'Медицинские изделия с ИИ',
  'agreement:41': 'Маммография, обработанная ИИ',
  'agreement:42': 'Рентгенография и флюорография, обработанные ИИ',
  'agreement:43': 'КТ органов грудной клетки, обработанная ИИ',
  'collegium:1.1': 'Защищённое взаимодействие с ЕГИСЗ',
  'collegium:1.1.1': 'ТВСП, передающие сведения в ФЭР',
  'collegium:1.1.2': 'ТВСП, передающие сведения в РЭМД',
  'collegium:1.2': 'Случаи медицинской помощи с ЭМД',
  'collegium:1.3': 'Врачи, подписавшие хотя бы один СЭМД',
  'collegium:1.4': 'Врачи МО III уровня с подписанными СЭМД',
  'collegium:1.5': 'Педиатры: свыше 500 СЭМД',
  'collegium:1.6': 'Терапевты: свыше 500 СЭМД',
  'collegium:1.7': 'Врачи общей практики: свыше 500 СЭМД',
  'collegium:1.8': 'Кардиологи: свыше 500 СЭМД',
  'collegium:1.9': 'Онкологи: свыше 500 СЭМД',
  'collegium:1.10': 'Акушеры-гинекологи: свыше 500 СЭМД',
  'collegium:1.11': 'Хирурги: свыше 500 СЭМД',
  'collegium:1.12': 'Офтальмологи: свыше 500 СЭМД',
  'collegium:1.13': 'Стоматологи: свыше 500 СЭМД',
  'collegium:1.14': 'Амбулаторные ТВСП: передача СЭМД',
  'collegium:1.15': 'ТВСП: диспансеризация и профосмотры',
  'collegium:1.16': 'Первичный осмотр в приёмном отделении',
  'collegium:1.17': 'Стационарные ТВСП: выписные эпикризы',
  'collegium:1.18': 'Выписные эпикризы роддомов',
  'collegium:1.18.1': 'Эпикризы роддомов относительно свидетельств',
  'collegium:1.19': 'Станции СМП: карты вызова',
  'collegium:1.20': 'КДЛ: лабораторные исследования',
  'collegium:1.21': 'Цитологические исследования',
  'collegium:1.22': 'Патологоанатомические исследования',
  'collegium:1.23': 'ТВСП: диагностические исследования',
  'collegium:1.24': 'МО II–III уровней: протоколы ТМК',
  'collegium:1.25': 'Подключение частных МО к ЕГИСЗ',
};

const regionalMenuItems = {
  visitMax: ['Запись на приём через МАХ', 'max'],
  tmkMaxCount: ['ТМК посредством МАХ', 'max'],
  elnMaxCount: ['Закрытие ЛВН после ТМК через МАХ', 'max'],
  shortInput: ['Краткий ввод: всего', 'reference'],
  shortInputAmb: ['Краткий ввод: амбулаторно', 'reference'],
  shortInputHosp: ['Краткий ввод: стационар', 'reference'],
  hospitalCount: ['Количество госпитализаций', 'reference'],
  fapSemdCount: ['Зарегистрированные СЭМД по ФАП и ФП', 'reference'],
  errors: ['Ошибки регистрации СЭМД за неделю', 'reference'],
};

export const indicatorMenuGroupDefinitions = [
  { id: 'agreement-regular', label: 'Соглашение · регулярный контроль' },
  { id: 'agreement-periodic', label: 'Соглашение · периодический контроль' },
  { id: 'contract', label: 'В контракте' },
  { id: 'max', label: 'МАХ' },
  { id: 'collegium-regular', label: 'Коллегия · регулярный контроль' },
  { id: 'collegium-periodic', label: 'Коллегия · периодический контроль' },
  { id: 'reference', label: 'Справочно' },
];

/** Builds the complete, non-overlapping 78-card sidebar catalog. */
export function buildIndicatorMenuGroups(control, metricIds) {
  const groups = new Map(indicatorMenuGroupDefinitions.map(group => [group.id, { ...group, items: [] }]));
  for (const source of ['agreement', 'collegium']) {
    for (const row of control[source] ?? []) {
      if (row.type === 'Компонент') continue;
      const groupId = source === 'agreement'
        ? contractIds.has(row.id) ? 'contract'
          : agreementRegularIds.has(row.id) ? 'agreement-regular' : 'agreement-periodic'
        : collegiumRegularIds.has(row.id) ? 'collegium-regular' : 'collegium-periodic';
      const target = federalMetricTarget(row, source, metricIds);
      groups.get(groupId).items.push({
        key: target,
        sourceKey: `${source}:${row.id}`,
        target,
        shortName: shortFederalNames[`${source}:${row.id}`] ?? row.name,
        source,
        row,
      });
    }
  }
  for (const [target, [shortName, groupId]] of Object.entries(regionalMenuItems)) {
    groups.get(groupId).items.push({ key: target, sourceKey: `regional:${target}`, target, shortName, source: 'regional', row: null });
  }
  return indicatorMenuGroupDefinitions.map(({ id }) => groups.get(id));
}
