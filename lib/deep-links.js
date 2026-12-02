// Public URL contract for the static BI application. Never interpret a URL as data.
export const DEEP_LINK_TABS = ["unified","matrix","hearings","ranking","methods","frmr","remdErrors","incident38","waybill","vitrina","history","errors","gisOms"];
export const FRMR_POSITION_CATEGORY = "Переданная должность сотрудника не соответствует должности, зарегистрированной в ФРМР";
export const CATEGORY_ALIAS = "frmr-position";
const oneOf = (value, values, fallback) => values.includes(value) ? value : fallback;
const categoryToken = name => name === FRMR_POSITION_CATEGORY ? CATEGORY_ALIAS : name;
export function readDeepLink(search, catalog) {
  const p = new URLSearchParams(search);
  const tab = oneOf(p.get("tab"), DEEP_LINK_TABS, "unified");
  const metric = tab === "matrix" ? oneOf(p.get("metric"), catalog.metrics, "egpu") : "egpu";
  const mode = tab === "matrix" ? oneOf(p.get("mode"), ["operational","month"], "operational") : "operational";
  const view = tab === "remdErrors" ? oneOf(p.get("view") ?? p.get("remdView"), ["errors","semd","time"], "errors") : "errors";
  const period = tab === "remdErrors" && view === "errors" ? oneOf(p.get("period"), ["weekly","cumulative"], "weekly") : "weekly";
  const errors = catalog.errors[period];
  const requestedCategory = p.get("category") ?? p.get("errorCategory");
  const rawCategory = requestedCategory === CATEGORY_ALIAS ? FRMR_POSITION_CATEGORY : requestedCategory;
  const remd = tab === "remdErrors" && view === "errors";
  const category = remd && errors.items.some(x => x.name === rawCategory) ? rawCategory : null;
  const oid = p.get("oid");
  const org = p.get("org") ?? p.get("errorOrganization") ?? p.get("errorMo");
  const errorOrg = remd ? errors.organizations.find(x => oid ? x.oid === oid : org ? x.key === org : false) : undefined;
  const errorView = remd ? (errorOrg ? "organizations" : oneOf(p.get("errorView"), ["categories","organizations"], "categories")) : "categories";
  return {
    tab, metric, mode, view, period, category, errorView, errorOrg: errorOrg?.key ?? null,
    hearingOid: tab === "hearings" && catalog.hearingOids.includes(oid) ? oid : null,
    frmrOid: tab === "frmr" && oid && catalog.isFrmrOid(oid) ? oid : null,
  };
}
export function writeDeepLink(s) {
  const p = new URLSearchParams();
  p.set("tab", oneOf(s.tab, DEEP_LINK_TABS, "unified"));
  if (s.tab === "matrix") {
    p.set("metric", s.metric || "egpu");
    if (s.mode === "month") p.set("mode", "month");
  }
  if (s.tab === "remdErrors") {
    p.set("view", s.view || "errors");
    if (!s.view || s.view === "errors") {
      p.set("period", s.period || "weekly");
      if (s.category) p.set("category", categoryToken(s.category));
      if (s.errorView === "organizations") {
        p.set("errorView", "organizations");
        if (s.errorOrg?.oid) p.set("oid", s.errorOrg.oid);
        else if (s.errorOrg?.key) p.set("org", s.errorOrg.key);
      }
    }
  }
  if (s.tab === "hearings" && s.hearingOid) p.set("oid", s.hearingOid);
  if (s.tab === "frmr" && s.frmrOid) p.set("oid", s.frmrOid);
  return p.toString();
}
