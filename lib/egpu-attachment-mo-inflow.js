import { estimateAttachmentInflow } from "./egpu-attachment-inflow.js";

/**
 * Compare independently verified cumulative source cuts by exact OID.
 * A changed set does not invalidate the unchanged organizations. Missing
 * counterparts and decreases during a scope change remain unpaired.
 */
export function buildAttachmentMoInflow(dataset, snapshots) {
  if (!dataset || !snapshots?.previous || !snapshots?.current) return null;
  const aggregate = estimateAttachmentInflow({ ...dataset, comparisonNote: undefined });
  if (!aggregate || snapshots.previous.date !== aggregate.previousDate ||
      snapshots.current.date !== aggregate.currentDate ||
      snapshots.previous.period !== dataset.previousPeriod ||
      snapshots.current.period !== dataset.period ||
      snapshots.previous.total !== aggregate.previousTotal ||
      snapshots.current.total !== aggregate.currentTotal) return null;

  const old = snapshots.previous.byOid ?? {};
  const current = snapshots.current.byOid ?? {};
  const oldKeys = Object.keys(old);
  const newKeys = Object.keys(current);
  const all = [...Object.entries(old), ...Object.entries(current)];
  if (!oldKeys.length || !newKeys.length ||
      all.some(([oid, value]) => !oid || !Number.isSafeInteger(value) || value < 0)) return null;
  const sum = (values) => Object.values(values).reduce((a, b) => a + b, 0);
  if (sum(old) !== aggregate.previousTotal || sum(current) !== aggregate.currentTotal) return null;

  const scopeChanged = oldKeys.length !== newKeys.length ||
    oldKeys.some(oid => !Object.hasOwn(current, oid));
  const byOid = {};
  const excludedOids = new Set([...oldKeys, ...newKeys].filter(oid =>
    !Object.hasOwn(old, oid) || !Object.hasOwn(current, oid)));
  let count = 0;
  let organizations = 0;
  for (const oid of oldKeys) {
    if (!Object.hasOwn(current, oid)) continue;
    const previous = old[oid];
    const value = current[oid];
    // A decrease with changed scope can be a split or reassignment.
    if (scopeChanged && value < previous) {
      excludedOids.add(oid);
      continue;
    }
    const delta = value - previous;
    byOid[oid] = { previous, current: value, delta };
    count += delta;
    organizations++;
  }
  if (!organizations) return null;
  if (!scopeChanged && count !== aggregate.count) return null;
  return {
    previousDate: aggregate.previousDate,
    currentDate: aggregate.currentDate,
    count, organizations, byOid,
    partial: excludedOids.size > 0,
    excludedOids: [...excludedOids].sort(),
  };
}
