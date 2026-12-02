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
