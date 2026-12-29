import reorganizations from "../config/mo-reorganizations.json" with { type: "json" };

const groups = Array.isArray(reorganizations.groups) ? reorganizations.groups : [];
const monthNames = ["январ", "феврал", "март", "апрел", "ма", "июн", "июл", "август", "сентябр", "октябр", "ноябр", "декабр"];

function periodEnd(dataset, referenceYear) {
  const text = String(dataset?.date ?? dataset?.currentLabel ?? dataset?.period ?? "");
  const iso = text.match(/^\d{4}-\d{2}-\d{2}$/u);
  if (iso) return iso[0];
  const full = [...text.matchAll(/(\d{2})\.(\d{2})\.(\d{4})/gu)].at(-1);
  if (full) return `${full[3]}-${full[2]}-${full[1]}`;
  const year = text.match(/20\d{2}/u)?.[0] ?? referenceYear;
  const short = [...text.matchAll(/(\d{2})\.(\d{2})(?!\d)/gu)].at(-1);
  if (year && short) return `${year}-${short[2]}-${short[1]}`;
  const lower = text.toLocaleLowerCase("ru");
  let month = -1, offset = -1;
  for (const [i, name] of monthNames.entries()) {
    const position = lower.lastIndexOf(name);
    if (position > offset) { month = i; offset = position; }
  }
  return year && month >= 0 ? `${year}-${String(month + 1).padStart(2, "0")}-01` : null;
}

export function archivedOidsForDataset(dataset, referenceYear) {
  const end = periodEnd(dataset, referenceYear);
  if (!end) return new Set();
  return new Set(groups
    .filter((group) => end >= String(group.effectiveDate ?? "9999-12-31"))
    .flatMap((group) => (group.predecessors ?? []).map((item) => item.oldOid).filter(Boolean)));
}

const rowOid = row => row.oid ?? row.moOid;
const numeric = n => typeof n === "number" && Number.isFinite(n);
const pair = (row, field) => {
  const m = String(row[field] ?? "").match(/^\s*([\d\s]+)\s*\/\s*([\d\s]+)\s*$/u);
  return m ? {numerator:Number(m[1].replace(/\s/gu,"")),denominator:Number(m[2].replace(/\s/gu,""))} : null;
};
const sumPairs = (rows, getter) => rows.reduce((a,row) => {
  const p = getter(row);
  return p ? {numerator:a.numerator+p.numerator,denominator:a.denominator+p.denominator} : a;
}, {numerator:0,denominator:0});
const countPair = row => numeric(row.count) && numeric(row.volume) ? {numerator:row.count,denominator:row.volume} : null;
const detailPair = detail => numeric(detail?.registered) && numeric(detail?.volume) ? {numerator:detail.registered,denominator:detail.volume} : null;
const share = p => ({...p,fact:p.denominator>0?p.numerator/p.denominator*100:null});

export function filterActiveOidDetails(details, dataset, referenceYear) {
  const archived = archivedOidsForDataset(dataset, referenceYear);
  return Object.fromEntries(Object.entries(details ?? {}).filter(([oid])=>!archived.has(oid)));
}

export function filterActiveOrganizationRows(dataset, {referenceYear, detailsByOid} = {}) {
  if (!dataset || !Array.isArray(dataset.rows)) return dataset;
  const archived = archivedOidsForDataset(dataset, referenceYear);
  if (!archived.size) return dataset;
  const removed = dataset.rows.filter(row=>archived.has(rowOid(row)));
  if (!removed.length) return dataset;
  const rows = dataset.rows.filter(row=>!archived.has(rowOid(row)));
  const out = {...dataset, rows};
  // Subtract only explicitly documented integer components. No reconstruction
  // of a denominator from a rounded percentage, and no transfer to successor.
  const getPair = row => detailPair(detailsByOid?.[rowOid(row)]) ?? countPair(row);
  const known = removed.every(row=>getPair(row) || (row.fact==null && row.count==null));
  const excluded = sumPairs(removed,getPair);
  if (dataset.summary && known && numeric(dataset.summary.numerator) && numeric(dataset.summary.denominator)) {
    out.summary = {...dataset.summary,...share({numerator:dataset.summary.numerator-excluded.numerator,denominator:dataset.summary.denominator-excluded.denominator})};
  }
  if (known && dataset.regionalSourceTotals !== true && numeric(dataset.numerator) && numeric(dataset.denominator)) {
    Object.assign(out,share({numerator:dataset.numerator-excluded.numerator,denominator:dataset.denominator-excluded.denominator}));
  }
  if (!known && dataset.regionalSourceTotals !== true && numeric(dataset.numerator) && numeric(dataset.denominator)) {
    // Historical aggregate cannot be safely recomputed from ratios alone.
    out.numerator=null; out.denominator=null; out.fact=null;
    out.activeComparisonUnavailable=true;
  }
  if (excluded.denominator>0 && numeric(dataset.previousNumerator) && numeric(dataset.previousDenominator)
      && archivedOidsForDataset({date:dataset.previousDate},referenceYear).size) {
    // A carried row retains BOTH components of the previous cut verbatim.
    const carry = removed.filter(row=>getPair(row));
    if (carry.every(row=>row.sourceDate===dataset.previousDate)) {
      out.previousNumerator=dataset.previousNumerator-excluded.numerator;
      out.previousDenominator=dataset.previousDenominator-excluded.denominator;
    } else {
      out.previousNumerator=null; out.previousDenominator=null;
      out.activeComparisonUnavailable=true;
    }
  }
  return out;
}

export function filterActiveDatasetMap(datasetMap, {referenceYear, detailsByMetric} = {}) {
  return Object.fromEntries(Object.entries(datasetMap ?? {}).map(([key,dataset])=>[key,filterActiveOrganizationRows(dataset,{referenceYear,detailsByOid:detailsByMetric?.[key]})]));
}

export function filterActiveMonthlyDataset(dataset, referenceYear) {
  if (!dataset || !Array.isArray(dataset.rows)) return dataset;
  const archived=archivedOidsForDataset(dataset,referenceYear);
  const removed=dataset.rows.filter(row=>archived.has(rowOid(row)));
  if (!removed.length) return dataset;
  const rows=dataset.rows.filter(row=>!archived.has(rowOid(row)));
  // A September regional aggregate remains historical, even when the
  // October table lists only current legal entities.
  const priorArchived=archivedOidsForDataset({currentLabel:dataset.previousLabel},referenceYear);
  const prevRemoved=dataset.rows.filter(row=>priorArchived.has(rowOid(row)));
  const previous=dataset.regional?.previous ?? sumPairs(dataset.rows,row=>pair(row,"juneQuantity"));
  const current=dataset.regional?.current ?? sumPairs(dataset.rows,row=>pair(row,"julyQuantity"));
  const prevExcluded=sumPairs(prevRemoved,row=>pair(row,"juneQuantity"));
  const currExcluded=sumPairs(removed,row=>pair(row,"julyQuantity"));
  return {...dataset,rows,regional:{...dataset.regional,
    previous:{numerator:previous.numerator-prevExcluded.numerator,denominator:previous.denominator-prevExcluded.denominator},
    current:{numerator:current.numerator-currExcluded.numerator,denominator:current.denominator-currExcluded.denominator}}};
}

export function filterActiveMonthlyDatasetMap(datasetMap, referenceYear) {
  return Object.fromEntries(Object.entries(datasetMap ?? {}).map(([id,dataset])=>[id,filterActiveMonthlyDataset(dataset,referenceYear)]));
}

export function filterActivePhysicianSnapshot(snapshot) {
  const out={...snapshot};
  for (const [dataKey,summaryKey,periodKey,dateKey] of [
    ["datasets","summary","periods","date"],["previousDatasets","previousSummary","previousPeriods","previousDate"]
  ]) {
    if (!snapshot[dataKey]) continue;
    const datasets={},summary={...snapshot[summaryKey]};
    for (const [id,rows] of Object.entries(snapshot[dataKey])) {
      const result=filterActiveOrganizationRows({date:snapshot[periodKey]?.[id]?.date??snapshot[dateKey],rows,summary:summary[id]});
      datasets[id]=result.rows;summary[id]=result.summary;
    }
    out[dataKey]=datasets;out[summaryKey]=summary;
  }
  return out;
}

export function isArchivedOrganizationOid(oid, dataset) {
  return Boolean(oid) && archivedOidsForDataset(dataset).has(oid);
}
