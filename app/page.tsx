"use client";

import FaqDashboard, { knowledgeItems, FaqBody } from "./faq-dashboard";
import GisOmsOperational from "./gis-oms-operational";
import indicatorReferenceData from "./indicator-reference.json";
import executionCriteriaRaw from "./indicator-execution-criteria.json";
import { methodologyBlocks, simpleFederalFormula } from "../lib/methodology-format.js";
import { verifiedFormula, verifiedPeriod, verifiedOidList, hideVerifiedFormula } from "../lib/methodology-verified.js";
import { getVisibleSemdFacts, hasDuplicateRegistrationDetail } from "../lib/semd-visible-facts.js";
import { applySourcePeriodAudit, hasAuditedCertificateSnapshot, novemberPeriodAudit, stationaryPeriodAudit } from "../lib/source-period-audit.js";
import Incident38Dashboard from "./incident38-dashboard";
import VitrinaDashboard from "./vitrina-dashboard";
import FrlozTypesTable from "./frloz-types-table";
import FrlloOctoberTable from "./frllo-october-table";
import SixSemdTypesTable from "./test-remd-six-types-table";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PlanTransitionStat from "./plan-transition-stat";
import octoberMonthlyRaw from "./monthly-2026-10.json";
import octoberPreventiveClosed from "./rating/october-preventive-closed.json";
import SeptemberRating from "./september-rating";
import DecemberRating from "./december-rating";
import septemberRatingArchive from "./rating/september-v1.json";
import spasskIdentity from "../config/rkb-spassk-branch.json";
import { monthlyRatingBranchKeys, excludeMonthlyRatingBranches } from "../lib/monthly-rating-scope.js";
import {
  excludeWaybillGroupsWithoutTransport,
  rankWaybillByRegionalImpact,
  waybillRegionalNonMovementImpact,
  waybillOrganizationNoMovementPercent,
  waybillUnrecordedMovement,
  WAYBILL_ORGANIZATION_SCOPES,
  filterWaybillOrganizations,
} from "../lib/electronic-waybill-scope.js";
import { maxHearingPlan, maxHearingDeficit } from "../lib/max-hearing-plan.js";
import { planTransition } from "../lib/plan-transitions.js";
import {
  buildIndicatorMenuGroups,
  buildFederalDetailCatalog,
  federalDetailKeyFromUrl,
  federalDetailUrlValue,
  federalMetricTarget,
} from "../lib/federal-navigation.js";
import moDataRaw from "./mo-data.json";
import moDetailsRaw from "./mo-details.json";
import moDetailOidsRaw from "./mo-detail-oids.json";
import semdSummaryRaw from "./semd-summary.json";
import semdNovemberRaw from "./semd-summary-2026-11.json";
import frlozCatalogRaw from "./frloz-types.json";
import testRemdRaw from "./test-remd-six-types.json";
import frlloSnapshotRaw from "./frllo-october-2026.json";
import { createSemdLinkedFacts } from "../lib/semd-linked-facts.js";
import remdRegistrationTime from "./remd-registration-time.json";
import contractSemdRaw from "./contract-semd-monitoring.json";
import methodologyAudit from "./methodology-audit.json";
import operationalMoRaw from "./operational-mo.json";
import operationalHistoryRaw from "./operational-history.json";
import operationalHistoryUpdate0 from "./operational-history-20261225-0.json";
import operationalHistoryUpdate1 from "./operational-history-20261225-1.json";
import operationalHistoryUpdate2 from "./operational-history-20261225-2.json";
import operationalHistoryUpdate3 from "./operational-history-20261225-3.json";

import errorCategoriesRaw from "./error-categories.json";
import errorOrganizationsRaw from "./error-organizations.json";
import errorCumulativeRaw from "./error-cumulative.json";
import errorGuidanceRaw from "./error-guidance.json";
import monthlyMoRaw from "./monthly-mo.json";
import maxAppointmentsMunicipalRaw from "./max-appointments-municipal.json";
import maxPeriodViewsRaw from "./max-period-views.json";
import maxSemd40Raw from "./max-semd40-current.json";
import maxSemd40NovemberRaw from "./max-semd40-20261130.json";
import maxAppointmentPlanRaw from "./max-appointment-plan.json";
import maxAppointmentTotals from "./max-appointment-totals.json";
import unitDataRaw from "./unit-data.json";
import unitMoSnapshotsRaw from "./unit-mo-snapshots.json";
import tvspExcludedObjectsRaw from "./tvsp-excluded-objects.json";
import tvspCompositionChangesRaw from "./tvsp-composition-changes.json";
import smpStatusesRaw from "./smp-statuses.json";
import organizationStatusRaw from "./organization-status.json";
import moRegistryRaw from "./mo-registry.json";
import { filterActiveDatasetMap, filterActiveMonthlyDatasetMap, filterActiveOrganizationRows, filterActiveOidDetails, filterActivePhysicianSnapshot, isArchivedOrganizationOid } from "../lib/mo-reorganization.js";
import { activeMaxPlanMetric, maxPlanTone } from "../lib/max-active-control.js";
import electronicWaybillRaw from "./electronic-waybill.json";
import electronicWaybillWeeklyRaw from "./electronic-waybill-weekly.json";
import federalControlRaw from "./federal-control.json";
import indicatorOwnersData from "./indicator-owners.json";
import oncologyCouncilCurrent from "./oncology-council-current.json";
import gisOmsOrganizationsRaw from "./gis-oms-organizations.json";
import hearingSnapshotsRaw from "./hearing-snapshots.json";
import hearingPriorityPolicyRaw from "./hearing-priority-policy.json";
import FrmrReconciliation from "./frmr-reconciliation";
import FrmrAccreditation from "./frmr-accreditation";
import preventiveSemdAuditRaw from "./preventive-semd-audit.json";
import physicianMetricsRaw from "./physician-metrics.json";
import doctorsAllCumulativeRaw from "./physician-doctors-all-cumulative-2026-10.json";
import physicianWeeklySnapshotRaw from "./physician-weekly-snapshot.json";
import indicatorRegistryRaw from "../config/indicator-registry.json";
import maxTargetsRaw from "../config/max-targets-2026.json";
import {
  cleanMoName,
  createMoRegistryRuntime,
  moKey,
  reportMoName,
  SPASSK_CRB_ORGANIZATION as spasskCrbOrganization,
  SPASSK_CRB_REPORT_METRICS as spasskCrbReportMetrics,
} from "../lib/mo-registry.js";
import type { MoRegistry, RegistryOrganization } from "../lib/mo-registry.js";
import { createIndicatorRegistryRuntime } from "../lib/indicator-registry.js";
import { createActiveDoctorsAllCumulativeDatasets } from "../lib/physician-doctors-all-cumulative.js";
import { createCurrentOperationalRuntime } from "../lib/current-operational-runtime.js";
import { selectOperationalComparison } from "../lib/operational-comparison.js";
import { estimateAttachmentInflow } from "../lib/egpu-attachment-inflow.js";
import { buildAttachmentMoInflow } from "../lib/egpu-attachment-mo-inflow.js";
import attachmentVolumeSnapshotsRaw from "./egpu-attachment-volume-snapshots.json";
import attachmentOverTwoDaysSource from "./egpu-attachment-over-two-days.json";
import { createReleaseRuntimeMetadata, RELEASE_VERSION } from "../lib/release-runtime-metadata.js";
import type { IndicatorRegistryDocument } from "../lib/indicator-registry.js";
import {
  buildFullMonthComparison,
  datasetBelongsToReportingMonth,
  resolveReportingPeriods,
  monthDescriptor,
  previousMonth,
} from "../lib/period-engine.js";
import {
  aggregateComponents,
  aggregateCountRows,
  aggregateQuantityPairs,
  createIndicatorCalculationRuntime,
  parseQuantityPair,
  passedPlan,
  scoreAgainstPlan,
} from "../lib/calculation-engine.js";

type Status = "good" | "warn" | "bad" | "na";

type MaxServiceValue = {
  value: number | null;
  previous: number | null;
  change: number | null;
  share: number | null;
  status: "present" | "zero" | "missing" | "unavailable";
};

type MaxMonthlyRow = {
  name: string;
  oid?: string;
  tmk: MaxServiceValue;
  eln: MaxServiceValue;
  targets?: { tmk: Record<string, number>; eln: Record<string, number> };
  current?: { tmk: number | null; eln: number | null; previousTmk: number | null; previousEln: number | null; date: string | null };
};
type MonthlyMaxSourceRow = {
  name: string;
  june: number | null;
  july: number | null;
  sourceWarning?: string;
};
type MaxAppointmentMunicipalData = {
  name: string;
  source: string;
  dimension: "municipality";
  bindingToMedicalOrganization: false;
  note: string;
  months: Array<{ id: string; label: string; complete: boolean; asOf?: string }>;
  totals: Record<string, number>;
  grandTotal: number;
  rows: Array<{
    municipality: string;
    values: Record<string, number | null>;
    total: number;
  }>;
};

type FederalControlRow = {
  id: string;
  type: string;
  name: string;
  plan: string;
  federal: string;
  federalPeriod?: string;
  federalSource?: string;
  status: string;
  regionalId?: string;
  regionalFact?: string;
  regionalPeriod?: string;
  sourceNote?: string;
  regionalManualStatus?: "achieved" | "notAchieved" | "reference";
  regionalRegistrationOperational?: boolean;
  semdEvidence?: ContractSemdItem;
};


const federalTvspCardIds = new Set(["1.1.1", "1.1.2", "1.15", "1.18"]);

function FederalTvspEvidence({ row }: { row: FederalControlRow }) {
  const current = (row.sourceNote ?? "").split(/Предыдущая федеральная оценка:/u)[0];
  const dynamics = current.match(/Срезы по месяцам 2026 года: ([^.]+)\./u)?.[1] ?? "";
  const period = current.match(/(?:Федеральный перечень должников|Должник) за (октябрь|сентябрь):/u);
  const block = period ? current.slice((period.index ?? 0) + period[0].length).split(/(?:За август также|Процент сохранён)/u)[0] : "";
  const entries = Array.from(block.matchAll(/(?:^|;\s*)([^();]+?)\s*\(OID ([\d.]+); ID здания (\d+); ([^;]+); ([^)]+)\)/gu), m => ({
    mo: m[1].trim().replace(/^\d+ ТВСП\.\s*/u, ""), oid: m[2], building: m[3], unit: m[4], address: m[5],
  }));
  const declared = block.match(/^\s*(\d+) ТВСП\./u);
  const complete = entries.length > 0 && (declared ? entries.length === Number(declared[1]) : entries.length === 1);
  const monthLabels = ["август", "сентябрь", "октябрь", "ноябрь"];
  return <>
    <section className="federalDetailAvailability" data-testid="federal-tvsp-dynamics" style={{padding: 12}}>
      <h2 style={{fontSize: 16}}>Динамика показателя · 2026</h2>
      <div style={{display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(105px, 1fr))", gap: 8}}>
        {monthLabels.map(month => {
          const value = dynamics.match(new RegExp(month + "\\s+(\\d+%)", "u"))?.[1];
          return <div key={month} style={{border: "1px solid #d9e4e0", borderRadius: 8, padding: "8px 12px"}}>
            <small style={{display: "block", textTransform: "capitalize"}}>{month}</small>
            <strong style={{fontSize: value ? 18 : 13}}>{value ?? "Нет данных"}</strong>
          </div>;
        })}
      </div>
    </section>
    <section className="federalDetailAvailability" data-testid="federal-tvsp-problems" style={{padding: 12}}>
      <h2 style={{fontSize: 16}}>Проблемные ТВСП{complete ? " · " + entries.length : ""}</h2>
      {complete ? <>
        <p style={{fontSize: 12}}>Федеральный перечень за {period?.[1]} 2026 года. Не является полным перечнем ТВСП.</p>
        <div className="tableWrap federalTvspTableWrap"><table className="matrix federalTvspTable"><thead><tr><th scope="col">МО</th><th scope="col">ТВСП</th></tr></thead><tbody>
          {entries.map(entry => <tr key={entry.oid + ":" + entry.building}><td className="federalTvspMo">{entry.mo}</td><td className="federalTvspUnit">
            <details open><summary>{entry.unit}</summary>
              <div className="federalTvspIdentifiers">Адрес: {entry.address}<br/>OID МО: {entry.oid}<br/>ID здания: {entry.building}</div>
            </details>
          </td></tr>)}
        </tbody></table></div>
      </> : <p>Нет подтверждённого структурированного перечня. См. источник данных.</p>}
      <p style={{fontSize: 12}}>Числитель и знаменатель не раскрыты. Процент сохранён по источнику; рейтинг МО не рассчитывается.</p>
    </section>
  </>;
}

type ContractSemdItem = {
  agreementId: string;
  semdName: string;
  previous: number;
  current: number;
  organizations: { oid: string; name: string; previous: number; current: number; change: number }[];
};
const contractSemd = contractSemdRaw as {
  source: string; previousPeriod: string; currentPeriod: string;
  previousFormed: string; currentFormed: string; datePrecision: string;
  items: ContractSemdItem[];
};

function federalPeriodType(row: FederalControlRow) {
  if (/^1\.(?:5|6|7|8|9|10|11|12|13)$/.test(row.id))
    return "За полный календарный месяц";
  if (
    row.plan === "Да" ||
    /^(?:Да|Нет)$/.test(row.federal.trim()) ||
    /Автоматизирован|Интеграц|Использование витрины/.test(row.name)
  )
    return "Состояние на отчётную дату";
  return "Накопительный с начала года";
}
type FederalControlData = {
  source: string;
  federalPeriod: string;
  collegiumRegionalSource?: string;
  agreement: FederalControlRow[];
  collegium: FederalControlRow[];
};
type GisOmsOrganization = {
  oid: string;
  name: string;
  fullName: string;
  achieved: boolean;
  volume: number | null;
};
type GisOmsIndicator = {
  name: string;
  numerator: number;
  denominator: number;
  rows: GisOmsOrganization[];
};
type GisOmsData = {
  source: string;
  period: string;
  subject: string;
  indicators: Record<string, GisOmsIndicator>;
};
const DASHBOARD_VERSION = RELEASE_VERSION;
const indicatorRegistry = createIndicatorRegistryRuntime(
  indicatorRegistryRaw as IndicatorRegistryDocument,
);
type UnifiedRow = {
  key: string;
  name: string;
  scope: "РФ" | "РТ" | "РФ и РТ";
  federal?: FederalControlRow;
  regionalId?: string;
};
type ExtendedCategory =
  | "all"
  | "integration"
  | "services"
  | "documents"
  | "transfer"
  | "doctors"
  | "medicines"
  | "ai";
type ExtendedStatus =
  | "all"
  | "exceptContract"
  | "achieved"
  | "notAchieved"
  | "contract"
  | "reference"
  | "noData";
type ExtendedFactRange = "all" | "lt50" | "50to70" | "70to90";
type ExtendedCardItem = {
  key: string;
  row: FederalControlRow;
  source: "agreement" | "collegium";
  collegium?: FederalControlRow;
};
type LinkedSemdReference = {name: string; oid: string | null; count: number | null; testCount?: number | null};
const semdLinkedFacts = createSemdLinkedFacts(semdNovemberRaw, frlozCatalogRaw, testRemdRaw, frlloSnapshotRaw, contractSemdRaw, federalControlRaw) as {
  references: Record<string, LinkedSemdReference[]>;
  patches: Record<string, Partial<FederalControlRow>>;
  period: string; formed: string; source: string;
};
const semdOperationalLinkedFacts = createSemdLinkedFacts(semdSummaryRaw, frlozCatalogRaw, testRemdRaw, frlloSnapshotRaw, contractSemdRaw, federalControlRaw) as typeof semdLinkedFacts;
const federalControl = {
  ...federalControlRaw,
  agreement: federalControlRaw.agreement.map((row) => ({
    ...row, ...semdOperationalLinkedFacts.patches[row.id],
    // The historical federal assessment is never overwritten by the regional snapshot.
    status: row.status,
    // Preserve the explicitly approved federal-status decisions over operational patches.
    ...(row.regionalManualStatus === "achieved" && (row.sourceNote?.startsWith("Статус «Достигнут» указан пользователем по данным Федерации") || (row.id === "8" && row.sourceNote?.startsWith("Статус «Достигнут» указан пользователем 31.12.2026"))) ? {
      regionalFact: row.regionalFact,
      regionalPeriod: row.regionalPeriod,
      regionalManualStatus: row.regionalManualStatus,
      sourceNote: row.sourceNote,
    } : {}),
    // Operational RT policy approved on 31.12: a production registration confirms implementation.
    ...(row.id === "7" ? {
      ...(() => {
        const rows = semdOperationalLinkedFacts.references["federal:agreement:7"] ?? [];
        const direction = semdSummaryRaw.items.filter(x => x.name === "Направление на госпитализацию для оказания высокотехнологичной медицинской помощи");
        const specialized = semdSummaryRaw.items.filter(x => x.name === "Направление на госпитализацию для оказания специализированной медицинской помощи");
        const directionCount = direction.length === 1 ? direction[0].count : null;
        const specializedCount = specialized.length === 1 ? specialized[0].count : null;
        const values = rows.map(x => x.oid === "331"
          ? (directionCount !== null && specializedCount !== null ? Math.min(directionCount, specializedCount) : null)
          : x.count);
        const ready = values.filter(x => x !== null && x > 0).length;
        const missing = values.filter(x => x === null).length;
        const complete = rows.length === 6 && new Set(rows.map(x => x.oid)).size === 6 && ready === 6;
        return {
          regionalFact: (ready * 100 / 6).toLocaleString("ru-RU", {maximumFractionDigits:2}) + "% · " + ready + " из 6",
          regionalPeriod: semdOperationalLinkedFacts.period,
          regionalManualStatus: complete ? "achieved" : missing ? "reference" : "notAchieved",
          sourceNote: "Оперативное решение РТ от 31.12.2026: наличие регистрации в промышленном РЭМД подтверждает внедрение. " +
            "Источник: " + semdOperationalLinkedFacts.source + ". Для направления ВМП и СМП использованы отдельные строки ВМП (" + (directionCount ?? "нет данных") + ") и СМП (" + (specializedCount ?? "нет данных") + "); OID в сводке отсутствует. " +
            "Федеральный критерий 100 документов каждого вида и условия передачи от ГИСЗ с ФЛК требуют отдельной проверки. Исторический федеральный результат сохранён.",
        };
      })(),
    } : {}),
  })),
} as FederalControlData;
const mvdAgreementMetrics = federalControl.agreement
  .filter((row) => ["11", "12", "13", "14", "15"].includes(row.id))
  .map((row) => ({
    row,
    count: semdLinkedFacts.references["federal:agreement:" + row.id]?.[0]?.count ?? null,
  }));
const gisOmsOrganizations = gisOmsOrganizationsRaw as GisOmsData;
type PreventiveAuditRow = {
  name: string;
  oid: string;
  child: boolean;
  semd122: number | null;
  semd228: number | null;
  selected: number | null;
  selectedType: string | null;
  foms: number | null;
  share: number | null;
  oldShare: number | null;
  change: number | null;
  issues: string[];
};
type PreventiveAuditData = {
  summary: {
    status: "ready" | "blocked";
    year: number;
    formula: string;
    period122: string | null;
    period228: string | null;
    source122: string | null;
    source228: string;
    organizations: number;
    changed: number;
    changedChildren: number;
    over100: number;
    zeroDenominatorWithSemd: number;
    missing: number;
    childrenMissing?: boolean;
    childOrganizations?: number;
    numerator?: number;
    denominator?: number;
    share?: number;
    selected122?: number;
    selected228?: number;
    selectedEqual?: number;
  };
  rows: PreventiveAuditRow[];
};
const preventiveSemdAudit = preventiveSemdAuditRaw as PreventiveAuditData;
const preventiveChildOids = new Set(
  preventiveSemdAudit.rows.filter((row) => row.child).map((row) => row.oid),
);
// Августовский расчёт СЭМД 122/228 включает взрослые и детские МО.
const blockedIndicatorIds = new Set<string>();

type Indicator = {
  calculation?: { method: string; source: string; numerator?: number | null; denominator?: number | null };
  id: string;
  group: string;
  name: string;
  fact: number | null;
  plan: number | null;
  unit: string;
  trend: number | null;
  date: string;
  lag: number | null;
  reverse?: boolean;
  quantity?: number;
  quantityLabel?: string;
  compareTo?: string;
  provisional?: boolean;
  comparisonReset?: boolean;
  planPeriod?: string;
  periodKind?: "monthly" | "cumulative" | "operational" | "snapshot";
};
const baselineIndicators: Indicator[] = [
  {
    id: "egpu",
    group: "Цифровые сервисы",
    name: "Доля заявлений о прикреплении на ЕПГУ",
    fact: 98.05,
    plan: null,
    unit: "%",
    trend: 0.03,
    date: "11.09.2026",
    lag: 637,
    quantity: 31969,
    quantityLabel: "из 32 606 поданных заявлений",
    compareTo: "07.09.2026",
  },
  {
    id: "egpu2days",
    group: "Цифровые сервисы",
    name: "Доля заявлений о прикреплении на ЕПГУ, рассмотренных за 2 рабочих дня",
    fact: 81.69,
    plan: null,
    unit: "%",
    trend: 0.18,
    date: "11.09.2026",
    lag: 5970,
    quantity: 26636,
    quantityLabel: "из 32 606 поданных заявлений",
    compareTo: "07.09.2026",
  },
  {
    id: "birth",
    group: "СЭМД",
    name: "МСР",
    fact: 99.42,
    plan: null,
    unit: "%",
    trend: -0.17,
    date: "07.09.2026",
    lag: 128,
    quantity: 21904,
    quantityLabel: "из 22 032 свидетельств",
    compareTo: "28.08.2026",
  },
  {
    id: "death",
    group: "СЭМД",
    name: "МСС",
    fact: 98.63,
    plan: null,
    unit: "%",
    trend: 0.05,
    date: "07.09.2026",
    lag: 384,
    quantity: 27727,
    quantityLabel: "из 28 111 свидетельств",
    compareTo: "28.08.2026",
  },
  {
    id: "semd228",
    group: "Профилактика",
    name: "Доля СЭМД (122/228) профилактического осмотра (диспансеризации)",
    fact: 76.45,
    plan: null,
    unit: "%",
    trend: 1.19,
    date: "07.09.2026",
    lag: 479581,
    quantity: 1557278,
    quantityLabel: "из 2 036 859 обращений ФОМС · взрослые и детские МО · MAX СЭМД 122/228 по каждой МО",
    compareTo: "31.08.2026",
  },
  {
    id: "hospital",
    group: "СЭМД",
    name: "Доля СЭМД «Эпикриз в стационаре выписной» и/или «Выписной эпикриз из родильного дома» относительно количества случаев",
    fact: 89.5,
    plan: null,
    unit: "%",
    trend: null,
    date: "11.09.2026",
    lag: 65536,
    quantity: 558826,
    quantityLabel: "из 624 362 случаев · числитель РЭМД ЕГИСЗ, сопоставление по OID",
  },
  {
    id: "ambulatoryCase",
    group: "СЭМД",
    name: "Доля СЭМД «Эпикриз по законченному случаю амбулаторный» (СЭМД №92, №233) относительно количества случаев",
    fact: 87.22,
    plan: null,
    unit: "%",
    trend: 2.1,
    date: "29.08.2026",
    lag: 1399329,
    quantity: 9549272,
    quantityLabel: "из 10 948 601 амбулаторного случая",
    compareTo: "21.08.2026",
  },
  {
    id: "elmk",
    group: "СЭМД",
    name: "Доля МО, обеспечивших передачу СЭМД «Медицинское заключение по результатам медицинского осмотра для предоставления в подсистему ЭЛМК» в РЭМД ЕГИСЗ",
    fact: 95.95,
    plan: null,
    unit: "%",
    trend: 5.41,
    date: "07.09.2026",
    lag: 3,
    quantity: 71,
    quantityLabel: "из 73 применимых медицинских организаций",
    compareTo: "28.08.2026",
  },
  {
    id: "oncologyCouncil",
    group: "СЭМД",
    name: "Доля МО II и III уровня с подразделениями онкологического профиля, формирующих СЭМД «Протокол консилиума врачей онкологического»",
    fact: 50,
    plan: null,
    unit: "%",
    trend: null,
    date: "30.06.2026",
    lag: 1,
    provisional: true,
  },
  {
    id: "tvspStationary",
    group: "ТВСП",
    name: "Доля ТВСП, передающих СЭМД «Эпикриз в стационаре выписной» и/или «Выписной эпикриз из родильного дома»",
    fact: 98.91,
    plan: null,
    unit: "%",
    trend: 0,
    date: "07.09.2026",
    lag: 3,
    quantity: 272,
    quantityLabel: "из 275 ТВСП",
    compareTo: "31.08.2026",
  },
  {
    id: "tvspAmbulatory",
    group: "ТВСП",
    name: "Доля амбулаторных ТВСП, передающих СЭМД «Эпикриз по законченному случаю амбулаторный» («Талон амбулаторного пациента») и/или «Протокол консультации»",
    fact: 100,
    plan: null,
    unit: "%",
    trend: 0.22,
    date: "07.09.2026",
    lag: 0,
    quantity: 461,
    quantityLabel: "из 461 ТВСП",
    compareTo: "31.08.2026",
  },
  {
    id: "tvspLaboratory",
    group: "ТВСП",
    name: "Доля КДЛ, передающих СЭМД «Протокол лабораторного исследования»",
    fact: 96.83,
    plan: null,
    unit: "%",
    trend: -0.02,
    date: "07.09.2026",
    lag: 4,
    quantity: 122,
    quantityLabel: "из 126 лабораторий",
    compareTo: "31.08.2026",
  },
  {
    id: "tvspDiagnostic",
    group: "ТВСП",
    name: "Доля ТВСП, передающих СЭМД «Протокол диагностических исследований»",
    fact: 98.68,
    plan: null,
    unit: "%",
    trend: 0.32,
    date: "07.09.2026",
    lag: 4,
    quantity: 300,
    quantityLabel: "из 304 ТВСП",
    compareTo: "31.08.2026",
  },
  {
    id: "smpFederal",
    group: "ТВСП",
    name: "Доля станций и подстанций СМП, передающих СЭМД «Карта вызова скорой медицинской помощи»",
    fact: 100,
    plan: null,
    unit: "%",
    trend: 1.45,
    date: "07.09.2026",
    lag: 0,
    quantity: 68,
    quantityLabel: "из 68 станций и подстанций",
    compareTo: "31.08.2026",
  },
  {
    id: "tmkRemd",
    group: "ТВСП",
    name: "Доля МО, обеспечивших передачу СЭМД «Протокол телемедицинской консультации» в РЭМД ЕГИСЗ",
    fact: 97.5,
    plan: null,
    unit: "%",
    trend: 0,
    date: "31.10.2026",
    lag: 1,
    quantity: 39,
    quantityLabel: "из 40 медицинских организаций",
    compareTo: "нет сопоставимого среза",
  },
  {
    id: "smp",
    group: "Скорая помощь",
    name: "Доля СЭМД «Карта вызова скорой медицинской помощи» относительно количества случаев скорой помощи",
    fact: 91.38,
    plan: null,
    unit: "%",
    trend: -0.93,
    date: "11.09.2026",
    lag: 56862,
    quantity: 602974,
    quantityLabel: "из 659 836 карт вызова",
    compareTo: "28.08.2026",
  },
  {
    id: "errors",
    group: "Качество",
    name: "Количество ошибок регистрации СЭМД за последнюю полную неделю",
    fact: 2046140,
    plan: null,
    unit: "",
    trend: null,
    date: "13.09.2026",
    lag: null,
  },
  {
    id: "tmkMax",
    group: "МАХ",
    name: "Количество ТМК посредством МАХ",
    fact: 20942,
    plan: null,
    unit: "",
    trend: null,
    date: "07.09.2026",
    lag: null,
  },
  {
    id: "elnMax",
    group: "МАХ",
    name: "Количество ЛВН, закрытых после ТМК посредством МАХ",
    fact: 35948,
    plan: null,
    unit: "",
    trend: null,
    date: "07.09.2026",
    lag: null,
  },
  {
    id: "visitMax",
    group: "МАХ",
    name: "Запись на приём к врачу через МАХ",
    fact: null,
    plan: null,
    unit: "",
    trend: null,
    date: "31.10.2026",
    lag: null,
  },
];
// Operational facts are always read from the accepted production datasets. The
// table above contains stable presentation fallbacks only; it is never the
// source of a current date, period, total, numerator or denominator.
const activeMoDataRaw = filterActiveDatasetMap(applySourcePeriodAudit(moDataRaw) as Record<string, any>, {detailsByMetric: moDetailOidsRaw});
const activeOperationalMoRaw = filterActiveDatasetMap(operationalMoRaw as Record<string, any>);
const activeOrganizationStatusRaw = filterActiveDatasetMap(organizationStatusRaw as Record<string, any>);
function mergeOperationalHistory(base: Record<string, any[]>, updates: Record<string, any[]>[]) {
  const result = Object.fromEntries(Object.entries(base).map(([key, cuts]) => [key, [...cuts]]));
  for (const update of updates) for (const [key, cuts] of Object.entries(update)) {
    const target = result[key] ??= [];
    for (const cut of cuts) {
      const index = target.findIndex((item) => item.date === cut.date);
      if (index >= 0) target[index] = cut; else target.push(cut);
    }
  }
  return result;
}
const activeOperationalHistory = Object.fromEntries(Object.entries(mergeOperationalHistory(operationalHistoryRaw, [operationalHistoryUpdate0, operationalHistoryUpdate1, operationalHistoryUpdate2, operationalHistoryUpdate3])).map(([id,cuts]) => [id, cuts.map(cut=>filterActiveOrganizationRows(cut)).filter(cut=>!cut.activeComparisonUnavailable)])) as Record<string, MoDataset[]>;
const operationalDatasets = {
  ...activeMoDataRaw,
  ...activeOperationalMoRaw,
  ...activeOrganizationStatusRaw,
  ...(physicianMetricsRaw.datasets as Record<string, any>),
};
const currentOperationalRuntime = createCurrentOperationalRuntime({
  moData: activeMoDataRaw,
  operationalMo: activeOperationalMoRaw,
  organizationStatus: activeOrganizationStatusRaw,
  physicianMetrics: physicianMetricsRaw,
  physicianWeeklySnapshot: physicianWeeklySnapshotRaw,
  errorCategories: errorCategoriesRaw,
});
const runtimeIndicator = (item: Indicator): Indicator => {
  // Current federal October outcome supersedes the retained 30.06 static fallback.
  // The historical baseline value is not rewritten.
  if (item.id === "oncologyCouncil") {
    return {
      ...item,
      fact: oncologyCouncilCurrent.fact,
      date: oncologyCouncilCurrent.date,
      trend: null,
      lag: null,
      provisional: false,
      comparisonReset: true,
    };
  }
  const rawSource = operationalDatasets[item.id];
  const source = rawSource?.rows && rawSource?.date && !isPhysicianMetric(item.id)
    ? selectOperationalComparison(rawSource,
        activeOperationalHistory[item.id] ?? [])
    : rawSource;
  const metadata = currentOperationalRuntime[item.id];
  if (!source) return item;
  const rows = source.rows ?? [];
  const quantity = source.quantity ?? source.total ?? rows.reduce((sum: number, row: any) => sum + Number(row.count ?? row.volume ?? row.fact ?? 0), 0);
  const previous = source.previousDate ?? source.previousPeriod?.date;
  return {
    ...item,
    fact: Number(source.fact ?? source.value ?? item.fact),
    trend: source.previousDate ? source.trend ?? item.trend : null,
    date: metadata?.date ?? source.date ?? item.date,
    compareTo: source.previousDate ? previous ?? metadata?.previousDate : undefined,
    quantity: source.quantity ?? quantity,
    quantityLabel: source.quantityLabel ?? item.quantityLabel,
    comparisonReset: source.comparisonReset ?? item.comparisonReset,
  };
};
const indicators = baselineIndicators.map(runtimeIndicator).map((item) =>
  indicatorRegistry.applyToStaticIndicators([item])[0],
) as Indicator[];

type MoRow = {
  name: string;
  fact: number | null;
  previous: number | null;
  trend: number | null;
  /** Изменение места среди МО с двумя сопоставимыми срезами: + — выше. */
  rankChange?: number | null;
  currentRank?: number | null;
  previousRank?: number | null;
  count?: number | null;
  volume?: number | null;
  oid?: string;
  sourceWarning?: string;
  units?: number;
  zeroUnits?: number;
  zeroUnitDetails?: { name: string | null; oid: string | null }[];
  attentionFact?: number;
  overdueVolume?: number;
  overdueRegistered?: number;
  gracePending?: number;
};
type MonthlyMoRow = {
  name: string;
  june: number | null;
  july: number | null;
  change: number | null;
  juneQuantity: string | null;
  julyQuantity: string | null;
};
type MonthlyMoDataset = {
  unit: "%" | "count";
  previousLabel?: string;
  currentLabel?: string;
  regional?: { previous: { numerator: number; denominator: number }; current: { numerator: number; denominator: number } };
  rows: MonthlyMoRow[];
};
type MoSortKey =
  | "name"
  | "quantity"
  | "inflow"
  | "overTwoDays"
  | "fact"
  | "deviation"
  | "trend"
  | "status"
  | "current"
  | "previous";
type SortDirection = "asc" | "desc";
type MaxPlanSortKey =
  | "total"
  | "name"
  | "plan"
  | "fact"
  | "achievement"
  | "remaining"
  | "growth"
  | "forecastDays"
  | "status";
type MoDataset = {
  name: string;
  plan: number | null;
  unit: string;
  date: string;
  mode?: "count" | "presence";
  direction?: "lower";
  period?: string;
  previousDate?: string;
  previousPeriod?: string;
  numerator?: number | null;
  denominator?: number | null;
  previousNumerator?: number | null;
  previousDenominator?: number | null;
  comparisonFact?: number | null;
  comparisonFromHistory?: boolean;
  comparisonReset?: boolean;
  periodKind?: "monthly" | "cumulative" | "operational" | "snapshot";
  note?: string;
  rows: MoRow[];
};
type PhysicianMetricDataset = MoDataset & {
  periodType: "month";
  specialty?: string;
  summary: { numerator: number; denominator: number; fact: number };
};
type PhysicianMetricsData = {
  source: string;
  formed: string;
  period: string;
  quality: {
    allMoRows: number;
    specialtyRows: number;
    allMoOids: number;
    specialtyMoOids: number;
    unmatchedOids: number;
    categoryErrors: number;
  };
  datasets: Record<string, PhysicianMetricDataset>;
};
const physicianMetricsSource = physicianMetricsRaw as PhysicianMetricsData;
type PhysicianWeeklyRow = {
  name: string;
  oid: string;
  fact: number;
  count: number;
  volume: number;
  sourceWarning?: string | null;
};
type PhysicianWeeklySnapshot = {
  source: string;
  date: string;
  period: string;
  periods?: Record<string, { date: string; period: string; source: string }>;
  previousPeriods?: Record<string, { date?: string; period?: string; source?: string }>;
  datasets: Record<string, PhysicianWeeklyRow[]>;
  summary: Record<string, { numerator: number; denominator: number; fact: number | null }>;
  previousSource?: string | null;
  previousDate?: string | null;
  previousPeriod?: string | null;
  previousDatasets?: Record<string, PhysicianWeeklyRow[]>;
  previousSummary?: Record<string, { numerator: number; denominator: number; fact: number | null }>;
};
const physicianWeeklySnapshot = filterActivePhysicianSnapshot(physicianWeeklySnapshotRaw) as PhysicianWeeklySnapshot;
// Closed 31.10 cumulative 1+ SEMD: unique signers matched to the current FRMR roster.
// Keep the accepted month-only BI export intact for audit; do not rewrite September.
const doctorsAllCumulative = createActiveDoctorsAllCumulativeDatasets(
  doctorsAllCumulativeRaw,
  monthlyMoRaw.doctorsAll,
  physicianMetricsSource.datasets.doctorsAll,
);
const physicianMetrics = {
  ...physicianMetricsSource,
  datasets: indicatorRegistry.applyToDatasetMap({
    ...filterActiveDatasetMap(physicianMetricsSource.datasets),
    doctorsAll: doctorsAllCumulative.physician,
  }),
} as PhysicianMetricsData;
const moData = indicatorRegistry.applyToDatasetMap(filterActiveDatasetMap({
  ...(activeMoDataRaw as Record<string, MoDataset>),
  ...(activeOperationalMoRaw as Record<string, MoDataset>),
  ...(activeOrganizationStatusRaw as Record<string, MoDataset>),
  ...(physicianMetrics.datasets as Record<string, MoDataset>),
  visitMax: {
    name: "Запись на приём к врачу через МАХ",
    plan: 654000,
    unit: "",
    date: "31.10.2026",
    period: "01.01–31.10.2026",
    periodKind: "cumulative",
    mode: "count",
    note: "Приказ МЗ РТ № под-2291 от 28.09.2026: планы МО и РТ; фактическая выгрузка по МО пока отсутствует.",
    rows: Object.values(maxTargetsRaw.organizationPlans).map((target) => ({
      name: target.name, oid: target.oid, fact: null, previous: null, trend: null,
      sourceWarning: "Нет данных: ожидается выгрузка фактических записей по МО.",
    })),
  },
})) as Record<string, MoDataset>;
moData.tvspDiagnostic.note =
  moRegistryRaw.diagnosticDenominatorDecision.message;
if (preventiveSemdAudit.summary.status === "blocked") {
  moData.semd228 = {
    ...moData.semd228,
    note: "Временное правило: взрослые МО оцениваются по имеющемуся СЭМД 228. Детские МО не оцениваются до загрузки СЭМД 122 и не включаются в антилидеров, рейтинг и приоритет заслушивания.",
    rows: moData.semd228.rows.map((row) =>
      preventiveChildOids.has(row.oid ?? "")
        ? {
            ...row,
            previous: null,
            trend: null,
            sourceWarning:
              "Нет данных для корректного расчёта детской МО: ожидается СЭМД 122. Значение СЭМД 228 показано отдельно справочно.",
          }
        : {
            ...row,
            sourceWarning:
              "Временная оценка взрослой МО по СЭМД 228 до загрузки СЭМД 122.",
          },
    ),
  };
}
type UnitRow = {
  mo: string;
  moOid: string;
  unit: string;
  unitOid: string;
  missingUnitOids?: string[];
  buildingIds: string;
  registered: boolean;
  partial?: boolean;
  count: number;
  plannedSubunits?: number;
  registeredSubunits?: number;
};
type UnitDataset = {
  name: string;
  entity: string;
  plan: number;
  fact: number;
  date: string;
  rows: UnitRow[];
};
type UnitMoSummary = { date: string; total: number; good: number; partial: number; none: number };
const unitData = filterActiveDatasetMap(unitDataRaw) as Record<string, UnitDataset>;
const unitMoSnapshots = unitMoSnapshotsRaw as Record<string, { previous: UnitMoSummary }>;
const moRegistry = moRegistryRaw as MoRegistry;
const {
  byOid: registryByOid,
  organizationForMetric: registryOrganizationForMetric,
  organizationByMetricAndName: registryOrganizationByMetricAndName,
} = createMoRegistryRuntime(moRegistry);

function compactMoDisplayName(name: string) {
  return cleanMoName(name)
    .replace(/№\s*(\d+)/gu, "№$1")
    .replace(/\s*,\s*(?:Казань|Наб\.\s*Челны)$/iu, "")
    .replace(/\s+г\.?\s*(?:Казань|Наб\.\s*Челны)$/iu, "")
    .replace(/\s+г\.?\s*Наб\.\s*Челны$/iu, "")
    .trim();
}

const compactMoNameCounts = (() => {
  const counts = new Map<string, number>();
  for (const organization of moRegistry.organizations) {
    const key = compactMoDisplayName(organization.shortName);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
})();

function displayMoName(name: string, oid?: string | null) {
  const organization = oid ? registryByOid.get(oid) : null;
  if (!organization) return cleanMoName(name);
  const compact = compactMoDisplayName(organization.shortName);
  if ((compactMoNameCounts.get(compact) ?? 0) < 2) return compact;
  const city = /^Набережные Челны$/iu.test(organization.district ?? "") ? "Наб. Челны" : organization.district;
  return city ? `${compact}, ${city}` : compact;
}
function displayReportMoName(metric: string, row: MoRow) {
  const organization = registryOrganizationForMetric(metric, row);
  if (organization?.oid === "context:spassk-crb") return organization.shortName;
  return displayMoName(reportMoName(metric, row.name), organization?.oid);
}

function displayWaybillMoName(name: string) {
  const exactNames = {
    'ГАУЗ "Базарно - Матакская центральная районная больница Алькеевского муниципального района"': "Базарно-Матакская ЦРБ",
    'Государственное автономное профессиональное образовательное учреждение «Бугульминский медицинский колледж им. А.Б. Вязьмина»': "СПО Бугульминский медицинский колледж",
    'ГАУЗ "Республиканский детский санаторий с.Черки-Кильдуразы"': "Детский санаторий Черки-Кильдуразы",
    'ГАУЗ "Городская поликлиника № 4 имени Л.Н.Ганиевой"г.Наб.Челны': "ГП №4, Наб. Челны",
    'ГАУЗ "Городская детская больница №1 имени М.Ш.Уразаевой"': "ГДБ №1, Наб. Челны",
    'ГАУЗ "Городская клиническая больница №7" г.Казани': "ГКБ №7, Казань",
    'ГАУЗ "Детская республиканская клиническая больница Министерства здравоохранения Республики Татарстан"': "ДРКБ",
    'Республиканский центр медицины катастроф (РЦМК)': "РЦМК",
    'ГАУЗ "Республиканская клиническая инфекционная больница имени профессора А.Ф.Агафонова"': "РКИБ",
    'ГАУЗ Республики Татарстан "Больница скорой медицинской помощи имени Р.С. Акчурина "г.Наб.Челны': "БСМП, Наб. Челны",
    'ГАУЗ "Республиканская стоматологическая поликлиника Министерства здравоохранения Республики Татарстан"': "РСП",
    'ГАУЗ "Республиканский детский психоневрологический санаторий"': "Детский психоневрологический санаторий",
    'ГАУЗ "Республиканский дом ребенка специализированный"': "Республиканский дом ребёнка",
    'ГАУЗ "РМИАЦ"': "РМИАЦ",
    'ГАУЗ "Центральная городская клиническая больница № 18 им. проф. К.Ш.Зыятдинова" г.Казани': "ЦГКБ №18, Казань",
    'ГАУЗ «Республиканский центр общественного здоровья и медицинской профилактики»': "РЦОЗ и МП",
    'ГАУ "Республиканский медицинский библиотечно-информационный центр"': "РМБИЦ",
    'ГАУ РТ "Диспетчерский центр МЗ РТ"': "ДЦ МЗ РТ",
    'ГАУЗ "Нижнекамская детская районная больница с перинатальным центром"': "НДРБ с ПЦ",
    'ГАУЗ "Детский центр медицинской реабилитации"': "ДЦМР",
    'ГАУЗ "Камско-Полянская районная больница"': "Камско-Полянская РБ",
    '"ГАУЗ "Нижнекамский центр общественного здоровья и медицинской профилактики"': "НЦОЗ и МП, Нижнекамск",
    'ГАУЗ "Городская поликлиника № 7"г.Наб.Челны': "ГП №7, Наб. Челны",
    'ГАУЗ "Детская городская поликлиника № 2"г.Наб.Челны': "ДГП №2, Наб. Челны",
    'ГАУЗ "Детская городская поликлиника № 6"г.Наб.Челны': "ДГП №6, Наб. Челны",
    'ГАУЗ "Камский детский медицинский центр"': "КДМЦ",
    'ГАУЗ "Набережно-Челнинская инфекционная больница"': "НЧИБ",
    'Филиал ГАУЗ «РКБ М3 РТ» - «Спасская центральная районная больница»': "Спасская ЦРБ",
    'Станции скорой медицинской помощи г. Казани Подстанция № 1': "ССМП, Казань — подстанция №1",
    'ГАУЗ "Уруссинская центральная районная больница Ютазинского муниципального района Республики Татарстан"': "Уруссинская ЦРБ",
    'Арский филиал "База медицинского обеспечения"': "БМО, Арск",
    'Альметьевский филиал ГАУЗ "Республиканская клиническая психиатрическая больница им. акад. В.М. Бехтерева Министерства здравоохранения Республики Татарстан"': "РКПБ, Альметьевск",
    'Филиал ГАУЗ "Республиканский клинический наркологический диспансер Министерства здравоохранения Республики Татарстан" "Альметьевский наркологический диспансер"': "РКНД, Альметьевск",
    'Альметьевский филиал ГАУЗ "Республиканский клинический онкологический диспансер Министерства здравоохранения Республики Татарстан им.проф.М.З.Сигала"': "РКОД, Альметьевск",
    'ГАУЗ "Республиканская клиническая офтальмологическая больница Министерства здравоохранения Республики Татарстан имени профессора Е.В.Адамюка"': "РКОБ",
    'Альметьевский филиал ГАУЗ "Республиканский центр крови Министерства здравоохранения Республики Татарстан"': "РЦК, Альметьевск",
    'ГАУЗ "Республиканский центр по профилактике и борьбе со СПИД и инфекционными заболеваниями Министерства здравоохранения Республики Татарстан" Альметьевский филиал': "РЦПБ СПИД, Альметьевск",
    'Альметьевский кожно-венерологический диспансер': "КВД, Альметьевск",
    'ГАУЗ "Альметьевский противотуберкулезный диспансер"': "ПТД, Альметьевск",
    'ГАУЗ "Республиканское бюро судебно-медицинской экспертизы Министерства здравоохранения Республики Татарстан" Альметьевское отделение': "РБСМЭ, Альметьевск",
  };
  if (exactNames[name]) return exactNames[name];
  const organization = registryOrganizationByMetricAndName("electronicWaybill", name);
  if (organization) {
    const compact = compactMoDisplayName(organization.shortName);
    if ((compactMoNameCounts.get(compact) ?? 0) < 2) return compact;
    const city = /^Набережные Челны$/iu.test(organization.district ?? "") ? "Наб. Челны" : organization.district;
    return city ? `${compact}, ${city}` : compact;
  }
  const education = String(name ?? "")
    .replace(/^(?:государственное автономное (?:профессиональное )?образовательное учреждение среднего профессионального образования(?: рт)?|гапоу)\s*/iu, "")
    .replace(/^[«"]|[»"]$/gu, "")
    .trim();
  if (/медицинск(?:ий|ое)?\s+(?:училище|колледж)/iu.test(education))
    return `СПО ${education}`;
  return cleanMoName(name);
}

const monthlyMoData = { ...filterActiveMonthlyDatasetMap(monthlyMoRaw as Record<string, any>, 2026), doctorsAll: doctorsAllCumulative.monthly } as Record<string, MonthlyMoDataset>;
const maxAppointmentsMunicipal = maxAppointmentsMunicipalRaw as MaxAppointmentMunicipalData;
const maxTargets = maxTargetsRaw as {
  months: string[];
  republic: Record<string, Record<string, number>>;
  organizationPlans: Record<string, { name: string; oid: string; visit: Record<string, number>; tmk: Record<string, number>; eln: Record<string, number> }>;
};

function maxTargetForName(name: string) {
  const key = moKey(name);
  return Object.values(maxTargets.organizationPlans).find((plan) => moKey(plan.name) === key);
}

function maxTargetForRow(name: string, oid?: string | null) {
  return (oid ? maxTargets.organizationPlans[oid] : undefined) ?? maxTargetForName(name);
}

function monthKeyFromRussianDate(value: string) {
  const match = value.match(/^(\d{2})\.(\d{2})\.(\d{4})$/u);
  return match ? `${match[3]}-${match[2]}` : null;
}

function russianMonthLabel(monthKey: string) {
  const month = Number(monthKey.slice(5, 7));
  const year = Number(monthKey.slice(0, 4));
  return new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" })
    .format(new Date(Date.UTC(year, month - 1, 1)))
    .replace(/^./u, (letter) => letter.toUpperCase());
}

function nextMonthKey(monthKey: string) {
  const month = Number(monthKey.slice(5, 7));
  const year = Number(monthKey.slice(0, 4));
  const next = new Date(Date.UTC(year, month, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
}

function daysRemainingInCutMonth(date: string) {
  const match = date.match(/^(\d{2})\.(\d{2})\.(\d{4})$/u);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  return new Date(Date.UTC(year, month, 0)).getUTCDate() - day;
}

function maxOperationalRow(metric: "tmkMaxCount" | "elnMaxCount", name: string) {
  const rows = ((activeOperationalMoRaw as Record<string, { rows?: Array<{ name: string; oid?: string; fact?: number; count?: number; previous?: number | null }> }>)[metric]?.rows ?? []);
  const key = moKey(name);
  return rows.find((row) => moKey(row.name) === key);
}

function buildAugustMaxRows(): MaxMonthlyRow[] {
  const tmkRows = (monthlyMoData.tmkMaxCount?.rows ?? []) as MonthlyMaxSourceRow[];
  const elnRows = (monthlyMoData.elnMaxCount?.rows ?? []) as MonthlyMaxSourceRow[];
  const byName = new Map<string, { name: string; tmk?: MonthlyMaxSourceRow; eln?: MonthlyMaxSourceRow }>();
  for (const row of tmkRows) byName.set(moKey(row.name), { name: row.name, tmk: row });
  for (const row of elnRows) {
    const key = moKey(row.name);
    byName.set(key, { ...(byName.get(key) ?? { name: row.name }), eln: row });
  }
  const monthlyValue = (row?: MonthlyMaxSourceRow): MaxServiceValue => {
    if (!row) return { value: null, previous: null, change: null, share: null, status: "missing" };
    if (row.june == null || row.july == null)
      return { value: null, previous: null, change: null, share: null, status: "unavailable" };
    const value = row.july - row.june;
    return { value, previous: null, change: null, share: null, status: value === 0 ? "zero" : "present" };
  };
  const rows = [...byName.values()]
    .filter((row) => !isMaxProfileInapplicable(row.name))
    .map((row) => {
      const target = maxTargetForName(row.name);
      const tmkSource = maxOperationalRow("tmkMaxCount", row.name);
      const elnSource = maxOperationalRow("elnMaxCount", row.name);
      return {
      name: cleanMoName(row.name),
      oid: target?.oid ?? tmkSource?.oid ?? elnSource?.oid,
      tmk: monthlyValue(row.tmk),
      eln: monthlyValue(row.eln),
      targets: target ? { tmk: target.tmk, eln: target.eln } : undefined,
      current: {
        tmk: tmkSource?.fact ?? tmkSource?.count ?? null,
        eln: elnSource?.fact ?? elnSource?.count ?? null,
        previousTmk: tmkSource?.previous ?? null,
        previousEln: elnSource?.previous ?? null,
        date: (operationalMoRaw as any)["tmkMaxCount"]?.date ?? null,
      },
      };
    });
  const tmkTotal = rows.reduce((sum, row) => sum + (row.tmk.value ?? 0), 0);
  const elnTotal = rows.reduce((sum, row) => sum + (row.eln.value ?? 0), 0);
  return rows.map((row) => ({
    ...row,
    tmk: { ...row.tmk, share: row.tmk.value != null && tmkTotal ? (row.tmk.value / tmkTotal) * 100 : null },
    eln: { ...row.eln, share: row.eln.value != null && elnTotal ? (row.eln.value / elnTotal) * 100 : null },
  }));
}

const augustMaxRows = buildAugustMaxRows();
const augustMaxTotals = {
  tmk: augustMaxRows.reduce((sum, row) => sum + (row.tmk.value ?? 0), 0),
  eln: augustMaxRows.reduce((sum, row) => sum + (row.eln.value ?? 0), 0),
};
const reportingPeriods = resolveReportingPeriods({
  monthlyDatasets: monthlyMoData,
  datasets: [...Object.values(moData), ...indicators],
  physicianMetrics,
});
const latestFullMonth = reportingPeriods.latestFullMonth;
const previousFullMonth = reportingPeriods.previousFullMonth;
const latestMonthName = latestFullMonth.label.replace(/\s+\d{4}$/u, "");
const previousMonthName = previousFullMonth.label.replace(/\s+\d{4}$/u, "");
const previousMonthDative = previousFullMonth.dative.replace(/\s+\d{4}$/u, "");
const previousMonthInstrumental = previousFullMonth.instrumental.replace(/\s+\d{4}$/u, "");
const latestMonthGenitive = latestFullMonth.genitive.replace(/\s+\d{4}$/u, "");
const ratingMonth = monthDescriptor({ year: 2026, month: 9 });
const ratingPreviousMonth = monthDescriptor(previousMonth(ratingMonth));
const ratingPeriodShort = `${latestFullMonth.startDate.slice(0, 5)}–${latestFullMonth.endDate.slice(0, 5)}`;
const releaseRuntime = createReleaseRuntimeMetadata({
  operationalRuntime: currentOperationalRuntime,
  physicianWeeklySnapshot: physicianWeeklySnapshotRaw,
  ratingPeriod: "октябрь 2026",
});
type MoDetail = { volume: number; registered: number };
const moDetails = moDetailsRaw as Record<string, Record<string, MoDetail>>;
const moDetailOids = moDetailOidsRaw as Record<
  string,
  Record<string, MoDetail>
>;
const sourceBackedIndicatorIds = new Set([
  "egpu",
  "egpu2days",
  "birth",
  "death",
  "semd228",
  "hospital",
  "ambulatoryCase",
  "smp",
]);
const sourceQuantityNouns: Record<string, string> = {
  egpu: "поданных заявлений",
  egpu2days: "поданных заявлений",
  birth: "свидетельств",
  death: "свидетельств",
  semd228: "обращений",
  hospital: "случаев",
  ambulatoryCase: "амбулаторных случаев",
  smp: "карт вызова",
  tvspStationary: "ТВСП",
  tvspAmbulatory: "ТВСП",
  tvspLaboratory: "лабораторий",
  tvspDiagnostic: "ТВСП",
  smpFederal: "станций и подстанций",
};
// Региональное значение каждого показателя рассчитывается один раз в
// deterministic calculation layer и затем переиспользуется всеми разделами.
const calculationRuntime = createIndicatorCalculationRuntime({
  staticIndicators: indicators,
  physicianMetrics,
  moData,
  unitData,
  moDetails,
  moDetailOids,
  preventiveSemdAudit,
  preventiveChildOids,
  blockedIndicatorIds,
  sourceBackedIndicatorIds,
  sourceQuantityNouns,
  reportingLabel: latestFullMonth.label,
  includeDatasetRow: (id: string, row: MoRow) =>
    !isTechnicalRow(row.name) &&
    !isExcludedFromIndicators(row.name, id) &&
    (!indicatorRegistry.hasRowExclusion(id, "max_profile_inapplicable") ||
      !isMaxProfileInapplicable(row.name)),
});
// doctorsAll now has a verified cumulative source; the old monthly-only BI
// extract remains untouched and is never represented as a cumulative KPI.
const liveIndicators = calculationRuntime.indicators as Indicator[];
const calculatedIndicatorById = calculationRuntime.allById as Record<string, Indicator>;

type WaybillComponent = {
  name: string;
  vehicles: number;
  ambulanceVehicles: number;
  otherVehicles: number;
  moved: number;
  movementShare: number | null;
  drivers: number;
  mechanics: number;
  medics: number;
  waybills: number;
  ambulanceWaybills: number;
  otherWaybills: number;
  driversWithWaybills: number;
};
type WaybillRow = {
  sourceNumber: number;
  name: string;
  vehicles: number;
  ambulanceVehicles: number;
  otherVehicles: number;
  moved: number;
  movementShare: number | null;
  drivers: number;
  mechanics: number;
  medics: number;
  waybills: number;
  ambulanceWaybills: number;
  otherWaybills: number;
  driversWithWaybills: number;
  components?: WaybillComponent[];
};
type WaybillSortKey =
  | "name"
  | "vehicles"
  | "moved"
  | "movementShare"
  | "weekDelta"
  | "waybills"
  | "driversWithWaybills"
  | "status";
type ElectronicWaybillData = {
  title: string;
  source: string;
  period: string;
  formed: string | null;
  plan: number | null;
  summary: {
    organizations: number;
    vehicles: number;
    vehiclesWithWaybills: number;
    vehiclesWithWaybillsShare: number;
    vehiclesWithMovement: number;
    vehiclesWithMovementShare: number;
    ambulanceVehicles: number;
    ambulanceVehiclesWithWaybills: number;
    ambulanceVehiclesWithWaybillsShare: number;
    ambulanceVehiclesWithMovement: number;
    ambulanceVehiclesWithMovementShare: number;
    kazanAmbulanceVehicles: number;
    kazanAmbulanceVehiclesWithWaybills: number;
    kazanAmbulanceVehiclesWithWaybillsShare: number;
    kazanAmbulanceVehiclesWithMovement: number;
    kazanAmbulanceVehiclesWithMovementShare: number;
    otherVehicles: number;
    otherVehiclesWithWaybills: number;
    otherVehiclesWithWaybillsShare: number;
    otherVehiclesWithMovement: number;
    otherVehiclesWithMovementShare: number;
  };
  detail: {
    organizations: number;
    vehicles: number;
    vehiclesWithMovement: number;
    waybills: number;
    driversWithWaybills: number;
    zeroMovementOrganizations: number;
    zeroVehicleOrganizations: number;
  };
  quality: {
    field: string;
    summary: number;
    detail: number;
    difference: number;
    note: string;
  }[];
  rows: WaybillRow[];
};
const electronicWaybill = electronicWaybillRaw as ElectronicWaybillData;
type WeeklyWaybillSlice = {
  source: string;
  period: string;
  sourceHeading: string;
  systemSummary: {
    organizations: number;
    vehicles: number;
    vehiclesWithWaybills: number;
    vehiclesWithMovement: number;
  };
  detail: {
    organizations: number;
    vehicles: number;
    vehiclesWithMovement: number;
    movementShare: number;
    waybills: number;
    driversWithWaybills: number;
    organizationsWithMovement: number;
    zeroMovementOrganizations: number;
    zeroVehicleOrganizations: number;
  };
  rows: WaybillRow[];
};
type WeeklyWaybillData = {
  previous: WeeklyWaybillSlice;
  current: WeeklyWaybillSlice;
  comparisonRule: string;
  periodCorrection: string;
};
const electronicWaybillWeekly = electronicWaybillWeeklyRaw as WeeklyWaybillData;
type SemdItem = { name: string; count: number; format: string; status?: { oid: string; revision: number; formed: boolean; sent: boolean; registered: boolean | null; note: string } };
const semdSummary = semdSummaryRaw as {
  period: string;
  formed: string;
  total: number;
  registeredTypes: number;
  items: SemdItem[];
};
const currentSemdTotal = {
  value: semdSummary.total,
  types: semdSummary.registeredTypes,
  date: semdSummary.formed,
};
type ErrorCategoryItem = { name: string; count: number };
type ErrorOrganization = {
  key: string;
  oid: string | null;
  name: string;
  sourceName?: string | null;
  count: number;
  topCategories: ErrorCategoryItem[];
  categories: ErrorCategoryItem[];
};
type ErrorOrganizationBreakdown = {
  status: "available";
  sourcePeriod: string;
  totalErrors: number;
  attributedErrors: number;
  unassignedErrors: number;
  coveragePercent: number;
  sourceRows?: number;
  attributedRows?: number;
  organizationCount: number;
  organizations: ErrorOrganization[];
  unassignedCategories: ErrorCategoryItem[];
};
const errorCategories = errorCategoriesRaw as {
  total: number;
  period: string;
  items: ErrorCategoryItem[];
  organizationBreakdown?: ErrorOrganizationBreakdown;
};
errorCategories.organizationBreakdown =
  errorOrganizationsRaw as ErrorOrganizationBreakdown;
const operational = [
  {
    title: "Заявления через ЕПГУ, обработанные за 2 рабочих дня",
    value: 24533,
    period: "01.01–31.08.2026",
    note: "81,07% от 30 260 заявлений · 29 814 получили финальный статус",
    accent: "green",
  },
  {
    title: "ТМК посредством МАХ",
    value: 103940,
    period: "на 07.09.2026",
    note: "План 193 000 на 2026 год · 77 629 ЛВН при плане 99 000 · оперативные данные РТ",
    accent: "blue",
  },
  {
    title: "Случаи краткого ввода",
    value: 710168,
    period: "01.01–11.09.2026",
    note: "701 402 — амбулаторный блок и профилактика · 8 766 — стационарный блок",
    accent: "amber",
  },
  {
    title: "Госпитализации",
    value: 624362,
    period: "01.01–11.09.2026",
    note: "558 826 выписных СЭМД РЭМД · 89,50% от случаев · сопоставление OID↔OID",
    accent: "blue",
  },
  {
    title: "ФАП и ФП: регистрация СЭМД",
    value: 2911671,
    period: "01.01–11.09.2026",
    note: "1 641 из 1 673 ФАП/ФП имеют ≥1 зарегистрированный СЭМД · 32 — ноль",
    accent: "green",
  },
  {
    title: "Ошибки регистрации СЭМД",
    value: 2046140,
    period: "07.09–13.09.2026",
    note: "Последняя полная неделя · 100% ошибок сопоставлены с МО · доля не рассчитана без знаменателя",
    accent: "red",
  },
].map((card, index) => {
  const runtimeIds = ["egpu2days", "tmkMaxCount", "shortInput", "hospital", "fapSemdCount", "errors"];
  const id = runtimeIds[index];
  const metadata = currentOperationalRuntime[id];
  const dataset = operationalDatasets[id] as any;
  if (id === "tmkMaxCount") return { ...card, value: maxSemd40Raw.operational.metrics.tmk.sourceTotal, period: maxSemd40Raw.operational.period, note: `СЭМД 40 · декабрь. ЛВН после ТМК: ${format(maxSemd40Raw.operational.metrics.eln.sourceTotal, 0)}. Сравнение с ${maxSemd40Raw.operational.previousDate}.`, source: maxSemd40Raw.operational.source };
  return {
    ...card,
    value: metadata?.fact ?? metadata?.derivedFact ?? metadata?.total ?? card.value,
    period: metadata?.period ?? (metadata?.date ? `на ${metadata.date}` : card.period),
    note: metadata?.note ?? (id === "errors" ? "Оперативный недельный контроль; доля не рассчитывается без знаменателя." : "Оперативные данные принятого production-среза."),
    source: metadata?.source ?? dataset?.source ?? null,
  };
});
const sumDatasetFacts = (dataset?: MoDataset) =>
  dataset?.rows.reduce((sum, row) => sum + (row.fact ?? 0), 0) ?? 0;
const extendedHospitalTotals = Object.values(moDetails.hospital ?? {}).reduce(
  (acc, row) => {
    acc.volume += row.volume ?? 0;
    acc.registered += row.registered ?? 0;
    return acc;
  },
  { volume: 0, registered: 0 },
);
const extendedHospitalFact = extendedHospitalTotals.volume
  ? (extendedHospitalTotals.registered / extendedHospitalTotals.volume) * 100
  : null;
const extendedOperational = [
  {
    title: "Случаи краткого ввода",
    value: sumDatasetFacts(moData.shortInput),
    period: moData.shortInput.period ?? "—",
    note: `${format(sumDatasetFacts(moData.shortInputAmb), 0)} — амбулаторный блок и профилактика · ${format(sumDatasetFacts(moData.shortInputHosp), 0)} — стационарный блок`,
    accent: "amber",
  },
  {
    title: "Госпитализации",
    value: extendedHospitalTotals.volume,
    period: moData.hospital.period ?? "—",
    note: `${format(extendedHospitalTotals.registered, 0)} выписных СЭМД РЭМД · ${extendedHospitalFact == null ? "—" : `${format(extendedHospitalFact, 2)}%`} от случаев · сопоставление OID↔OID`,
    accent: "blue",
  },
  {
    title: "ФАП и ФП: регистрация СЭМД",
    value: sumDatasetFacts(moData.fapSemdCount),
    period: moData.fapSemdCount.period ?? "—",
    note: "Предварительно: снижение по Зеленодольской ЦРБ требует сверки исходника по OID; нули не доказывают нарушение МО",
    accent: "green",
  },
  {
    title: "Ошибки регистрации СЭМД",
    value: errorCategories.total,
    period: errorCategories.period,
    note: "Последняя полная неделя · доля не рассчитана без знаменателя всех обработанных запросов",
    accent: "red",
  },
  {
    title: "Всего зарегистрировано СЭМД",
    value: semdSummary.total,
    period: semdSummary.period,
    note: `${semdSummary.registeredTypes} видов с зарегистрированными документами · выгрузка сформирована ${semdSummary.formed}`,
    accent: "green",
  },
];

type Guidance = {
  goal: string;
  actions: string[];
  owner: string;
  cadence: string;
  caution?: string;
};
const indicatorOwners = indicatorOwnersData as Record<string, string>;
const guidance: Record<string, Guidance> = {
  egpu: {
    goal: "Направить гражданину финальный статус по каждому заявлению о прикреплении.",
    actions: [
      "Ежедневно выгружать заявления без финального статуса.",
      "Разбирать отклонённые и зависшие заявления.",
      "Устранять ошибки маршрутизации и контролировать повторную обработку.",
    ],
    owner: "заместитель главного врача по цифровизации, регистратура",
    cadence: "ежедневно",
  },
  egpu2days: {
    goal: "Рассмотреть каждое заявление о прикреплении не позднее 2 дней.",
    actions: [
      "Ежедневно контролировать заявления старше одного дня.",
      "Закрепить основного и замещающего ответственного.",
      "Перераспределять очередь при риске нарушения контрольного срока.",
    ],
    owner: "заместитель главного врача по цифровизации, регистратура",
    cadence: "ежедневно",
  },
  birth: {
    goal: "Зарегистрировать в РЭМД каждое оформленное медицинское свидетельство о рождении.",
    actions: [
      "Сопоставлять оформленные свидетельства и зарегистрированные СЭМД.",
      "Исправлять отказы подписи, справочников и данных сотрудника.",
      "Повторно отправлять исправленные документы в день выявления.",
    ],
    owner: "родильное подразделение, служба цифровизации",
    cadence: "ежедневно",
  },
  death: {
    goal: "Зарегистрировать в РЭМД каждое оформленное медицинское свидетельство о смерти.",
    actions: [
      "Сверять число свидетельств с регистрацией в РЭМД.",
      "Выделять документы без регистрации и причину отказа.",
      "Контролировать повторную отправку после исправления.",
    ],
    owner: "ответственный за свидетельства, служба цифровизации",
    cadence: "ежедневно",
  },
  semd228: {
    goal: "В 2026 году обеспечивать регистрацию применимого СЭМД 122 или 228 по завершённым профилактическим случаям.",
    actions: [
      "Сопоставлять обращения ФОМС с зарегистрированными СЭМД 122 и 228 за один период.",
      "Для контроля выбирать большее из двух значений отдельно по каждой МО, не суммировать документы.",
      "Проверить переход на СЭМД 228 к 01.01.2027.",
    ],
    owner: "заместитель по поликлинике, служба цифровизации",
    cadence: "ежедневно",
  },
  hospital: {
    goal: "Передавать выписной эпикриз по каждому завершённому случаю госпитализации.",
    actions: [
      "Проверять наличие эпикриза до закрытия истории болезни.",
      "Отдельно контролировать стационар и родильный дом.",
      "Сопоставлять госпитализации, зарегистрированные СЭМД и отказы.",
    ],
    owner: "заместитель по медицинской части, служба цифровизации",
    cadence: "ежедневно",
  },
  ambulatoryCase: {
    goal: "Формировать СЭМД после закрытия каждого амбулаторного случая.",
    actions: [
      "Проверить настройку автоматического формирования документа.",
      "Контролировать подписание врачом и регистрацию в РЭМД.",
      "Разбирать подразделения с наибольшим разрывом между случаями и СЭМД.",
    ],
    owner: "заместитель по поликлинике, служба цифровизации",
    cadence: "ежедневно",
  },
  elmk: {
    goal: "Обеспечить передачу требуемых СЭМД для электронной медицинской книжки.",
    actions: [
      "Проверить лицензированные МО и виды документов.",
      "Устранить нулевые результаты и ошибки регистрации.",
      "Контролировать полноту передачи по каждой МО.",
    ],
    owner: "служба цифровизации, ответственный за профосмотры",
    cadence: "еженедельно",
  },
  oncologyCouncil: {
    goal: "Формировать и регистрировать протокол онкологического консилиума в каждой МО, входящей в плановый перечень.",
    actions: [
      "Проверить актуальность онкологических подразделений в ФРМО.",
      "Настроить формирование и подписание СЭМД после консилиума.",
      "Провести тестовую регистрацию в МО с нулевым результатом.",
    ],
    owner:
      "заместитель по медицинской части, онкологическая служба, служба цифровизации",
    cadence: "ежемесячно",
    caution:
      "В презентации указан срез за январь–июнь; для актуализации нужен новый федеральный отчёт.",
  },
  tvspStationary: {
    goal: "Обеспечить передачу из каждого планового стационарного подразделения.",
    actions: [
      "Проверить перечень ТВСП и OID подразделений.",
      "Найти подразделения без передачи и выполнить тестовую отправку.",
      "Устранить ошибки интеграции и электронной подписи.",
    ],
    owner: "служба цифровизации, руководители стационаров",
    cadence: "еженедельно",
  },
  tvspAmbulatory: {
    goal: "Обеспечить передачу из каждого планового амбулаторного подразделения.",
    actions: [
      "Сверить федеральный перечень ТВСП с фактической структурой МО.",
      "Проверить передачу всех требуемых видов документов.",
      "Исправить OID, маршрутизацию и настройки МИС для нулевых ТВСП.",
    ],
    owner: "служба цифровизации, руководители поликлиник",
    cadence: "еженедельно",
  },
  tvspLaboratory: {
    goal: "Обеспечить передачу протоколов из каждой плановой КДЛ.",
    actions: [
      "Работать с перечнем КДЛ, а не со всеми ТВСП.",
      "Проверить четыре лаборатории без зарегистрированных протоколов.",
      "Устранить несоответствия OID КДЛ и интеграции ЛИС–МИС–РЭМД.",
    ],
    owner: "заведующий КДЛ, служба цифровизации",
    cadence: "еженедельно",
  },
  tvspDiagnostic: {
    goal: "Обеспечить передачу протоколов из каждого диагностического подразделения.",
    actions: [
      "Проверить все подразделения и оборудование в федеральном перечне.",
      "Найти ТВСП без передачи и провести тестовое исследование.",
      "Исправить привязку оборудования, подразделения и OID.",
    ],
    owner: "заместитель по диагностике, служба цифровизации",
    cadence: "еженедельно",
  },
  smpFederal: {
    goal: "Обеспечить передачу карт вызова каждой станцией и подстанцией СМП.",
    actions: [
      "Сверить плановый перечень станций и подстанций.",
      "Контролировать закрытие и подписание электронной карты.",
      "Повторно отправлять карты, отклонённые РЭМД.",
    ],
    owner: "руководитель СМП, служба цифровизации",
    cadence: "ежедневно",
  },
  tmkRemd: {
    goal: "Передавать в РЭМД протокол каждой проведённой ТМК.",
    actions: [
      "Проверить формирование и подписание протокола после консультации.",
      "Сопоставлять количество ТМК и зарегистрированных протоколов.",
      "Разобрать единственную МО без передачи.",
    ],
    owner: "заместитель по цифровизации, координатор ТМК",
    cadence: "еженедельно",
  },
  fap: {
    goal: "Обеспечить передачу СЭМД каждым подключённым к интернету ФАП и ФП.",
    actions: [
      "Проверить рабочее место, интернет и электронную подпись.",
      "Сверить OID подразделения с реестром.",
      "Провести тестовую передачу для нулевых ФАП/ФП.",
    ],
    owner: "руководитель первичного звена, служба цифровизации",
    cadence: "еженедельно",
    caution:
      "Значение предварительное до получения корректной накопительной выгрузки.",
  },
  smp: {
    goal: "Зарегистрировать карту по каждому завершённому вызову СМП.",
    actions: [
      "Ежедневно сопоставлять закрытые вызовы и зарегистрированные карты.",
      "Разбирать вызовы без СЭМД по бригаде и причине.",
      "Контролировать повторную отправку после исправления.",
    ],
    owner: "руководитель СМП, служба цифровизации",
    cadence: "ежедневно",
  },
  errors: {
    goal: "Снижать абсолютное количество отказов регистрации СЭМД.",
    actions: [
      "Ежедневно выделять три крупнейшие категории ошибок.",
      "Назначать ответственного и срок устранения по каждой категории.",
      "После исправления повторно отправлять документы и контролировать результат.",
    ],
    owner: "служба цифровизации, медицинская информационная служба",
    cadence: "ежедневно",
  },
  tmkMax: {
    goal: "Увеличивать фактически проведённые ТМК посредством МАХ.",
    actions: [
      "Обеспечить доступные слоты и информирование пациентов.",
      "Контролировать путь от записи до проведённой консультации.",
      "Разбирать МО с нулевым результатом.",
    ],
    owner: "заместитель по цифровизации",
    cadence: "ежедневно",
  },
  elnMax: {
    goal: "Закрывать ЛВН после ТМК посредством МАХ, когда это медицински необходимо.",
    actions: [
      "Проверить права и техническую готовность врачей.",
      "Сопоставлять ТМК и последующее закрытие ЛВН.",
      "Разбирать незавершённые случаи.",
    ],
    owner: "заместитель по медицинской части и цифровизации",
    cadence: "ежедневно",
  },
  visitMax: {
    goal: "Увеличивать число записей на приём к врачу посредством МАХ.",
    actions: [
      "Поддерживать актуальное расписание и свободные слоты.",
      "Контролировать ошибки записи и отмены.",
      "Информировать пациентов о доступном канале записи.",
    ],
    owner: "регистратура, заместитель по цифровизации",
    cadence: "ежедневно",
  },
  tmkMaxCount: {
    goal: "Увеличивать число фактически проведённых ТМК посредством МАХ.",
    actions: [
      "Обеспечить доступные слоты и информирование пациентов.",
      "Контролировать переход: созданный слот → запись → проведённая ТМК.",
      "Разбирать МО с нулевым результатом и незавершённые записи.",
    ],
    owner: "заместитель по цифровизации, руководители подразделений",
    cadence: "ежедневно",
    caution:
      "Сравнивать только периоды одинаковой продолжительности; дополнительно использовать среднее за день.",
  },
  elnMaxCount: {
    goal: "Использовать МАХ для закрытия ЛВН после проведённой ТМК.",
    actions: [
      "Проверить техническую возможность закрытия ЛВН у врачей.",
      "Сопоставлять проведённые ТМК и закрытые после них ЛВН.",
      "Разбирать случаи, когда ЛВН требовал закрытия, но действие не выполнено.",
    ],
    owner: "заместитель по цифровизации, медицинская служба",
    cadence: "ежедневно",
    caution:
      "Показатель отражает количество ЛВН, а не долю от всех проведённых ТМК.",
  },
  shortInput: {
    goal: "Снижать количество новых случаев краткого ввода до нуля.",
    actions: [
      "Контролировать недельный прирост отдельно по амбулаторному и стационарному блокам.",
      "Определить врачей и подразделения с наибольшим накоплением.",
      "Обеспечить полноценное ведение случая в МИС и устранить технические причины краткого ввода.",
    ],
    owner: "заместитель по медицинской части, служба цифровизации",
    cadence: "еженедельно",
  },
  shortInputAmb: {
    goal: "Сокращать краткий ввод в амбулаторном блоке и профилактике.",
    actions: [
      "Разбирать прирост по врачам и подразделениям.",
      "Проверять полноценное закрытие амбулаторного случая и профилактического обращения.",
      "Устранять шаблоны работы, создающие краткий ввод.",
    ],
    owner: "заместитель по поликлинике, служба цифровизации",
    cadence: "еженедельно",
  },
  shortInputHosp: {
    goal: "Сокращать краткий ввод в круглосуточном и дневном стационаре.",
    actions: [
      "Разбирать каждый новый случай краткого ввода.",
      "Проверять полноту ведения стационарного случая.",
      "Контролировать подразделения с повторяющимися нарушениями.",
    ],
    owner: "заместитель по медицинской части, служба цифровизации",
    cadence: "еженедельно",
  },
  hospitalCount: {
    goal: "Обеспечить полноту передачи выписных СЭМД по госпитализациям.",
    actions: [
      "Контролировать абсолютный разрыв между случаями и СЭМД.",
      "Разбирать подразделения с максимальным недостающим объёмом.",
      "Проверять закрытие случая, подписание и регистрацию документа.",
    ],
    owner: "заместитель по медицинской части",
    cadence: "ежедневно",
  },
  fapSemdCount: {
    goal: "Обеспечить передачу хотя бы одного требуемого СЭМД каждым ФАП и ФП.",
    actions: [
      "Проверить интернет, рабочее место и электронную подпись.",
      "Сверить OID ФАП/ФП с федеральным реестром.",
      "Провести тестовую передачу для каждого нулевого подразделения.",
    ],
    owner: "руководитель первичного звена, служба цифровизации",
    cadence: "еженедельно",
    caution:
      "Республиканское значение предварительное: расчётный файл содержит повреждённые ссылки.",
  },
};
Object.entries(physicianMetrics.datasets).forEach(([id, dataset]) => {
  guidance[id] = {
    goal: id.startsWith("doctor500_")
      ? "Обеспечить формирование свыше 500 зарегистрированных СЭМД каждым врачом применимой специальности за полный месяц."
      : id === "doctorsAll"
        ? "Обеспечить регистрацию хотя бы одного СЭМД от каждого работающего врача с начала года."
        : "Обеспечить регистрацию хотя бы одного подписанного СЭМД по каждому работающему врачу за месяц.",
    actions: [
      "Сверить список врачей ФРМР с фактически работающими сотрудниками.",
      "Разобрать врачей без зарегистрированных СЭМД и с объёмом до 500 документов.",
      "Проверить электронную подпись, должность в ФРМР и регистрацию документов в РЭМД.",
    ],
    owner: "заместитель главного врача по цифровизации, отдел кадров, руководители подразделений",
    cadence: "ежемесячно",
    caution: dataset.specialty
      ? "При наличии только 1–2 врачей специальности результат показывается справочно и не влияет на приоритет заслушивания."
      : undefined,
  };
});
const fullMonthCumulativeComparison = buildFullMonthComparison(
  reportingPeriods,
  "cumulative",
);
const comparisonPeriods: Record<string, { previous: string; current: string }> =
  Object.fromEntries(Object.entries(currentOperationalRuntime).map(([id, metadata]) => [id, {
    previous: metadata.previousPeriod ?? (metadata.previousDate ? `на ${metadata.previousDate}` : "предыдущая выгрузка"),
    current: metadata.period ?? (metadata.date ? `на ${metadata.date}` : "текущий срез"),
  }])) as Record<string, { previous: string; current: string }>;
// Порядок соответствует последовательности показателей в презентации
// «ВКС 03.08.26». Непрезентационные показатели добавляются в конец.
const presentationMetricOrder = [
  "egpu",
  "egpu2days",
  "birth",
  "death",
  "semd228",
  "hospital",
  "ambulatoryCase",
  "doctorsAll",
  "doctorsLevel3",
  "doctor500_pediatrician",
  "doctor500_therapist",
  "doctor500_gp",
  "doctor500_cardiologist",
  "doctor500_oncologist",
  "doctor500_obgyn",
  "doctor500_surgeon",
  "doctor500_ophthalmologist",
  "doctor500_dentist",
  "fapSemdCount",
  "tvspDiagnostic",
  "tvspAmbulatory",
  "tvspLaboratory",
  "smpFederal",
  "tvspStationary",
  "visitMax",
  "tmkMaxCount",
  "elnMaxCount",
  "smp",
  "errors",
];
const metricIds = [
  ...presentationMetricOrder.filter((id) => id in moData),
  ...Object.keys(moData).filter(
    (id) => !presentationMetricOrder.includes(id),
  ),
];
// Deep links may open every federal row, including rows that also have a
// regional indicator. The sidebar keeps those duplicates hidden.
const federalDetailCatalog = buildFederalDetailCatalog(federalControl, metricIds, { includeRegional: true });
const federalSidebarCatalog = buildFederalDetailCatalog(federalControl, metricIds);
const indicatorMenuGroups = buildIndicatorMenuGroups(federalControl, metricIds);

type DashboardTab =
  | "summary" | "unified" | "federal" | "matrix" | "ranking" | "hearings"
  | "incident38" | "frmr" | "waybill" | "vitrina" | "semd" | "remdErrors"
  | "errors" | "methods" | "history" | "gisOms" | "faq" | "tvsp" | "frmrAccreditation";

const deepLinkTabs = new Set<DashboardTab>([
  "summary", "unified", "federal", "matrix", "ranking", "hearings", "incident38",
  "frmr", "frmrAccreditation", "waybill", "vitrina", "semd", "remdErrors", "errors", "methods", "history", "gisOms", "faq", "tvsp",
]);

function readDashboardDeepLink(): {
  tab: DashboardTab;
  metric: string | null;
  remdView: "semd" | "errors" | "time";
  errorCategory: string | null;
  errorOrganization: string | null;
  oid: string | null;
  federal: string | null;
} {
  if (typeof window === "undefined") {
    return { tab: "unified", metric: null, remdView: "errors", errorCategory: null, errorOrganization: null, oid: null, federal: null };
  }
  const params = new URLSearchParams(window.location.search);
  const requestedTab = params.get("tab") as DashboardTab | null;
  const tab = requestedTab === "gisOms" ? "matrix" : requestedTab && deepLinkTabs.has(requestedTab) ? requestedTab : "unified";
  const remdView = ["semd", "errors", "time"].includes(params.get("remdView") ?? "")
    ? params.get("remdView") as "semd" | "errors" | "time"
    : "errors";
  return {
    tab,
    metric: params.get("metric"),
    remdView,
    errorCategory: params.get("errorCategory"),
    errorOrganization: params.get("errorOrganization") ?? params.get("errorMo"),
    oid: params.get("oid"),
    federal: requestedTab === "gisOms" ? "agreement:1" : params.get("federal"),
  };
}
const historicalCalcErrors = [
  {
    severity: "critical",
    status: "Исправлена",
    source: "ТВСП — детализация по подразделениям",
    issue: "Передающие OID считались без пересечения с плановым перечнем",
    impact:
      "У 80 строк МО результаты превышали 100%: например, 11 из 6 и 14 из 6.",
    fix: "Числитель рассчитывается только как пересечение плановых и передающих OID. После пересчёта ни одна доля ТВСП не превышает 100%.",
  },
  {
    severity: "critical",
    status: "Исправлена",
    source: "Матрица применимости МО",
    issue: "35 применимых показателей у 18 МО отображались справочно",
    impact:
      "Не учитывались ЕПГУ, СЭМД №228, госпитализации и ТВСП; приоритет заслушивания был занижен.",
    fix: "Применимость подтверждается наличием знаменателя или планового объекта в профильном источнике; матрица пересчитана по OID.",
  },
  {
    severity: "critical",
    source: "ЕПГУ — исходные расчётные столбцы",
    issue: "Выгрузка формирует отрицательные остатки −436 и −5 613",
    impact:
      "Прямое использование столбцов «Не обработано» и «Более 2 рабочих дней» меняет знак задолженности и искажает рейтинг МО.",
    fix: "Не использовать производные столбцы источника. Незавершённые = 29 635 − 29 199 = 436; завершённые позднее срока = 29 199 − 24 022 = 5 177.",
  },
  {
    severity: "critical",
    source: "ЕПГУ — сопоставимость срезов",
    issue: "Накопительный объём снизился с 32 799 до 29 635",
    impact:
      "Динамика между срезами не отражает реальное изменение работы МО и может дать ложное улучшение или ухудшение.",
    fix: "Текущий срез отображается отдельно; динамика и сравнение отключены до объяснения изменения состава выгрузки.",
  },
  {
    severity: "high",
    status: "Исправлена",
    source: "МАХ — ТМК и ЛВН",
    issue: "Слоты смешивались с фактом оказанной услуги",
    impact:
      "Проведённых ТМК может быть больше занятых слотов, поэтому доли от слотов методически нестабильны.",
    fix: "Используются только абсолютные значения: 6 601 проведённая ТМК и 6 240 закрытых ЛВН. Слоты исключены.",
  },
  {
    severity: "critical",
    status: "Исправлена",
    source: "Госпитализации — выбор знаменателя",
    issue: "Лист 2 даёт региональный результат 103,29%",
    impact:
      "Знаменатель 438 849 не соответствует полному количеству случаев стационарной помощи.",
    fix: "Использован лист 3: 453 267 СЭМД из 615 090 случаев — 73,69%.",
  },
  {
    severity: "high",
    source: "Госпитализации — контроль уникальности",
    issue: "У шести МО документов больше, чем случаев",
    impact:
      "Показатель превышает 100% у ДГБ №8, ГКБ №12, ГКБ №7, ГКБ №16, Центра реабилитации слуха и ДГП №4.",
    fix: "Фактическое значение показывается без сокрытия; балл рейтинга ограничивается 100. Требуется проверить повторные и исправленные версии СЭМД.",
  },
  {
    severity: "high",
    source: "ТВСП — разные уровни детализации",
    issue:
      "Федеральный итог по зданиям нельзя смешивать с контролем всех подразделений",
    impact:
      "Региональный итог может быть близок к 100%, хотя внутри зданий остаются сотни непередающих СП.",
    fix: "Разделены федеральный итог по объектам и управленческая детализация по обязательным подразделениям.",
  },
  {
    severity: "high",
    source: "ТВСП — ГП №18",
    issue:
      "Два эндоскопических кабинета включены в перечень непередающих амбулаторные СЭМД",
    impact:
      "До подтверждения применимости ГП №18 может быть необоснованно отнесена к отстающим.",
    fix: "Строка помечена как требующая уточнения; эти кабинеты не использовать для санкций до ответа владельца федеральной методики/ФРМО.",
  },
  {
    severity: "critical",
    status: "Расчёт приостановлен",
    source: "СЭМД профилактического осмотра (диспансеризации)",
    issue:
      "При расчёте показателя за 2026 год необходимо использовать наибольшее количество зарегистрированных СЭМД 122 или СЭМД 228 по каждой МО",
    impact:
      "Использование только СЭМД 228 искусственно занижает показатель медицинских организаций, в том числе детских МО, формирующих СЭМД 122.",
    fix: "Базовая логика изменена: 2026 — MAX(СЭМД 122; СЭМД 228) отдельно по каждой МО; с 01.01.2027 — только СЭМД 228. До получения СЭМД 122 показатель исключён из рейтинга и заслушивания.",
    temporary:
      "Прежний расчёт 43,25% и значения МО показываются только как контрольные «до исправления», без оценки выполнения.",
    needed:
      "Выгрузка СЭМД 122 по МО за 01.01–27.08.2026 либо новый единый сопоставимый комплект СЭМД 122, СЭМД 228 и обращений ФОМС.",
  },
  {
    severity: "high",
    status: "Исправлена",
    source: "ЭЛМК — применимость",
    issue: "Нулевая передача не доказывает обязанность МО формировать ЭЛМК",
    impact:
      "МО без соответствующей лицензии или функции могут ошибочно попасть в отстающие.",
    fix: "МКДЦ исключён из знаменателя после отзыва лицензии. Применимый перечень сокращён с 74 до 73 МО; пересчёт состава не показывается как динамика.",
  },
  {
    severity: "medium",
    source: "Комплект исходников",
    issue: "Четыре показателя не получили новую выгрузку",
    impact: "На дашборде одновременно присутствуют разные даты актуальности.",
    fix: "Случаи краткого ввода, амбулаторные случаи, Инцидент 38 и электронный путевой лист оставлены на прежних срезах с явной датой.",
  },
  {
    severity: "high",
    status: "Исправлена",
    source: "Свидетельства о смерти — применимость МО",
    issue: "Отсутствие применимых случаев интерпретировалось как невыполнение",
    impact:
      "АДРБ с ПЦ получала 0 баллов при отсутствии случаев оформления медицинских свидетельств о смерти.",
    fix: "Показатель исключён из персонального знаменателя АДРБ с ПЦ; отсутствие случаев не считается нулевым результатом.",
  },
  {
    severity: "high",
    status: "Исправлена",
    source: "ТМК и ЛВН посредством МАХ",
    issue:
      "Противотуберкулёзные организации попадали в список с нулевым результатом",
    impact:
      "РКПД и Зеленодольский ПТД ошибочно показывались как не использующие сервис при особом порядке закрытия ЛВН.",
    fix: "Противотуберкулёзные МО исключены из управленческих списков ТМК и закрытия ЛВН через МАХ.",
  },
  {
    severity: "high",
    source: "КДЛ — плановый перечень",
    issue: "Кайбицкая ЦРБ отсутствует в исходном перечне КДЛ",
    impact: "Организация была полностью скрыта из детализации показателя.",
    fix: "МО добавлена в управленческую таблицу со статусом «Нет данных»; для расчёта факта требуется строка КДЛ из источника.",
  },
  {
    severity: "critical",
    status: "Исправлена",
    source: "ЭЛМК — применимый перечень МО",
    issue: "Повторяющиеся чужие OID у семи строк",
    impact:
      "Факт нескольких номерных поликлиник относился к ГП №8; в заслушиваниях появлялось ложное «Нет данных».",
    fix: "OID восстановлены по мастер-справочнику; добавлена блокировка повторных OID.",
  },
  {
    severity: "high",
    status: "Исправлена",
    source: "ТВСП и заслушивания МО",
    issue: "Агрегат МО и детализация подразделений были из разных срезов",
    impact:
      "Например, ДГБ №8 показывалась как 100% вместо 1 из 2 подразделений — 50%.",
    fix: "Управленческие строки и заслушивания пересчитаны из детализации на 24.08.2026.",
  },
  {
    severity: "critical",
    source: "Госпитализации — свод",
    issue: "106 внешних ссылок вида [1]Лист1",
    impact: "Расчёт зависит от другой книги и может не обновиться.",
    fix: "Заменить внешние ссылки на загрузку текущего исходника по OID.",
  },
  {
    severity: "critical",
    source: "ФАП/ФП — лист «Для ВКС»",
    issue: "Повреждённые формулы #REF!",
    impact: "Часть строк не имеет корректной связи с исходными данными.",
    fix: "Перестроить ключ подразделения: OID МО + OID ФАП/ФП.",
  },
  {
    severity: "critical",
    source: "ФАП/ФП",
    issue: "Ручные формулы 51×100÷53 и 37×100÷39",
    impact: "Числитель и знаменатель не связаны с ячейками и не обновляются.",
    fix: "Считать количество передающих и плановых подразделений автоматически.",
  },
  {
    severity: "high",
    source: "Свидетельства о рождении",
    issue: "Доли рассчитаны вручную: 176×100÷177, 918×100÷940",
    impact: "При замене исходника итог может остаться старым.",
    fix: "Агрегировать записи по МО и признаку наличия СЭМД.",
  },
  {
    severity: "high",
    source: "Свидетельства о смерти",
    issue: "17 ручных формул с фиксированными числами",
    impact: "Невозможно гарантировать автоматическое обновление долей.",
    fix: "Рассчитывать долю непосредственно из реестра свидетельств.",
  },
  {
    severity: "high",
    source: "Периоды расчёта",
    issue: "Смешаны месячные и накопительные значения",
    impact: "Динамика июня–июля несопоставима с недельной динамикой августа.",
    fix: "Хранить тип периода: неделя, месяц, накопительно с начала года.",
  },
  {
    severity: "medium",
    source: "ЕПГУ — подпись периода",
    issue: "В одном расчёте указано 29.01 вместо 29.07",
    impact: "Руководитель видит неверный период сравнения.",
    fix: "Формировать подписи периода из метаданных исходного файла.",
  },
  {
    severity: "medium",
    source: "Свидетельства о рождении",
    issue: "Показатель подписан до 05.08, исходник — до 03.08",
    impact: "Завышается заявленная актуальность данных.",
    fix: "Показывать фактическую дату окончания выгрузки.",
  },
  {
    severity: "medium",
    source: "Листы «Для ВКС»",
    issue: "Часть рейтингов заполнена статическими значениями",
    impact: "Топ лучших и отстающих не пересчитывается автоматически.",
    fix: "Строить рейтинг сортировкой единой таблицы показателей.",
  },
  {
    severity: "medium",
    source: "Сопоставление МО",
    issue: "VLOOKUP и SUMIF используют наименование МО",
    impact: "Пробел или сокращение исключает организацию из расчёта.",
    fix: "Использовать OID как основной ключ, название — только для отображения.",
  },
  {
    severity: "medium",
    source: "Столбец «Динамика»",
    issue: "Проценты смешаны с процентными пунктами",
    impact: "Изменение доли может интерпретироваться как темп роста.",
    fix: "Разделить: изменение доли, темп роста и абсолютный прирост.",
  },
  {
    severity: "high",
    status: "Исправлена частично",
    source: "ЭПЛ — отчёт 24.08–30.08.2026",
    issue: "Дочерние строки без номера ранее исключались из детализации",
    impact:
      "Прежний загрузчик не учитывал 46 строк подразделений. В новом отчёте это 265 ТС, 89 ТС с движением, 634 путевых листа и 362 активных водителя.",
    fix: "Региональные карточки считаются по итоговой строке источника. В новой детализации строки без номера объединены с предшествующей нумерованной группой.",
    temporary:
      "Динамика отдельных МО отключена до второго среза, обработанного по той же схеме.",
    needed:
      "Подтвердить у владельца отчёта, что пустой номер означает дочернее подразделение предыдущей организации.",
  },
  {
    severity: "high",
    source: "Случаи краткого ввода — 01.01–28.08.2026",
    issue:
      "Накопительные значения уменьшились у пяти строк, одна организация исчезла из выгрузки",
    impact:
      "Снижение накопительного показателя может быть исправлением источника, а не улучшением работы МО.",
    fix: "Такие строки отмечены предупреждением; показатель остаётся справочным и не влияет на рейтинг или заслушивание.",
    temporary:
      "Текущий факт показывается без автоматической интерпретации снижения как улучшения.",
    needed:
      "Получить объяснение корректировок и строку для исчезнувшей организации.",
  },
  {
    severity: "high",
    source: "Случаи краткого ввода — идентификация МО",
    issue:
      "Один OID присвоен двум строкам «Прозрение», одна строка не имеет OID",
    impact:
      "Объединение только по OID смешивает разные организации; строку без OID нельзя надёжно связать с другими источниками.",
    fix: "Строки сохраняются раздельно по сочетанию названия и OID.",
    temporary:
      "Строка без OID учитывается в региональном итоге, но не связывается с карточкой МО.",
    needed: "Уточнить корректные OID у владельца ГИС ЭЗ РТ.",
  },
  {
    severity: "medium",
    source: "Врачи, сформировавшие более 500 СЭМД",
    issue: "Выгрузка сформирована 31.08 до закрытия календарного месяца",
    impact:
      "Предварительный август нельзя сопоставлять с завершённым месяцем и использовать в оценке МО.",
    fix: "Файл проанализирован, но данные не загружены в показатель.",
    temporary: "Сохраняется последний подтверждённый полный месяц.",
    needed:
      "Загрузить закрытую месячную выгрузку в начале сентября; подтвердить расчёт по назначениям врач–МО и строгий порог 501+.",
  },
];

const calcErrors: typeof historicalCalcErrors = methodologyAudit.items;

type Methodology = {
  id: string;
  name: string;
  formula: string;
  numerator: string;
  denominator: string;
  source: string;
  cadence: string;
  note?: string;
  legal?: string;
};

type VitacoreInstruction = {
  form: string;
  path: string;
  action: string;
  result: string;
  control: string;
  source?: string;
};

const vitacoreInstructions: Record<string, VitacoreInstruction> = {
  birth: {
    form: "Медицинское свидетельство о рождении; учетная форма № 103/у.",
    path: "СЭМД-документы → Медицинское свидетельство о рождении.",
    action: "Заполнить сведения о матери и ребёнке, документе и подписывающем сотруднике; сформировать и подписать документ.",
    result: "СЭМД 76 либо сведения бумажного свидетельства — СЭМД 118, в зависимости от способа оформления.",
    control: "Проверить подпись МО и успешную регистрацию документа в РЭМД.",
    source: "https://wiki.vitacore.ru/pages/viewpage.action?pageId=498566584",
  },
  death: {
    form: "Медицинское свидетельство о смерти; учетная форма № 106/у.",
    path: "СЭМД-документы → Медицинское свидетельство о смерти.",
    action: "Создать свидетельство, заполнить сведения о пациенте, обстоятельствах и причинах смерти, выбрать подписывающего сотрудника.",
    result: "Электронное свидетельство либо СЭМД 113 со сведениями бумажного свидетельства.",
    control: "Проверить подписание и статус регистрации в РЭМД.",
    source: "https://wiki.vitacore.ru/pages/viewpage.action?pageId=451281003",
  },
  semd228: {
    form: "Медицинский осмотр: ДОГВН или профилактический медицинский осмотр.",
    path: "Случай пациента → Медицинский осмотр → Анкета, обследование и результат → Основные результаты диспансеризации.",
    action: "Заполнить услуги, результаты и группу состояния здоровья; открыть «Мед. документация» и сформировать применимый документ.",
    result: "В 2026 году для показателя учитывается большее количество СЭМД 122 или СЭМД 228 по каждой МО.",
    control: "Документ должен быть сформирован, подписан и успешно зарегистрирован в РЭМД; 122 и 228 не суммируются.",
    source: "https://wiki.vitacore.ru/pages/viewpage.action?pageId=475890497",
  },
  hospital: {
    form: "Выписной эпикриз стационарного случая или выписной эпикриз из родильного дома.",
    path: "АРМ врача отделения → Лежащие в отделении → Подготовить эпикриз → Выписной эпикриз.",
    action: "Завершить выписной эпикриз, затем выбрать требуемый документ через «Медицинская документация».",
    result: "СЭМД «Эпикриз в стационаре выписной» и/или «Выписной эпикриз из родильного дома».",
    control: "Проверить подписи врача и МО и успешную регистрацию в РЭМД.",
    source: "https://wiki.vitacore.ru/pages/viewpage.action?pageId=466060800",
  },
  ambulatoryCase: {
    form: "Исход законченного амбулаторного случая обращения.",
    path: "Случай обращения или дневник врача → Закрыть случай → Исход обращения.",
    action: "Заполнить исход и обязательные сведения, сохранить закрытие случая и сформировать медицинский документ.",
    result: "СЭМД 233 «Эпикриз по законченному случаю амбулаторный».",
    control: "Проверить, что случай закрыт, документ подписан и зарегистрирован в РЭМД.",
    source: "https://wiki.vitacore.ru/pages/viewpage.action?pageId=498565210",
  },
  tvspLaboratory: {
    form: "Результат выполненного лабораторного исследования.",
    path: "Диагностика → Проведённые исследования → исследование пациента.",
    action: "Заполнить результаты, рекомендации, заключение и сведения о материале; выбрать «Мед. документация».",
    result: "СЭМД 186 «Протокол лабораторного исследования».",
    control: "Подписать документ и проверить регистрацию в РЭМД от правильного OID КДЛ.",
    source: "https://wiki.vitacore.ru/plugins/viewsource/viewpagesrc.action?pageId=491749393",
  },
  tvspDiagnostic: {
    form: "Результат выполненного инструментального диагностического исследования.",
    path: "Диагностика → Проведённые исследования → Медицинская документация.",
    action: "Заполнить протокол, описание и заключение исследования; сформировать и подписать документ.",
    result: "СЭМД «Протокол инструментального диагностического исследования».",
    control: "Проверить регистрацию в РЭМД и соответствие OID диагностического ТВСП.",
  },
  tvspAmbulatory: {
    form: "Законченный амбулаторный случай, талон амбулаторного пациента либо консультация врача.",
    path: "Случай обращения / дневник врача → закрытие случая или медицинская документация консультации.",
    action: "Корректно завершить случай или консультацию, заполнить исход и обязательные разделы документа.",
    result: "СЭМД 233, «Талон амбулаторного пациента» либо СЭМД 119 «Протокол консультации».",
    control: "Проверить подпись, регистрацию в РЭМД и OID амбулаторного ТВСП.",
  },
  oncologyCouncil: {
    form: "Протокол онкологического консилиума.",
    path: "Онкологическая маршрутная карта / решение консилиума → Медицинская документация.",
    action: "Оформить состав консилиума, решение и рекомендации; сформировать и подписать протокол.",
    result: "СЭМД 190 «Протокол консилиума врачей (онкологического)».",
    control: "Проверить регистрацию в РЭМД от МО и подразделения планового перечня.",
  },
  tmkRemd: {
    form: "Протокол завершённой телемедицинской консультации.",
    path: "Случай ТМК → протокол консультации → Медицинская документация.",
    action: "Заполнить результат и рекомендации ТМК, сформировать и подписать протокол.",
    result: "СЭМД 40 «Протокол телемедицинской консультации».",
    control: "Проверить успешную регистрацию протокола в РЭМД.",
  },
  elmk: {
    form: "Медицинский осмотр работника и итоговое медицинское заключение.",
    path: "Профессиональные медицинские осмотры → заключение по результатам осмотра → Медицинская документация.",
    action: "Заполнить вид и профиль работы, результаты осмотра, заключение и дату следующего осмотра.",
    result: "СЭМД 230 для предоставления в подсистему ЭЛМК.",
    control: "Проверить подписание и регистрацию СЭМД 230 в РЭМД.",
    source: "https://wiki.vitacore.ru/pages/viewpage.action?pageId=458588660",
  },
};
const methodologies: Methodology[] = [
  {
    id: "organizationRating",
    name: "Интегральный рейтинг медицинских организаций",
    formula:
      "70% × балл полноты сопровождения случаев + 20% × балл цифровых услуг + 10% × балл технической готовности",
    numerator:
      "Сентябрь, версия 2: средние нормированные баллы применимых показателей внутри трёх блоков. Готовность: ТВСП 50%, активность врачей 25%, группа 500+ 25%. Балл отдельного показателя: факт / план × 100; для обратных показателей: план / факт × 100; максимум 100 баллов.",
    denominator:
      "Официальное место требует полного обязательного набора. Пропуск даёт диапазон балла без места; вес пропуска не перераспределяется. Только неприменимый по профилю блок исключается с нормированием остальных весов.",
    source: "Расчёт дашборда на основании представленных исходников",
    cadence: "Ежемесячно; период каждого показателя указан отдельно",
    note: "МО сравниваются внутри типа. Сентябрьская версия 2: кадры и ЕПГУ — за месяц, СЭМД и ТВСП — накопительно на 30.09. Октябрь исключён. Лидер: от 95 баллов при полном наборе и выполнении каждого ключевого показателя помощи не ниже 80% плана. Амбулаторные случаи исключены до подтверждения пары исходников; свидетельства без сентября и КДЛ не участвуют. Подробности и архив — в разделе 04.",
  },
  {
    id: "incident38",
    name: "И38 — доступность записи к врачу",
    formula:
      "Покрытие общего норматива = свободные слоты на ближайшие 14 дней ÷ норматив слотов × 100%; квота ЕПГУ рассчитывается отдельно.",
    numerator:
      "Свободные слоты по 14 обязательным специальностям; для ЕПГУ отдельно используются свободные слоты квоты ЕПГУ.",
    denominator:
      "Норматив слотов по соответствующей специальности из выгрузки И_38.9.",
    source: "РМИАЦ: отдельные Excel-выгрузки по городам и районам; дата ФРМР указывается в каждом наборе.",
    cadence: "По мере поступления новой выгрузки; окно — ближайшие 14 дней.",
    note: "Городская и районная выгрузки хранятся раздельно. Их даты среза могут отличаться. Нулевой норматив означает неприменимость; отсутствие данных не заменяется нулём.",
  },
  {
    id: "egpu",
    name: "Доля заявлений о прикреплении на ЕПГУ с финальным статусом",
    formula: "(Заявления с финальным статусом / поступившие заявления) × 100%",
    numerator:
      "Заявления, по которым гражданину направлен финальный статус оказания услуги.",
    denominator:
      "Все поступившие на рассмотрение МО заявления через ЕПГУ, кроме отменённых заявителем.",
    source: "Интеграционная подсистема ЕГИСЗ / ЕПГУ",
    cadence: "Ежемесячно, нарастающим итогом; итог года — II полугодие. Оперативный срез БИРТ — еженедельно.",
    note: "Финальный статус включает успешное прикрепление и мотивированный отказ; отменённые заявителем заявления исключаются из знаменателя. Проверять исключение по первичной выгрузке до признания оперативного факта федеральным.",
  },
  {
    id: "egpu2days",
    name: "Доля заявлений о прикреплении, рассмотренных в течение 2 дней",
    formula:
      "(Заявления, рассмотренные за 2 дня / все рассмотренные МО заявления) × 100%",
    numerator:
      "Заявления, рассмотренные медицинской организацией в регламентный срок.",
    denominator:
      "Все заявления о прикреплении через ЕПГУ, рассмотренные МО за тот же отчётный период.",
    source: "Интеграционная подсистема ЕГИСЗ / ЕПГУ",
    cadence: "Ежемесячно, нарастающим итогом; итог года — II полугодие. Оперативный срез БИРТ — еженедельно.",
    note: "Регламентный срок — 2 рабочих дня с даты получения заявления МО (приказ Минздрава России от 14.04.2025 № 216н). Текущий оперативный срез использует число поданных заявлений в знаменателе; подтверждённое число рассмотренных заявлений за тот же период пока отсутствует. Факт БИРТ нельзя считать федеральным значением до сверки компонентов.",
  },
  {
    id: "birth",
    name: "МСР",
    formula:
      "(Электронные свидетельства, зарегистрированные в ФРМСР / акты о рождении) × 100%",
    numerator:
      "Медицинские свидетельства о рождении в форме ЭМД, зарегистрированные в ЕГИСЗ.",
    denominator: "Общее количество актов гражданского состояния о рождении.",
    source: "Выгрузка ГИС ЭЗ РТ; статус «Зарегистрирован» принимается как регистрация в ФРМСР ЕГИСЗ",
    cadence: "Еженедельно; накопительно с начала года",
    note: "Числитель и знаменатель берутся за один период. Учитывается регистрация документа в федеральном реестре, а не только его формирование в МИС.",
  },
  {
    id: "death",
    name: "МСС",
    formula:
      "(Электронные свидетельства, зарегистрированные в ФРМСС / акты о смерти) × 100%",
    numerator:
      "Медицинские свидетельства о смерти в форме ЭМД, зарегистрированные в ЕГИСЗ.",
    denominator: "Общее количество актов гражданского состояния о смерти.",
    source: "Выгрузка ГИС ЭЗ РТ; статус «Зарегистрирован» принимается как регистрация в ФРМСС ЕГИСЗ",
    cadence: "Еженедельно; накопительно с начала года",
    note: "Числитель и знаменатель берутся за один период. Если у МО не было случаев, по которым она должна оформить медицинское свидетельство о смерти, показатель помечается «Нет применимых случаев» и исключается из её рейтинга. Документ с ошибкой регистрации не входит в числитель до успешной повторной отправки.",
  },
  {
    id: "semd228",
    name: "Доля СЭМД (122/228) профилактического осмотра (диспансеризации)",
    formula:
      "2026: MAX(СЭМД 122; СЭМД 228) по каждой МО ÷ обращения ФОМС × 100%. С 01.01.2027: СЭМД 228 ÷ обращения ФОМС × 100%.",
    numerator:
      "За 2026 год — наибольшее из количества успешно зарегистрированных СЭМД 122 и СЭМД 228 отдельно для каждой МО и отчётного периода. С 01.01.2027 — только СЭМД 228.",
    denominator:
      "Количество обращений с профилактической целью / диспансеризацией по данным ФОМС за тот же период и по той же МО.",
    source:
      "Федеральный отчёт РЭМД по МО (СЭМД 122 и 228) + выгрузка ФОМС по обращениям с профилактической целью",
    cadence: "Еженедельно; накопительно с начала года",
    note: "На 31.08.2026: 1 514 789 / 2 012 724 = 75,26%. СЭМД 122 и 228 не суммируются: MAX выбирается по каждой МО, затем значения агрегируются по РТ. Включены взрослые и детские МО. Одна несопоставленная частная строка из Ижевска (знаменатель 1) исключена и сохранена в аудите.",
    legal:
      "Федеральная методика показателя: переходное правило до 31.12.2026 — MAX по СЭМД 122/228; с 01.01.2027 — только СЭМД 228.",
  },
  {
    id: "hospital",
    name: "Доля СЭМД «Эпикриз в стационаре выписной» и/или «Выписной эпикриз из родильного дома» относительно количества случаев",
    formula:
      "(Зарегистрированные выписные СЭМД / завершённые случаи стационарной помощи) × 100%",
    numerator:
      "СЭМД «Эпикриз в стационаре выписной» и/или «Выписной эпикриз из родильного дома».",
    denominator: "Случаи медицинской помощи, оказанной в условиях стационара.",
    source: "РЭМД ЕГИСЗ — числитель; ФОМС / отчёт по госпитализациям — знаменатель",
    cadence: "Еженедельно; накопительно с начала года",
    note: "Числитель сопоставляется со знаменателем строго по OID МО. После исправления источника числителя динамика к прежнему расчёту не показывается; августовский набор по МО исключён из рейтинга до пересчёта по полному РЭМД-источнику.",
  },
  {
    id: "ambulatoryCase",
    name: "Доля СЭМД «Эпикриз по законченному случаю амбулаторный» (СЭМД №92, №233) относительно количества случаев",
    formula:
      "(Зарегистрированные амбулаторные СЭМД / случаи ПМСП, поданные на оплату) × 100%",
    numerator:
      "СЭМД «Эпикриз по законченному случаю амбулаторный» (СЭМД №92, №233).",
    denominator:
      "Случаи оказания первичной медико-санитарной помощи, поданные на оплату; используются как доступный рабочий знаменатель при отсутствии отдельной выгрузки завершённых случаев.",
    source: "ГИС ЭЗ РТ / РЭМД ЕГИСЗ",
    cadence: "Еженедельно; накопительно с начала года",
    note: "Краткий ввод и незакрытый амбулаторный случай могут не сформировать требуемый СЭМД. Представленный отчёт использует случаи, поданные на оплату: это согласованный рабочий знаменатель до появления отдельной выгрузки завершённых случаев ПМСП.",
  },
  {
    id: "elmk",
    name: "Доля МО, обеспечивших передачу СЭМД «Медицинское заключение по результатам медицинского осмотра для предоставления в подсистему ЭЛМК» в РЭМД ЕГИСЗ",
    formula:
      "(МО с зарегистрированным СЭМД для ЭЛМК / МО утверждённого планового перечня) × 100%",
    numerator:
      "Медицинские организации из планового перечня, от которых зарегистрирован требуемый СЭМД.",
    denominator: "73 применимые медицинские организации; МКДЦ исключён после отзыва лицензии.",
    source: "Федеральная BI / ФРМО / РЭМД",
    cadence: "Еженедельно",
    note: "На 13.10.2026 передача подтверждена у 73 из 73 применимых МО — 100%. Изменение состава знаменателя не считается динамикой показателя.",
  },
  {
    id: "oncologyCouncil",
    name: "Доля МО II и III уровня с подразделениями онкологического профиля, формирующих СЭМД «Протокол консилиума врачей онкологического»",
    formula:
      "(МО с зарегистрированным протоколом / плановые МО II и III уровней) × 100%",
    numerator:
      "МО, от которых зарегистрирован СЭМД «Протокол консилиума врачей онкологического».",
    denominator:
      "МО II и III уровней с подразделениями онкологического профиля по ФРМО.",
    source: "Федеральная BI / ФРМО / РЭМД",
    cadence: "Ежемесячно",
  },
  {
    id: "fapSemdCount",
    name: "ФАП и ФП, обеспечивающие доступ граждан к ЭМД",
    formula:
      "(ФАП и ФП с передачей СЭМД / плановый перечень подключённых ФАП и ФП) × 100%",
    numerator: "ФАП и ФП, от которых зарегистрирован требуемый СЭМД.",
    denominator:
      "ФАП и ФП, подключённые к Интернету и включённые в плановый перечень.",
    source: "ГИС ЭЗ РТ / ФРМО / РЭМД",
    cadence: "Еженедельно",
    note: "В рабочей таблице дополнительно показывается абсолютное количество зарегистрированных СЭМД.",
  },
  {
    id: "tvspDiagnostic",
    name: "Доля ТВСП, передающих СЭМД «Протокол диагностических исследований»",
    formula:
      "(ТВСП с зарегистрированным протоколом / плановые диагностические ТВСП) × 100%",
    numerator:
      "ТВСП, от которых зарегистрирован СЭМД «Протокол диагностических исследований».",
    denominator: "ТВСП, обязанные передавать этот вид СЭМД по сведениям ФРМО.",
    source: "Федеральная BI / ФРМО / РЭМД",
    cadence: "Еженедельно",
  },
  {
    id: "tvspAmbulatory",
    name: "Доля амбулаторных ТВСП, передающих СЭМД «Эпикриз по законченному случаю амбулаторный» («Талон амбулаторного пациента») и/или «Протокол консультации»",
    formula:
      "(Передающие амбулаторные ТВСП / плановое количество амбулаторных ТВСП) × 100%",
    numerator:
      "На федеральном уровне — объекты/здания с передачей; в управленческой детализации — только плановые OID СП, присутствующие также в перечне передающих.",
    denominator: "Плановые амбулаторные ТВСП по ФРМО; ФАП и ФП не учитываются.",
    source: "РЭМД ЕГИСЗ / ФРМО ЕГИСЗ",
    cadence: "Ежемесячно, нарастающим итогом",
    note: "Федеральный итог на 28.08.2026: 460 из 461 — 99,78%. Управленческий числитель по МО считается пересечением плановых и передающих OID и не может превышать знаменатель.",
  },
  {
    id: "tvspLaboratory",
    name: "Доля КДЛ, передающих СЭМД «Протокол лабораторного исследования»",
    formula:
      "(КДЛ с зарегистрированным протоколом / плановый перечень КДЛ) × 100%",
    numerator:
      "КДЛ, от которых зарегистрирован СЭМД «Протокол лабораторного исследования».",
    denominator: "КДЛ и лаборатории, обязанные передавать документ по ФРМО.",
    source: "Федеральная BI / ФРМО / РЭМД",
    cadence: "Еженедельно",
    note: "Контрольный расчёт нового среза: 123 ÷ 127 × 100 = 96,85%. Ранее зафиксированные 97,50% не воспроизводились из числителя и знаменателя источника и не переносятся в новый срез.",
  },
  {
    id: "smpFederal",
    name: "Доля станций и подстанций СМП, передающих СЭМД «Карта вызова скорой медицинской помощи»",
    formula:
      "(Подразделения СМП с зарегистрированной картой / плановые подразделения СМП) × 100%",
    numerator:
      "Станции и подстанции, от которых зарегистрирован СЭМД «Карта вызова скорой медицинской помощи».",
    denominator: "Отделения, станции и подстанции СМП по ФРМО.",
    source: "Федеральная BI / ФРМО / РЭМД",
    cadence: "Еженедельно",
  },
  {
    id: "tvspStationary",
    name: "Доля ТВСП, передающих СЭМД «Эпикриз в стационаре выписной» и/или «Выписной эпикриз из родильного дома»",
    formula:
      "(Стационарные ТВСП с зарегистрированным эпикризом / плановые стационарные ТВСП) × 100%",
    numerator:
      "ТВСП с зарегистрированным выписным эпикризом стационара или родильного дома.",
    denominator: "Стационарные ТВСП, обязанные передавать документ по ФРМО.",
    source: "Федеральная BI / ФРМО / РЭМД",
    cadence: "Еженедельно",
  },
  {
    id: "tmkRemd",
    name: "Доля МО, обеспечивших передачу СЭМД «Протокол телемедицинской консультации» в РЭМД ЕГИСЗ",
    formula: "(МО с зарегистрированным протоколом ТМК / плановые МО) × 100%",
    numerator:
      "МО, от которых зарегистрирован СЭМД «Протокол телемедицинской консультации».",
    denominator:
      "Медицинские организации, обязанные передавать данный вид СЭМД.",
    source: "Федеральная BI / ФРМО / РЭМД",
    cadence: "Еженедельно",
    note: "План — 100%. Федеральный контроль за январь–октябрь 2026: 39 из 40 МО обеспечили передачу — 97,50% (в письме — 97% с округлением). Не достигает ГАУЗ «Госпиталь для ветеранов войн» г. Набережные Челны, OID 1.2.643.5.1.13.13.12.2.16.1085.",
  },
  {
    id: "tmkMaxCount",
    name: "Количество ТМК посредством МАХ",
    formula:
      "Количество завершённых телемедицинских консультаций за отчётный период",
    numerator: "Фактически завершённые ТМК, проведённые с использованием МАХ.",
    denominator: "Не применяется — абсолютный показатель.",
    source: "ГИС ЭЗ РТ / МАХ",
    cadence: "Еженедельно и за полный месяц",
    note: "С 01.12.2026 оперативный контроль только за декабрь по выгрузкам с СЭМД 40. Месячный план 16 000; годовой план сохранён отдельно. Сравнение только с предыдущим декабрьским срезом.",
  },
  {
    id: "elnMaxCount",
    name: "Количество ЛВН, закрытых после ТМК посредством МАХ",
    formula:
      "Количество листков нетрудоспособности, закрытых по результатам ТМК",
    numerator: "Закрытые ЛВН, связанные с завершённой ТМК посредством МАХ.",
    denominator: "Не применяется — абсолютный показатель.",
    source: "ГИС ЭЗ РТ / МАХ",
    cadence: "Еженедельно и за полный месяц",
    note: "С 01.12.2026 оперативный контроль только за декабрь по выгрузкам с СЭМД 40. Месячный план 9 000; годовой план сохранён отдельно. Сравнение только с предыдущим декабрьским срезом.",
  },
  {
    id: "visitMax",
    name: "Количество записей к врачу на телеконсультацию посредством МАХ",
    formula: "Количество записей к врачу на телеконсультацию посредством МАХ",
    numerator:
      "Записи к врачу посредством МАХ.",
    denominator: "Не применяется — абсолютный показатель.",
    source: "Дашборд ЦЦТ РТ / МАХ",
    cadence: "Еженедельно и за полный месяц",
    note: "Оперативный факт на 07.09.2026 — 253 169 при плане 654 000 на 2026 год.",
  },
  {
    id: "smp",
    name: "Доля СЭМД «Карта вызова скорой медицинской помощи» относительно количества случаев скорой помощи",
    formula:
      "(Зарегистрированные СЭМД «Карта вызова скорой медицинской помощи» / завершённые случаи СМП) × 100%",
    numerator:
      "Карты вызова со статусом «Принято» в АСУ СМП; этот статус принимается как успешная регистрация в РЭМД ЕГИСЗ.",
    denominator: "Количество карт вызова — завершённых случаев оказания скорой медицинской помощи по данным АСУ СМП.",
    source: "АСУ СМП: «Принято» / «Количество карт»",
    cadence: "Еженедельно; накопительно с начала года",
  },
  {
    id: "errors",
    name: "Количество ошибок регистрации СЭМД за последнюю полную неделю",
    formula: "Сумма количества отказов регистрации СЭМД за последний полный недельный срез",
    numerator:
      "Запросы на регистрацию СЭМД, при обработке которых зафиксирована ошибка.",
    denominator: "Не применяется: в выгрузке нет числа всех обработанных запросов.",
    source: "Федеральная BI / РЭМД ЕГИСЗ",
    cadence: "Еженедельно; последний полный недельный срез",
    note: "Показано оперативное абсолютное количество отказов за последнюю полную неделю. Доля и оценка качества без знаменателя всех обработанных запросов не рассчитываются.",
  },
  {
    id: "shortInput",
    name: "Случаи краткого ввода",
    formula:
      "Амбулаторный блок + профилактика + круглосуточный стационар + дневной стационар",
    numerator:
      "Все накопленные случаи краткого ввода по МО и видам медицинской помощи.",
    denominator: "Не применяется — абсолютный показатель.",
    source: "ГИС ЭЗ РТ",
    cadence: "Еженедельно, накопительно с начала года",
    note: "Чем ближе результат к нулю, тем лучше. Рост накопительного значения является ухудшением; для оперативного управления отдельно показывается прирост между срезами. На 20.08.2026: 649 689 амбулаторных и профилактических случаев, 9 479 стационарных, всего 659 168.",
  },
  {
    id: "shortInputAmb",
    name: "Краткий ввод — амбулаторный блок и профилактика",
    formula:
      "Амбулаторные случаи краткого ввода + профилактические обращения краткого ввода",
    numerator: "Случаи в амбулаторном блоке и профилактике по каждой МО.",
    denominator: "Не применяется — абсолютный показатель.",
    source: "ГИС ЭЗ РТ",
    cadence: "Еженедельно, накопительно с начала года",
    note: "Направление улучшения: снижение до нуля.",
  },
  {
    id: "shortInputHosp",
    name: "Краткий ввод — стационарный блок",
    formula: "Круглосуточный стационар + дневной стационар",
    numerator: "Стационарные случаи краткого ввода по каждой МО.",
    denominator: "Не применяется — абсолютный показатель.",
    source: "ГИС ЭЗ РТ",
    cadence: "Еженедельно, накопительно с начала года",
    note: "Направление улучшения: снижение до нуля.",
  },
  {
    id: "hospitalCount",
    name: "Количество госпитализаций",
    formula: "Количество случаев госпитализации за отчётный период",
    numerator: "Завершённые случаи оказания помощи в условиях стационара.",
    denominator: "Не применяется — абсолютный показатель.",
    source: "ГИС ЭЗ РТ",
    cadence: "Еженедельно и накопительно с начала года",
  },
];
Object.entries(physicianMetrics.datasets).forEach(([id, dataset]) => {
  const threshold = id.startsWith("doctor500_");
  methodologies.push({
    id,
    name: dataset.name,
    formula: threshold
      ? "(Врачи специальности, зарегистрировавшие свыше 500 СЭМД / врачи специальности по ФРМР) × 100%"
      : "(Врачи, зарегистрировавшие хотя бы один СЭМД / врачи по ФРМР) × 100%",
    numerator: threshold
      ? "Уникальные пары OID МО + OID медицинского работника соответствующей специальности, по которым за месяц зарегистрировано свыше 500 СЭМД."
      : id === "doctorsAll"
        ? "Уникальные пары OID МО + OID медицинского работника с хотя бы одним зарегистрированным СЭМД с 1 января по конец отчётного периода."
        : "Уникальные пары OID МО + OID медицинского работника, по которым за месяц зарегистрирован хотя бы один СЭМД.",
    denominator: threshold
      ? "Работающие врачи соответствующей специальности по данным ФРМР."
      : id === "doctorsLevel3"
        ? "Работающие врачи медицинских организаций III уровня по данным ФРМР."
        : "Работающие врачи по данным ФРМР.",
    source: "Федеральная BI: РЭМД ЕГИСЗ / ФРМР ЕГИСЗ",
    cadence: id === "doctorsAll" ? "Ежемесячно, нарастающим итогом с 1 января" : "Ежемесячно; отдельный полный календарный месяц",
    note: threshold
      ? "При знаменателе 1–2 врача результат показывается справочно и не учитывается в приоритете заслушивания. Категории до 100, 101–500 и свыше 500 сверяются с общим числом подписавших врачей."
      : id === "doctorsAll"
        ? "Доступная выгрузка показывает только отдельный месяц. Она приведена справочно и не является значением накопительного показателя по методике."
        : "Результат показан за отдельный месяц.",
  });
});

function statusFor(fact: number | null, plan: number | null, reverse = false): Status {
  if (plan === null || fact === null || !Number.isFinite(fact)) return "na";
  if (reverse ? fact <= plan : fact >= plan) return "good";
  const ratio = reverse ? plan / fact : fact / plan;
  if (ratio >= 0.9) return "warn";
  return "bad";
}

function format(v: number | null, digits = 2) {
  if (v === null) return "—";
  return new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: digits,
  }).format(v);
}

function federalMetric(text: string) {
  const percentages = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*%/giu)];
  if (percentages.length) {
    const value = Number(percentages.at(-1)![1].replace(",", "."));
    const detail = text
      .replace(/(?:не\s+(?:менее|более)\s+)?\d+(?:[.,]\d+)?\s*%/giu, "")
      .replace(/^[\s·,;:\-]+|[\s·,;:\-]+$/gu, "")
      .trim();
    return {
      value,
      unit: "%" as const,
      display: `${format(value, 2)}%`,
      detail,
    };
  }
  const absolute = text.match(/(\d[\d\s]*(?:[.,]\d+)?)\s*(млн|тыс\.)?/iu);
  if (!absolute)
    return { value: null, unit: "text" as const, display: text, detail: "" };
  const raw = Number(absolute[1].replace(/\s/gu, "").replace(",", "."));
  const scale = absolute[2]?.toLowerCase().startsWith("млн")
    ? 1_000_000
    : absolute[2]?.toLowerCase().startsWith("тыс")
      ? 1_000
      : 1;
  return {
    value: raw * scale,
    unit: "count" as const,
    display: format(raw * scale, 0),
    detail: text,
  };
}

function federalCategory(
  row: FederalControlRow,
): Exclude<ExtendedCategory, "all"> {
  const text = row.name.toLowerCase();
  if (
    /искусственн.*интеллект|медицинских изделий с ии|ммг|ргк|флг|кт огк/u.test(
      text,
    )
  )
    return "ai";
  if (/лекарствен|лекарств|рецепт|фрлоз|фрлло|закупк|остатк/u.test(text))
    return "medicines";
  if (/врач|медицинск.*работник|электронн.*подпис|эп\b|подписавш/u.test(text))
    return "doctors";
  if (
    /твсп|кдл|станци[йи] смп|при[её]много отделения|передач[аи].*(?:сэмд|документ)|протокол.*(?:исследован|консилиум|ткм)|карта вызова/u.test(
      text,
    )
  )
    return "transfer";
  if (
    /епгу|личн.*кабинет|запис[ьи] на при[её]м|анкет граждан|справок онлайн|граждан, сведения|цифров.*услуг/u.test(
      text,
    )
  )
    return "services";
  if (
    (row.regionalId &&
      [
        "semd228",
        "hospital",
        "ambulatoryCase",
        "smp",
        "birth",
        "death",
        "elmk",
      ].includes(row.regionalId)) ||
    /сэмд|рэмд|регистр|фрмс|медицинск.*заключен|извещение|свидетельств/u.test(
      text,
    )
  )
    return "documents";
  return "integration";
}

function regionalControlStatus(
  row: FederalControlRow,
  alternate?: FederalControlRow,
): Exclude<ExtendedStatus, "all"> {
  if (federalInContract(row)) {
    const zone = assessFederalSummaryPlan(row).zone;
    return zone === "achieved" ? "achieved" : zone === "reference" ? "reference" : "notAchieved";
  }
  const effectiveRow = !row.regionalFact && alternate?.regionalFact
    ? { ...row, regionalFact: alternate.regionalFact, regionalPeriod: alternate.regionalPeriod }
    : row;
  const assessment = assessFederalSummaryPlan(effectiveRow);
  if (assessment.zone === "achieved") return "achieved";
  if (["critical", "lag", "near"].includes(assessment.zone)) return "notAchieved";
  if (assessment.zone === "reference") return "reference";
  return "contract";
}

function strictIndicatorKey(row: FederalControlRow) {
  return row.regionalId
    ? `regional:${row.regionalId}`
    : `name:${row.name
        .toLowerCase()
        .replace(/[^a-zа-я0-9]+/giu, " ")
        .trim()}`;
}

function federalLowerIsBetter(row: FederalControlRow) {
  return (
    /(?:менее|не\s+более|≤)/iu.test(row.plan.replace(/не\s+менее/giu, "")) ||
    /доля\s+(?:технических\s+)?ошиб/iu.test(row.name)
  );
}

function quantityDenominator(label?: string) {
  if (!label) return null;
  const match = label.match(/из\s+([\d\s]+)/iu);
  return match ? Number(match[1].replace(/\s/gu, "")) : null;
}


// Reference evidence is not a reference-only indicator.
function federalReferenceOnly(row: FederalControlRow) {
  return row.id === "1.18.1" && row.type === "Коллегия";
}
function federalInContract(row: FederalControlRow) {
  return row.status === "В контракте";
}
function federalPreliminaryFrloz(row: FederalControlRow) {
  return row.id === "6" && /ФРЛОЗ/iu.test(row.name) &&
    row.regionalManualStatus === "reference" && /предварительно/iu.test(row.regionalFact ?? "");
}
function federalDisplayStatus(zone: FederalPlanZone) {
  return zone === "achieved" ? "Достигнут"
    : zone === "other" ? "В контракте"
      : zone === "reference" ? "Справочно" : "Отклонение";
}
type FederalPlanZone = "critical" | "lag" | "near" | "achieved" | "other" | "reference";
type FederalPlanAssessment = {
  zone: FederalPlanZone;
  score: number | null;
  fact: string;
  plan: string;
  period: string;
  deviation: string;
  volume: string | null;
  shortage: number | null;
  warning: string | null;
};

function assessFederalPlan(row: FederalControlRow, regionalOverride?: Indicator, periodOverride?: string): FederalPlanAssessment {
  const regional = regionalOverride ?? (row.regionalId
    ? calculatedIndicatorById[row.regionalId]
    : undefined);
  const file = !regional && row.regionalFact
    ? federalMetric(row.regionalFact)
    : null;
  const plan = federalMetric(row.plan);
  const fileValue = file?.value ?? null;
  const sourceValue = regional
    ? regional.unit === "%"
      ? regional.fact
      : (regional.quantity ?? regional.fact)
    : fileValue;
  const value = typeof sourceValue === "number" && Number.isFinite(sourceValue)
    ? sourceValue
    : null;
  const unit = regional ? (regional.unit === "%" ? "%" : "count") : (file?.unit ?? "text");
  const lower = federalLowerIsBetter(row);
  const period = periodOverride ?? (regional?.date
    ? "на " + regional.date
    : (row.regionalPeriod ?? "период не указан"));
  const planLabel = plan.value !== null
    ? (lower ? "≤ " : "") + plan.display
    : row.plan;
  const volumePair = row.regionalFact?.match(/([\d\s]+)\s+из\s+([\d\s]+)/u);
  const fallbackNumerator = volumePair
    ? Number(volumePair[1].replace(/\s/gu, ""))
    : null;
  const fallbackDenominator = volumePair
    ? Number(volumePair[2].replace(/\s/gu, ""))
    : null;
  const numerator = typeof regional?.calculation?.numerator === "number"
    ? regional.calculation.numerator
    : typeof regional?.quantity === "number" ? regional.quantity : fallbackNumerator;
  const denominator = typeof regional?.calculation?.denominator === "number"
    ? regional.calculation.denominator
    : quantityDenominator(regional?.quantityLabel) ?? fallbackDenominator;
  const volume = numerator !== null && denominator !== null
    ? format(numerator, 0) + " из " + format(denominator, 0)
    : typeof regional?.quantity === "number" && regional.quantityLabel
      ? format(regional.quantity, 0) + " " + regional.quantityLabel
      : volumePair ? row.regionalFact ?? null : null;
  const isBoolean = row.plan.trim() === "Да";
  const preliminary = federalPreliminaryFrloz(row);
  const manual = row.regionalManualStatus;
  const booleanFact = manual === "achieved" ? true
    : manual === "notAchieved" ? false
      : /^Да$/iu.test(row.regionalFact?.trim() ?? "") ? true
        : /^Нет$/iu.test(row.regionalFact?.trim() ?? "") ? false : null;
  const warning = row.sourceNote ?? null;
  if (row.id === "5" && /РСОСЗ/iu.test(row.name) && manual === "reference") {
    return { zone: "reference", score: null, fact: row.regionalFact ?? "—",
      plan: planLabel, period, deviation: "Нет данных об уникальных гражданах с начала года",
      volume: null, shortage: null, warning };
  }
  const otherwise = (fact: string): FederalPlanAssessment => ({
    zone: federalReferenceOnly(row) ? "reference" : "other", score: null, fact, plan: planLabel, period,
    deviation: federalReferenceOnly(row) ? "Справочный показатель"
      : row.id === "15" && row.type === "Дополнительный" ? "Нет данных о регистрации в тестовом РЭМД за II полугодие"
      : row.id === "38" && row.type === "Дополнительный" ? "Нет данных о СЭМД с требуемой целью назначения"
      : "Сопоставимый региональный расчёт по методике показателя не представлен",
    volume: null, shortage: null, warning,
  });
  if (row.id === "7" && /РЭМД/iu.test(row.name) && manual === "reference") {
    return { ...otherwise("Нет данных"), zone: "reference", deviation: "Нет подтверждённого тестового среза" };
  }
  if (federalReferenceOnly(row) || (manual === "reference" && !preliminary)) {
    return otherwise(federalReferenceOnly(row) ? row.regionalFact || "—" : "—");
  }
  if (isBoolean) {
    if (booleanFact === null) return otherwise("—");
    return {
      zone: booleanFact ? "achieved" : "critical",
      score: null, fact: booleanFact ? "Да" : "Нет",
      plan: "Да", period,
      deviation: booleanFact ? (row.regionalRegistrationOperational ? "Оперативно выполнен критерий регистрации; период и отчёт о внедрении требуют отдельной проверки" : "Условие выполнено") : "Условие не выполнено",
      volume: null, shortage: null, warning,
    };
  }
  if (manual === "achieved" && (row.sourceNote?.startsWith("Статус «Достигнут» указан пользователем по данным Федерации") || (row.id === "8" && row.sourceNote?.startsWith("Статус «Достигнут» указан пользователем 31.12.2026"))) && value === null) {
    return { ...otherwise("Не представлен"), zone: "achieved", score: null,
      deviation: row.id === "8" ? "Достигнут по подтверждению МЗ РТ; числовой факт не представлен" : "Достигнут по сообщённому федеральному статусу; числовой факт не представлен" };
  }
  if (value === null || plan.value === null || unit !== plan.unit || plan.value <= 0) {
    return otherwise(file?.display ?? "—");
  }
  const rawScore = lower
    ? (value <= 0 ? 100 : (plan.value / value) * 100)
    : (value / plan.value) * 100;
  const score = Number.isFinite(rawScore) ? Math.max(0, rawScore) : null;
  if (score === null) return otherwise("—");
  // Registration of all 35 types alone cannot prove automated EMK formation.
  if (preliminary && score >= 100) return otherwise(row.regionalFact || "—");
  const zone: FederalPlanZone = manual === "achieved" ? "achieved" : manual === "notAchieved" && score >= 100 ? "critical" : score >= 100 ? "achieved"
    : score >= 95 ? "near"
      : score >= 80 ? "lag" : "critical";
  const difference = lower ? plan.value - value : value - plan.value;
  const suffix = unit === "%" ? " п.п." : " ед.";
  const deviation = lower
    ? difference >= 0
      ? "Ниже предела на " + format(difference, 2) + suffix
      : "Выше допустимого на " + format(-difference, 2) + suffix
    : difference >= 0
      ? "Выше плана на " + format(difference, 2) + suffix
      : "Не хватает " + format(-difference, 2) + suffix;
  const shortage = !lower && unit === "%" && numerator !== null && denominator !== null && denominator > 0
    ? Math.max(0, Math.ceil(denominator * plan.value / 100) - numerator)
    : null;
  return {
    zone, score,
    fact: preliminary ? row.regionalFact! : unit === "%" ? format(value, 2) + "%" : format(value, 0),
    plan: planLabel, period, deviation: manual === "achieved" && score < 100 ? "Выполнено по управленческому решению · " + deviation : preliminary ? "Предварительно: " + deviation : deviation, volume, shortage,
    warning: unit === "%" && value > 100
      ? "Доля превышает 100%: необходимо проверить числитель и знаменатель. " + (warning ?? "")
      : warning,
  };
}

// Operational physician cards use the same accepted snapshot as their drill-down.
function federalSummaryPhysician(row: FederalControlRow) {
  const id = row.regionalId;
  if (!id || (id !== "doctorsLevel3" && !id.startsWith("doctor500_"))) return undefined;
  const closed = calculatedIndicatorById[id];
  const current = physicianWeeklySnapshot.summary[id];
  const period = physicianWeeklySnapshot.periods?.[id];
  if (!closed || !current || !period?.date || !period.period ||
      !Number.isFinite(current.numerator) || !Number.isFinite(current.denominator) ||
      current.denominator <= 0 || current.numerator < 0 || current.numerator > current.denominator) return undefined;
  const indicator: Indicator = {
    ...closed, fact: current.numerator / current.denominator * 100,
    quantity: current.numerator, date: period.date, trend: null, lag: null,
    quantityLabel: "из " + format(current.denominator, 0) + " врачей",
    calculation: { method: "source_summary", source: period.source, numerator: current.numerator, denominator: current.denominator },
  };
  return { indicator, period: period.period, source: period.source };
}
function assessFederalSummaryPlan(row: FederalControlRow): FederalPlanAssessment {
  const current = federalSummaryPhysician(row);
  const raw = assessFederalPlan(row, current?.indicator, current ? current.period + " · оперативно" : undefined);
  const assessment = current ? { ...raw, warning: "Неполный календарный месяц. Источник: " + current.source + ". Закрытый срез: " + assessFederalPlan(row).period + " · " + assessFederalPlan(row).fact + ". " + (raw.warning ?? "") } : raw;
  // Successful GIR VU deliveries are a reference count, not unique citizens.
  if (row.id === "5" && /РСОСЗ/iu.test(row.name) && row.regionalManualStatus === "reference") {
    return {
      ...assessment,
      zone: "reference",
      score: null,
      fact: row.regionalFact ?? "—",
      deviation: "Нет данных об уникальных гражданах с начала года",
      volume: null,
      shortage: null,
    };
  }
  if (assessment.zone === "other" || (federalInContract(row) && assessment.zone === "reference")) {
    return {
      ...assessment,
      zone: "critical",
      score: 0,
      fact: "0",
      deviation: "Нет подтверждения · для оценки принято 0",
      volume: null,
      shortage: null,
      warning: "Нулевое значение принято по управленческому решению при отсутствии подтверждения. " + (assessment.warning ?? ""),
    };
  }
  return assessment;
}
function countFederalPlanBands(items: { assessment: FederalPlanAssessment }[]) {
  return items.reduce((acc, item) => {
    acc[item.assessment.zone] += 1;
    return acc;
  }, { critical: 0, lag: 0, near: 0, achieved: 0, other: 0, reference: 0 });
}
function snapshotDate(period: string) {
  return (
    period.match(/(\d{2}\.\d{2}\.\d{4})$/)?.[1] ??
    period.replace(/^на\s+/iu, "")
  );
}

function snapshotDistanceDays(previous: string, current: string) {
  const parse = (value: string) => {
    const match = value.match(/^(\d{2})\.(\d{2})\.(\d{4})$/u);
    if (!match) return null;
    return Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
  };
  const previousTs = parse(previous);
  const currentTs = parse(current);
  if (previousTs === null || currentTs === null || currentTs < previousTs)
    return null;
  return Math.round((currentTs - previousTs) / 86_400_000);
}

function addDaysToRussianDate(value: string, days: number) {
  const match = value.match(/^(\d{2})\.(\d{2})\.(\d{4})$/u);
  if (!match || !Number.isFinite(days) || days < 0) return null;
  const date = new Date(Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1])));
  date.setUTCDate(date.getUTCDate() + Math.ceil(days));
  return [
    String(date.getUTCDate()).padStart(2, "0"),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    date.getUTCFullYear(),
  ].join(".");
}

function moSearchText(metric: string, row: MoRow) {
  const registry = registryOrganizationForMetric(metric, row);
  return [
    row.name,
    reportMoName(metric, row.name),
    registry?.shortName,
    ...(registry?.aliases ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("ru");
}

function sourceDetailKey(name: string) {
  return name
    .replace(
      /^(?:Филиал\s+)?(?:ГАУЗ|ГБУЗ|ГБУ|ФГБУ|ФГАОУВО|ФГАОУ ВО|АО|ООО)(?:\s+РТ)?\s*/iu,
      "",
    )
    .replace(/["«»]/gu, "")
    .replace(/\s*\([^)]*\)\s*$/u, "")
    .replace(/\s+/gu, " ")
    .trim()
    .toLowerCase();
}

function getMoDetail(metric: string, rowOrName: MoRow | string) {
  const row = typeof rowOrName === "string" ? null : rowOrName;
  const name = typeof rowOrName === "string" ? rowOrName : rowOrName.name;
  if (
    row &&
    typeof row.count === "number" &&
    typeof row.volume === "number"
  )
    return { registered: row.count, volume: row.volume };
  const metricDetails = moDetails[metric];
  if (!metricDetails) return undefined;
  if (row?.oid && moDetailOids[metric]?.[row.oid])
    return moDetailOids[metric][row.oid];
  const direct =
    metricDetails[moKey(name)] ?? metricDetails[sourceDetailKey(name)];
  if (direct) return direct;
  // Источники используют полные и сокращённые названия одной МО. Сопоставляем
  // только при единственном совпадении нормализованного ключа; номерные МО
  // разных типов (ГКБ, ДГКБ, ГП, ДГП) остаются разными.
  const target = moKey(name);
  const candidates = Object.entries(metricDetails).filter(
    ([key]) => moKey(key) === target,
  );
  if (candidates.length === 1) return candidates[0][1];
  // Числитель уже хранится в строке показателя. Для ненулевого факта можно
  // восстановить знаменатель без потери точности и не показывать ложный прочерк.
  if (row && typeof row.count === "number" && row.fact > 0) {
    return {
      registered: row.count,
      volume: Math.round((row.count * 100) / row.fact),
    };
  }
  return undefined;
}

function isTechnicalRow(name: string) {
  return /^\s*(?:итого|всего по|неизвестная МО)/iu.test(name);
}

function excludedFromAttention(name: string) {
  return /(?:^|\s)(?:ООО|АО|ИП|АНО)(?:\s|$)|ассоциация|частн(?:ая|ый|ое)|(?:^|\s)КСМ(?:\s|$)/iu.test(
    name,
  );
}

function isPrivateOrganization(name: string) {
  return /(?:^|\s)(?:ООО|АО|ПАО|ИП|АНО|МАНО|ЧУЗ|НОЧУ|НМЧУ)(?:\s|$)|общество\s+с\s+ограниченной\s+ответственностью|ассоциация|негосударственн|частн(?:ая|ый|ое)/iu.test(
    name,
  );
}

function isExcludedFromIndicators(name: string, metric?: string) {
  const normalized = name.replace(/[«»"']/g, " ").replace(/[–—-]/g, " ").replace(/\s+/g, " ").trim();
  // The KGMА branch is excluded from the inpatient discharge indicator list.
  if (metric === "hospital" && /(?:^|\s)КГМА(?:\s|$)/iu.test(normalized) && /РМАНПО/iu.test(normalized)) return true;
  // RCOZ has verified ambulatory cases; keep other metric exclusions unchanged.
  if (metric === "ambulatoryCase" && /(?:^|\s)РЦОЗ\s+и\s+МП(?:\s|$)/iu.test(normalized)) return false;
  // Medical academies and universities are standalone providers like KGMU/KFU.
  return /(?:^|\s)[АР]ЦОЗ\s+и\s+МП(?:\s|$)/iu.test(normalized);
}
function isMaxProfileInapplicable(name: string) {
  const normalized = name.toLocaleLowerCase("ru");
  return /ркпд|противотуберкул|(?:^|\s)птд(?:\s|$)/iu.test(normalized);
}

function isUnavailableSourceRow(row: MoRow) {
  const warning = row.sourceWarning?.toLocaleLowerCase("ru") ?? "";
  return (
    row.fact === null || row.fact === undefined || row.sourceStatus === "no_source_row" ||
    warning.startsWith("нет строки в исходном перечне") ||
    warning.startsWith("нет строки в выгрузке") ||
    warning.startsWith("нет данных для корректного расчёта")
  );
}

function isPhysicianMetric(id: string) {
  return id === "doctorsAll" || id === "doctorsLevel3" || id.startsWith("doctor500_");
}

function isDentalOrganization(registry: RegistryOrganization) {
  const text = `${registry.type ?? ""} ${registry.name ?? ""} ${registry.shortName ?? ""}`;
  // The checked-in registry contains legacy mojibake in its Russian labels;
  // keep the semantic match compatible with both repaired and legacy text.
  return /стоматолог|РЎС‚РѕРјР°С‚РѕР»РѕРі/iu.test(text) || text.includes("����������������� �����������");
}

function isSmallPhysicianDenominator(id: string, row: MoRow, registry?: RegistryOrganization) {
  if (id === "doctor500_dentist" && registry && isDentalOrganization(registry)) return false;
  return (
    indicatorRegistry.hasRowExclusion(id, "small_denominator_lt3_reference_only") &&
    (row.volume ?? 0) < 3
  );
}

type RatingBlock = "care" | "services" | "readiness";
type RankDetail = {
  id: string;
  name: string;
  fact: number;
  plan: number;
  score: number;
  previous: number | null;
  passed: boolean;
  block: RatingBlock;
  numerator: number | null;
  denominator: number | null;
};
type RankRow = {
  key: string;
  name: string;
  type: string;
  score: number | null;
  previousScore: number | null;
  change: number | null;
  passed: number;
  total: number;
  dataCount: number;
  missing: string[];
  coverage: number;
  blocks: Record<RatingBlock, number | null>;
  details: RankDetail[];
};
type RatingSortKey =
  | "place"
  | "name"
  | "score"
  | "care"
  | "services"
  | "readiness"
  | "passed"
  | "change"
  | "coverage"
  | "status";
type HearingMetric = {
  planLabel?: string;
  id: string;
  name: string;
  fact: number | null;
  previous: number | null;
  plan: number | null;
  unit: string;
  date: string;
  period: string;
  count: number | null;
  volume: number | null;
  applicable: boolean;
  affectsPriority: boolean;
  passed: boolean | null;
  persistent: boolean;
  adverseChange: boolean;
  score: number | null;
  detail?: string;
  targetCount?: number | null;
  deficitCount?: number | null;
  regionalDenominator?: number | null;
  regionalContribution?: number | null;
  deficitShare?: number | null;
  weightedImpact?: number | null;
  status: "good" | "bad" | "reference" | "missing";
};
type HearingRow = {
  key: string;
  name: string;
  type: string;
  priority: number;
  severity: number;
  persistence: number;
  breadth: number;
  scale: number;
  decline: number;
  failedCount: number;
  persistentCount: number;
  missingCount: number;
  dataCount: number;
  total: number;
  coverage: number;
  quantityGap: number;
  regionalContribution: number;
  operationalImpact: number;
  impactRank: number;
  failedBlocks: number;
  monthlyFailedCount: number;
  monthlyTotal: number;
  monthlyScore: number;
  monthlyMainProblem: HearingMetric | null;
  snapshotPotential: number | null;
  currentPotential: number;
  potentialChange: number | null;
  affecting: HearingMetric[];
  mainProblem: HearingMetric | null;
  level: "mandatory" | "control";
  heard: boolean;
  metrics: HearingMetric[];
};
type HearingSnapshotMetric = {
  name: string;
  fact: number | null;
  previous: number | null;
  plan: number | null;
  unit: string;
  date: string;
  period: string;
  count: number | null;
  volume: number | null;
};
type HearingSnapshotData = {
  fixedAt: string;
  sourceCommit: string;
  note: string;
  organizations: Record<
    string,
    { name: string; fixedAt?: string; sourceCommit?: string; metrics: Record<string, HearingSnapshotMetric> }
  >;
};
const hearingSnapshots = hearingSnapshotsRaw as HearingSnapshotData;

type HearingBlockCode = "care" | "services" | "readiness";
type HearingPriorityPolicy = {
  scoreWeights: { impact: number; persistence: number; decline: number; breadth: number };
  blocks: Record<
    HearingBlockCode,
    { name: string; weight: number; metrics: Record<string, number> }
  >;
  monthlyWorkforce: { prefixes: string[]; metrics: string[]; partialPrefixes: string[] };
  mandatory: {
    impactRank: number;
    extendedImpactRank: number;
    persistentFailures: number;
    failedBlocks: number;
    missingMetrics: number;
  };
};
const hearingPriorityPolicy = hearingPriorityPolicyRaw as HearingPriorityPolicy;
const operationalHearingMetric = new Map(
  Object.entries(hearingPriorityPolicy.blocks).flatMap(([block, config]) =>
    Object.entries(config.metrics).map(([id, weight]) => [
      id,
      { block: block as HearingBlockCode, weight, blockWeight: config.weight },
    ] as const),
  ),
);
const isOperationalHearingMetric = (id: string) => operationalHearingMetric.has(id);
const gdb1MaxMetricIds = new Set(["tmkMaxCount", "elnMaxCount"]);
const gdb1MaxSourceName = 'ГАУЗ "Городская детская больница №1 имени М.Ш.Уразаевой" г. Казани';
const gdb1MaxOid = "1.2.643.5.1.13.13.12.2.16.1148";
const isMonthlyWorkforceMetric = (id: string) =>
  hearingPriorityPolicy.monthlyWorkforce.metrics.includes(id) ||
  hearingPriorityPolicy.monthlyWorkforce.prefixes.some((prefix) => id.startsWith(prefix));

function hearingMetricChange(rowKey: string, metric: HearingMetric) {
  // The November MAX source uses a new SЭМД 40 extraction rule; the old
  // snapshots are not a valid baseline for an operational trend comparison.
  if (gdb1MaxMetricIds.has(metric.id))
    return { baseline: undefined, change: null, direction: "na" as const };
  const baseline = hearingSnapshots.organizations[rowKey]?.metrics[metric.id];
  if (!baseline || baseline.fact === null || metric.fact === null)
    return { baseline, change: null, direction: "na" as const };
  const change = metric.fact - baseline.fact;
  if (Math.abs(change) < 0.005)
    return { baseline, change: 0, direction: "same" as const };
  const reverse =
    moData[metric.id]?.direction === "lower" ||
    calculatedIndicatorById[metric.id]?.reverse === true;
  return {
    baseline,
    change,
    direction: (reverse ? change < 0 : change > 0)
      ? ("improved" as const)
      : ("worsened" as const),
  };
}

function hearingSnapshotSummary(row: HearingRow) {
  const comparable = row.metrics
    .map((metric) => hearingMetricChange(row.key, metric))
    .filter((item) => item.change !== null);
  return {
    snapshot: hearingSnapshots.organizations[row.key],
    improved: comparable.filter((item) => item.direction === "improved").length,
    worsened: comparable.filter((item) => item.direction === "worsened").length,
    same: comparable.filter((item) => item.direction === "same").length,
    comparable: comparable.length,
  };
}

type HearingChangeFilter = "all" | "worsened" | "improved" | "same";
type HearingDisplayGroup = {
  code: "semd" | "tvsp" | "doctors" | "egpu" | "technology" | "max" | "reference";
  label: string;
  order: number;
};

const hearingDisplayGroups: Record<HearingDisplayGroup["code"], HearingDisplayGroup> = {
  semd: { code: "semd", label: "СЭМД относительно случаев / обращений", order: 1 },
  tvsp: { code: "tvsp", label: "ТВСП", order: 2 },
  doctors: { code: "doctors", label: "Врачи / электронная подпись / 500+", order: 3 },
  egpu: { code: "egpu", label: "ЕПГУ и цифровые сервисы", order: 4 },
  technology: { code: "technology", label: "Прочие количественные / технологические показатели", order: 5 },
  max: { code: "max", label: "МАХ · оперативный контроль", order: 6 },
  reference: { code: "reference", label: "Справочные / неприменимые / без сопоставимого плана / без необходимых данных", order: 7 },
};

function hearingDisplayGroup(metric: HearingMetric): HearingDisplayGroup {
  if (["tmkMaxCount", "elnMaxCount"].includes(metric.id)) return hearingDisplayGroups.max;
  if (metric.id.startsWith("operational500_")) return hearingDisplayGroups.doctors;
  if (
    metric.applicable === false ||
    metric.status === "missing" ||
    !metric.affectsPriority ||
    metric.regionalContribution === null ||
    metric.regionalContribution === undefined
  ) return hearingDisplayGroups.reference;
  if (["hospital", "ambulatoryCase", "semd228", "smp"].includes(metric.id)) return hearingDisplayGroups.semd;
  if (["tvspStationary", "tvspAmbulatory", "tvspLaboratory", "tvspDiagnostic", "smpFederal"].includes(metric.id)) return hearingDisplayGroups.tvsp;
  if (metric.id === "doctorsLevel3" || metric.id === "doctorsAll" || metric.id.startsWith("doctor500_")) return hearingDisplayGroups.doctors;
  if (["egpu", "egpu2days"].includes(metric.id)) return hearingDisplayGroups.egpu;
  return hearingDisplayGroups.technology;
}

function hearingMetricWithinGroupOrder(metric: HearingMetric) {
  const explicit = [
    "hospital", "ambulatoryCase", "semd228", "smp",
    "tvspStationary", "tvspAmbulatory", "tvspLaboratory", "tvspDiagnostic", "smpFederal",
    "doctor500_surgeon", "doctorsLevel3", "doctorsAll",
    "egpu", "egpu2days",
  ];
  const index = explicit.indexOf(metric.id);
  return index === -1 ? 10_000 : index;
}

function hearingMetricsForDisplay(
  row: HearingRow,
  filter: HearingChangeFilter,
) {
  return [...row.metrics]
    .filter(
      (metric) =>
        filter === "all" ||
        hearingMetricChange(row.key, metric).direction === filter,
    )
    .sort(
      (a, b) => {
        const groupDifference = hearingDisplayGroup(a).order - hearingDisplayGroup(b).order;
        if (groupDifference) return groupDifference;
        const priorityDifference = Number(b.affectsPriority) - Number(a.affectsPriority);
        if (priorityDifference) return priorityDifference;
        const contributionDifference = (b.regionalContribution ?? -1) - (a.regionalContribution ?? -1);
        if (Math.abs(contributionDifference) > 0.000001) return contributionDifference;
        const explicitDifference = hearingMetricWithinGroupOrder(a) - hearingMetricWithinGroupOrder(b);
        return explicitDifference || a.name.localeCompare(b.name, "ru");
      },
    );
}

function hearingMetricGroupsForDisplay(row: HearingRow, filter: HearingChangeFilter) {
  const metrics = hearingMetricsForDisplay(row, filter);
  return Object.values(hearingDisplayGroups)
    .map((group) => ({ group, metrics: metrics.filter((metric) => hearingDisplayGroup(metric).code === group.code) }))
    .filter((item) => item.metrics.length > 0);
}

const versionHistoryEntries = [
  {
  version: "5.4.10",
  date: "19.10.2026",
  items: [
    "Оперативные показатели обновлены по 20 выгрузкам со срезами 15–19.10.2026; последний полный месяц рейтинга — сентябрь 2026.",
    "Обновлены ЕПГУ, профилактика 122/228, эпикризы, свидетельства, СМП, МАХ, 500+, ошибки РЭМД, ЭЛМК и показатели ТВСП.",
    "По ЭПЛ и СЭМД ФАП новые источники не поступили: сохранены предыдущие подтверждённые значения и даты.",
  ],
},
  {
  version: "5.4.10",
  date: "04.10.2026",
  items: [
    "Разделы ТМК и ЛВН дополнены прогнозом количества дней и ориентировочной даты достижения текущего утверждённого плана по темпу последних сопоставимых выгрузок.",
    "Добавлены управленческие блоки лидеров, наибольшего прироста и зон внимания, графические полосы выполнения и цветовое выделение изменений.",
    "Таблица контроля плана по МО получила интерактивную сортировку по каждому показателю без изменения утверждённых планов, фактов и mapping.",
  ],
},
  {
  version: "5.4.9",
  date: "03.10.2026",
  items: [
    "Данные обновлены по поступившим выгрузкам за сентябрь: полный сентябрь стал периодом рейтинга там, где источник закрывает календарный месяц; неполные срезы 29.09 остаются оперативными.",
    "Внешние и частные организации сохранены в списках, но исключены из рейтингов государственных медицинских организаций.",
    "Отсутствующий файл ЭПЛ больше не блокирует обновление остальных показателей: на сайте сохраняется предыдущий подтверждённый срез с явным напоминанием.",
  ],
},
  {
  version: "5.4.6",
  date: "20.09.2026",
  items: [
    "Оперативные подписи интерфейса получают период принятого production-среза из CURRENT runtime; август сохраняется последним полным рейтингом.",
  ],
},
  {
  version: "5.4.5",
  date: "15.09.2026",
  items: [
    "Оперативный режим показателей 500+ теперь использует фактический срез 11.09 из physician-weekly-snapshot, а месячный режим сохраняет полный август отдельно.",
    "История обновлений автоматически объединяет все технические версии одной даты в одну пользовательскую карточку с накоплением изменений.",
    "Для накопительных долевых показателей в оперативной динамике добавлены числитель и знаменатель текущего и предыдущего срезов, а также их изменение.",
    "Уменьшение накопительного числителя или знаменателя автоматически помечается как аномалия качества данных; отсутствующие компоненты предыдущего среза не восстанавливаются из процента.",
    "В разделе показателей оперативная динамика сравнивает текущую выгрузку с ближайшим сопоставимым срезом не менее чем за 5 дней до неё, а при его отсутствии — с последним предыдущим сопоставимым срезом; даты и фактический интервал показаны явно.",
    "Переключатель «Неделя» заменён на «Оперативно»; месячная динамика по-прежнему рассчитывается только по сопоставимым полным месяцам.",
  ],
},
  {
    version: "5.4.2",
    date: "14.09.2026",
    items: [
      "Исправлена методика расчёта и отображения показателей МАХ: ТМК и ЛВН разделены, исключены расчёты по неподтверждённым границам периодов.",
      "ТМК и ЛВН после ТМК посредством МАХ разделены на два самостоятельных показателя в меню и интерфейсе.",
    ],
  },
  {
    version: "5.4.0",
    date: "14.09.2026",
    items: [
      "Оперативные данные обновлены: ЕПГУ и АСУ СМП — по 11.09; ЭПЛ и ошибки РЭМД — по полной неделе 07–13.09.2026.",
      "Ошибки РЭМД переведены с накопительного массива на оперативный недельный контроль с разрезом по категориям и медицинским организациям.",
      "В «МО для заслушивания» добавлен оперативный контроль 500+; вклад МО в недостижение целей РТ показан без дублирования одного значения в нескольких карточках.",
      "Исправлены даты актуальности в шапке и динамике МАХ; история обновлений агрегирована для пользователей без технических CI-итераций.",
      "Исправлен расчёт выписных эпикризов: числитель берётся из РЭМД ЕГИСЗ, знаменатель — из случаев госпитализации; сопоставление по OID, прежняя несопоставимая динамика сброшена.",
      "Верхние плашки «Расширенной сводки» синхронизированы с актуальными источниками: краткий ввод, госпитализации, ФАП/ФП и СЭМД — по 11.09; ошибки РЭМД — за полную неделю 07–13.09.",
    ],
  },
  {
    version: "5.0–5.3",
    date: "Неделя 07–13.09.2026",
    items: [
      "Рейтинг переведён на полный август с динамикой к июлю; оперативные сентябрьские срезы отделены от месячного рейтинга.",
      "Создан отдельный раздел МАХ: официальные годовые факты РТ отделены от оперативной активности МО; записи к врачу показаны без искусственной привязки к МО.",
      "Добавлены актуальные врачебные показатели и 500+, уточнена применимость по типу МО и числу врачей.",
      "Ошибки РЭМД получили разрез по МО и взаимную расшифровку категория ↔ медицинская организация.",
      "Конвейер обновления переведён на PASS/WARNING/FAIL и компактный source workspace для следующих недельных загрузок.",
    ],
  },
  {
    version: "4.2–4.3",
    date: "Неделя 31.08–06.09.2026",
    items: [
      "Обновлены амбулаторные эпикризы, профилактика 122/228 и федеральный отчёт по активности врачей.",
      "Переходная формула профилактики 2026 года закреплена как MAX(СЭМД 122; СЭМД 228) отдельно по каждой МО.",
      "Для заслушанных МО расширена фиксация baseline и динамики; отсутствие данных не трактуется как невыполнение.",
      "Раздел методик дополнен формулой, числителем, знаменателем, источником и практическими действиями МО.",
    ],
  },
  {
    version: "3.5–4.1",
    date: "Неделя 24–30.08.2026",
    items: [
      "Добавлены история обновлений, управленческая группировка показателей и контроль заслушанных МО.",
      "Электронный путевой лист переведён на сопоставимую недельную динамику с расшифровкой по организациям и подразделениям.",
      "Уточнены правила отсутствующих данных, технических ошибок ЕПГУ и месячного расчёта 500+.",
    ],
  },
];

const versionHistory = versionHistoryEntries.reduce<
  Array<{ version: string; date: string; items: string[] }>
>((acc, entry) => {
  const sameDate = acc.find((item) => item.date === entry.date);
  if (sameDate) {
    sameDate.items.push(...entry.items);
    return acc;
  }
  acc.push({ ...entry, items: [...entry.items] });
  return acc;
}, []);
const heardOrganizationOids = new Set([
  "1.2.643.5.1.13.13.12.2.16.1161", // Базарно-Матакская ЦРБ
  "1.2.643.5.1.13.13.12.2.16.1149", // Лаишевская ЦРБ
  "1.2.643.5.1.13.13.12.2.16.44921", // Альметьевская РМБ
  "1.2.643.5.1.13.13.12.2.16.1088", // Агрызская ЦРБ
  "1.2.643.5.1.13.13.12.2.16.1133", // Рыбно-Слободская ЦРБ
  "context:spassk-crb", // Спасская ЦРБ
  "1.2.643.5.1.13.13.12.2.16.1150", // ДСП № 6 Казани
  "1.2.643.5.1.13.13.12.2.16.1169", // Сармановская ЦРБ
  "1.2.643.5.1.13.13.12.2.16.1055", // Муслюмовская ЦРБ
  "1.2.643.5.1.13.13.12.2.16.1107", // Альметьевская ГП № 3
  "1.2.643.5.1.13.13.12.2.16.1115", // ГП № 7 Набережных Челнов
  "1.2.643.5.1.13.13.12.2.16.1155", // ДРКБ МЗ РТ
  "1.2.643.5.1.13.13.12.2.16.1139", // Зеленодольская ЦРБ
]);

type UnionDefinition = {
  name: string;
  curatorOids: string[];
  districts: string[];
};
type UnionRatingRow = {
  name: string;
  score: number | null;
  median: number | null;
  change: number | null;
  coverage: number;
  members: RankRow[];
  rated: number;
  leaders: number;
  attention: number;
  provisional: boolean;
};
const unionDefinitions: UnionDefinition[] = [
  {
    name: "БСМП",
    curatorOids: ["1.2.643.5.1.13.13.12.2.16.1040"],
    districts: [
      "Агрызский",
      "Актанышский",
      "Елабужский",
      "Менделеевский",
      "Мензелинский",
      "Тукаевский",
      "Набережные челны",
    ],
  },
  {
    name: "АММБ",
    curatorOids: ["1.2.643.5.1.13.13.12.2.16.44921"],
    districts: [
      "Азнакаевский",
      "Альметьевский",
      "Бавлинский",
      "Бугульминский",
      "Муслюмовский",
      "Сармановский",
      "Ютазинский",
    ],
  },
  {
    name: "РКБ",
    curatorOids: ["1.2.643.5.1.13.13.12.2.16.1094"],
    districts: [
      "Аксубаевский",
      "Алексеевский",
      "Алькеевский",
      "Лаишевский",
      "Лениногорский",
      "Новошешминский",
      "Рыбно-Слободский",
      "Спасский",
      "Черемшанский",
      "Чистопольский",
    ],
  },
  {
    name: "ГКБ №7",
    curatorOids: ["1.2.643.5.1.13.13.12.2.16.1163"],
    districts: [
      "Апастовский",
      "Буинский",
      "Верхнеуслонский",
      "Высокогорский",
      "Дрожжановский",
      "Зеленодольский",
      "Кайбицкий",
      "Камско-Устьинский",
      "Пестречинский",
      "Тетюшский",
    ],
  },
  {
    name: "МКДЦ",
    curatorOids: ["1.2.643.5.1.13.13.12.2.16.1079"],
    districts: [
      "Арский",
      "Атнинский",
      "Балтасинский",
      "Кукморский",
      "Мамадышский",
      "Нурлатский",
      "Сабинский",
      "Тюлячинский",
    ],
  },
  {
    name: "НЦРМБ",
    curatorOids: ["1.2.643.5.1.13.13.12.2.16.1192"],
    districts: ["Заинский", "Нижнекамский"],
  },
];

function canonicalDistrict(value: string | undefined) {
  return (value ?? "")
    .toLocaleLowerCase("ru")
    .replace(/ё/g, "е")
    .replace(/[^а-я]+/g, "")
    .replace("лаишевскй", "лаишевский")
    .replace("рыбнослободской", "рыбнослободский");
}

function buildUnionRating(rows: RankRow[]): UnionRatingRow[] {
  const orgByOid = new Map(
    moRegistry.organizations.map((org) => [org.oid, org]),
  );
  return unionDefinitions
    .map((definition) => {
      const districts = new Set(definition.districts.map(canonicalDistrict));
      const curatorOids = new Set(definition.curatorOids);
      const members = rows
        .filter((row) => {
          const org = orgByOid.get(row.key);
          return (
            Boolean(org) &&
            !curatorOids.has(row.key) &&
            districts.has(canonicalDistrict(org?.district))
          );
        })
        .sort(
          (a, b) =>
            (b.score ?? -Infinity) - (a.score ?? -Infinity) ||
            b.coverage - a.coverage ||
            a.name.localeCompare(b.name, "ru"),
        );
      const scored = members.filter((row) => row.score !== null);
      const scores = scored
        .map((row) => row.score as number)
        .sort((a, b) => a - b);
      const score = scores.length
        ? scores.reduce((sum, value) => sum + value, 0) / scores.length
        : null;
      const middle = Math.floor(scores.length / 2);
      const median = scores.length
        ? scores.length % 2
          ? scores[middle]
          : (scores[middle - 1] + scores[middle]) / 2
        : null;
      const comparable = scored.filter((row) => row.change !== null);
      const change = comparable.length
        ? comparable.reduce((sum, row) => sum + (row.change ?? 0), 0) /
          comparable.length
        : null;
      const expected = members.reduce((sum, row) => sum + row.total, 0);
      const received = members.reduce((sum, row) => sum + row.dataCount, 0);
      const coverage = (received / Math.max(1, expected)) * 100;
      return {
        name: definition.name,
        score,
        median,
        change,
        coverage,
        members,
        rated: scored.length,
        leaders: scored.filter((row) => (row.score ?? 0) >= 95).length,
        attention: scored.filter((row) => (row.score ?? 100) < 80).length,
        provisional: coverage < 80,
      };
    })
    .sort(
      (a, b) =>
        (b.score ?? -Infinity) - (a.score ?? -Infinity) ||
        b.leaders / Math.max(1, b.rated) - a.leaders / Math.max(1, a.rated) ||
        a.attention - b.attention ||
        b.coverage - a.coverage ||
        a.name.localeCompare(b.name, "ru"),
    );
}

function applicableForRegistry(registry: RegistryOrganization, id: string) {
  if (id === "doctorsLevel3") return registry.level === "III уровень";
  if (isPhysicianMetric(id)) {
    if (id === "doctor500_dentist" && isDentalOrganization(registry)) return true;
    const physicianDataset = physicianMetrics.datasets[id];
    const physicianRow = physicianDataset?.rows?.find(
      (row) => row.oid === registry.oid,
    );
    // Отсутствие специальности в выгрузке не означает невыполнение: у МО нет
    // соответствующей должности либо показатель неприменим к её профилю.
    return Boolean(physicianRow && (physicianRow.volume ?? 0) > 0);
  }
  if (registry.oid === "context:spassk-crb")
    return spasskCrbReportMetrics.has(id);
  if (
    registry.oid === "1.2.643.5.1.13.13.12.2.16.1094" &&
    spasskCrbReportMetrics.has(id)
  )
    return false;
  return registry.applicable.includes(id);
}

function evaluableForRegistry(registry: RegistryOrganization, id: string) {
  return (
    applicableForRegistry(registry, id) &&
    !(
      id === "semd228" &&
      preventiveSemdAudit.summary.status === "blocked" &&
      preventiveChildOids.has(registry.oid)
    )
  );
}

function ratingBlock(id: string): RatingBlock {
  return indicatorRegistry.ratingBlock(id) as RatingBlock;
}

const ratingWeights: Record<RatingBlock, number> = {
  care: indicatorRegistry.ratingWeight("care"),
  services: indicatorRegistry.ratingWeight("services"),
  readiness: indicatorRegistry.ratingWeight("readiness"),
};
function weightedRating(
  details: RankDetail[],
  applicable: string[],
  previous = false,
) {
  const blocks: Record<RatingBlock, number | null> = {
    care: null,
    services: null,
    readiness: null,
  };
  (Object.keys(blocks) as RatingBlock[]).forEach((block) => {
    const expected = applicable.filter((id) => ratingBlock(id) === block);
    if (!expected.length) return;
    const values = expected.flatMap((id) => {
      const detail = details.find((item) => item.id === id);
      // Отсутствие строки не подменяется нулевым результатом: показатель
      // остаётся в контроле полноты, но не искажает балл МО.
      if (!detail) return [];
      if (!previous) return [detail.score];
      if (detail.previous === null) return [];
      return [scoreAgainstPlan({
        fact: detail.previous,
        plan: detail.plan,
        direction: indicatorRegistry.direction(detail.id),
      }) ?? 0];
    });
    if (values.length)
      blocks[block] = values.reduce((s, v) => s + v, 0) / values.length;
  });
  const available = (Object.keys(blocks) as RatingBlock[]).filter(
    (block) => blocks[block] !== null,
  );
  if (!available.length) return { score: null, blocks };
  const weight = available.reduce((s, block) => s + ratingWeights[block], 0);
  const score =
    available.reduce(
      (s, block) => s + (blocks[block] ?? 0) * ratingWeights[block],
      0,
    ) / Math.max(weight, 0.0001);
  return { score, blocks };
}

function buildOrganizationRating(): RankRow[] {
  // Основной рейтинг строится только по последнему полностью завершённому
  // месяцу. Августовские накопительные срезы остаются в разделе показателей
  // и не влияют на место МО.
  // Legacy baseline anchor (v4.6.0): Август|31\.08|28\.08|29\.08.
  const eligibleIds = new Set(
    Object.entries(monthlyMoData)
      .filter(
        ([id, dataset]) =>
          id !== "doctorsAll" && dataset.unit === "%" &&
          datasetBelongsToReportingMonth(
            dataset,
            latestFullMonth,
          ) &&
          indicatorRegistry.plan(id, moData[id]?.plan ?? null) !== null &&
          indicatorRegistry.canEnterRating(id) &&
          !blockedIndicatorIds.has(id),
      )
      .map(([id]) => id),
  );
  const byOrg = new Map<
    string,
    { registry: RegistryOrganization; details: RankDetail[] }
  >();
  moRegistry.organizations
    .filter((org) => org.type !== "Вне рейтинга" && !isArchivedOrganizationOid(org.oid, {date:"31.10.2026"}))
    .forEach((org) => byOrg.set(org.oid, { registry: org, details: [] }));
  Object.entries(monthlyMoData).forEach(([id, dataset]) => {
    if (!eligibleIds.has(id)) return;
    const plan = indicatorRegistry.plan(id, moData[id]?.plan ?? null);
    if (plan === null || plan === undefined) return;
    const direction = indicatorRegistry.direction(id);
    const reverse =
      direction === "lower" || calculatedIndicatorById[id]?.reverse === true;
    dataset.rows.forEach((row) => {
      if (row.july === null) return;
      if (excludedFromAttention(row.name) || isTechnicalRow(row.name)) return;
      const registry = registryOrganizationByMetricAndName(id, row.name);
      if (!registry || !evaluableForRegistry(registry, id)) return;
      if (id === "doctor500_dentist" && isDentalOrganization(registry)) return;
      const item = byOrg.get(registry.oid);
      if (!item) return;
      const score = scoreAgainstPlan({
        fact: row.july,
        plan,
        direction,
        reverse,
      }) ?? 0;
      const quantity = parseQuantityPair(row.julyQuantity);
      const numerator = quantity?.numerator ?? null;
      const denominator = quantity?.denominator ?? null;
      item.details.push({
        id,
        name: moData[id]?.name ?? id,
        fact: row.july,
        plan,
        score,
        previous: row.june,
        passed: passedPlan({
          fact: row.july,
          plan,
          direction,
          reverse,
        }) ?? false,
        block: ratingBlock(id),
        numerator,
        denominator,
      });
    });
  });
  // Dental organizations use the latest operational 500+ cut for the current
  // rating. The historical monthly dataset remains available in its own view.
  const operationalDentistRows = physicianWeeklySnapshot.datasets.doctor500_dentist ?? [];
  byOrg.forEach((item) => {
    if (!isDentalOrganization(item.registry)) return;
    const row = operationalDentistRows.find((candidate) => candidate.oid === item.registry.oid);
    if (!row) return;
    const plan = indicatorRegistry.plan("doctor500_dentist", 50) ?? 50;
    if ((row.volume ?? 0) <= 0) return;
    const fact = row.fact;
    item.details.push({
      id: "doctor500_dentist",
      name: "Доля врачей-стоматологов ПМСП, подписавших свыше 500 СЭМД — оперативный контроль",
      fact,
      plan,
      score: scoreAgainstPlan({ fact, plan, direction: "higher" }) ?? 0,
      previous: null,
      passed: passedPlan({ fact, plan, direction: "higher" }) ?? false,
      block: ratingBlock("doctor500_dentist"),
      numerator: row.count ?? null,
      denominator: row.volume ?? null,
    });
  });
  return [...byOrg.values()].map((item) => {
    const applicable = [...eligibleIds].filter((id) =>
      evaluableForRegistry(item.registry, id),
    );
    const availableIds = new Set(item.details.map((detail) => detail.id));
    const missing = applicable
      .filter((id) => !availableIds.has(id))
      .map((id) => moData[id]?.name ?? id);
    const current = weightedRating(item.details, applicable);
    const score = item.details.length ? current.score : null;
    const hasComparablePrevious =
      item.details.length === applicable.length &&
      item.details.every((d) => d.previous !== null);
    const previous = hasComparablePrevious
      ? weightedRating(item.details, applicable, true)
      : null;
    const change =
      score === null || previous?.score === null || previous === null
        ? null
        : score - previous.score;
    return {
      key: item.registry.oid,
      name: item.registry.shortName,
      type: item.registry.type,
      score,
      previousScore: previous?.score ?? null,
      change,
      passed: item.details.filter((d) => d.passed).length,
      total: applicable.length,
      dataCount: item.details.length,
      missing,
      coverage: (item.details.length / Math.max(1, applicable.length)) * 100,
      blocks: current.blocks,
      details: item.details.sort((a, b) => a.score - b.score),
    };
  });
}

export default function Home() {
  const initialDeepLink = useMemo(() => readDashboardDeepLink(), []);
  const skipUrlPush = useRef(true);
  const [tab, setTab] = useState<DashboardTab>(initialDeepLink.tab);
  const [frmrTargetOid, setFrmrTargetOid] = useState<string | null>(initialDeepLink.oid);
  const [remdView, setRemdView] = useState<"semd" | "errors" | "time">("errors");
  const [remdTimeQuery, setRemdTimeQuery] = useState("");
  const [remdTimeFilter, setRemdTimeFilter] = useState<"all" | "overDay" | "withinDay">("all");
  const [maxMonth, setMaxMonth] = useState<"2026-08" | "2026-09">("2026-09");
  const [maxService, setMaxService] = useState<"visit" | "tmk" | "eln">("tmk");
  const [maxArchive, setMaxArchive] = useState(false);
  const [maxPeriodViewChoice, setMaxPeriodView] = useState<"cumulative" | "operational">("operational");
  const [maxControlMonthChoice, setMaxControlMonth] = useState<"2026-10" | "2026-11" | "2026-12">("2026-12");
  const [maxFilter, setMaxFilter] = useState<"volume" | "growth" | "decline" | "zero" | "missing">("volume");
  const [maxSelectedMo, setMaxSelectedMo] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [group, setGroup] = useState("Все направления");
  const [query, setQuery] = useState("");
  const [matrixMetric, setMatrixMetric] = useState(initialDeepLink.metric && metricIds.includes(initialDeepLink.metric) ? initialDeepLink.metric : "egpu");
  const maxNewMethod = !maxArchive && matrixMetric !== "visitMax";
  const maxPeriodView = maxNewMethod ? "operational" : maxPeriodViewChoice;
  const maxControlMonth = maxNewMethod ? "2026-12" : maxControlMonthChoice;
  const [metricQuery, setMetricQuery] = useState("");
  const [openMetricGroups, setOpenMetricGroups] = useState<Set<string>>(
    () => new Set(["agreement-regular"]),
  );
  const [moStatus, setMoStatus] = useState("all");
  const [moOwnership, setMoOwnership] = useState<"state" | "all">("state");
  const [moSortKey, setMoSortKey] = useState<MoSortKey>("fact");
  const [moSortDirection, setMoSortDirection] = useState<SortDirection>("desc");
  const [maxPlanSortKey, setMaxPlanSortKey] = useState<MaxPlanSortKey>("achievement");
  const [maxPlanSortDirection, setMaxPlanSortDirection] = useState<SortDirection>("asc");
  const [maxAppointmentSortKey, setMaxAppointmentSortKey] = useState<string>("2026-10");
  const [maxAppointmentSortDirection, setMaxAppointmentSortDirection] = useState<SortDirection>("desc");
  const [semdQuery, setSemdQuery] = useState("");
  const [semdOnlyRegistered, setSemdOnlyRegistered] = useState(true);
  const [errorPeriod, setErrorPeriod] = useState<"cumulative" | "weekly">("weekly");
  const [errorView, setErrorView] = useState<"categories" | "organizations">(
    "categories",
  );
  const [selectedErrorCategory, setSelectedErrorCategory] = useState<string | null>(initialDeepLink.errorCategory);
  const [selectedErrorOrganization, setSelectedErrorOrganization] = useState<string | null>(initialDeepLink.errorOrganization);
  const [errorOrganizationQuery, setErrorOrganizationQuery] = useState("");
  const [semdSortKey, setSemdSortKey] = useState<
    "name" | "format" | "count" | "share"
  >("count");
  const [semdSortDirection, setSemdSortDirection] =
    useState<SortDirection>("desc");
  const [dynamicsMode, setDynamicsMode] = useState<"operational" | "month">("operational");
  const [methodQuery, setMethodQuery] = useState("");
  const [federalSet, setFederalSet] = useState<"agreement" | "collegium">(
    "agreement",
  );
  const [federalStatus, setFederalStatus] = useState("all");
  const [federalQuery, setFederalQuery] = useState("");
  const [federalPlanBand, setFederalPlanBand] = useState<FederalPlanZone | "all">("all");
  const [unifiedMode, setUnifiedMode] = useState<"compact" | "detail">(
    "compact",
  );
  const [unifiedScope, setUnifiedScope] = useState<
    "all" | "rf" | "rt" | "both"
  >("all");
  const [unifiedQuery, setUnifiedQuery] = useState("");
  const [unifiedSelected, setUnifiedSelected] = useState("regional-egpu");
  const [extendedCategory, setExtendedCategory] =
    useState<ExtendedCategory>("all");
  const [extendedStatusFilter, setExtendedStatusFilter] =
    useState<ExtendedStatus>("all");
  const [extendedFactRange, setExtendedFactRange] =
    useState<ExtendedFactRange>("all");
  const [federalDetailKey, setFederalDetailKey] = useState<string | null>(
    () => federalDetailKeyFromUrl(initialDeepLink.federal, federalDetailCatalog),
  );
  const [extendedReturn, setExtendedReturn] = useState<{
    point: string;
    scrollY: number;
  } | null>(null);
  const [showMatrixSections, setShowMatrixSections] = useState(initialDeepLink.federal === "agreement:1");

  const copyDeepLink = useCallback(async () => {
    const url = window.location.href;
    try { await navigator.clipboard.writeText(url); } catch {
      const input = document.createElement("textarea"); input.value = url; input.style.position = "fixed"; input.style.opacity = "0";
      document.body.appendChild(input); input.select(); document.execCommand("copy"); input.remove();
    }
  }, []);

  useEffect(() => {
    setRemdView(initialDeepLink.remdView);
    const onPopState = () => {
      const link = readDashboardDeepLink(); skipUrlPush.current = true;
      setTab(link.tab); setMatrixMetric(link.metric && metricIds.includes(link.metric) ? link.metric : "egpu");
      setFederalDetailKey(federalDetailKeyFromUrl(link.federal, federalDetailCatalog));
      setShowMatrixSections(link.federal === "agreement:1");
      setFrmrTargetOid(link.oid); setRemdView(link.remdView); setSelectedErrorCategory(link.errorCategory); setSelectedErrorOrganization(link.errorOrganization);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (tab !== "unified") params.set("tab", tab);
    if (tab === "matrix") {
      const federal = federalDetailUrlValue(federalDetailKey);
      if (federal) params.set("federal", federal);
      else if (metricIds.includes(matrixMetric)) params.set("metric", matrixMetric);
    }
    if (tab === "remdErrors") {
      if (remdView !== "errors") params.set("remdView", remdView);
      if (selectedErrorCategory) params.set("errorCategory", selectedErrorCategory);
      if (selectedErrorOrganization) params.set("errorOrganization", selectedErrorOrganization);
    }
    if ((tab === "frmr" || tab === "frmrAccreditation") && frmrTargetOid) params.set("oid", frmrTargetOid);
    const next = `${window.location.pathname}${params.toString() ? `?${params}` : ""}${window.location.hash}`;
    if (skipUrlPush.current) skipUrlPush.current = false;
    else if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.pushState({}, "", next);
  }, [tab, matrixMetric, federalDetailKey, remdView, selectedErrorCategory, selectedErrorOrganization, frmrTargetOid]);
  const [unitQuery, setUnitQuery] = useState("");
  const [unitStatus, setUnitStatus] = useState("all");
  const [unitSortKey, setUnitSortKey] = useState<
    "mo" | "unit" | "count" | "status"
  >("status");
  const [unitSortDirection, setUnitSortDirection] =
    useState<SortDirection>("asc");
  const ratingRows = useMemo(
    () => excludeMonthlyRatingBranches(
      septemberRatingArchive.rows as RankRow[],
      monthlyRatingBranchKeys(moRegistryRaw, spasskIdentity),
    ),
    [],
  );
  const [ratingEdition, setRatingEdition] = useState("december");
  const [hearingLevel, setHearingLevel] = useState<
    "all" | "mandatory" | "control" | "heard"
  >("all");
  const [hearingQueue, setHearingQueue] = useState<
    "operational" | "monthly" | "heard" | "all"
  >("operational");
  const [hearingType, setHearingType] = useState("Все типы МО");
  const [hearingQuery, setHearingQuery] = useState("");
  const [hearingChangeFilter, setHearingChangeFilter] =
    useState<HearingChangeFilter>("all");
  const visibleMaxRows = useMemo(() => {
    if (maxMonth === "2026-08") return [] as MaxMonthlyRow[];
    const rows = [...augustMaxRows];
    const serviceValue = (row: MaxMonthlyRow) =>
      maxService === "tmk" ? row.tmk : row.eln;
    const missing = (row: MaxMonthlyRow) => serviceValue(row).status === "missing";
    const zero = (row: MaxMonthlyRow) =>
      serviceValue(row).status !== "unavailable" && serviceValue(row).value === 0;
    if (maxFilter === "missing") return rows.filter(missing).sort((a, b) => a.name.localeCompare(b.name, "ru"));
    if (maxFilter === "zero") return rows.filter(zero).sort((a, b) => a.name.localeCompare(b.name, "ru"));
    if (maxFilter === "growth" || maxFilter === "decline") return rows.filter(() => false);
    return rows.sort((a, b) => (serviceValue(b).value ?? 0) - (serviceValue(a).value ?? 0));
  }, [maxMonth, maxFilter, maxService]);
  const sortedMaxAppointmentRows = useMemo(() => {
    const valueFor = (row: MaxAppointmentMunicipalData["rows"][number]) =>
      maxAppointmentSortKey === "municipality" ? row.municipality
        : maxAppointmentSortKey === "total" ? row.total
          : row.values[maxAppointmentSortKey] ?? null;
    return [...maxAppointmentsMunicipal.rows].sort((leftRow, rightRow) => {
      const left = valueFor(leftRow);
      const right = valueFor(rightRow);
      if (left === null) return 1;
      if (right === null) return -1;
      const comparison = typeof left === "string" && typeof right === "string"
        ? left.localeCompare(right, "ru")
        : Number(left) - Number(right);
      return (maxAppointmentSortDirection === "asc" ? comparison : -comparison)
        || leftRow.municipality.localeCompare(rightRow.municipality, "ru");
    });
  }, [maxAppointmentSortDirection, maxAppointmentSortKey]);
  const changeMaxAppointmentSort = (key: string) => {
    if (maxAppointmentSortKey === key) {
      setMaxAppointmentSortDirection((direction) => direction === "asc" ? "desc" : "asc");
      return;
    }
    setMaxAppointmentSortKey(key);
    setMaxAppointmentSortDirection(key === "municipality" ? "asc" : "desc");
  };
  const selectedMaxRow = augustMaxRows.find((row) => row.name === maxSelectedMo) ?? null;
  const hearingProfiles = useMemo<HearingRow[]>(() => {
    const registrationErrorsByOid = new Map(
      (errorCategories.organizationBreakdown?.organizations ?? [])
        .filter((organization) => organization.oid)
        .map((organization) => [organization.oid as string, organization]),
    );
    const byOrg = new Map<
      string,
      { registry: RegistryOrganization; metrics: HearingMetric[] }
    >();
    moRegistry.organizations
      .filter((org) => org.type !== "Вне рейтинга" && !isArchivedOrganizationOid(org.oid, {date:"31.10.2026"}))
      .forEach((registry) =>
        byOrg.set(registry.oid, { registry, metrics: [] }),
      );
    Object.entries(moData).forEach(([id, dataset]) =>
      dataset.rows.forEach((row) => {
        if (gdb1MaxMetricIds.has(id)) return;
        const isGdb1MaxSourceRow =
          gdb1MaxMetricIds.has(id) &&
          row.name === gdb1MaxSourceName &&
          !row.oid &&
          typeof row.fact === "number";
        const hasGdb1MaxSourceRow =
          gdb1MaxMetricIds.has(id) &&
          dataset.rows.some(
            (sourceRow) =>
              sourceRow.name === gdb1MaxSourceName &&
              typeof sourceRow.fact === "number",
          );
        if (
          isTechnicalRow(row.name) ||
          excludedFromAttention(row.name) ||
          (gdb1MaxMetricIds.has(id) &&
            row.oid === gdb1MaxOid &&
            isUnavailableSourceRow(row) &&
            hasGdb1MaxSourceRow)
        )
          return;
        const registry = isGdb1MaxSourceRow
          ? moRegistry.organizations.find((organization) => organization.oid === gdb1MaxOid)
          : registryOrganizationForMetric(id, row);
        if (!registry || registry.type === "Вне рейтинга") return;
        const owner = byOrg.get(registry.oid);
        if (!owner) return;
        const maxPlan = maxHearingPlan(maxTargets, id, registry.oid, dataset.date, dataset.period ?? dataset.date);
        const applicable = maxPlan ? maxPlan.assigned : applicableForRegistry(registry, id);
        const direction = indicatorRegistry.direction(id);
        const reverse =
          direction === "lower" || calculatedIndicatorById[id]?.reverse === true;
        const isOperationalMetric = isOperationalHearingMetric(id);
        const isMonthlyMetric = isMonthlyWorkforceMetric(id);
        const hasComparablePlan =
          id !== "doctorsAll" && dataset.plan !== null &&
          !blockedIndicatorIds.has(id) &&
          evaluableForRegistry(registry, id) &&
          !isUnavailableSourceRow(row) &&
          !isSmallPhysicianDenominator(id, row, registry);
        const plan = maxPlan
          ? (isUnavailableSourceRow(row) ? null : maxPlan.plan)
          : hasComparablePlan && (isOperationalMetric || isMonthlyMetric) ? dataset.plan : null;
        const passed =
          plan === null ? null : reverse ? row.fact <= plan : row.fact >= plan;
        const previousPassed =
          plan === null || row.previous === null
            ? null
            : reverse
              ? row.previous <= plan
              : row.previous >= plan;
        const score =
          plan === null
            ? null
            : maxPlan && plan === 0 ? 100
            : reverse
              ? row.fact <= 0
                ? 100
                : Math.min(100, (plan / Math.max(row.fact, 0.0001)) * 100)
              : Math.min(100, (row.fact / Math.max(plan, 0.0001)) * 100);
        const detail = getMoDetail(id, row);
        owner.metrics.push({
          id,
          name: dataset.name,
          fact: row.fact,
          previous: row.previous,
          plan,
          planLabel: maxPlan?.label,
          unit: dataset.unit,
          date: dataset.date,
          period: dataset.period ?? dataset.date,
          count: typeof row.count === "number" ? row.count : null,
          volume: detail?.volume ?? null,
          applicable,
          affectsPriority: applicable && isOperationalMetric && plan !== null,
          passed,
          persistent: !maxPlan && passed === false && previousPassed === false,
          adverseChange:
            row.previous !== null &&
            (reverse ? row.fact > row.previous : row.fact < row.previous),
          score,
          status: plan !== null && applicable ? (passed ? "good" : "bad") : "reference",
        });
      }),
    );
    const maxDecember = maxSemd40Raw.operational;
    for (const [service, id, name] of [
      ["tmk", "tmkMaxCount", "Количество ТМК посредством МАХ"],
      ["eln", "elnMaxCount", "Количество ЛВН, закрытых после ТМК посредством МАХ"],
    ] as const) {
      const metric = activeMaxPlanMetric(maxDecember.metrics[service], maxDecember.date);
      metric.rows.forEach((source) => {
        const owner = byOrg.get(source.oid);
        if (!owner) return;
        const fact = source.fact;
        const plan = source.plan;
        const applicable = plan !== null;
        const hasFact = typeof fact === "number" && Number.isFinite(fact);
        const passed = hasFact && plan !== null ? fact >= plan : null;
        const score = !hasFact || plan === null ? null : plan === 0 ? 100 : Math.min(100, fact / plan * 100);
        owner.metrics.push({
          id, name, fact: hasFact ? fact : null, previous: source.previous ?? null,
          plan, planLabel: "План МО на декабрь 2026", unit: "шт.",
          date: maxDecember.date, period: maxDecember.period, count: hasFact ? fact : null,
          volume: null, applicable,
          affectsPriority: hasFact && applicable && isOperationalHearingMetric(id) && plan !== null,
          passed, persistent: false, adverseChange: false, score,
          detail: `СЭМД 40 · ${maxDecember.period} · ${maxDecember.source}`,
          status: !hasFact ? (applicable ? "missing" : "reference") : plan !== null && applicable ? (passed ? "good" : "bad") : "reference",
        });
      });
    }
    byOrg.forEach((owner) => {
      const present = new Set(owner.metrics.map((metric) => metric.id));
      Object.keys(moData).forEach((id) => {
          const dataset = moData[id];
          if (!dataset || present.has(id)) return;
          const maxPlan = maxHearingPlan(maxTargets, id, owner.registry.oid, dataset.date, dataset.period ?? dataset.date);
          const applicable = maxPlan ? maxPlan.assigned : applicableForRegistry(owner.registry, id);
          const isOperationalMetric = isOperationalHearingMetric(id);
          const isMonthlyMetric = isMonthlyWorkforceMetric(id);
          const priorityDataExpected =
            applicable &&
            !blockedIndicatorIds.has(id) &&
            (maxPlan ? maxPlan.plan !== null : dataset.plan !== null) &&
            isOperationalMetric;
          const monthlyDataExpected =
            applicable &&
            !blockedIndicatorIds.has(id) &&
            dataset.plan !== null &&
            isMonthlyMetric;
          owner.metrics.push({
            id,
            name: dataset.name,
            fact: null,
            previous: null,
            plan: maxPlan ? maxPlan.plan : priorityDataExpected || monthlyDataExpected ? dataset.plan : null,
            planLabel: maxPlan?.label,
            unit: dataset.unit,
            date: dataset.date,
            period: dataset.period ?? dataset.date,
            count: null,
            volume: null,
            applicable,
            affectsPriority: priorityDataExpected,
            passed: null,
            persistent: false,
            adverseChange: false,
            score: null,
            detail: applicable
              ? "Нет строки в актуальной выгрузке"
              : "Показатель неприменим к профилю МО",
            status: applicable && (priorityDataExpected || monthlyDataExpected) ? "missing" : "reference",
          });
        });

      const registrationErrors = registrationErrorsByOid.get(
        owner.registry.oid,
      );
      if (registrationErrors) {
        owner.metrics.push({
          id: "remd-registration-errors",
          name: "Отказы регистрации СЭМД",
          fact: registrationErrors.count,
          previous: null,
          plan: null,
          unit: " ошибок",
          date: errorCategories.period.split("–").at(-1) ?? errorCategories.period,
          period: errorCategories.period,
          count: null,
          volume: null,
          applicable: true,
          affectsPriority: false,
          passed: null,
          persistent: false,
          adverseChange: false,
          score: null,
          detail: registrationErrors.topCategories
            .map(
              (category) =>
                `${category.name} — ${format(category.count, 0)}`,
            )
            .join("; "),
          status: "reference",
        });
      }
    });
    // Оперативный 500+ используется в заслушиваниях как текущий контроль,
    // но не подменяет закрытый месячный рейтинг и не влияет на индекс приоритета.
    byOrg.forEach((owner) => {
      Object.entries(physicianWeeklySnapshot.datasets)
        .filter(([id]) => id.startsWith("doctor500_"))
        .forEach(([id, rows]) => {
          if (!applicableForRegistry(owner.registry, id)) return;
          const current = rows.find((item) => item.oid === owner.registry.oid);
          const monthlyName = physicianMetrics.datasets[id]?.name ?? id;
          owner.metrics.push({
            id: `operational500_${id}`,
            name: `${monthlyName} — оперативный контроль`,
            fact: current?.fact ?? null,
            previous: null,
            plan: null,
            unit: "%",
            date: physicianWeeklySnapshot.periods?.[id]?.date ?? physicianWeeklySnapshot.date,
            period: physicianWeeklySnapshot.periods?.[id]?.period ?? physicianWeeklySnapshot.period,
            count: current?.count ?? null,
            volume: current?.volume ?? null,
            applicable: true,
            affectsPriority: false,
            passed: null,
            persistent: false,
            adverseChange: false,
            score: null,
            detail: current?.sourceWarning ?? (current
              ? "Оперативный срез 500+; нет предыдущего сопоставимого недельного значения. В месячный рейтинг не включается."
              : "Нет данных в оперативном срезе; отсутствие строки не считается невыполнением."),
            status: "reference",
          });
        });
    });

    const regionalDenominators = new Map<string, number>();
    byOrg.forEach(({ metrics }) =>
      metrics.forEach((metric) => {
        if (metric.affectsPriority && maxHearingDeficit(metric.id, metric.fact, metric.plan, metric.applicable)) {
          regionalDenominators.set(metric.id, (regionalDenominators.get(metric.id) ?? 0) + (metric.plan ?? 0));
        }
        if (
          isOperationalHearingMetric(metric.id) &&
          metric.affectsPriority &&
          metric.unit === "%" &&
          metric.volume !== null &&
          metric.volume > 0 &&
          metric.count !== null &&
          metric.plan !== null &&
          metric.plan >= 0
        ) {
          regionalDenominators.set(
            metric.id,
            (regionalDenominators.get(metric.id) ?? 0) + metric.volume,
          );
        }
      }),
    );
    const withDeficits = [...byOrg.values()].map(({ registry, metrics: sourceMetrics }) => ({
      registry,
      metrics: sourceMetrics.map((metric) => {
        const maxDeficit = metric.affectsPriority
          ? maxHearingDeficit(metric.id, metric.fact, metric.plan, metric.applicable)
          : null;
        if (maxDeficit) {
          const regionalPlan = regionalDenominators.get(metric.id) ?? 0;
          return { ...metric, ...maxDeficit, regionalDenominator: regionalPlan,
            regionalContribution: regionalPlan > 0 ? maxDeficit.deficitCount / regionalPlan * 100 : 0 };
        }
        const regionalDenominator = regionalDenominators.get(metric.id) ?? null;
        if (
          !isOperationalHearingMetric(metric.id) ||
          regionalDenominator === null ||
          metric.volume === null ||
          metric.count === null ||
          metric.plan === null
        )
          return { ...metric, regionalContribution: null };
        const targetCount = (metric.plan / 100) * metric.volume;
        const deficitCount = Math.max(0, targetCount - metric.count);
        return {
          ...metric,
          targetCount,
          deficitCount,
          regionalDenominator,
          regionalContribution: (deficitCount / regionalDenominator) * 100,
        };
      }),
    }));
    const regionalDeficits = new Map<string, number>();
    withDeficits.forEach(({ metrics }) =>
      metrics.forEach((metric) => {
        if ((metric.deficitCount ?? 0) > 0)
          regionalDeficits.set(
            metric.id,
            (regionalDeficits.get(metric.id) ?? 0) + (metric.deficitCount ?? 0),
          );
      }),
    );
    const activeMetricWeightByBlock = new Map<HearingBlockCode, number>();
    operationalHearingMetric.forEach((config, id) => {
      if ((regionalDeficits.get(id) ?? 0) <= 0) return;
      activeMetricWeightByBlock.set(
        config.block,
        (activeMetricWeightByBlock.get(config.block) ?? 0) + config.weight,
      );
    });
    const prepared = withDeficits.map(({ registry, metrics: sourceMetrics }) => {
      const metrics = sourceMetrics.map((metric) => {
        const config = operationalHearingMetric.get(metric.id);
        const regionalDeficit = regionalDeficits.get(metric.id) ?? 0;
        const activeMetricWeight = config
          ? activeMetricWeightByBlock.get(config.block) ?? 0
          : 0;
        if (!config || regionalDeficit <= 0 || activeMetricWeight <= 0)
          return { ...metric, deficitShare: null, weightedImpact: metric.affectsPriority && metric.fact !== null ? 0 : null };
        const deficitShare = ((metric.deficitCount ?? 0) / regionalDeficit) * 100;
        return {
          ...metric,
          deficitShare,
          weightedImpact:
            deficitShare * config.blockWeight * (config.weight / activeMetricWeight),
        };
      });
      const affecting = metrics.filter(
        (metric) => metric.affectsPriority,
      );
      const failed = affecting.filter((metric) => metric.passed === false);
      const missing = metrics.filter(
        (metric) => metric.affectsPriority && metric.status === "missing",
      );
      const persistentCount = failed.filter(
        (metric) => metric.persistent,
      ).length;
      const quantityGap = affecting.reduce(
        (sum, metric) => sum + (metric.deficitCount ?? 0),
        0,
      );
      const operationalImpact = affecting.reduce(
        (sum, metric) => sum + (metric.weightedImpact ?? 0),
        0,
      );
      const monthlyMetrics = metrics.filter(
        (metric) =>
          isMonthlyWorkforceMetric(metric.id) &&
          !metric.id.startsWith("operational500_") &&
          metric.applicable &&
          metric.plan !== null,
      );
      const monthlyFailed = monthlyMetrics.filter(
        (metric) => metric.status === "bad" || metric.status === "missing",
      );
      const failedBlocks = new Set(
        failed
          .map((metric) => operationalHearingMetric.get(metric.id)?.block)
          .filter((block): block is HearingBlockCode => Boolean(block)),
      ).size;
      const deficits = failed.map((metric) => 100 - (metric.score ?? 0));
      const severity = deficits.length
        ? Math.max(...deficits) * 0.6 +
          (deficits.reduce((sum, value) => sum + value, 0) / deficits.length) *
            0.4
        : 0;
      return {
        registry,
        metrics,
        affecting,
        failed,
        missing,
        monthlyMetrics,
        monthlyFailed,
        failedBlocks,
        persistentCount,
        quantityGap,
        operationalImpact,
        severity,
      };
    });
    const maxLog = Math.max(
      1,
      ...prepared.map((item) => Math.log1p(item.quantityGap)),
    );
    const maxImpact = Math.max(1, ...prepared.map((item) => item.operationalImpact));
    const impactRanks = new Map(
      [...prepared]
        .sort((a, b) => b.operationalImpact - a.operationalImpact)
        .map((item, index) => [item.registry.oid, index + 1]),
    );
    return prepared
      .map(
        ({
          registry,
          metrics,
          affecting,
          failed,
          missing,
          monthlyMetrics,
          monthlyFailed,
          failedBlocks,
          persistentCount,
          quantityGap,
          operationalImpact,
          severity,
        }) => {
          const failedCount = failed.length;
          const persistence = failedCount
            ? (persistentCount / failedCount) * 100
            : 0;
          const breadth = (failedCount / Math.max(1, affecting.length)) * 100;
          const scale = (Math.log1p(quantityGap) / maxLog) * 100;
          const adverse = failed.filter(
            (metric) => metric.adverseChange,
          ).length;
          const decline = failedCount ? (adverse / failedCount) * 100 : 0;
          const impactNormalized = (operationalImpact / maxImpact) * 100;
          const priority =
            impactNormalized * hearingPriorityPolicy.scoreWeights.impact +
            persistence * hearingPriorityPolicy.scoreWeights.persistence +
            decline * hearingPriorityPolicy.scoreWeights.decline +
            breadth * hearingPriorityPolicy.scoreWeights.breadth;
          const impactRank = impactRanks.get(registry.oid) ?? prepared.length;
          const zeroCritical = failed.some(
            (metric) => metric.fact === 0 && metric.plan !== null && metric.plan > 0,
          );
          const level: HearingRow["level"] =
            impactRank <= hearingPriorityPolicy.mandatory.impactRank ||
            (impactRank <= hearingPriorityPolicy.mandatory.extendedImpactRank &&
              (persistentCount > 0 || adverse > 0)) ||
            persistentCount >= hearingPriorityPolicy.mandatory.persistentFailures ||
            failedBlocks >= hearingPriorityPolicy.mandatory.failedBlocks ||
            zeroCritical ||
            missing.length >= hearingPriorityPolicy.mandatory.missingMetrics
              ? "mandatory"
              : "control";
          const order = { bad: 0, missing: 1, good: 2, reference: 3 };
          const ordered = [...metrics].sort(
            (a, b) =>
              order[a.status] - order[b.status] ||
              (a.score ?? 101) - (b.score ?? 101) ||
              a.name.localeCompare(b.name, "ru"),
          );
          return {
            key: registry.oid,
            name: registry.shortName,
            type: registry.type,
            priority,
            severity,
            persistence,
            breadth,
            scale,
            decline,
            failedCount,
            persistentCount,
            missingCount: missing.length,
            dataCount: metrics.filter((metric) => metric.fact !== null).length,
            total: affecting.length,
            coverage:
              ((affecting.length - missing.length) /
                Math.max(1, affecting.length)) *
              100,
            quantityGap,
            regionalContribution: operationalImpact,
            operationalImpact,
            impactRank,
            failedBlocks,
            monthlyFailedCount: monthlyFailed.length,
            monthlyTotal: monthlyMetrics.length,
            monthlyScore: monthlyMetrics.length
              ? Math.min(...monthlyMetrics.map((metric) => metric.score ?? 0))
              : 0,
            monthlyMainProblem:
              [...monthlyFailed].sort(
                (a, b) => (a.score ?? -1) - (b.score ?? -1),
              )[0] ?? null,
            snapshotPotential: null,
            currentPotential: operationalImpact,
            potentialChange: null,
            affecting,
            mainProblem:
              [...affecting].sort(
                (a, b) => (b.weightedImpact ?? 0) - (a.weightedImpact ?? 0),
              )[0] ??
              null,
            level,
            heard: heardOrganizationOids.has(registry.oid),
            metrics: ordered,
          };
        },
      )
      .sort(
        (a, b) =>
          b.priority - a.priority ||
          b.operationalImpact - a.operationalImpact ||
          b.failedCount - a.failedCount ||
          a.name.localeCompare(b.name, "ru"),
      );
  }, []);
  // Keep the hearing queues and their counts unchanged; the directory is broader.
  const hearingRows = useMemo(
    () => hearingProfiles.filter((row) => row.failedCount > 0 || row.monthlyFailedCount > 0 || row.heard),
    [hearingProfiles],
  );
  const hearingImpactSummary = useMemo(() => {
    const ranked = hearingRows
      .filter((row) => row.operationalImpact > 0)
      .sort((a, b) => b.operationalImpact - a.operationalImpact);
    const total = ranked.reduce((sum, row) => sum + row.regionalContribution, 0);
    const topTen = ranked.slice(0, 10);
    const topTenContribution = topTen.reduce(
      (sum, row) => sum + row.regionalContribution,
      0,
    );
    const severeLowImpact = hearingRows.filter(
      (row) => row.failedCount >= 3 && row.regionalContribution < 0.1,
    );
    return {
      total,
      topTen,
      topTenContribution,
      topTenShare: total > 0 ? (topTenContribution / total) * 100 : 0,
      severeLowImpact,
    };
  }, [hearingRows]);
  const hearingTypes = useMemo(
    () => [
      "Все типы МО",
      ...Array.from(new Set(hearingProfiles.map((row) => row.type))).sort((a, b) =>
        a.localeCompare(b, "ru"),
      ),
    ],
    [hearingProfiles],
  );
  const visibleHearingRows = useMemo(
    () => {
      const rows = (hearingQueue === "all" ? hearingProfiles : hearingRows).filter((row) => {
        const matchesQueue =
          hearingQueue === "all" || (hearingQueue === "heard"
            ? row.heard
            : hearingQueue === "monthly"
              ? !row.heard && row.monthlyFailedCount > 0
              : !row.heard && row.failedCount > 0);
        const matchesLevel =
          hearingQueue === "all" || hearingQueue === "heard" ||
          hearingLevel === "all" ||
          row.level === hearingLevel;
        return (
          matchesQueue &&
          matchesLevel &&
          (hearingType === "Все типы МО" || row.type === hearingType) &&
          hearingQuery.toLocaleLowerCase("ru").split(/[\s.,№«»"\-]+/u).filter(Boolean).every((token) =>
            `${row.name} ${cleanMoName(row.name)} ${displayMoName(row.name, row.key)} ${row.key}`.toLocaleLowerCase("ru").includes(token),
          )
        );
      });
      if (hearingQueue === "all") return rows.sort((a, b) => a.name.localeCompare(b.name, "ru"));
      if (hearingQueue === "monthly")
        return rows.sort(
          (a, b) =>
            b.monthlyFailedCount - a.monthlyFailedCount ||
            a.monthlyScore - b.monthlyScore ||
            a.name.localeCompare(b.name, "ru"),
        );
      return rows;
    },
    [hearingProfiles, hearingRows, hearingQueue, hearingLevel, hearingType, hearingQuery],
  );
  const unionRatingRows = useMemo(
    () => buildUnionRating(ratingRows),
    [ratingRows],
  );
  const ratingTypes = useMemo(
    () =>
      Array.from(new Set(ratingRows.map((r) => r.type))).sort((a, b) =>
        a.localeCompare(b, "ru"),
      ),
    [ratingRows],
  );
  const [ratingView, setRatingView] = useState<"types" | "unions">("types");
  const [ratingType, setRatingType] = useState("Центральные районные больницы");
  const [ratingQuery, setRatingQuery] = useState("");
  const [ratingSortKey, setRatingSortKey] = useState<RatingSortKey>("place");
  const [ratingSortDirection, setRatingSortDirection] =
    useState<SortDirection>("asc");
  const [waybillQuery, setWaybillQuery] = useState("");
  const [waybillStatus, setWaybillStatus] = useState("all");
  const [waybillOrganizationScope, setWaybillOrganizationScope] = useState("core");
  const [waybillMode, setWaybillMode] = useState<"week" | "month">("week");
  const [waybillSortKey, setWaybillSortKey] =
    useState<WaybillSortKey>("movementShare");
  const [waybillSortDirection, setWaybillSortDirection] =
    useState<SortDirection>("desc");
  const federalRows = useMemo(
    () =>
      federalControl[federalSet].filter((row) => {
        const zone = assessFederalSummaryPlan(row).zone;
        const displayStatus = federalDisplayStatus(zone);
        const statusMatches =
          federalStatus === "all" ||
          (federalStatus === "except-contract"
            ? zone !== "other"
            : displayStatus === federalStatus);
        return (
          statusMatches &&
          (row.id + " " + row.name + " " + row.type)
            .toLowerCase()
            .includes(federalQuery.toLowerCase())
        );
      }),
    [federalSet, federalStatus, federalQuery],
  );

  const federalPlanAll = useMemo(
    () => federalControl[federalSet]
      .filter((row) => row.type !== "Компонент")
      .map((row) => ({ row, assessment: assessFederalSummaryPlan(row) })),
    [federalSet],
  );
  const federalPlanEligible = useMemo(() => {
    const selectedIds = new Set(federalRows.map((row) => row.id));
    return federalPlanAll.filter((item) => selectedIds.has(item.row.id));
  }, [federalPlanAll, federalRows]);
  const federalPlanCounts = useMemo(() => countFederalPlanBands(federalPlanEligible), [federalPlanEligible]);
  const showFederalReference = federalPlanAll.some((item) => item.assessment.zone === "reference");
  const switchFederalSet = (next: typeof federalSet) => {
    setFederalSet(next);
    if (federalStatus === "Справочно") setFederalStatus("all");
    if (federalPlanBand === "reference") setFederalPlanBand("all");
  };
  const federalPlanVisible = useMemo(() => {
    const rank: Record<FederalPlanZone, number> = {
      critical: 0, lag: 1, near: 2, achieved: 3, other: 4, reference: 5,
    };
    return federalPlanEligible
      .filter((item) => federalPlanBand === "all" || item.assessment.zone === federalPlanBand)
      .sort((a, b) =>
        rank[a.assessment.zone] - rank[b.assessment.zone] ||
        (a.assessment.score ?? -1) - (b.assessment.score ?? -1) ||
        a.row.id.localeCompare(b.row.id, "ru", { numeric: true }),
      );
  }, [federalPlanEligible, federalPlanBand]);
  const unifiedCatalog = useMemo<UnifiedRow[]>(() => {
    const rows: UnifiedRow[] = [];
    const byRegional = new Map<string, UnifiedRow>();
    (["agreement", "collegium"] as const).forEach((set) =>
      federalControl[set].forEach((row) => {
        if (row.regionalId) {
          if (!byRegional.has(row.regionalId)) {
            const item = {
              key: `regional-${row.regionalId}`,
              name: row.name,
              scope: "РФ и РТ" as const,
              federal: row,
              regionalId: row.regionalId,
            };
            byRegional.set(row.regionalId, item);
            rows.push(item);
          }
        } else
          rows.push({
            key: `rf-${set}-${row.id}`,
            name: row.name,
            scope: "РФ",
            federal: row,
          });
      }),
    );
    const controlled = new Set(byRegional.keys());
    liveIndicators
      .filter((item) => !controlled.has(item.id))
      .forEach((item) =>
        rows.push({
          key: `regional-${item.id}`,
          name: item.name,
          scope: "РТ",
          regionalId: item.id,
        }),
      );
    return rows;
  }, []);
  const unifiedRows = useMemo(
    () =>
      unifiedCatalog.filter((row) => {
        const scopeMatch =
          unifiedScope === "all" ||
          (unifiedScope === "rf" && row.scope !== "РТ") ||
          (unifiedScope === "rt" && row.scope !== "РФ") ||
          (unifiedScope === "both" && row.scope === "РФ и РТ");
        return (
          scopeMatch &&
          (row.name + " " + row.scope)
            .toLowerCase()
            .includes(unifiedQuery.toLowerCase())
        );
      }),
    [unifiedCatalog, unifiedScope, unifiedQuery],
  );
  const selectedUnified =
    unifiedCatalog.find((row) => row.key === unifiedSelected) ??
    unifiedCatalog[0];
  const selectedUnifiedIndicator = selectedUnified?.regionalId
    ? calculatedIndicatorById[selectedUnified.regionalId]
    : undefined;
  const selectedUnifiedDataset = selectedUnified?.regionalId
    ? moData[selectedUnified.regionalId]
    : undefined;
  const extendedCatalog = useMemo<ExtendedCardItem[]>(() => {
    const collegiumByKey = new Map(
      federalControl.collegium.map((row) => [strictIndicatorKey(row), row]),
    );
    const used = new Set<string>();
    const agreement = federalControl.agreement.map((row) => {
      const key = strictIndicatorKey(row),
        collegium = collegiumByKey.get(key);
      if (collegium) used.add(key);
      return {
        key: `agreement-${row.id}`,
        row,
        source: "agreement" as const,
        collegium,
      };
    });
    const collegium = federalControl.collegium
      .filter((row) => !used.has(strictIndicatorKey(row)))
      .map((row) => ({
        key: `collegium-${row.id}`,
        row,
        source: "collegium" as const,
      }));
    return [...agreement, ...collegium];
  }, []);
  const extendedRegionalFactPercent = (item: ExtendedCardItem) => {
    const { row } = item;
    if (row.regionalManualStatus === "reference" && !federalPreliminaryFrloz(row)) return null;
    const regional = row.regionalId
      ? calculatedIndicatorById[row.regionalId]
      : undefined;
    if (regional?.unit === "%") return regional.fact;
    const regionalSourceRow =
      item.source === "collegium" ? row : (item.collegium ?? row);
    const metric = regionalSourceRow.regionalFact
      ? federalMetric(regionalSourceRow.regionalFact)
      : null;
    return metric?.unit === "%" ? metric.value : null;
  };
  const extendedRows = useMemo(
    () =>
      extendedCatalog.filter((item) => {
        const { row } = item;
        const category = federalCategory(row),
          status = regionalControlStatus(row, item.collegium),
          regionalFactPercent = extendedRegionalFactPercent(item);
        const factRangeMatches =
          extendedFactRange === "all" ||
          (regionalFactPercent !== null &&
            (extendedFactRange === "lt50"
              ? regionalFactPercent < 50
              : extendedFactRange === "50to70"
                ? regionalFactPercent >= 50 && regionalFactPercent < 70
                : regionalFactPercent >= 70 && regionalFactPercent < 90));
        return (
          (extendedCategory === "all" || category === extendedCategory) &&
          (extendedStatusFilter === "all" ||
            (extendedStatusFilter === "exceptContract"
              ? status !== "contract"
              : status === extendedStatusFilter)) &&
          factRangeMatches &&
          (row.id + " " + row.name + " " + (item.collegium?.id ?? ""))
            .toLowerCase()
            .includes(unifiedQuery.toLowerCase())
        );
      }),
    [
      extendedCatalog,
      extendedCategory,
      extendedFactRange,
      extendedStatusFilter,
      unifiedQuery,
    ],
  );
  const extendedAgreementRows = extendedRows.filter(
    (item) => item.source === "agreement",
  );
  const extendedCollegiumRows = extendedRows.filter(
    (item) => item.source === "collegium",
  );
  const extendedStats = useMemo(
    () =>
      extendedCatalog.reduce(
        (acc, item) => {
          acc[regionalControlStatus(item.row, item.collegium)]++;
          return acc;
        },
        { achieved: 0, notAchieved: 0, contract: 0, reference: 0, noData: 0 },
      ),
    [extendedCatalog],
  );
  const extendedFederalAchieved = {
    agreement: federalControl.agreement.filter(
      (row) => row.status === "Достигнут",
    ).length,
    collegium: federalControl.collegium.filter(
      (row) => row.status === "Достигнут",
    ).length,
  };
  const selectedFederalDetail = federalDetailCatalog.find((item) => item.key === federalDetailKey);
  const selectedFederalAssessment = selectedFederalDetail ? assessFederalSummaryPlan(selectedFederalDetail.row) : null;
  const chooseDetailMetric = (key: string) => {
    if (key === "errors") {
      setFederalDetailKey(null);
      setTab("remdErrors");
      setShowMatrixSections(false);
      setDynamicsMode("operational");
      return;
    }
    if (key.startsWith("federal:")) {
      setFederalDetailKey(key);
      if (key === "federal:agreement:1") setShowMatrixSections(true);
    } else {
      setFederalDetailKey(null);
      setMatrixMetric(key);
    }
    setDynamicsMode("operational");
  };
  const openExtendedMetric = (row: FederalControlRow, source = federalSet) => {
    setExtendedReturn({ point: row.id, scrollY: window.scrollY });
    const target = federalMetricTarget(row, source, metricIds);
    chooseDetailMetric(target);
    setMetricQuery("");
    setTab("matrix");
    setShowMatrixSections(target === "federal:agreement:1");
    window.scrollTo({ top: 0, behavior: "auto" });
  };
  const returnToExtended = () => {
    const saved = extendedReturn;
    setTab("unified");
    setShowMatrixSections(false);
    setTimeout(
      () => window.scrollTo({ top: saved?.scrollY ?? 0, behavior: "auto" }),
      0,
    );
    setExtendedReturn(null);
  };
  const federalSummaryStats = useMemo(() => {
    let federalAchieved = 0,
      regionalAchieved = 0,
      regionalNotAchieved = 0,
      contract = 0,
      noData = 0,
      improved = 0,
      worsened = 0;
    federalControl[federalSet].forEach((row) => {
      if (row.status === "Достигнут") federalAchieved += 1;
      const regionalStatus = regionalControlStatus(row);
      if (regionalStatus === "achieved") regionalAchieved += 1;
      else if (regionalStatus === "notAchieved") regionalNotAchieved += 1;
      else if (regionalStatus === "noData") noData += 1;
      if (regionalStatus === "contract") contract += 1;
      const regional = row.regionalId
        ? calculatedIndicatorById[row.regionalId]
        : undefined;
      if (regional) {
        if (regional.trend !== null && regional.trend !== 0) {
          const isImprovement = regional.reverse
            ? regional.trend < 0
            : regional.trend > 0;
          if (isImprovement) improved += 1;
          else worsened += 1;
        }
      }
    });
    return {
      total: federalControl[federalSet].length,
      federalAchieved,
      regionalAchieved,
      regionalNotAchieved,
      contract,
      noData,
      improved,
      worsened,
    };
  }, [federalSet]);
  const currentRating = useMemo(
    () =>
      ratingRows
        .filter((r) => r.type === ratingType)
        .sort(
          (a, b) =>
            (b.score ?? -Infinity) - (a.score ?? -Infinity) ||
            b.coverage - a.coverage ||
            a.name.localeCompare(b.name, "ru"),
        ),
    [ratingRows, ratingType],
  );
  const rankedCurrent = useMemo(
    () => currentRating.filter((r) => r.score !== null),
    [currentRating],
  );
  const visibleRating = useMemo(() => {
    const place = new Map(
      rankedCurrent.map((row, index) => [row.key, index + 1]),
    );
    const value = (row: RankRow) => {
      if (ratingSortKey === "place") return place.get(row.key) ?? Infinity;
      if (ratingSortKey === "name")
        return cleanMoName(row.name).toLocaleLowerCase("ru");
      if (ratingSortKey === "score") return row.score ?? -Infinity;
      if (
        ratingSortKey === "care" ||
        ratingSortKey === "services" ||
        ratingSortKey === "readiness"
      )
        return row.blocks[ratingSortKey] ?? -Infinity;
      if (ratingSortKey === "passed")
        return row.passed / Math.max(1, row.total);
      if (ratingSortKey === "change") return row.change ?? -Infinity;
      if (ratingSortKey === "coverage") return row.coverage;
      return row.score === null
        ? -1
        : row.score >= 95
          ? 2
          : row.score >= 80
            ? 1
            : 0;
    };
    return currentRating
      .filter((r) => r.name.toLowerCase().includes(ratingQuery.toLowerCase()))
      .sort((a, b) => {
        const av = value(a),
          bv = value(b);
        const compared =
          typeof av === "string" && typeof bv === "string"
            ? av.localeCompare(bv, "ru")
            : Number(av) - Number(bv);
        return (
          (ratingSortDirection === "asc" ? compared : -compared) ||
          a.name.localeCompare(b.name, "ru")
        );
      });
  }, [
    currentRating,
    rankedCurrent,
    ratingQuery,
    ratingSortKey,
    ratingSortDirection,
  ]);
  const setRatingSort = (key: RatingSortKey) => {
    if (ratingSortKey === key)
      setRatingSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setRatingSortKey(key);
      setRatingSortDirection(
        key === "place" || key === "name" ? "asc" : "desc",
      );
    }
  };
  const waybillRows = useMemo(
    () => excludeWaybillGroupsWithoutTransport(
      filterWaybillOrganizations(
        waybillMode === "week"
          ? electronicWaybillWeekly.current.rows
          : electronicWaybill.rows,
        waybillOrganizationScope,
      ),
    ),
    [waybillMode, waybillOrganizationScope],
  );
  const waybillMovementDelta =
    (electronicWaybillWeekly.current.systemSummary.vehiclesWithMovement /
      Math.max(1, electronicWaybillWeekly.current.systemSummary.vehicles)) * 100 -
    (electronicWaybillWeekly.previous.systemSummary.vehiclesWithMovement /
      Math.max(1, electronicWaybillWeekly.previous.systemSummary.vehicles)) * 100;
  const waybillCoverageDelta =
    (electronicWaybillWeekly.current.systemSummary.vehiclesWithWaybills /
      Math.max(1, electronicWaybillWeekly.current.systemSummary.vehicles)) * 100 -
    (electronicWaybillWeekly.previous.systemSummary.vehiclesWithWaybills /
      Math.max(1, electronicWaybillWeekly.previous.systemSummary.vehicles)) * 100;
  const previousWaybillByName = useMemo(
    () =>
      new Map(
        electronicWaybillWeekly.previous.rows.map((row) => [
          row.name,
          row,
        ]),
      ),
    [],
  );
  const waybillZone = (row: WaybillRow) =>
    row.vehicles === 0
      ? "noFleet"
      : waybillUnrecordedMovement(row) === null
        ? "invalid"
        : row.moved === 0
        ? "noMovement"
        : (row.movementShare ?? 0) >= 80
          ? "stable"
          : (row.movementShare ?? 0) >= 30
            ? "partial"
            : "low";
  const waybillComparable = useMemo(
    () => waybillRows.filter((row) => row.vehicles > 0 && waybillUnrecordedMovement(row) !== null),
    [waybillRows],
  );
  const waybillLeaders = useMemo(
    () =>
      [...waybillComparable]
        .sort(
          (a, b) =>
            b.moved - a.moved ||
            (b.movementShare ?? -1) - (a.movementShare ?? -1) ||
            b.vehicles - a.vehicles ||
            cleanMoName(a.name).localeCompare(cleanMoName(b.name), "ru"),
        )
        .slice(0, 10),
    [waybillComparable],
  );
  // Regional impact is measured by share of ALL regional vehicles without
  // recorded movement; a persistent zero is supplementary information only.
  const waybillRegionalVehicles = waybillMode === "week"
    ? electronicWaybillWeekly.current.systemSummary.vehicles
    : electronicWaybill.summary.vehicles;
  const waybillAttention = useMemo(
    () => rankWaybillByRegionalImpact(waybillComparable, waybillRegionalVehicles),
    [waybillComparable, waybillRegionalVehicles],
  );
  const waybillZones = useMemo(
    () => ({
      stable: waybillRows.filter((r) => waybillZone(r) === "stable").length,
      partial: waybillRows.filter((r) => waybillZone(r) === "partial").length,
      low: waybillRows.filter((r) => waybillZone(r) === "low").length,
      noMovement: waybillRows.filter((r) => waybillZone(r) === "noMovement")
        .length,
    }),
    [waybillRows],
  );
  const waybillSignals = useMemo(
    () => [
      {
        label: "Некорректные данные: ТС с движением больше всего ТС",
        rows: waybillRows.filter((r) => r.moved > r.vehicles),
      },
      {
        label: "Путевые листы есть, движения нет",
        rows: waybillRows.filter((r) => r.waybills > 0 && r.moved === 0),
      },
      {
        label: "Автопарк есть, активных водителей нет",
        rows: waybillRows.filter(
          (r) => r.vehicles > 0 && r.driversWithWaybills === 0,
        ),
      },
      {
        label: "Активных водителей больше зарегистрированных",
        rows: waybillRows.filter((r) => r.driversWithWaybills > r.drivers),
      },
      {
        label: "Движение прекратилось за неделю",
        rows:
          waybillMode === "week"
            ? waybillRows.filter(
                (r) =>
                  r.vehicles > 0 &&
                  r.moved === 0 &&
                  (previousWaybillByName.get(r.name)?.moved ?? 0) > 0,
              )
            : [],
      },
    ],
    [waybillRows, waybillMode, previousWaybillByName],
  );
  const visibleWaybillRows = useMemo(() => {
    const value = (row: WaybillRow) => {
      if (waybillSortKey === "name")
        return cleanMoName(row.name).toLocaleLowerCase("ru");
      if (waybillSortKey === "status")
        return (
          { stable: 4, partial: 3, low: 2, noMovement: 1, noFleet: 0, invalid: -1 }[
            waybillZone(row)
          ] ?? 0
        );
      if (waybillSortKey === "weekDelta") {
        const previous = previousWaybillByName.get(row.name);
        return previous &&
          waybillUnrecordedMovement(row) !== null &&
          waybillUnrecordedMovement(previous) !== null &&
          previous.movementShare !== null &&
          row.movementShare !== null
          ? row.movementShare - previous.movementShare
          : -Infinity;
      }
      if (waybillSortKey === "movementShare" && waybillZone(row) === "invalid") return -Infinity;
      return row[waybillSortKey] ?? -Infinity;
    };
    return waybillRows
      .filter(
        (row) =>
          cleanMoName(row.name)
            .toLocaleLowerCase("ru")
            .includes(waybillQuery.toLocaleLowerCase("ru")) &&
          (waybillStatus === "all" || waybillZone(row) === waybillStatus),
      )
      .sort((a, b) => {
        const av = value(a),
          bv = value(b);
        const compared =
          typeof av === "string" && typeof bv === "string"
            ? av.localeCompare(bv, "ru")
            : Number(av) - Number(bv);
        return (
          (waybillSortDirection === "asc" ? compared : -compared) ||
          cleanMoName(a.name).localeCompare(cleanMoName(b.name), "ru")
        );
      });
  }, [
    waybillRows,
    waybillQuery,
    waybillStatus,
    waybillSortKey,
    waybillSortDirection,
    previousWaybillByName,
  ]);
  const setWaybillSort = (key: WaybillSortKey) => {
    if (waybillSortKey === key)
      setWaybillSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setWaybillSortKey(key);
      setWaybillSortDirection(key === "name" ? "asc" : "desc");
    }
  };
  const groups = [
    "Все направления",
    ...Array.from(new Set(liveIndicators.map((i) => i.group))),
  ];
  // Annual MAX facts have not been recalculated using SEMD40. Keep the approved plans, not an incomparable fact.
  const summaryIndicators = liveIndicators.map((i) => ["tmkMax", "elnMax"].includes(i.id) ? { ...i, fact: null, quantity: undefined, quantityLabel: undefined, trend: null, lag: null, date: "годовой факт не используется в декабрьском контроле" } : i);
  const filtered = summaryIndicators.filter(
    (i) => group === "Все направления" || i.group === group,
  );
  const planned = summaryIndicators.filter((i) => i.plan !== null && i.fact !== null);
  const achieved = planned.filter(
    (i) => statusFor(i.fact, i.plan, Boolean(i.reverse)) === "good",
  ).length;
  const selectedDataset = dynamicsMode === "operational" && !isPhysicianMetric(matrixMetric)
    ? selectOperationalComparison(
        moData[matrixMetric],
        activeOperationalHistory[matrixMetric] ?? [],
      ) as MoDataset
    : moData[matrixMetric];
  // Two attachment indicators share the same pool of incoming EPGU applications.
  // This is only the increment in submitted cumulative requests, never a sum
  // of the two indicator numerators.
  // Incoming applications compare the latest accepted raw source cuts, even
  // when the general operational trend requires at least five days.
  const isAttachmentMetric = matrixMetric === "egpu" || matrixMetric === "egpu2days";
  // Compare original regional cuts before filtering active organization rows.
  const attachmentSourceDataset = moDataRaw[matrixMetric];
  // An independent dated field from PR_2. Never substitute it into the
  // numerator/denominator of a different accepted operational snapshot.
  const showAttachmentOverTwoDays = matrixMetric === "egpu2days" && dynamicsMode === "operational";
  const attachmentOverTwoDaysByOid = attachmentOverTwoDaysSource.byOid as Record<string, { submitted: number; timely: number; sourceValue: number }>;
  const attachmentInflow = isAttachmentMetric
    ? estimateAttachmentInflow(attachmentSourceDataset)
    : null;
  const attachmentMoInflow = isAttachmentMetric
    ? buildAttachmentMoInflow(attachmentSourceDataset, attachmentVolumeSnapshotsRaw)
    : null;
  const preventiveTransition = matrixMetric === "semd228";
  const selectedGuidance = guidance[matrixMetric];
  const selectedMethodology = methodologies.find(
    (methodology) => methodology.id === matrixMetric,
  );
  const isCountMetric = selectedDataset.mode === "count";
  const isPresenceMetric = selectedDataset.mode === "presence";
  const isMaxMetric =
    matrixMetric === "visitMax" || matrixMetric === "tmkMaxCount" || matrixMetric === "elnMaxCount";
  const isOperationalPhysician500 =
    dynamicsMode === "operational" &&
    matrixMetric.startsWith("doctor500_") &&
    Boolean(physicianWeeklySnapshot.summary[matrixMetric]);
  // The closed monthly physician data are unchanged. Operational mode uses
  // the individual October snapshot for doctorsAll, doctorsLevel3 and 500+.
  const isOperationalPhysicianSnapshot =
    dynamicsMode === "operational" &&
    isPhysicianMetric(matrixMetric) &&
    matrixMetric !== "doctorsAll" &&
    Boolean(physicianWeeklySnapshot.summary[matrixMetric]);
  const physicianPeriod = physicianWeeklySnapshot.periods?.[matrixMetric];
  const physicianPreviousPeriod = physicianWeeklySnapshot.previousPeriods?.[matrixMetric];
  const physicianCurrentSummary = physicianWeeklySnapshot.summary[matrixMetric];
  const physicianPreviousSummary = physicianWeeklySnapshot.previousSummary?.[matrixMetric];
  const physicianComparison = isOperationalPhysicianSnapshot
    ? selectOperationalComparison({
        date: physicianPeriod?.date ?? physicianWeeklySnapshot.date,
        period: physicianPeriod?.period ?? physicianWeeklySnapshot.period,
        previousDate: physicianPreviousPeriod?.date ?? physicianWeeklySnapshot.previousDate,
        previousPeriod: physicianPreviousPeriod?.period ?? physicianWeeklySnapshot.previousPeriod,
        previousNumerator: physicianPreviousSummary?.numerator,
        previousDenominator: physicianPreviousSummary?.denominator,
        rows: (physicianWeeklySnapshot.datasets[matrixMetric] ?? []).map((row) => ({
          ...row,
          previous: physicianWeeklySnapshot.previousDatasets?.[matrixMetric]?.find((old) => old.oid === row.oid)?.fact ?? null,
        })),
      }, activeOperationalHistory[matrixMetric] ?? [])
    : null;
  const physicianOperationalSummary = isOperationalPhysicianSnapshot
    ? physicianCurrentSummary
    : null;
  const physicianOperationalPreviousSummary = isOperationalPhysicianSnapshot
    ? physicianComparison?.previousDenominator && physicianComparison.previousNumerator != null
      ? { numerator: physicianComparison.previousNumerator,
          denominator: physicianComparison.previousDenominator,
          fact: physicianComparison.previousNumerator / physicianComparison.previousDenominator * 100 }
      : null
    : null;
  const previousPhysicianOperationalRows = isOperationalPhysicianSnapshot
    ? (physicianComparison?.rows ?? []).filter((row) => row.previous != null)
        .map((row) => ({ ...row, fact: row.previous as number }))
    : [];
  const previousPhysicianOperationalByOid = new Map(
    previousPhysicianOperationalRows.map((row) => [row.oid, row]),
  );
  const physicianOperationalRows: MoRow[] = isOperationalPhysicianSnapshot
    ? (physicianWeeklySnapshot.datasets[matrixMetric] ?? []).map((row) => {
        const previous = previousPhysicianOperationalByOid.get(row.oid);
        return {
          ...row,
          previous: previous?.fact ?? null,
          trend: previous ? row.fact - previous.fact : null,
        };
      })
    : [];
  const displayDatasetDate = isOperationalPhysicianSnapshot
    ? (physicianWeeklySnapshot.periods?.[matrixMetric]?.date ?? physicianWeeklySnapshot.date)
    : selectedDataset.date;
  const selectedUnitDataset = unitData[matrixMetric];
  const lowerIsBetter =
    matrixMetric === "shortInput" || selectedDataset.direction === "lower";
  const datasetOperationalPeriods =
    isOperationalPhysicianSnapshot
      ? {
          previous: physicianComparison?.previousDate
            ? `на ${physicianComparison.previousDate}`
            : "предыдущая выгрузка",
          current: `на ${physicianWeeklySnapshot.periods?.[matrixMetric]?.date ?? physicianWeeklySnapshot.date}`,
        }
      : selectedDataset.previousPeriod && selectedDataset.period
        ? {
            previous: selectedDataset.previousPeriod,
            current: selectedDataset.period,
          }
        : selectedDataset.previousDate
          ? {
              previous: `на ${selectedDataset.previousDate}`,
              current: `на ${selectedDataset.date}`,
            }
          : null;
  const periods =
    (!isOperationalPhysicianSnapshot && dynamicsMode === "operational" && !selectedDataset.previousDate
      ? { previous: "нет сопоставимого среза", current: `на ${selectedDataset.date}` }
      : datasetOperationalPeriods) ??
    comparisonPeriods[matrixMetric] ?? {
      previous: "предыдущая выгрузка",
      current: `на ${selectedDataset.date}`,
    };
  const previousSnapshot = snapshotDate(periods.previous);
  const currentSnapshot = snapshotDate(periods.current);
  const indicatorRows = (isOperationalPhysicianSnapshot
    ? physicianOperationalRows
    : selectedDataset.rows
  ).filter(
    (o) =>
      !isTechnicalRow(o.name) &&
      !isExcludedFromIndicators(o.name, matrixMetric) &&
      (!indicatorRegistry.hasRowExclusion(matrixMetric, "max_profile_inapplicable") ||
        !isMaxProfileInapplicable(o.name)),
  );
  const visibleOrgs = useMemo(() => {
    const rows = indicatorRows
      .filter((o) => moOwnership === "all" || !isPrivateOrganization(o.name))
      .filter((o) =>
        moSearchText(matrixMetric, o).includes(query.toLocaleLowerCase("ru")),
      )
      .filter(
        (o) =>
          isCountMetric ||
          moStatus === "all" ||
          (!isUnavailableSourceRow(o) &&
            (isPresenceMetric
              ? moStatus === "achieved"
                ? o.fact > 0
                : o.fact === 0
              : moStatus === "achieved"
                ? o.fact >= (selectedDataset.plan ?? 0)
                : o.fact < (selectedDataset.plan ?? 0))),
      );
    const value = (row: MoRow) => {
      const detail = getMoDetail(matrixMetric, row);
      if (moSortKey === "name")
        return displayReportMoName(matrixMetric, row).toLocaleLowerCase("ru");
      if (moSortKey === "quantity")
        return row.count ?? detail?.registered ?? -1;
      if (moSortKey === "inflow")
        return isAttachmentMetric && row.oid
          ? attachmentMoInflow?.byOid[row.oid]?.delta ?? -Infinity
          : row.fact;
      if (moSortKey === "overTwoDays" && showAttachmentOverTwoDays) {
        const source = row.oid ? attachmentOverTwoDaysByOid[row.oid] : undefined;
        return source ? -source.sourceValue : -Infinity;
      }
      if (moSortKey === "previous") return row.previous ?? -Infinity;
      if (moSortKey === "trend") return row.trend ?? -Infinity;
      if (moSortKey === "status")
        return isCountMetric || isPresenceMetric
          ? Number(row.fact > 0)
          : row.fact >= (selectedDataset.plan ?? 0)
            ? 2
            : row.fact >= (selectedDataset.plan ?? 0) * 0.9
              ? 1
              : 0;
      if (moSortKey === "deviation")
        return row.fact - (selectedDataset.plan ?? 0);
      return row.fact;
    };
    return [...rows].sort((a, b) => {
      const av = value(a),
        bv = value(b);
      // Missing PR_2 rows stay at the end in both sort directions.
      if (moSortKey === "overTwoDays" && showAttachmentOverTwoDays && (av === -Infinity || bv === -Infinity) && av !== bv) return av === -Infinity ? 1 : -1;
      const compared =
        typeof av === "string" && typeof bv === "string"
          ? av.localeCompare(bv, "ru")
          : Number(av) - Number(bv);
      return (
        (moSortDirection === "asc" ? compared : -compared) ||
        displayReportMoName(matrixMetric, a).localeCompare(displayReportMoName(matrixMetric, b), "ru")
      );
    });
  }, [
    query,
    indicatorRows,
    selectedDataset.plan,
    moOwnership,
    moStatus,
    moSortKey,
    moSortDirection,
    attachmentMoInflow,
    attachmentOverTwoDaysByOid,
    showAttachmentOverTwoDays,
    isAttachmentMetric,
    isCountMetric,
    isPresenceMetric,
    matrixMetric,
  ]);
  const visibleUnits = useMemo(() => {
    if (!selectedUnitDataset) return [];
    const rows = selectedUnitDataset.rows
      .filter((row) => !isExcludedFromIndicators(row.mo))
      .filter((row) =>
        (row.mo + " " + row.unit + " " + row.unitOid)
          .toLowerCase()
          .includes(unitQuery.toLowerCase()),
      )
      .filter(
        (row) =>
          unitStatus === "all" ||
          (unitStatus === "yes" ? row.registered : !row.registered),
      );
    const value = (row: UnitRow) =>
      unitSortKey === "mo"
        ? cleanMoName(row.mo).toLowerCase()
        : unitSortKey === "unit"
          ? row.unit.toLowerCase()
          : unitSortKey === "count"
            ? row.count
            : Number(row.registered);
    return [...rows].sort((a, b) => {
      const av = value(a),
        bv = value(b);
      const c =
        typeof av === "string" && typeof bv === "string"
          ? av.localeCompare(bv, "ru")
          : Number(av) - Number(bv);
      return (
        (unitSortDirection === "asc" ? c : -c) ||
        cleanMoName(a.mo).localeCompare(cleanMoName(b.mo), "ru")
      );
    });
  }, [
    selectedUnitDataset,
    unitQuery,
    unitStatus,
    unitSortKey,
    unitSortDirection,
  ]);
  const evaluableIndicatorRows = indicatorRows.filter(
    (row) => !isUnavailableSourceRow(row),
  );
  const achievedMos = isPresenceMetric
    ? evaluableIndicatorRows.filter((r) => r.fact > 0).length
    : selectedDataset.plan === null
      ? 0
      : evaluableIndicatorRows.filter((r) => lowerIsBetter ? r.fact <= selectedDataset.plan! : r.fact >= selectedDataset.plan!)
          .length;
  const comparablePlanStatusRows = evaluableIndicatorRows.filter(
    (row) => row.previous !== null && row.previous !== undefined,
  );
  const hasPlanStatusComparison =
    comparablePlanStatusRows.length > 0 &&
    (isPresenceMetric || selectedDataset.plan !== null);
  const currentAchievedComparable = hasPlanStatusComparison
    ? comparablePlanStatusRows.filter((row) =>
        isPresenceMetric
          ? row.fact > 0
          : lowerIsBetter ? row.fact <= selectedDataset.plan! : row.fact >= selectedDataset.plan!,
      ).length
    : 0;
  const previousAchievedComparable = hasPlanStatusComparison
    ? comparablePlanStatusRows.filter((row) =>
        isPresenceMetric
          ? Number(row.previous) > 0
          : lowerIsBetter ? Number(row.previous) <= selectedDataset.plan! : Number(row.previous) >= selectedDataset.plan!,
      ).length
    : 0;
  const achievedMosChange = hasPlanStatusComparison
    ? currentAchievedComparable - previousAchievedComparable
    : null;
  const notAchievedMosChange = hasPlanStatusComparison
    ? (comparablePlanStatusRows.length - currentAchievedComparable) -
      (comparablePlanStatusRows.length - previousAchievedComparable)
    : null;
  const transitionFor = (row: MoRow) => planTransition(row, selectedDataset.plan, {
    lowerIsBetter,
    disabled: isCountMetric || isPresenceMetric || !!selectedDataset.comparisonReset || isUnavailableSourceRow(row),
  });
  const transitionRows = (kind: "reached" | "lost") => evaluableIndicatorRows
    .filter(row => transitionFor(row) === kind)
    .map(row => ({ key: row.oid ?? row.name, name: displayReportMoName(matrixMetric, row),
      previous: `${format(Number(row.previous), 2)}%`, current: `${format(row.fact, 2)}%` }))
    .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  const reachedPlanRows = transitionRows("reached");
  const lostPlanRows = transitionRows("lost");
  const improvedMos = indicatorRows.filter(
    (r) => r.trend !== null && (lowerIsBetter ? r.trend < 0 : r.trend > 0),
  ).length;
  const worsenedMos = indicatorRows.filter(
    (r) => r.trend !== null && (lowerIsBetter ? r.trend > 0 : r.trend < 0),
  ).length;
  const rtIndicator = calculatedIndicatorById[matrixMetric];
  const rawOidDetails = moDetailOids[matrixMetric];
  const detailRows = Object.keys(rawOidDetails ?? {}).length
    ? Object.values(filterActiveOidDetails(rawOidDetails, selectedDataset)) as MoDetail[]
    : Object.values(moDetails[matrixMetric] ?? {});
  const detailAggregate = aggregateComponents(detailRows);
  const regionalFact = isCountMetric
    ? (rtIndicator?.fact ?? aggregateCountRows(indicatorRows))
    : (rtIndicator?.fact ?? (detailRows.length ? detailAggregate.fact : 0));
  // Региональный факт предыдущей подтверждённой выгрузки.
  // Значения зафиксированы из предыдущего утверждённого runtime до обновления 11.09.2026.
  // Они нужны именно для региональных карточек: сумма row.previous может быть неполной,
  // если в новой выгрузке изменился состав или наименование строк МО.
  const operationalRegionalPreviousComponents: Record<
    string,
    { numerator: number; denominator: number; date: string; source: string }
  > = {
    // Точные компоненты предыдущего сопоставимого среза сохраняются только там,
    // где они подтверждены источником/аудитом. Не восстанавливаем компоненты из одной доли.
    semd228: {
      numerator: 1557278,
      denominator: 2036859,
      date: "07.09.2026",
      source: "аудит СЭМД 122/228 на 07.09.2026",
    },
    ambulatoryCase: {
      numerator: 9549272,
      denominator: 10948601,
      date: "29.08.2026",
      source: "утверждённый предыдущий runtime",
    },
    smp: {
      numerator: 576237,
      denominator: 624216,
      date: "28.08.2026",
      source: "утверждённый предыдущий runtime",
    },
  };
  const operationalRegionalPrevious: Record<string, number> = {
    egpu2days: 81.50854673698926,
    birth: 99.41902687000727,
    death: 98.63398669559959,
    semd228: 76.45487488333754,
    hospital: 83.94106729825947,
    ambulatoryCase: 87.21910680643124,
    tvspStationary: 98.91,
    tvspAmbulatory: 100,
    tvspLaboratory: 96.83,
    tvspDiagnostic: 98.68,
    smpFederal: 100,
    smp: 92.313718328271,
    shortInput: 692864,
    shortInputAmb: 683370,
    shortInputHosp: 9494,
    fapSemdCount: 2868210,
    elmk: 95.94594594594594,
    tmkRemd: 97.5,
    tmkMaxCount: 20942,
    elnMaxCount: 35948,
  };
  const baselineIndicatorForMetric = indicators.find(
    (indicator) => indicator.id === matrixMetric,
  );
  const comparableCountRows = isCountMetric
    ? indicatorRows.filter((row) => row.previous !== null)
    : [];
  const countRowsWithoutPrevious = isCountMetric
    ? indicatorRows.length - comparableCountRows.length
    : 0;
  const operationalRegionalCurrent = isOperationalPhysicianSnapshot
    ? (physicianOperationalSummary?.fact ?? 0)
    : isCountMetric
      ? regionalFact
      : selectedUnitDataset && selectedUnitDataset.plan > 0
        ? (selectedUnitDataset.fact / selectedUnitDataset.plan) * 100
        : detailRows.length
          ? detailAggregate.fact
          : regionalFact;
  const staticPrevious =
    baselineIndicatorForMetric?.date === previousSnapshot
      ? baselineIndicatorForMetric.fact
      : baselineIndicatorForMetric?.date === currentSnapshot &&
          baselineIndicatorForMetric.trend !== null &&
          baselineIndicatorForMetric.trend !== undefined
        ? operationalRegionalCurrent - baselineIndicatorForMetric.trend
        : null;
  const regionalPrevious = isOperationalPhysicianSnapshot
    ? (physicianOperationalPreviousSummary?.fact ?? null)
    : selectedDataset.comparisonReset || (!isOperationalPhysicianSnapshot && !selectedDataset.previousDate)
      ? null
      : selectedDataset.comparisonFromHistory
        ? selectedDataset.comparisonFact ?? null
        : currentOperationalRuntime[matrixMetric]?.derivedFact ??
        operationalRegionalPrevious[matrixMetric] ??
        (isCountMetric
          ? rtIndicator?.previous ?? null
          : staticPrevious);
  const isCumulativeShareMetric =
    sourceBackedIndicatorIds.has(matrixMetric) &&
    !isCountMetric &&
    !isPresenceMetric &&
    detailAggregate.denominator > 0 &&
    Boolean(
      selectedDataset.period?.startsWith("01.01") ||
        selectedDataset.period?.toLocaleLowerCase("ru-RU").includes("январ"),
    );
  const currentRegionalComponents = isOperationalPhysicianSnapshot && physicianOperationalSummary
    ? {
        numerator: physicianOperationalSummary.numerator,
        denominator: physicianOperationalSummary.denominator,
      }
    : isCumulativeShareMetric
      ? {
          numerator: selectedDataset.numerator ?? detailAggregate.numerator,
          denominator: selectedDataset.denominator ?? detailAggregate.denominator,
        }
      : null;
  const staticPreviousComponents = operationalRegionalPreviousComponents[matrixMetric];
  const previousRegionalComponents =
    isOperationalPhysicianSnapshot && physicianOperationalPreviousSummary
      ? {
          numerator: physicianOperationalPreviousSummary.numerator,
          denominator: physicianOperationalPreviousSummary.denominator,
          date: physicianComparison?.previousDate ?? previousSnapshot,
          source: physicianWeeklySnapshot.previousPeriods?.[matrixMetric]?.source ?? physicianWeeklySnapshot.previousSource ?? "предыдущий оперативный срез 500+",
        }
      : isCumulativeShareMetric && !selectedDataset.comparisonReset
        ? selectedDataset.previousNumerator !== undefined &&
          selectedDataset.previousNumerator !== null &&
          selectedDataset.previousDenominator !== undefined &&
          selectedDataset.previousDenominator !== null
          ? {
              numerator: selectedDataset.previousNumerator,
              denominator: selectedDataset.previousDenominator,
              date: previousSnapshot,
              source: "метаданные предыдущей выгрузки",
            }
          : staticPreviousComponents && staticPreviousComponents.date === previousSnapshot
            ? staticPreviousComponents
            : null
        : null;
  const numeratorChange =
    currentRegionalComponents && previousRegionalComponents
      ? currentRegionalComponents.numerator - previousRegionalComponents.numerator
      : null;
  const denominatorChange =
    currentRegionalComponents && previousRegionalComponents
      ? currentRegionalComponents.denominator - previousRegionalComponents.denominator
      : null;
  const cumulativeComponentAnomaly =
    isCumulativeShareMetric &&
    ((numeratorChange !== null && numeratorChange < 0) ||
      (denominatorChange !== null && denominatorChange < 0));
  // For cumulative source-backed shares, the previous regional percentage
  // must come from the preserved previous numerator/denominator pair. Using the
  // current runtime fact here can silently turn real dynamics into 0 p.p.
  const componentPreviousFact =
    previousRegionalComponents && previousRegionalComponents.denominator > 0
      ? (previousRegionalComponents.numerator / previousRegionalComponents.denominator) * 100
      : null;
  const effectiveRegionalPrevious =
    isCumulativeShareMetric && componentPreviousFact !== null
      ? componentPreviousFact
      : regionalPrevious;
  const regionalChange =
    effectiveRegionalPrevious === null
      ? null
      : operationalRegionalCurrent - effectiveRegionalPrevious;
  const regionalRelativeChange =
    effectiveRegionalPrevious === null || effectiveRegionalPrevious === 0 || regionalChange === null
      ? null
      : (regionalChange / effectiveRegionalPrevious) * 100;
  const operationalIntervalDays = snapshotDistanceDays(
    snapshotDate(periods.previous),
    snapshotDate(periods.current),
  );
  const maxServiceKey = matrixMetric === "visitMax" ? "visit" : matrixMetric === "tmkMaxCount" ? "tmk" : "eln";
  const maxCurrentMonthKey = isMaxMetric
    ? monthKeyFromRussianDate(selectedDataset.date)
    : null;
  const maxNextControlMonthKey = maxCurrentMonthKey
    ? nextMonthKey(maxCurrentMonthKey)
    : null;
  const maxCurrentMonthPlan =
    maxCurrentMonthKey && maxTargets.republic[maxServiceKey]?.[maxCurrentMonthKey]
      ? maxTargets.republic[maxServiceKey][maxCurrentMonthKey]
      : null;
  const maxNextControlPlan =
    maxNextControlMonthKey && maxTargets.republic[maxServiceKey]?.[maxNextControlMonthKey]
      ? maxTargets.republic[maxServiceKey][maxNextControlMonthKey]
      : null;
  const maxPlanAchievement =
    maxCurrentMonthPlan && isMaxMetric
      ? (operationalRegionalCurrent / maxCurrentMonthPlan) * 100
      : null;
  const maxPlanRemaining =
    maxCurrentMonthPlan && isMaxMetric
      ? Math.max(maxCurrentMonthPlan - operationalRegionalCurrent, 0)
      : null;
  const maxDaysRemaining = isMaxMetric
    ? daysRemainingInCutMonth(selectedDataset.date)
    : null;
  const maxRequiredDailyPace =
    maxPlanRemaining !== null && maxDaysRemaining && maxDaysRemaining > 0
      ? maxPlanRemaining / maxDaysRemaining
      : null;
  const maxRecentDailyPace =
    isMaxMetric && regionalChange !== null && operationalIntervalDays && operationalIntervalDays > 0
      ? regionalChange / operationalIntervalDays
      : null;
  const maxForecastDays =
    maxPlanRemaining === 0
      ? 0
      : maxPlanRemaining !== null && maxRecentDailyPace !== null && maxRecentDailyPace > 0
        ? Math.ceil(maxPlanRemaining / maxRecentDailyPace)
        : null;
  const maxForecastDate =
    maxForecastDays === null ? null : addDaysToRussianDate(selectedDataset.date, maxForecastDays);
  const maxPlanRows = isMaxMetric
    ? Object.values(maxTargets.organizationPlans)
        .map((target) => {
          const current = selectedDataset.rows.find(
            (row) => row.oid === target.oid || moKey(row.name) === moKey(target.name),
          );
          const plan = maxCurrentMonthKey
            ? target[maxServiceKey]?.[maxCurrentMonthKey] ?? null
            : null;
          const nextPlan = maxNextControlMonthKey
            ? target[maxServiceKey]?.[maxNextControlMonthKey] ?? null
            : null;
          const fact = current?.fact ?? null;
          const previous = current?.previous ?? null;
          const growth = fact !== null && previous !== null ? fact - previous : null;
          const achievement = plan && fact !== null ? (fact / plan) * 100 : null;
          const remaining = plan !== null && fact !== null ? Math.max(plan - fact, 0) : null;
          const requiredDaily =
            remaining !== null && maxDaysRemaining && maxDaysRemaining > 0
              ? remaining / maxDaysRemaining
              : null;
          const recentDaily =
            growth !== null && operationalIntervalDays && operationalIntervalDays > 0
              ? growth / operationalIntervalDays
              : null;
          const forecastDays =
            remaining === 0
              ? 0
              : remaining !== null && recentDaily !== null && recentDaily > 0
                ? Math.ceil(remaining / recentDaily)
                : null;
          const forecastDate =
            forecastDays === null ? null : addDaysToRussianDate(selectedDataset.date, forecastDays);
          const status =
            achievement === null
              ? "Нет данных"
              : achievement >= 100
                ? "План достигнут ✓"
                : recentDaily !== null && requiredDaily !== null && recentDaily >= requiredDaily
                  ? "Темп достаточен"
                  : achievement >= 90
                    ? "Риск"
                    : "Отставание";
          return { target, current, plan, nextPlan, fact, previous, growth, achievement, remaining, requiredDaily, recentDaily, forecastDays, forecastDate, status };
        })
        .filter(({ target }) => moOwnership === "all" || !isPrivateOrganization(target.name))
        .filter(({ target }) =>
          `${target.name} ${target.oid}`.toLocaleLowerCase("ru").includes(query.toLocaleLowerCase("ru")),
        )
        .sort((a, b) => {
          const statusRank = (value: string) => ({ "Отставание": 0, "Риск": 1, "Темп достаточен": 2, "План достигнут ✓": 3, "Нет данных": 4 })[value] ?? 5;
          const values = (row: typeof a) => ({
            total: null as number | null,
            name: row.target.name,
            plan: row.plan,
            fact: row.fact,
            achievement: row.achievement,
            remaining: row.remaining,
            growth: row.growth,
            forecastDays: row.forecastDays,
            status: statusRank(row.status),
          });
          const left = values(a)[maxPlanSortKey];
          const right = values(b)[maxPlanSortKey];
          let comparison = 0;
          if (typeof left === "string" && typeof right === "string") comparison = left.localeCompare(right, "ru");
          else if (left === null) comparison = 1;
          else if (right === null) comparison = -1;
          else comparison = Number(left) - Number(right);
          return (maxPlanSortDirection === "asc" ? comparison : -comparison) || a.target.name.localeCompare(b.target.name, "ru");
        })
    : [];
  const maxPlanLeaders = [...maxPlanRows]
    .filter((row) => row.achievement !== null)
    .sort((a, b) => (b.achievement ?? 0) - (a.achievement ?? 0))
    .slice(0, 5);
  const maxPlanGrowthLeaders = [...maxPlanRows]
    .filter((row) => row.growth !== null)
    .sort((a, b) => (b.growth ?? 0) - (a.growth ?? 0))
    .slice(0, 5);
  const maxPlanAttention = [...maxPlanRows]
    .filter((row) => row.achievement === null || row.achievement < 100)
    .sort((a, b) => (a.achievement ?? -1) - (b.achievement ?? -1))
    .slice(0, 5);
  const changeMaxPlanSort = (key: MaxPlanSortKey) => {
    if (maxPlanSortKey === key) setMaxPlanSortDirection((direction) => direction === "asc" ? "desc" : "asc");
    else {
      setMaxPlanSortKey(key);
      setMaxPlanSortDirection(key === "name" || key === "achievement" || key === "status" ? "asc" : "desc");
    }
  };
  // MAX has two independent source-backed views: cumulative control points and
  // the current calendar month. Missing source rows remain missing.
  const maxDashboardServiceKey = maxService === "tmk" ? "tmk" : "eln";
  const maxDashboardMetric = maxService === "tmk" ? "tmkMaxCount" : "elnMaxCount";
  const maxPeriodViews = (maxArchive ? maxPeriodViewsRaw : { ...maxPeriodViewsRaw, month: maxSemd40Raw.month, operational: maxSemd40Raw.operational }) as any;
  // October is frozen. November reads its own direct month report, while
  // cumulative control uses a separate year-to-date source; forecast needs two month cuts.
  const maxOperationalSlice = maxControlMonth === "2026-10"
    ? maxPeriodViews.closedMonths["2026-10"].operational
    : maxArchive ? maxSemd40NovemberRaw.operational : maxPeriodViews.operational;
  const maxDisplayedMonthLabel = maxPeriodView === "cumulative"
    ? `Ноябрь 2026 · накопительно на ${maxPeriodViews.cumulative.date}`
    : maxControlMonth === "2026-10" ? "Октябрь 2026 · закрыт" : maxControlMonth === "2026-12" ? "Декабрь 2026 · открыт" : "Ноябрь 2026 · открыт";
  const maxIndicatorServiceKey = matrixMetric === "visitMax" ? "visit" : matrixMetric === "tmkMaxCount" ? "tmk" : "eln";
  const maxIndicatorSlice = maxPeriodView === "operational" ? maxOperationalSlice : maxPeriodViews.cumulative;
  const maxIndicatorMetricSource = maxIndicatorServiceKey === "visit"
    ? (maxPeriodView === "cumulative" ? maxAppointmentPlanRaw.cumulative : maxControlMonth === "2026-10" ? maxAppointmentPlanRaw.october : maxControlMonth === "2026-12" ? maxAppointmentPlanRaw.december : maxAppointmentPlanRaw.november)
    : maxIndicatorSlice.metrics[maxIndicatorServiceKey];
  const maxIndicatorDate = matrixMetric === "visitMax" ? (maxPeriodView === "operational" ? maxIndicatorMetricSource.date ?? null : null) : maxIndicatorSlice.date;
  const maxIndicatorMetricData = activeMaxPlanMetric(maxIndicatorMetricSource, maxIndicatorDate ?? (maxControlMonth === "2026-10" ? "31.10.2026" : maxControlMonth === "2026-12" ? "13.12.2026" : "30.11.2026"), maxArchive && maxIndicatorServiceKey !== "visit");
  const maxIndicatorPlan = maxIndicatorMetricData.republicPlan as number;
  // Visit control uses the complete regional source; the planned-MO subtotal is shown separately.
  const maxIndicatorFact = (matrixMetric === "visitMax" ? maxIndicatorMetricData.sourceTotal : maxIndicatorMetricData.plannedMoFact) as number | null;
  const maxIndicatorPreviousFact = maxIndicatorMetricData.previousPlannedMoFact ?? null;
  const maxIndicatorAchievement = maxIndicatorPlan && maxIndicatorFact !== null
    ? (maxIndicatorFact / maxIndicatorPlan) * 100
    : null;
  const maxIndicatorRemaining = maxIndicatorPlan === null || maxIndicatorFact === null
    ? null
    : Math.max(maxIndicatorPlan - maxIndicatorFact, 0);
  const maxIndicatorDaysRemaining = maxPeriodView === "operational" && maxIndicatorDate
    ? daysRemainingInCutMonth(maxIndicatorDate)
    : null;
  const maxIndicatorPreviousDate = matrixMetric === "visitMax" ? null : maxIndicatorSlice.previousDate;
  const maxIndicatorIntervalDays = maxIndicatorPreviousDate && maxIndicatorDate
    ? snapshotDistanceDays(maxIndicatorPreviousDate, maxIndicatorDate)
    : null;
  const visitElapsedDays = matrixMetric === "visitMax" && maxPeriodView === "operational" && maxIndicatorDate && maxIndicatorMetricData.factStatus === "organization_detail" ? Number(maxIndicatorDate.slice(0, 2)) : null;
  const maxIndicatorGrowth = maxIndicatorPreviousFact === null || maxIndicatorFact === null
    ? null
    : maxIndicatorFact - maxIndicatorPreviousFact;
  const maxIndicatorRecentPace = maxIndicatorGrowth !== null && maxIndicatorIntervalDays
    ? maxIndicatorGrowth / maxIndicatorIntervalDays
    : visitElapsedDays && maxIndicatorFact !== null ? maxIndicatorFact / visitElapsedDays : null;
  const maxIndicatorRequiredPace = maxIndicatorRemaining !== null && maxIndicatorDaysRemaining && maxIndicatorDaysRemaining > 0
    ? maxIndicatorRemaining / maxIndicatorDaysRemaining
    : null;
  const maxIndicatorForecast = maxPeriodView === "operational" && maxIndicatorFact !== null && maxIndicatorRecentPace !== null && maxIndicatorDaysRemaining !== null
    ? maxIndicatorFact + Math.max(0, maxIndicatorRecentPace) * maxIndicatorDaysRemaining
    : null;
  const maxIndicatorForecastPercent = maxIndicatorForecast === null || !maxIndicatorPlan ? null : maxIndicatorForecast / maxIndicatorPlan * 100;
  const maxIndicatorCompletionTone = matrixMetric === "visitMax" && maxIndicatorMetricData.factStatus === "regional_total_only" ? "neutral" : maxPlanTone(maxIndicatorAchievement);
  const maxIndicatorForecastTone = maxPlanTone(maxIndicatorForecastPercent);
  const maxIndicatorTempoTone = maxPlanTone(maxIndicatorRemaining === 0 ? 100 : maxIndicatorRecentPace === null || !maxIndicatorRequiredPace ? null : maxIndicatorRecentPace / maxIndicatorRequiredPace * 100);
  const maxIndicatorRows = (maxIndicatorMetricData.rows as Array<any>)
    .map((sourceRow) => {
      const plan = sourceRow.plan as number | null;
      const fact = sourceRow.fact as number | null;
      const previous = sourceRow.previous ?? null;
      const growth = fact !== null && previous !== null ? fact - previous : null;
      const achievement = plan !== null && fact !== null ? (fact / plan) * 100 : null;
      const remaining = plan !== null && fact !== null ? Math.max(plan - fact, 0) : null;
      const requiredPace = remaining !== null && maxIndicatorDaysRemaining && maxIndicatorDaysRemaining > 0
        ? remaining / maxIndicatorDaysRemaining
        : null;
      const recentPace = growth !== null && maxIndicatorIntervalDays
        ? growth / maxIndicatorIntervalDays
        : visitElapsedDays && fact !== null ? fact / visitElapsedDays : null;
      const forecast = maxPeriodView === "operational" && fact !== null && maxIndicatorDaysRemaining !== null && recentPace !== null
        ? fact + Math.max(0, recentPace) * maxIndicatorDaysRemaining
        : null;
      const forecastAchievement = plan && forecast !== null ? (forecast / plan) * 100 : null;
      const status = achievement === null
        ? "Нет данных"
        : achievement >= 100
          ? "План достигнут ✓"
          : maxPeriodView === "operational" && forecastAchievement !== null && forecastAchievement >= 100
            ? "Темп достаточен"
            : maxPeriodView === "operational"
              ? "Отставание"
              : "План не достигнут";
      return {
        row: sourceRow,
        plan,
        fact,
        growth,
        achievement,
        remaining,
        requiredPace,
        forecast,
        forecastAchievement,
        forecastDays: forecast,
        status,
      };
    })
    .filter(({ row }) => moOwnership === "all" || !isPrivateOrganization(row.name))
    .filter(({ row }) => `${row.name} ${row.oid ?? ""}`.toLocaleLowerCase("ru").includes(query.toLocaleLowerCase("ru")))
    .sort((a, b) => {
      const statusRank = (value: string) => ({ "Отставание": 0, "План не достигнут": 0, "Темп достаточен": 1, "План достигнут ✓": 2, "Нет данных": 3 })[value] ?? 4;
      const values = (item: typeof a) => ({
        name: item.row.name as string,
        total: matrixMetric === "visitMax" && maxPeriodView === "operational" && maxControlMonth === "2026-12" ? (maxAppointmentTotals.totals as Record<string, number>)[item.row.oid] ?? null : null,
        plan: item.plan,
        fact: item.fact,
        achievement: item.achievement,
        remaining: item.remaining,
        growth: item.growth,
        forecastDays: item.forecast,
        status: statusRank(item.status),
      });
      const left = values(a)[maxPlanSortKey];
      const right = values(b)[maxPlanSortKey];
      let comparison = 0;
      if (typeof left === "string" && typeof right === "string") comparison = left.localeCompare(right, "ru");
      else if (left === null) comparison = 1;
      else if (right === null) comparison = -1;
      else comparison = Number(left) - Number(right);
      return (maxPlanSortDirection === "asc" ? comparison : -comparison) || a.row.name.localeCompare(b.row.name, "ru");
    });
  const maxIndicatorLeaders = [...maxIndicatorRows]
    .filter((item) => item.achievement !== null)
    .sort((a, b) => (b.achievement ?? 0) - (a.achievement ?? 0))
    .slice(0, 5);
  const maxIndicatorGrowthLeaders = [...maxIndicatorRows]
    .filter((item) => item.growth !== null)
    .sort((a, b) => (b.growth ?? 0) - (a.growth ?? 0))
    .slice(0, 5);
  const maxIndicatorAttention = [...maxIndicatorRows]
    .filter((item) => item.achievement !== null && item.achievement < 100)
    .sort((a, b) => {
      if (matrixMetric === "visitMax") return (b.remaining ?? 0) - (a.remaining ?? 0);
      const left = maxPeriodView === "operational" ? a.forecastAchievement : a.achievement;
      const right = maxPeriodView === "operational" ? b.forecastAchievement : b.achievement;
      if (left === null) return -1;
      if (right === null) return 1;
      return left - right || (b.remaining ?? 0) - (a.remaining ?? 0);
    })
    .slice(0, 5);
  const maxDashboardSlice = maxPeriodView === "operational" ? maxOperationalSlice : maxPeriodViews.cumulative;
  const maxDashboardMetricData = activeMaxPlanMetric(maxDashboardSlice.metrics[maxDashboardServiceKey], maxDashboardSlice.date, maxArchive);
  const maxDashboardMonthKey = maxPeriodViews.month as string;
  const maxDashboardPlan = maxDashboardMetricData.republicPlan as number;
  const maxDashboardFact = maxDashboardMetricData.plannedMoFact as number | null;
  const maxDashboardPreviousFact = maxDashboardMetricData.previousPlannedMoFact ?? null;
  const maxDashboardAchievement = maxDashboardPlan && maxDashboardFact !== null
    ? (maxDashboardFact / maxDashboardPlan) * 100
    : null;
  const maxDashboardRemaining = maxDashboardPlan === null || maxDashboardFact === null
    ? null
    : Math.max(maxDashboardPlan - maxDashboardFact, 0);
  const maxDashboardDaysRemaining = maxPeriodView === "operational" && maxDashboardSlice.date ? daysRemainingInCutMonth(maxDashboardSlice.date) : null;
  const maxDashboardIntervalDays = maxDashboardSlice.previousDate && maxDashboardSlice.date ? snapshotDistanceDays(maxDashboardSlice.previousDate, maxDashboardSlice.date) : null;
  const maxDashboardGrowth = maxDashboardPreviousFact === null || maxDashboardFact === null ? null : maxDashboardFact - maxDashboardPreviousFact;
  const maxDashboardRecentPace = maxDashboardGrowth !== null && maxDashboardIntervalDays ? maxDashboardGrowth / maxDashboardIntervalDays : null;
  const maxDashboardRequiredPace = maxDashboardRemaining !== null && maxDashboardDaysRemaining && maxDashboardDaysRemaining > 0
    ? maxDashboardRemaining / maxDashboardDaysRemaining
    : null;
  const maxDashboardForecast = maxPeriodView === "operational" && maxDashboardFact !== null && maxDashboardRecentPace !== null && maxDashboardDaysRemaining !== null ? maxDashboardFact + Math.max(0,maxDashboardRecentPace)*maxDashboardDaysRemaining : null;
  const maxDashboardRows = (maxDashboardMetricData.rows as Array<any>)
    .map((sourceRow) => {
      const plan = sourceRow.plan as number | null;
      const fact = sourceRow.fact as number | null;
      const previous = sourceRow.previous ?? null;
      const growth = fact !== null && previous !== null ? fact - previous : null;
      const achievement = plan !== null && fact !== null ? (fact / plan) * 100 : null;
      const remaining = plan !== null && fact !== null ? Math.max(plan - fact, 0) : null;
      const requiredPace = remaining !== null && maxDashboardDaysRemaining && maxDashboardDaysRemaining > 0
        ? remaining / maxDashboardDaysRemaining
        : null;
      const recentPace = growth !== null && maxDashboardIntervalDays ? growth/maxDashboardIntervalDays : null;
      const forecast = maxPeriodView === "operational" && fact !== null && maxDashboardDaysRemaining !== null && recentPace !== null ? fact+Math.max(0,recentPace)*maxDashboardDaysRemaining : null;
      const forecastAchievement = plan && forecast !== null ? forecast/plan*100 : null;
      const status = achievement === null
        ? "Нет данных"
        : achievement >= 100
          ? "План достигнут ✓"
          : maxPeriodView === "operational" && forecastAchievement !== null && forecastAchievement >= 100
            ? "Темп достаточен"
            : maxPeriodView === "operational" ? "Отставание" : "План не достигнут";
      return { row: sourceRow, plan, fact, growth, achievement, remaining, requiredPace, forecast, forecastAchievement, status };
    })
    .sort((a, b) =>
      ((a.forecastAchievement ?? a.achievement) ?? Number.POSITIVE_INFINITY) - ((b.forecastAchievement ?? b.achievement) ?? Number.POSITIVE_INFINITY) ||
      a.row.name.localeCompare(b.row.name, "ru"),
    );
  const octoberMonthly = filterActiveMonthlyDatasetMap(octoberMonthlyRaw, 2026) as Record<string, MonthlyMoDataset>;
  const originalMonthly = monthlyMoData[matrixMetric];
  const monthlyDataset = octoberMonthly[matrixMetric] ??
    (["Октябрь 2026", "На 31.10"].includes(originalMonthly?.currentLabel ?? "") ? originalMonthly : null);
  const monthComponents = (field: "juneQuantity" | "julyQuantity") => {
    if (!monthlyDataset) return null;
    if (monthlyDataset.unit === "count") {
      const values = monthlyDataset.rows.map(row => field === "juneQuantity" ? row.june : row.july)
        .filter((value): value is number => value !== null);
      return values.length ? { fact: values.reduce((sum, value) => sum + value, 0), numerator: 0, denominator: 0 } : null;
    }
    const source = monthlyDataset.regional?.[field === "juneQuantity" ? "previous" : "current"];
    if (source) return { ...source, fact: source.numerator / source.denominator * 100 };
    const totals = aggregateQuantityPairs(monthlyDataset.rows, field);
    return totals.denominator > 0 ? totals : null;
  };
  const previousMonthComponents = monthComponents("juneQuantity");
  const currentMonthComponents = monthComponents("julyQuantity");
  const currentMonthFact = currentMonthComponents?.fact ?? null;
  const matchedMonths = monthlyDataset?.rows.filter(row => row.june !== null && row.july !== null) ?? [];
  const monthPreviousMatched = aggregateQuantityPairs(matchedMonths, "juneQuantity");
  const monthCurrentMatched = aggregateQuantityPairs(matchedMonths, "julyQuantity");
  const monthlyChange = monthlyDataset?.unit === "count"
    ? matchedMonths.length ? matchedMonths.reduce((sum, row) => sum + (row.july! - row.june!), 0) : null
    : monthPreviousMatched.fact === null || monthCurrentMatched.fact === null
      ? null : monthCurrentMatched.fact - monthPreviousMatched.fact;
  const isMonthlyCount = monthlyDataset?.unit === "count";
  const preventiveMonthMode = preventiveTransition && dynamicsMode === "month";
  const preventiveSummary = preventiveMonthMode ? {
    organizations: octoberPreventiveClosed.rows.length,
    numerator: currentMonthComponents?.numerator,
    denominator: currentMonthComponents?.denominator,
    selected122: octoberPreventiveClosed.rows.filter(row => row.semd122 >= row.semd228).length,
    selected228: octoberPreventiveClosed.rows.filter(row => row.semd228 > row.semd122).length,
  } : preventiveSemdAudit.summary;
  const metricDisplayName = (id: string) =>
    id === "visitMax" ? "Запись на приём к врачу через МАХ" : id === "tmkMaxCount"
      ? "ТМК посредством МАХ"
      : id === "elnMaxCount"
        ? "ЛВН после ТМК посредством МАХ"
        : moData[id].name;
  const maxSidebarSnapshot = (id: string) => {
    const service = id === "visitMax" ? "visit" : id === "tmkMaxCount" ? "tmk" : "eln";
    const slice = service !== "visit" && !maxArchive ? maxPeriodViews.operational : maxPeriodView === "operational" ? maxOperationalSlice : maxPeriodViews.cumulative;
    const metricSource = service === "visit" ? (maxPeriodView === "cumulative" ? maxAppointmentPlanRaw.cumulative : maxControlMonth === "2026-10" ? maxAppointmentPlanRaw.october : maxControlMonth === "2026-12" ? maxAppointmentPlanRaw.december : maxAppointmentPlanRaw.november) : slice.metrics[service];
    const metric = activeMaxPlanMetric(metricSource, metricSource.date ?? slice.date ?? (maxControlMonth === "2026-10" ? "31.10.2026" : maxControlMonth === "2026-12" ? "13.12.2026" : "30.11.2026"), maxArchive && service !== "visit");
    const fact = (service === "visit" ? metric.sourceTotal : metric.plannedMoFact) as number | null;
    const plan = metric.republicPlan as number;
    const achievement = plan > 0 && fact !== null ? (fact / plan) * 100 : null;
    const sidebarOperational = (service !== "visit" && !maxArchive) || maxPeriodView === "operational";
    const sidebarDate = service === "visit" ? metricSource.date : slice.date;
    const intervalDays = service !== "visit" && sidebarOperational && slice.previousDate && slice.date ? snapshotDistanceDays(slice.previousDate, slice.date) : null;
    const daysRemaining = sidebarOperational && sidebarDate ? daysRemainingInCutMonth(sidebarDate) : null;
    const visitDays = service === "visit" && sidebarOperational && sidebarDate && metric.factStatus === "organization_detail" ? Number(sidebarDate.slice(0, 2)) : null;
    const recentPace = fact !== null && metric.previousPlannedMoFact !== null && intervalDays && intervalDays > 0 ? (fact - metric.previousPlannedMoFact) / intervalDays : visitDays && fact !== null ? fact / visitDays : null;
    const forecast = fact !== null && recentPace !== null && daysRemaining !== null ? fact + Math.max(0, recentPace) * daysRemaining : null;
    return { achievement, fact, forecast, label: service === "visit" ? (sidebarDate ? `Оперативно ${sidebarDate.slice(0, 5)}` : "Факт ожидается") : sidebarOperational ? (slice.date ? `Оперативно ${slice.date.slice(0, 5)}` : "Нет декабрьских данных") : `Накопительно ${slice.date.slice(0, 5)}`, plan };
  };
  const sidebarMetricValue = (id: string) => {
    if (["visitMax", "tmkMaxCount", "elnMaxCount"].includes(id)) {
      const { achievement, fact } = maxSidebarSnapshot(id);
      if (achievement !== null) return `${format(achievement, 1)}%`;
      return fact === null ? "Нет данных" : format(fact, 0);
    }
    const indicator = calculatedIndicatorById[id];
    const dataset = moData[id];
    const fact = indicator?.fact;
    if (fact === null || fact === undefined || !Number.isFinite(fact)) return "Нет данных";
    return dataset?.mode === "count" || indicator?.unit !== "%"
      ? format(fact, 0)
      : `${format(fact, 2)}%`;
  };
  const sidebarMetricTone = (id: string) => {
    if (id === "visitMax" || id === "tmkMaxCount" || id === "elnMaxCount") {
      const { achievement, forecast, plan } = maxSidebarSnapshot(id);
      if (achievement === null) return "neutral";
      if (achievement >= 100) return "good";
      if (maxPeriodView === "operational" && forecast !== null && forecast >= plan) return "warn";
      return "bad";
    }
    const dataset = moData[id];
    if (dataset.mode === "count" || dataset.plan === null) return "neutral";
    const indicator = calculatedIndicatorById[id];
    const details = Object.values(moDetails[id] ?? {});
    const currentPhysicianFact = dynamicsMode === "operational" && isPhysicianMetric(id)
      ? physicianWeeklySnapshot.summary[id]?.fact
      : null;
    const fact = typeof currentPhysicianFact === "number"
      ? currentPhysicianFact
      : indicator?.fact ?? (details.length ? aggregateComponents(details).fact : 0);
    const ok =
      dataset.direction === "lower"
        ? fact <= dataset.plan
        : fact >= dataset.plan;
    if (ok) return "good";
    const near =
      dataset.direction === "lower"
        ? fact <= dataset.plan * 1.1
        : fact >= dataset.plan * 0.9;
    return near ? "warn" : "bad";
  };
  const indicatorMenuTone = (item: (typeof indicatorMenuGroups)[number]["items"][number]) => {
    if (item.source !== "regional" && item.row) {
      const zone = assessFederalPlan(item.row).zone;
      if (zone === "achieved") return "good";
      if (zone === "near") return "warn";
      if (zone === "critical" || zone === "lag") return "bad";
      if (zone === "other") return "noData";
      return "neutral";
    }
    if (item.target === "errors") return calculatedIndicatorById.errors?.fact == null ? "noData" : "neutral";
    if (["visitMax", "tmkMaxCount", "elnMaxCount"].includes(item.target)) {
      return maxSidebarSnapshot(item.target).fact === null ? "noData" : sidebarMetricTone(item.target);
    }
    const dataset = moData[item.target];
    if (!dataset || dataset.rows.length === 0 || dataset.rows.every((row) => row.fact === null)) return "noData";
    return sidebarMetricTone(item.target);
  };
  const menuToneRank: Record<string, number> = { bad: 0, warn: 1, noData: 2, good: 3, neutral: 4 };
  const normalizedMetricQuery = metricQuery.trim().toLocaleLowerCase("ru");
  const visibleIndicatorMenuGroups = indicatorMenuGroups
    .map((group) => ({
      ...group,
      items: group.items
        .map((item, index) => ({ item, index, tone: indicatorMenuTone(item) }))
        .filter(({ item }) => !normalizedMetricQuery || `${item.shortName} ${item.row?.name ?? ""} ${item.sourceKey}`
          .toLocaleLowerCase("ru").includes(normalizedMetricQuery))
        .sort((a, b) => menuToneRank[a.tone] - menuToneRank[b.tone] || a.index - b.index),
    }))
    .filter((group) => group.items.length > 0);
  const indicatorMenuValue = (item: (typeof indicatorMenuGroups)[number]["items"][number]) => {
    const monthlyValue = (() => {
      if (item.source !== "regional" && item.row) {
        const fact = assessFederalPlan(item.row).fact;
        return fact === "—" ? "Нет данных" : fact;
      }
      if (item.target === "errors") {
        const fact = calculatedIndicatorById.errors?.fact;
        return fact === null || fact === undefined ? "Нет данных" : format(fact, 0);
      }
      return sidebarMetricValue(item.target);
    })();
    if (!item.target.startsWith("doctor500_")) return monthlyValue;
    const operational = physicianWeeklySnapshot.summary[item.target];
    const operationalFact = operational && operational.denominator > 0
      ? (operational.numerator / operational.denominator) * 100
      : null;
    const operationalValue = operationalFact !== null && Number.isFinite(operationalFact)
      ? `${format(operationalFact, 2)}%`
      : "—";
    return `${monthlyValue === "Нет данных" ? "—" : monthlyValue} / ${operationalValue}`;
  };
  const toggleMetricGroup = (id: string) => setOpenMetricGroups((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const quantityFor = (row: MoRow) =>
    row.count ?? getMoDetail(matrixMetric, row)?.registered ?? 0;
  const managementRows = indicatorRows.filter(
    (r) => !isPrivateOrganization(r.name),
  );
  const evaluableManagementRows = managementRows.filter(
    (row) => !isUnavailableSourceRow(row),
  );
  const managementRowsWithComponents = managementRows.map((row) => {
    const detail = getMoDetail(matrixMetric, row);
    return {
      ...row,
      count: detail?.registered ?? row.count ?? null,
      volume: detail?.volume ?? null,
    };
  });
  const componentRanking =
    !isCountMetric &&
    !isPresenceMetric &&
    selectedDataset.plan !== null &&
    managementRowsWithComponents.some(
      (row) => row.count !== null && row.volume !== null,
    );
  const leaders = [
    ...(componentRanking
      ? managementRowsWithComponents.filter(
          (row) => !isUnavailableSourceRow(row),
        )
      : evaluableManagementRows),
  ]
    .sort((a, b) => {
      if (componentRanking) {
        const plan = selectedDataset.plan ?? 0;
        const aMet = a.fact >= plan;
        const bMet = b.fact >= plan;
        if (aMet !== bMet) return aMet ? -1 : 1;
        if (aMet && bMet)
          return (
            quantityFor(b) - quantityFor(a) ||
            b.fact - a.fact ||
            a.name.localeCompare(b.name, "ru")
          );
        return (
          b.fact - a.fact ||
          quantityFor(b) - quantityFor(a) ||
          a.name.localeCompare(b.name, "ru")
        );
      }
      const byFact = lowerIsBetter ? a.fact - b.fact : b.fact - a.fact;
      return (
        byFact ||
        quantityFor(b) - quantityFor(a) ||
        a.name.localeCompare(b.name, "ru")
      );
    })
    .slice(0, 10);
  const attentionRows = evaluableManagementRows
    .filter((r) => !excludedFromAttention(r.name))
    .map((row) =>
      (matrixMetric === "birth" || matrixMetric === "death") &&
      row.attentionFact !== undefined
        ? {
            ...row,
            fact: row.attentionFact,
            count: row.overdueRegistered ?? row.count,
            volume: row.overdueVolume ?? row.volume,
          }
        : row,
    );
  const quantitativeAttention = componentRanking
    ? attentionRows
        .map((row) => {
          const detail = getMoDetail(matrixMetric, row);
          return {
            ...row,
            count: detail?.registered ?? row.count ?? null,
            volume: detail?.volume ?? null,
          };
        })
        .filter((row) => row.fact < (selectedDataset.plan ?? 0))
        .sort((a, b) => {
          const gap = (row: MoRow) =>
            row.volume === null || row.volume === undefined
              ? 0
              : Math.max(
                  0,
                  Math.ceil(((selectedDataset.plan ?? 0) / 100) * row.volume) -
                    Number(row.count ?? 0),
                );
          return (
            gap(b) - gap(a) ||
            a.fact - b.fact ||
            cleanMoName(a.name).localeCompare(cleanMoName(b.name), "ru")
          );
        })
        .slice(0, 10)
    : null;
  const laggards =
    quantitativeAttention ??
    (isCountMetric
      ? [...attentionRows]
          .sort((a, b) => (lowerIsBetter ? b.fact - a.fact : a.fact - b.fact))
          .slice(0, 10)
      : isPresenceMetric
        ? [...attentionRows]
            .filter((r) => r.fact === 0)
            .sort((a, b) =>
              cleanMoName(a.name).localeCompare(cleanMoName(b.name), "ru"),
            )
            .slice(0, 10)
        : [...attentionRows]
            .filter((r) => r.fact < (selectedDataset.plan ?? 0))
            .sort((a, b) => a.fact - b.fact)
            .slice(0, 10));
  // Место сравниваем только между МО, у которых есть оба сопоставимых среза.
  // Так новая строка, реорганизация или отсутствие выгрузки не создают фиктивного
  // «роста» либо «падения» в списке лучших и требующих внимания.
  const comparableRankRows = evaluableManagementRows.filter(
    (row) => row.previous !== null && row.trend !== null,
  );
  const sortForRank = (left: MoRow, right: MoRow, field: "fact" | "previous") => {
    const leftValue = left[field] ?? 0;
    const rightValue = right[field] ?? 0;
    const primary = lowerIsBetter
      ? leftValue - rightValue
      : rightValue - leftValue;
    return primary || cleanMoName(left.name).localeCompare(cleanMoName(right.name), "ru");
  };
  const currentRankByMo = new Map(
    [...comparableRankRows]
      .sort((left, right) => sortForRank(left, right, "fact"))
      .map((row, index) => [moKey(row.name), index + 1]),
  );
  const previousRankByMo = new Map(
    [...comparableRankRows]
      .sort((left, right) => sortForRank(left, right, "previous"))
      .map((row, index) => [moKey(row.name), index + 1]),
  );
  const withRankChange = (row: MoRow): MoRow => {
    const key = moKey(row.name);
    const currentRank = currentRankByMo.get(key) ?? null;
    const previousRank = previousRankByMo.get(key) ?? null;
    return {
      ...row,
      currentRank,
      previousRank,
      rankChange:
        currentRank === null || previousRank === null
          ? null
          : previousRank - currentRank,
    };
  };
  const comparableLeaders = leaders.map(withRankChange);
  const comparableLaggards = laggards.map(withRankChange);
  const rankImproved = comparableRankRows
    .map(withRankChange)
    .filter((row) => (row.rankChange ?? 0) > 0)
    .sort((left, right) => (right.rankChange ?? 0) - (left.rankChange ?? 0))
    .slice(0, 5);
  const rankWorsened = comparableRankRows
    .map(withRankChange)
    .filter((row) => (row.rankChange ?? 0) < 0)
    .sort((left, right) => (left.rankChange ?? 0) - (right.rankChange ?? 0))
    .slice(0, 5);
  const visibleSemd = semdSummary.items
    .filter((i) => !semdOnlyRegistered || i.count > 0)
    .filter((i) => i.name.toLowerCase().includes(semdQuery.toLowerCase()))
    .sort((a, b) => {
      const av =
        semdSortKey === "name"
          ? a.name
          : semdSortKey === "format"
            ? a.format
            : semdSortKey === "share"
              ? a.count / semdSummary.total
              : a.count;
      const bv =
        semdSortKey === "name"
          ? b.name
          : semdSortKey === "format"
            ? b.format
            : semdSortKey === "share"
              ? b.count / semdSummary.total
              : b.count;
      const compared =
        typeof av === "string" && typeof bv === "string"
          ? av.localeCompare(bv, "ru")
          : Number(av) - Number(bv);
      return semdSortDirection === "asc" ? compared : -compared;
    });

  const selectedErrorData = errorPeriod === "cumulative"
    ? errorCumulativeRaw as typeof errorCategories
    : errorCategories;
  const changeErrorPeriod = (period: "cumulative" | "weekly") => {
    setErrorPeriod(period);
    setSelectedErrorCategory(null);
    setSelectedErrorOrganization(null);
    setErrorOrganizationQuery("");
  };
  const activeErrorGuide = errorGuidanceRaw.items.find(
    (item) => item.names.includes(selectedErrorCategory ?? ""),
  );
  const showErrorGuide = (name: string) => {
    setSelectedErrorCategory(name);
    requestAnimationFrame(() => document.getElementById("remd-error-guide")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const errorBreakdown = selectedErrorData.organizationBreakdown;
  const unassignedErrorOrganization: ErrorOrganization | null =
    errorBreakdown && errorBreakdown.unassignedErrors > 0
      ? {
          key: "__unassigned__",
          oid: null,
          name: "Медицинская организация не определена",
          count: errorBreakdown.unassignedErrors,
          topCategories: errorBreakdown.unassignedCategories.slice(0, 3),
          categories: errorBreakdown.unassignedCategories,
        }
      : null;
  const allErrorOrganizations = errorBreakdown
    ? [
        ...errorBreakdown.organizations,
        ...(unassignedErrorOrganization ? [unassignedErrorOrganization] : []),
      ]
    : [];
  const filteredErrorOrganizations = allErrorOrganizations.filter((item) =>
    `${item.name} ${item.oid ?? ""}`
      .toLowerCase()
      .includes(errorOrganizationQuery.trim().toLowerCase()),
  );
  const activeErrorOrganization =
    allErrorOrganizations.find((item) => item.key === selectedErrorOrganization) ?? null;
  const selectedCategoryOrganizations = selectedErrorCategory
    ? allErrorOrganizations
        .map((item) => ({
          key: item.key,
          oid: item.oid,
          name: item.name,
          count:
            item.categories.find((category) => category.name === selectedErrorCategory)
              ?.count ?? 0,
        }))
        .filter((item) => item.count > 0)
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ru"))
    : [];

  const setMoSort = (key: MoSortKey) => {
    if (moSortKey === key)
      setMoSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setMoSortKey(key);
      setMoSortDirection(key === "name" ? "asc" : "desc");
    }
  };
  const setSemdSort = (key: "name" | "format" | "count" | "share") => {
    if (semdSortKey === key)
      setSemdSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSemdSortKey(key);
      setSemdSortDirection(key === "name" || key === "format" ? "asc" : "desc");
    }
  };
  const setUnitSort = (key: "mo" | "unit" | "count" | "status") => {
    if (unitSortKey === key)
      setUnitSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setUnitSortKey(key);
      setUnitSortDirection(
        key === "mo" || key === "unit" || key === "status" ? "asc" : "desc",
      );
    }
  };
  const sortMark = (active: boolean, direction: SortDirection) =>
    active ? (direction === "asc" ? "↑" : "↓") : "↕";
  const renderMaxValue = (item: MaxServiceValue) => {
    if (item.status === "missing") return <span className="maxMissing">Нет строки в выгрузке</span>;
    if (item.status === "unavailable") return <span className="maxUnavailable">Нет сопоставимого полного месяца</span>;
    return (
      <span className="maxValue">
        <b>{format(item.value ?? 0, 0)}</b>
        {item.share != null && <small>{format(item.share, 2)}% объёма РТ</small>}
      </span>
    );
  };

  const remdTimeRows = remdRegistrationTime.rows.filter((row) => {
    const minutes = row.hours * 60 + row.minutes;
    if (remdTimeFilter === "overDay" && minutes <= 1440) return false;
    if (remdTimeFilter === "withinDay" && minutes > 1440) return false;
    return row.name.toLocaleLowerCase("ru").includes(remdTimeQuery.trim().toLocaleLowerCase("ru"));
  });
  const displayRemdTime = (hours: number, minutes: number) =>
    hours >= 24
      ? `${Math.floor(hours / 24)} д ${hours % 24} ч ${minutes} мин`
      : `${hours} ч ${minutes} мин`;

  return (
    <main>
      <header className="topbar">
        <button
          className="mobileMenuButton"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Открыть разделы"
        >
          ☰
        </button>
        <div className="brand">
          <span className="brandMark">РТ</span>
          <div>
            <strong>Цифровое здравоохранение</strong>
            <small>Республика Татарстан</small>
          </div>
        </div>
        <div className="asof">
          <span className="pulse" /> Версия {releaseRuntime.version} · оперативные данные {releaseRuntime.operationalCut.period} · рейтинг: {releaseRuntime.ratingPeriod}
          <button type="button" className="copyLinkButton" onClick={copyDeepLink} title="Скопировать ссылку на текущий экран">Скопировать ссылку</button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div
          className="mobileMenuBackdrop"
          onClick={() => setMobileMenuOpen(false)}
        >
          <nav className="mobileSections" onClick={(e) => e.stopPropagation()}>
            <header>
              <strong>Разделы</strong>
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Закрыть"
              >
                ×
              </button>
            </header>
            {[
              ["unified", "Расширенная сводка", "01"],
              ["matrix", "Показатели", "02"],
              ["hearings", "МО для заслушивания", "03"],
              ["ranking", "Месячный рейтинг МО", "04"],
              ["methods", "Методика расчёта", "05"],
              ["frmr", "ФРМР ↔ ГИС", "06"],
              ["frmrAccreditation", "ФРМР · Аккредитация", "17"],
              ["remdErrors", "РЭМД", "07"],
              ["incident38", "И38 — запись к врачу", "08"],
              ["extraDivider", "Другие разделы", ""],
              ["waybill", "Электронный путевой лист", "09"],
              ["devDivider", "В разработке", ""],
              ["tvsp", "ТВСП", "16"],
              ["faq", "Вопросы и ответы (FAQ)", "15"],
            ].map(([id, label, number]) =>
              id === "extraDivider" || id === "devDivider" ? (
                <div className="mobileSectionDivider" key={id}>
                  {label}
                </div>
              ) : (
                <button
                  key={id}
                  className={tab === id ? "active" : ""}
                  onClick={() => {
                    if (id === "frmr") setFrmrTargetOid(null);
                    if (id === "frmrAccreditation") setFrmrTargetOid(null);
                    setTab(id as typeof tab);
                    setShowMatrixSections(false);
                    setMobileMenuOpen(false);
                  }}
                >
                  <span>{number}</span>
                  {label}
                </button>
              ),
            )}
          </nav>
        </div>
      )}

      <div className="shell">
        <aside
          className={`sidebar ${tab === "matrix" && !showMatrixSections ? "matrixWorkspace" : ""}`}
        >
          {tab === "matrix" && !showMatrixSections ? (
            <>
              <button
                className="backSections"
                onClick={() => setShowMatrixSections(true)}
              >
                ← Все разделы
              </button>
              <div className="sideMetrics">
                <div className="sideMetricsHead">
                  <span>ПОКАЗАТЕЛИ</span>
                </div>
                <input
                  className="sideMetricSearch"
                  value={metricQuery}
                  onChange={(e) => setMetricQuery(e.target.value)}
                  placeholder="Найти показатель"
                  aria-label="Найти показатель"
                />
                <div className="sideMetricList">
                  {visibleIndicatorMenuGroups.map((group) => {
                    const expanded = Boolean(normalizedMetricQuery) || openMetricGroups.has(group.id);
                    return <section className="sideMetricGroup" key={group.id}>
                      <button
                        type="button"
                        className="sideMetricGroupToggle"
                        aria-expanded={expanded}
                        onClick={() => toggleMetricGroup(group.id)}
                      >
                        <span>{group.label}</span><i aria-hidden="true" />
                      </button>
                      {expanded && <div className="sideMetricGroupItems">
                        {group.items.map(({ item, tone }) => {
                          const id = item.target;
                          return <button
                            key={item.sourceKey}
                            className={`sideMetricButton ${tone} ${id.startsWith("federal:") ? federalDetailKey === id ? "active" : "" : !selectedFederalDetail ? matrixMetric === id ? "active" : "" : ""}`}
                            onClick={() => chooseDetailMetric(id)}
                            title={item.row?.name ?? item.shortName}
                          >
                            <span>{item.shortName}</span>
                            <b
                              style={id.startsWith("doctor500_") ? { maxWidth: "none", whiteSpace: "nowrap", fontSize: "10.5px", fontVariantNumeric: "tabular-nums" } : undefined}
                              title={id.startsWith("doctor500_") ? `Закрытый месяц: ${latestFullMonth.label} / оперативно на ${physicianWeeklySnapshot.periods?.[id]?.date ?? physicianWeeklySnapshot.date}` : undefined}
                            >{indicatorMenuValue(item)}</b>
                          </button>;
                        })}
                      </div>}
                    </section>;
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="sideLabel">РАЗДЕЛЫ</p>
              <button
                className={tab === "unified" ? "active" : ""}
                onClick={() => { setTab("unified"); setShowMatrixSections(false); }}
              >
                <span>01</span> Расширенная сводка
              </button>
              <button
                className={tab === "matrix" ? "active" : ""}
                onClick={() => { setTab("matrix"); setShowMatrixSections(false); }}
              >
                <span>02</span> Показатели
              </button>
              <button
                className={tab === "hearings" ? "active" : ""}
                onClick={() => { setTab("hearings"); setShowMatrixSections(false); }}
              >
                <span>03</span> МО для заслушивания{" "}
                <b>{hearingRows.filter((row) => row.level === "mandatory").length}</b>
              </button>
              <button
                className={tab === "ranking" ? "active" : ""}
                onClick={() => { setTab("ranking"); setShowMatrixSections(false); }}
              >
                <span>04</span> Месячный рейтинг МО
              </button>
              <button
                className={tab === "methods" ? "active" : ""}
                onClick={() => { setTab("methods"); setShowMatrixSections(false); }}
              >
                <span>05</span> Методика расчёта
              </button>
              <button
                className={tab === "frmr" ? "active" : ""}
                onClick={() => { setFrmrTargetOid(null); setTab("frmr"); setShowMatrixSections(false); }}
              >
                <span>06</span> ФРМР ↔ ГИС
              </button>
              <button className={tab === "frmrAccreditation" ? "active" : ""} onClick={() => { setFrmrTargetOid(null); setTab("frmrAccreditation"); setShowMatrixSections(false); }}><span>17</span> ФРМР · Аккредитация</button>
              <button
                className={tab === "remdErrors" ? "active" : ""}
                onClick={() => { setTab("remdErrors"); setShowMatrixSections(false); }}
              >
                <span>07</span> РЭМД
              </button>
              <button
                className={tab === "incident38" ? "active" : ""}
                onClick={() => { setTab("incident38"); setShowMatrixSections(false); }}
              >
                <span>08</span> И38 — запись к врачу
              </button>
              <div className="sideDevelopment">
                <span>Другие разделы</span>
              </div>
              <button
                className={tab === "waybill" ? "active" : ""}
                onClick={() => { setTab("waybill"); setShowMatrixSections(false); }}
              >
                <span>09</span> Электронный путевой лист
              </button>
              <div className="sideDevelopment">
                <span>В разработке</span>
              </div>
              <button
                className={tab === "tvsp" ? "developmentSection active" : "developmentSection"}
                onClick={() => { setTab("tvsp"); setShowMatrixSections(false); }}
              >
                <span>16</span> ТВСП
              </button>
              <button className={tab === "faq" ? "developmentSection active" : "developmentSection"} onClick={() => { setTab("faq"); setShowMatrixSections(false); }}><span>15</span> Вопросы и ответы (FAQ)</button>
              <div className="sideFoot">
                <p>Версия {DASHBOARD_VERSION}</p>
                <small>
                  Показатели рассчитаны по представленным файлам.
                  Неподтверждённые планы отмечены серым.
                </small>
              </div>
            </>
          )}
        </aside>

        <section className="content">
          {tab === "faq" && <FaqDashboard />}
          {tab === "tvsp" && <TvspOverview />}
          {tab === "frmr" && <FrmrReconciliation key={frmrTargetOid ?? "overview"} targetOid={frmrTargetOid} />}
          {tab === "frmrAccreditation" && <FrmrAccreditation targetOid={frmrTargetOid} onOpen={setFrmrTargetOid} />}
          {tab === "summary" && (
            <>
              <div className="pageHead">
                <div>
                  <p className="eyebrow">РУКОВОДИТЕЛЬСКИЙ ОБЗОР</p>
                  <h1>Достижение планов по цифровизации</h1>
                  <p>
                    Последний доступный срез · плановый период указан в каждой
                    карточке
                  </p>
                </div>
                <select
                  value={group}
                  onChange={(e) => setGroup(e.target.value)}
                >
                  {groups.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div className="heroStats">
                <article>
                  <small>Всего СЭМД зарегистрировано</small>
                  <strong>{format(currentSemdTotal.value, 0)}</strong>
                  <span>
                    {currentSemdTotal.types} видов · на {currentSemdTotal.date}
                  </span>
                </article>
                <article>
                  <small>Показателей с установленным планом</small>
                  <strong>{planned.length}</strong>
                  <span>годовые и месячные планы</span>
                </article>
                <article>
                  <small>План достигнут</small>
                  <strong className="green">{achieved}</strong>
                  <span>
                    {Math.round((achieved / planned.length) * 100)}% плановых
                    показателей
                  </span>
                </article>
                <article>
                  <small>Требуют внимания</small>
                  <strong className="red">{planned.length - achieved}</strong>
                  <span>отклонение от утверждённого плана</span>
                </article>
                <article>
                  <small>Качество расчётов</small>
                  <strong className="amber">{calcErrors.length}</strong>
                  <span>выявленных методических ошибок</span>
                </article>
              </div>
              <div className="sectionTitle operationalTitle">
                <div>
                  <p className="eyebrow">ОПЕРАТИВНЫЙ КОНТРОЛЬ</p>
                  <h2>Дополнительные объёмы и события</h2>
                </div>
                <span>не входят в итог достижения плана</span>
              </div>
              <div className="operationalGrid">
                {operational.map((o) => (
                  <article
                    key={o.title}
                    className={`operationalCard ${o.accent}`}
                  >
                    <div>
                      <h3>{o.title}</h3>
                      <span>{o.period}</span>
                    </div>
                    <strong>{format(o.value, 0)}</strong>
                    <p>{o.note}</p>
                  </article>
                ))}
              </div>
              <div className="sectionTitle">
                <h2>Показатели</h2>
                <span>{filtered.length} · нарастающим итогом</span>
              </div>
              <p className="sourceDataNote">МАХ: оперативный контроль только за декабрь. Годовой факт не сопоставляется с декабрьской выгрузкой; архив доступен в разделе 02. </p>
              <div className="kpiGrid">
                {filtered.map((i) => {
                  const s = statusFor(i.fact, i.plan, Boolean(i.reverse));
                  const attainment =
                    i.plan === null || i.fact === null
                      ? null
                      : (i.reverse ? i.plan / i.fact : i.fact / i.plan) * 100;
                  return (
                    <article className={`kpi ${s}`} key={i.id}>
                      <div className="kpiTop">
                        <span>{i.group}</span>
                        <i>
                          {s === "good"
                            ? "План"
                            : s === "warn"
                              ? "Риск"
                              : s === "bad"
                                ? "Отклонение"
                                : i.fact === null ? "Нет данных" : "План не задан"}
                        </i>
                      </div>
                      <h3>{i.name}</h3>
                      <SemdVisibleFacts metric={i.id} />
                      <div className="kpiValue">
                        <strong>
                          {i.quantity !== undefined
                            ? format(i.quantity, 0)
                            : i.fact === null ? "Нет данных" : `${format(i.fact)}${i.unit}`}
                        </strong>
                        <small>{i.quantityLabel ?? ""}</small>
                      </div>
                      <div className="shareLine">
                        <span>
                          {i.quantity !== undefined
                            ? `доля ${format(i.fact)}${i.unit}`
                            : ""}
                        </span>
                        {i.plan !== null && (
                          <span>
                            план {i.reverse ? "≤" : "≥"} {format(i.plan)}
                            {i.unit}
                            {i.planPeriod ? ` ${i.planPeriod}` : ""}
                          </span>
                        )}
                      </div>
                      <div className="bar">
                        <span
                          style={{
                            width: `${Math.min(attainment ?? 0, 100)}%`,
                          }}
                        />
                      </div>
                      <div className="kpiFoot">
                        <span>
                          {i.trend === null
                            ? "динамика —"
                            : `${i.trend > 0 ? "↑" : i.trend < 0 ? "↓" : "→"} ${format(Math.abs(i.trend))} п.п. к ${i.compareTo ?? "предыдущему периоду"}`}
                        </span>
                        <span>
                          {i.lag === null
                            ? "по РТ"
                            : `${i.lag} МО/подр. в зоне внимания`}
                        </span>
                      </div>
                      <div className="date">
                        актуальность: {i.date}
                        {i.provisional ? " · предварительно" : ""}
                      </div>
                      {guidance[i.id] && (
                        <details className="kpiGuide">
                          <summary>Что сделать МО</summary>
                          <p>{guidance[i.id].goal}</p>
                          <ul>
                            {guidance[i.id].actions
                              .slice(0, 2)
                              .map((action) => (
                                <li key={action}>{action}</li>
                              ))}
                          </ul>
                        </details>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          )}

          {tab === "unified" && (
            <>
              <div className="operationalGrid extendedOperationalGrid unifiedFederalTop" aria-label="Оперативные показатели Республики Татарстан">
                {extendedOperational.map((o) => (
                  <article
                    key={o.title}
                    className={`operationalCard ${o.accent}`}
                  >
                    <div>
                      <h3>{o.title}</h3>
                      <span>{o.period}</span>
                    </div>
                    <strong>{format(o.value, 0)}</strong>
                  </article>
                ))}
              </div>
              <div className="pageHead federalHead">
                <div>
                  <p className="eyebrow">01 · ОПЕРАТИВНАЯ СВОДКА И ФЕДЕРАЛЬНЫЙ КОНТРОЛЬ</p>
                  <h1>Расширенная сводка</h1>
                  <p>
                    Оперативные показатели РТ · исполнение соглашения МБТ и
                    показателей коллегии по актуальным сопоставимым срезам
                  </p>
                </div>
                <div className="federalSource">
                  <small>Основание</small>
                  <strong>21.08.2026 № 32031</strong>
                  <span>показатели МАХ исключены</span>
                </div>
              </div>

              <section className="mvdAgreementPanel" aria-labelledby="mvd-agreement-title">
                <div className="mvdAgreementHead">
                  <div>
                    <p className="eyebrow">СОГЛАШЕНИЕ МБТ · МЕЖВЕДОМСТВЕННЫЕ СВЕДЕНИЯ</p>
                    <h2 id="mvd-agreement-title">МВД: медицинские заключения и сообщения об аннулировании</h2>
                  </div>
                  <p>Регистрация СЭМД подтверждает формирование документа в ЕГИСЗ. Получение сведений МВД требует отдельного подтверждения интеграции.</p>
                </div>
                <div className="mvdAgreementGrid">
                  {mvdAgreementMetrics.map(({ row, count }) => (
                    <button type="button" key={row.id} className="mvdAgreementCard" onClick={() => openExtendedMetric(row, "agreement")}>
                      <span>С № {row.id}</span>
                      <strong>{count === null ? "Нет данных" : format(count, 0)}</strong>
                      <small>Регистрации в проде · {semdLinkedFacts.period} · справочно</small>
                      <small>Оперативно {semdOperationalLinkedFacts.period}: {semdOperationalLinkedFacts.references["federal:agreement:" + row.id]?.[0]?.count == null ? "Нет данных" : format(semdOperationalLinkedFacts.references["federal:agreement:" + row.id][0].count, 0)}</small>
                      <b>{row.id === "15" ? "Водители" : row.id === "11" || row.id === "14" ? "Частные охранники" : "Частные детективы"}</b>
                    </button>
                  ))}
                </div>
              </section>

              <div className={`federalPlanSummary${showFederalReference ? "" : " withoutReference"}`} aria-label="Исполнение плана по группам">
                {([
                  ["critical", "Критическое", "Менее 80% плана"],
                  ["lag", "Отставание", "80–94,9% плана"],
                  ["near", "Близко к плану", "95–99,9% плана"],
                  ["achieved", "План достигнут", "100% и более / управленческое решение"],
                  ["other", "В контракте", "Реализуется · в том числе без подтверждённого факта"],
                  ["reference", "Справочно", "Справочные показатели источника"],
                ] as const).filter(([zone]) => zone !== "reference" || showFederalReference).filter(([zone]) => zone !== "other" || federalPlanCounts.other > 0).map(([zone, label, description]) => (
                  <button
                    type="button"
                    key={zone}
                    className={"federalPlanTile " + zone + (federalPlanBand === zone ? " active" : "")}
                    onClick={() => setFederalPlanBand(federalPlanBand === zone ? "all" : zone)}
                    aria-pressed={federalPlanBand === zone}
                  >
                    <span>{label}</span>
                    <strong>{federalPlanCounts[zone]}</strong>
                    <small>{description}</small>
                  </button>
                ))}
              </div>
              <div
                className="federalSwitch"
                role="group"
                aria-label="Контур федерального контроля"
              >
                <button
                  className={federalSet === "agreement" ? "active" : ""}
                  onClick={() => switchFederalSet("agreement")}
                >
                  <b>Соглашение</b>
                  <small>показатели субсидии и цифровизации</small>
                </button>
                <button
                  className={federalSet === "collegium" ? "active" : ""}
                  onClick={() => switchFederalSet("collegium")}
                >
                  <b>Коллегия Минздрава России</b>
                  <small>показатели протокола от 17.04.2026</small>
                </button>
              </div>
              <div className="federalToolbar">
                <input
                  value={federalQuery}
                  onChange={(event) => setFederalQuery(event.target.value)}
                  placeholder="Найти показатель или номер"
                />
                <div className="federalStatusButtons" role="group" aria-label="Статус показателя">
                  {([
                    ["all", "Все статусы"],
                    ["except-contract", "Все, кроме «В контракте»"],
                    ["Достигнут", "Достигнут"],
                    ["Отклонение", "Отклонение"],
                    ["В контракте", "В контракте"],
                    ["Справочно", "Справочно"],
                  ] as const).filter(([key]) => key !== "Справочно" || showFederalReference).filter(([key]) => key !== "В контракте" && key !== "except-contract" || federalPlanCounts.other > 0).map(([key, label]) => (
                    <button key={key} type="button" aria-pressed={federalStatus === key}
                      className={federalStatus === key ? "active" : ""}
                      onClick={() => setFederalStatus(key)}>{label}</button>
                  ))}
                </div>
                <span>{federalPlanVisible.length} из {federalPlanAll.length} самостоятельных показателей</span>
              </div>
              <div className="federalNote">
                <b>Правило сопоставления:</b> разница с федеральным уровнем не
                является динамикой. Улучшение и ухудшение рассчитываются только
                к предыдущему срезу РТ. Для долей обязательно показываются
                числитель, знаменатель и количество, необходимое для достижения
                плана.
              </div>

              <div className="federalPlanCardsIntro">
                <div>
                  <h2>{federalPlanBand === "all" ? "Все показатели: от худших к выполненным" : (
                    { critical: "Критическое отставание", lag: "Есть отставание", near: "Близко к плану", achieved: "План достигнут", other: "В контракте", reference: "Справочно" }[federalPlanBand]
                  )}</h2>
                  <p>
                    Показано {federalPlanVisible.length} из {federalPlanAll.length} самостоятельных показателей.
                    При отсутствии сопоставимого подтверждения для оценки принято 0. Цвет отражает исполнение индивидуального плана.
                  </p>
                </div>
                {federalPlanBand !== "all" && (
                  <button type="button" onClick={() => setFederalPlanBand("all")}>Показать все</button>
                )}
              </div>
              <div className="federalPlanCardGrid">
                {federalPlanVisible.map(({ row, assessment }) => (
                  <article className={"federalPlanCard " + assessment.zone} key={federalSet + "-" + row.id}>
                    <div className="federalPlanCardTop">
                      <span>{federalSet === "agreement" ? "С" : "К"} № {row.id} · {federalSet === "agreement" ? "Соглашение" : "Коллегия"}</span>
                      <b>{({
                        critical: "Критическое отставание",
                        lag: "Есть отставание",
                        near: "Близко к плану",
                        achieved: "План достигнут",
                        other: "В контракте", reference: "Справочно",
                      } as const)[assessment.zone]}</b>
                    </div>
                    <h3>
                      <button
                        type="button"
                        className="federalPlanCardLink"
                        onClick={() => openExtendedMetric(row)}
                        aria-label={`Открыть показатель: ${row.name}`}
                      >
                        {row.name}
                      </button>
                    </h3>
                    <div className="federalPlanFacts">
                      <div>
                        <small>Факт РТ · {assessment.period}</small>
                        <strong>{assessment.fact === "—" ? "Нет подтверждённого факта" : assessment.fact}</strong>
                      </div>
                      <div>
                        <small>План</small>
                        <strong>{assessment.plan}</strong>
                      </div>
                    </div>
                    {federalSummaryPhysician(row) && <p className="sourceDataNote">Оперативный неполный месяц. Закрытый срез: {assessFederalPlan(row).period} · {assessFederalPlan(row).fact}</p>}
                     {assessment.plan === "Да" ? (
                      <div className="federalPlanQualitative" aria-label="Качественный критерий">
                        {assessment.fact === "Да" ? "✓ Условие выполнено" :
                          assessment.fact === "Нет" ? "✕ Условие не выполнено" :
                          assessment.fact === "0" ? "✕ Нет подтверждения · принято 0" :
                          "Нет подтверждённого значения"}
                      </div>
                    ) : (
                      <div
                        className="federalPlanTrack"
                        role="progressbar"
                        aria-label="Выполнение плана"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={assessment.score === null ? undefined : Math.min(100, Math.max(0, assessment.score))}
                      >
                        <span style={{ width: (assessment.score === null ? 0 : Math.min(100, Math.max(0, assessment.score))) + "%" }} />
                      </div>
                    )}
                    <div className="federalPlanProgress">
                      <span>{row.semdEvidence ? "Регистрации по МО: отдельный исторический срез" : assessment.plan === "Да" ? "Качественный критерий" : assessment.score === null ? "Расчёт не представлен" : "Исполнение плана: " + format(assessment.score, 2) + "%"}</span>
                      <b>{assessment.deviation}</b>
                    </div>
                    {federalSet === "agreement" && row.id === "15" && <p className="sourceDataNote">Критерий: ≥1 заключения в тестовом РЭМД за II полугодие. Показанные регистрации относятся к промышленному РЭМД.</p>}
                    {(assessment.volume || assessment.shortage !== null) && (
                      <p className="federalPlanCount">
                        {assessment.volume ?? ""}
                        {assessment.shortage !== null && assessment.shortage > 0
                          ? " · До плана ещё " + format(assessment.shortage, 0) + (/(?:врач|врачей|хирург|стоматолог|педиатр|терапевт|кардиолог|онколог|офтальмолог|гинеколог)/iu.test(row.name) ? (assessment.shortage % 10 === 1 && assessment.shortage % 100 !== 11 ? " врач" : [2, 3, 4].includes(assessment.shortage % 10) && ![12, 13, 14].includes(assessment.shortage % 100) ? " врача" : " врачей") : " ед.")
                          : ""}
                      </p>
                    )}
                    <details className="federalPlanCardAudit">
                      <summary>Источник и федеральный срез</summary>
                      <div>
                        <p><strong>План:</strong> {row.plan}</p>
                        <p><strong>Федеральная оценка · {row.federalPeriod ?? federalControl.federalPeriod}:</strong> {row.federal}</p>
                        {row.federalSource && <p>{row.federalSource}</p>}
                        <p><strong>Период РТ:</strong> {assessment.period}</p>
                        {assessment.warning && <p className="federalPlanWarning">{assessment.warning}</p>}
                      </div>
                    </details>
                  </article>
                ))}
              </div>
              {federalPlanVisible.length === 0 && (
                <p className="federalPlanEmpty">Нет показателей для выбранной комбинации фильтров. Измените диапазон, статус или поиск.</p>
              )}
              <details className="federalPlanOriginal">
                <summary>Исходная таблица и сравнение с федеральной оценкой</summary>
              <div className="tableWrap federalTableWrap">
                <table className="matrix federalTable">
                  <thead>
                    <tr>
                      <th>№</th>
                      <th>Показатель</th>
                      <th>
                        План<small>2026 год</small>
                      </th>
                      <th>
                        Федеральная оценка<small>Период указан в строке</small>
                      </th>
                      <th>
                        Факт РТ
                        <small>
                          {federalSet === "collegium"
                            ? "период указан в строке"
                            : "актуальный срез"}
                        </small>
                      </th>
                      <th>
                        К федеральной оценке<small>сравнение долей</small>
                      </th>
                      <th>Статус РТ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {federalRows.map((row) => {
                      const planMetric = federalMetric(row.plan);
                      const federal = federalMetric(row.federal);
                      const regional = federalSummaryPhysician(row)?.indicator ?? (row.regionalId ? calculatedIndicatorById[row.regionalId] : undefined);
                      const fileRegional =
                        !regional && row.regionalFact
                          ? federalMetric(row.regionalFact)
                          : null;
                      const regionalIsPercent =
                        fileRegional?.unit === "%" || regional?.unit === "%";
                      const regionalValue =
                        fileRegional?.value ??
                        (regional
                          ? regionalIsPercent
                            ? regional.fact
                            : (regional.quantity ?? regional.fact)
                          : null);
                      const regionalAssessment = assessFederalSummaryPlan(row);
                       const regionalComparableToPlan =
                         (row.regionalManualStatus !== "reference" || federalPreliminaryFrloz(row)) && regionalValue !== null &&
                        planMetric.value !== null &&
                        ((regionalIsPercent && planMetric.unit === "%") ||
                          (!regionalIsPercent && planMetric.unit === "count"));
                      const regionalStatus = row.regionalManualStatus === "achieved"
                        ? "good"
                        : row.regionalManualStatus === "notAchieved"
                          ? "bad"
                          : regionalComparableToPlan
                        ? statusFor(
                            regionalValue,
                            planMetric.value,
                            federalLowerIsBetter(row),
                          )
                        : "na";
                      const comparable =
                        row.regionalManualStatus !== "reference" && regionalValue !== null &&
                        federal.value !== null &&
                        ((regionalIsPercent && federal.unit === "%") ||
                          (!regionalIsPercent && federal.unit === "count"));
                      const delta = comparable
                        ? regionalValue - federal.value
                        : null;
                      const achieved = regionalStatus === "good";
                      const federalAchieved =
                        federal.value !== null &&
                        planMetric.value !== null &&
                        federal.unit === planMetric.unit
                          ? federalLowerIsBetter(row)
                            ? federal.value < planMetric.value
                            : federal.value >= planMetric.value
                          : row.status === "Достигнут";
                      const deltaTone =
                        delta === null
                          ? "na"
                          : achieved
                            ? "good"
                            : delta < 0
                              ? "bad"
                              : "warn";
                      const fallbackStatus = federalDisplayStatus(regionalAssessment.zone);
                       const fallbackTone = regionalAssessment.zone === "achieved" ? "good" : ["critical", "lag", "near"].includes(regionalAssessment.zone) ? "bad" : "na";
                      const denominator =
                        regionalIsPercent && !fileRegional
                          ? quantityDenominator(regional?.quantityLabel)
                          : null;
                      const target =
                        regional &&
                        regional.plan !== null &&
                        denominator !== null
                          ? Math.ceil((denominator * regional.plan) / 100)
                          : null;
                      const shortage =
                        target !== null && regional?.quantity !== undefined
                          ? Math.max(0, target - regional.quantity)
                          : null;
                      const gisOmsIndicator =
                        federalSet === "agreement"
                          ? gisOmsOrganizations.indicators[row.id]
                          : undefined;
                      return (
                        <tr key={`${federalSet}-${row.id}`}>
                          <td>
                            <b className="federalNumber">{row.id}</b>
                            <small>{row.type}</small>
                          </td>
                          <td>
                            <strong>{row.name}</strong>
                            <span className="periodTypeChip">
                              {federalPeriodType(row)}
                            </span>
                            {row.sourceNote && (
                              <small className="sourceWarning">
                                {row.sourceNote}
                              </small>
                            )}
                            {row.regionalId && (
                              <small className="matchedSource">
                                Сопоставлена методика; периоды и объёмы указаны
                                отдельно
                              </small>
                            )}
                            {gisOmsIndicator && (
                              <button type="button" className="extendedBack" onClick={() => { chooseDetailMetric("federal:agreement:1"); setTab("matrix"); setShowMatrixSections(true); window.scrollTo({ top: 0, behavior: "auto" }); }}>
                                Оперативный мониторинг ГИС ОМС →
                              </button>
                            )}
                          </td>
                          <td>
                            <b className="federalMetric">
                              {planMetric.display}
                            </b>
                            {planMetric.detail && (
                              <small>База расчёта: {planMetric.detail}</small>
                            )}
                          </td>
                          <td>
                            <b
                              className={`federalMetric ${federalAchieved ? "good" : "bad"}`}
                            >
                              {federal.display}
                            </b>
                            {federal.detail && federal.unit !== "text" && (
                              <small>Федеральный объём: {federal.detail}</small>
                            )}
                            <small>{row.federalPeriod ?? federalControl.federalPeriod}</small>
                          </td>
                          <td>
                            {regionalValue !== null ? (
                              <>
                                <b
                                  className={`federalMetric ${regionalStatus === "good" ? "good" : regionalStatus === "bad" ? "bad" : "warn"}`}
                                >
                                  {row.regionalManualStatus === "reference" ? row.regionalFact : fileRegional?.display ??
                                    (regionalIsPercent
                                      ? `${format(regionalValue, 2)}%`
                                      : format(regionalValue, 0))}
                                </b>
                                {regional?.quantity !== undefined &&
                                  regional.quantityLabel && (
                                    <small>
                                      {format(regional.quantity, 0)}{" "}
                                      {regional.quantityLabel}
                                    </small>
                                  )}
                                {target !== null && (
                                  <small>
                                    План при текущем объёме: {format(target, 0)}
                                    {shortage !== null && shortage > 0
                                      ? ` · не хватает ${format(shortage, 0)}`
                                      : ""}
                                  </small>
                                )}
                                <small>
                                  {fileRegional
                                    ? row.regionalPeriod
                                    : `на ${regional?.date}`}
                                </small>
                              </>
                            ) : (
                              <span className="noComparable">
                                Нет сопоставимых данных
                              </span>
                            )}
                            <SemdVisibleFacts metric={`federal:${federalSet}:${row.id}`} regionalId={row.regionalId} />
                          </td>
                          <td>
                            {delta !== null ? (
                              <>
                                <b
                                  className={`federalMetric federalDelta ${deltaTone}`}
                                >
                                  {delta > 0
                                    ? "Выше"
                                    : delta < 0
                                      ? "Ниже"
                                      : "На уровне"}{" "}
                                  {delta !== 0
                                    ? `${format(Math.abs(delta), regionalIsPercent ? 2 : 0)}${regionalIsPercent ? " п.п." : ""}`
                                    : ""}
                                </b>
                                <small>
                                  это сравнение уровней, не динамика
                                </small>
                              </>
                            ) : (
                              <span className="noComparable">
                                Нет сопоставимого значения
                              </span>
                            )}
                          </td>
                          <td>
                            <span className={`federalStatus ${fallbackTone}`}>
                              {fallbackStatus}{federalPreliminaryFrloz(row) ? " · предварительно" : ""}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              </details>
              <p className="prototypeNote">
                Федеральная оценка: {federalControl.source}.
                {federalSet === "collegium" && (
                  <>
                    {" "}
                    Региональный факт:{" "}
                    {federalControl.collegiumRegionalSource ??
                      "Показатели по коллегии.xlsx"}
                    .
                  </>
                )}{" "}
                Показатели МАХ в этот раздел не включены. Их оперативный
                контроль остаётся в соответствующих региональных разделах
                дашборда.
              </p>
            </>
          )}

          {tab === "ranking" && (
            <>
              <div className="septEdition" role="group" aria-label="Период рейтинга">
                <button className={ratingEdition === "december" ? "active" : ""} onClick={() => setRatingEdition("december")}>Декабрь 2026</button>
                <button className={ratingEdition === "october" ? "active" : ""} onClick={() => setRatingEdition("october")}>Октябрь 2026</button>
                <button className={ratingEdition === "v2" ? "active" : ""} onClick={() => setRatingEdition("v2")}>Сентябрь · новая методика</button>
                <button className={ratingEdition === "v1" ? "active" : ""} onClick={() => setRatingEdition("v1")}>Сентябрь · прежняя версия</button>
              </div>
              {ratingEdition !== "december" && <p className="sourceDataNote">ТМК и ЛВН МАХ в закрытых рейтингах сентября и октября — архив прежней методики. Декабрьские срезы по СЭМД 40 доступны в разделе 02 и не изменяют места закрытых месяцев.</p>}
              {ratingEdition === "december" ? <DecemberRating /> : ratingEdition === "october" ? <SeptemberRating october /> : ratingEdition === "v2" ? <SeptemberRating /> : <>
              <p className="prototypeNote">Архив версии 1 за сентябрь. Содержит прежние правила, включая оперативный 500+ стоматологов. Для пересчёта используйте новую методику.</p>
              <div className="pageHead ratingHead">
                <div>
                  <p className="eyebrow">ПОСЛЕДНИЙ ПОЛНЫЙ МЕСЯЦ</p>
                  <h1>Месячный рейтинг МО — {ratingMonth.label}</h1>
                  {/* Baseline v4.6.0: Рейтинг медицинских организаций — август 2026 */}
                  <p>
                    МО сравниваются только внутри своего типа · филиалы не представлены отдельными МО · {reportingPeriods.hasPartialNewerMonth
                      ? `${reportingPeriods.latestObservedMonth.adjective} оперативные срезы на места не влияют`
                      : "оперативные срезы после закрытого месяца отсутствуют"}
                    {/* Baseline v4.6.0: сентябрьские оперативные срезы на места не влияют */}
                  </p>
                </div>
                <div className="ratingFormula">
                  <small>Период рейтинга</small>
                  <strong>{`${ratingMonth.startDate.slice(0, 5)}–${ratingMonth.endDate.slice(0, 5)}`}</strong>
                  <span>динамика: {"сентябрь"} к {"августу"} {ratingPreviousMonth.year}</span>
                </div>
              </div>
              <div
                className="ratingViewSwitch"
                role="group"
                aria-label="Разрез рейтинга"
              >
                <button
                  className={ratingView === "types" ? "active" : ""}
                  onClick={() => setRatingView("types")}
                >
                  <b>По типам МО</b>
                  <small>сопоставимые организации</small>
                </button>
                <button
                  className={ratingView === "unions" ? "active" : ""}
                  onClick={() => setRatingView("unions")}
                >
                  <b>По объединениям</b>
                  <small>результат курируемых территорий</small>
                </button>
              </div>
              {ratingView === "unions" ? (
                <>
                  <details className="ratingMethod unionMethod" open>
                    <summary>
                      <span>
                        <b>Методика рейтинга объединений</b>
                        <small>кураторы в расчёте не участвуют</small>
                      </span>
                      <i>⌄</i>
                    </summary>
                    <div>
                      <article>
                        <strong>равный вес</strong>
                        <b>Каждая курируемая МО</b>
                        <p>
                          Сначала рассчитывается итоговый балл каждой
                          государственной МО. Размер и объём организации на вес
                          не влияют.
                        </p>
                      </article>
                      <article>
                        <strong>средний балл</strong>
                        <b>Место объединения</b>
                        <p>
                          Среднее итоговых баллов всех курируемых МО. При
                          равенстве учитываются доля лидеров, число отстающих и
                          полнота.
                        </p>
                      </article>
                      <article>
                        <strong>80%</strong>
                        <b>Контроль полноты</b>
                        <p>
                          При полноте ниже порога рейтинг помечается как
                          предварительный и не трактуется как подтверждённое
                          лидерство.
                        </p>
                      </article>
                      <p>
                        <b>Состав:</b> только государственные МО закреплённых
                        районов и городов. Частные МО, ФАП и отдельные
                        подразделения не учитываются. БСМП, АММБ, РКБ, ГКБ №7,
                        МКДЦ и НЦРМБ показаны как кураторы и исключены из балла
                        своих объединений.
                      </p>
                    </div>
                  </details>
                  <div className="unionCards">
                    {unionRatingRows.map((union, index) => (
                      <article
                        key={union.name}
                        className={union.provisional ? "provisional" : ""}
                      >
                        <div className="unionPlace">
                          <span>{index + 1}</span>
                          <div>
                            <small>Куратор</small>
                            <h2>{union.name}</h2>
                          </div>
                          <b>
                            {union.score === null
                              ? "—"
                              : format(union.score, 1)}
                          </b>
                        </div>
                        <div className="unionMetrics">
                          <p>
                            <small>Курируемых МО</small>
                            <strong>{union.members.length}</strong>
                          </p>
                          <p>
                            <small>Медиана</small>
                            <strong>
                              {union.median === null
                                ? "—"
                                : format(union.median, 1)}
                            </strong>
                          </p>
                          <p>
                            <small>МО ≥95 баллов</small>
                            <strong>
                              {union.leaders} из {union.rated}
                            </strong>
                          </p>
                          <p>
                            <small>МО ниже 80</small>
                            <strong className={union.attention ? "red" : ""}>
                              {union.attention}
                            </strong>
                          </p>
                          <p>
                            <small>Полнота данных</small>
                            <strong>{format(union.coverage, 0)}%</strong>
                          </p>
                          <p>
                            <small>К июню</small>
                            <strong>
                              {union.change === null
                                ? "—"
                                : `${union.change > 0 ? "↑" : union.change < 0 ? "↓" : "→"} ${format(Math.abs(union.change), 1)}`}
                            </strong>
                          </p>
                        </div>
                        {union.provisional && (
                          <div className="unionWarning">
                            Предварительный результат: полнота данных ниже 80%
                          </div>
                        )}
                        <details className="unionMembers">
                          <summary>
                            Показать рейтинг {union.members.length} курируемых
                            МО
                          </summary>
                          <div>
                            {union.members.map((row, memberIndex) => (
                              <p key={row.key}>
                                <i>{memberIndex + 1}</i>
                                <span>{displayMoName(row.name, row.key)}</span>
                                <b>
                                  {row.score === null
                                    ? "Нет данных"
                                    : format(row.score, 1)}
                                </b>
                                <em>{format(row.coverage, 0)}% данных</em>
                              </p>
                            ))}
                          </div>
                        </details>
                      </article>
                    ))}
                  </div>
                  <p className="prototypeNote">
                    Рейтинг объединений построен по результатам последнего
                    полного месяца. Куратор отвечает за результат закреплённых
                    государственных МО, но его собственный балл в результат
                    объединения не включён.
                  </p>
                </>
              ) : (
                <>
                  <div className="ratingTypeTabs">
                    {ratingTypes.map((type) => (
                      <button
                        key={type}
                        className={ratingType === type ? "active" : ""}
                        onClick={() => setRatingType(type)}
                      >
                        <span>{type}</span>
                        <b>
                          {ratingRows.filter((r) => r.type === type).length}
                        </b>
                      </button>
                    ))}
                  </div>
                  <details className="ratingMethod" open>
                    <summary>
                      <span>
                        <b>Методика расчёта рейтинга</b>
                        <small>
                          {ratingMonth.label} · последний полный месяц
                        </small>
                      </span>
                      <i>⌄</i>
                    </summary>
                    <div>
                      <article>
                        <strong>70%</strong>
                        <b>Сопровождение случаев</b>
                        <p>
                          СЭМД №228, амбулаторные и выписные эпикризы —
                          результат МО за {"сентябрь"} либо накопительный срез на {ratingMonth.endDate.slice(0, 5)} — согласно периодичности показателя.
                        </p>
                      </article>
                      <article>
                        <strong>20%</strong>
                        <b>Цифровые услуги</b>
                        <p>
                          В рейтинг включена доля медицинских свидетельств о
                          смерти за {"сентябрь"}. Показатели ЕПГУ и свидетельств о
                          рождении остаются в мониторинге, но из рейтинга
                          исключены.
                        </p>
                      </article>
                      <article>
                        <strong>10%</strong>
                        <b>Блок ТВСП</b>
                        <p>
                          ТВСП учитываются накопительным итогом на {ratingMonth.endDate.slice(0, 5)}. Динамика
                          показывается только при наличии сопоставимого среза на {ratingPreviousMonth.endDate.slice(0, 5)}.
                        </p>
                      </article>
                      <p>
                        <b>Дополнительно исключено:</b> рассмотрение заявлений
                        за 2 рабочих дня — показатель признан некорректным для
                        рейтинга. <b>Баллы:</b> результат {"сентября"} ÷ план × 100,
                        максимум — 100. Неприменимый показатель исключается;
                        обязательный показатель без строки помечается «Нет данных»
                        и не получает фиктивного нулевого результата.
                      </p>
                    </div>
                  </details>
                  <div className="ratingSummary">
                    <article>
                      <small>МО в группе</small>
                      <strong>{currentRating.length}</strong>
                    </article>
                    <article>
                      <small>Средний балл</small>
                      <strong>
                        {format(
                          rankedCurrent.reduce(
                            (s, r) => s + (r.score ?? 0),
                            0,
                          ) / Math.max(1, rankedCurrent.length),
                          1,
                        )}
                      </strong>
                    </article>
                    <article>
                      <small>Среднее выполнение</small>
                      <strong>
                        {format(
                          currentRating.reduce(
                            (s, r) =>
                              s + (r.passed / Math.max(1, r.total)) * 100,
                            0,
                          ) / Math.max(1, currentRating.length),
                          0,
                        )}
                        %
                      </strong>
                    </article>
                    <article>
                      <small>Нет данных для балла</small>
                      <strong className="red">
                        {currentRating.filter((r) => r.score === null).length}
                      </strong>
                    </article>
                  </div>
                  <div className="ratingPanels">
                    <RatingPanel
                      title="Топ-5 группы"
                      subtitle="пять максимальных интегральных баллов"
                      rows={rankedCurrent.slice(0, 5)}
                      tone="good"
                    />
                    <RatingPanel
                      title="Требуют внимания"
                      subtitle="минимальный интегральный балл"
                      rows={[...rankedCurrent]
                        .sort(
                          (a, b) =>
                            (a.score ?? Infinity) - (b.score ?? Infinity) ||
                            a.name.localeCompare(b.name, "ru"),
                        )
                        .slice(0, 5)}
                      tone="bad"
                    />
                    <RatingPanel
                      title="Наибольший рост"
                      subtitle={`${"сентябрь"} по сравнению с ${"августом"}`}
                      rows={[...currentRating]
                        .filter((r) => r.change !== null)
                        .sort((a, b) => (b.change ?? 0) - (a.change ?? 0))
                        .slice(0, 5)}
                      tone="warn"
                      showChange
                    />
                  </div>
                  <div className="allMosHead ratingAllHead">
                    <div>
                      <p className="eyebrow">ПОЛНАЯ РАСШИФРОВКА</p>
                      <h2>{ratingType}</h2>
                      <p>
                        Место определяется баллом; при равенстве — полнотой
                        данных и названием МО
                      </p>
                    </div>
                    <span>{currentRating.length} МО</span>
                  </div>
                  <div className="toolbar">
                    <input
                      value={ratingQuery}
                      onChange={(e) => setRatingQuery(e.target.value)}
                      placeholder="Найти медицинскую организацию"
                    />
                    <span className="sortHint">
                      Нажмите «Расшифровка», чтобы увидеть вклад каждого
                      показателя
                    </span>
                  </div>
                  <div className="tableWrap">
                    <table className="matrix ratingTable">
                      <thead>
                        <tr>
                          <th>
                            <button
                              className={
                                ratingSortKey === "place" ? "sorted" : ""
                              }
                              onClick={() => setRatingSort("place")}
                            >
                              Место{" "}
                              <i>
                                {sortMark(
                                  ratingSortKey === "place",
                                  ratingSortDirection,
                                )}
                              </i>
                            </button>
                          </th>
                          <th>
                            <button
                              className={
                                ratingSortKey === "name" ? "sorted" : ""
                              }
                              onClick={() => setRatingSort("name")}
                            >
                              Медицинская организация{" "}
                              <i>
                                {sortMark(
                                  ratingSortKey === "name",
                                  ratingSortDirection,
                                )}
                              </i>
                            </button>
                          </th>
                          <th>
                            <button
                              className={
                                ratingSortKey === "score" ? "sorted" : ""
                              }
                              onClick={() => setRatingSort("score")}
                            >
                              Итоговый балл{" "}
                              <i>
                                {sortMark(
                                  ratingSortKey === "score",
                                  ratingSortDirection,
                                )}
                              </i>
                            </button>
                          </th>
                          <th>
                            <button
                              className={
                                ratingSortKey === "care" ? "sorted" : ""
                              }
                              onClick={() => setRatingSort("care")}
                            >
                              По случаям · 70%{" "}
                              <i>
                                {sortMark(
                                  ratingSortKey === "care",
                                  ratingSortDirection,
                                )}
                              </i>
                            </button>
                          </th>
                          <th>
                            <button
                              className={
                                ratingSortKey === "services" ? "sorted" : ""
                              }
                              onClick={() => setRatingSort("services")}
                            >
                              Услуги · 20%{" "}
                              <i>
                                {sortMark(
                                  ratingSortKey === "services",
                                  ratingSortDirection,
                                )}
                              </i>
                            </button>
                          </th>
                          <th>
                            ТВСП<small>накопительно на {ratingMonth.endDate.slice(0, 5)}</small>
                          </th>
                          <th>
                            <button
                              className={
                                ratingSortKey === "passed" ? "sorted" : ""
                              }
                              onClick={() => setRatingSort("passed")}
                            >
                              Выполнено{" "}
                              <i>
                                {sortMark(
                                  ratingSortKey === "passed",
                                  ratingSortDirection,
                                )}
                              </i>
                            </button>
                          </th>
                          <th>
                            <button
                              className={
                                ratingSortKey === "change" ? "sorted" : ""
                              }
                              onClick={() => setRatingSort("change")}
                            >
                              Динамика балла{" "}
                              <i>
                                {sortMark(
                                  ratingSortKey === "change",
                                  ratingSortDirection,
                                )}
                              </i>
                            </button>
                          </th>
                          <th>
                            <button
                              className={
                                ratingSortKey === "coverage" ? "sorted" : ""
                              }
                              onClick={() => setRatingSort("coverage")}
                            >
                              Полнота обязательных данных{" "}
                              <i>
                                {sortMark(
                                  ratingSortKey === "coverage",
                                  ratingSortDirection,
                                )}
                              </i>
                            </button>
                          </th>
                          <th>
                            <button
                              className={
                                ratingSortKey === "status" ? "sorted" : ""
                              }
                              onClick={() => setRatingSort("status")}
                            >
                              Статус{" "}
                              <i>
                                {sortMark(
                                  ratingSortKey === "status",
                                  ratingSortDirection,
                                )}
                              </i>
                            </button>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRating.map((r) => {
                          const rankedIndex = rankedCurrent.findIndex(
                            (x) => x.key === r.key,
                          );
                          const place =
                            rankedIndex < 0 ? null : rankedIndex + 1;
                          return (
                            <tr key={r.key}>
                              <td>
                                <b className="rank">{place ?? "—"}</b>
                              </td>
                              <td>
                                <strong>{displayMoName(r.name, r.key)}</strong>
                                <details className="ratingBreakdown">
                                  <summary>
                                    Расшифровка: {r.dataCount} из {r.total}{" "}
                                    обязательных показателей с данными
                                  </summary>
                                  <div>
                                    {r.details.map((d) => (
                                      <p key={d.id}>
                                        <span>{d.name}</span>
                                        <b>
                                          {d.numerator !== null &&
                                          d.denominator !== null
                                            ? `${format(d.numerator, 0)} из ${format(d.denominator, 0)} · `
                                            : ""}
                                          {format(d.fact, 2)}%
                                          <small>
                                            план {format(d.plan, 2)}%
                                          </small>
                                        </b>
                                        <em>{format(d.score, 1)} балла</em>
                                      </p>
                                    ))}
                                    {r.missing.map((name) => (
                                      <p
                                        className="missingRating"
                                        key={`missing-${name}`}
                                      >
                                        <span>{name}</span>
                                        <b>Нет данных за {"сентябрь"}</b>
                                        <em>без оценки</em>
                                      </p>
                                    ))}
                                  </div>
                                </details>
                              </td>
                              <td>
                                <b className="ratingScore">
                                  {r.score === null ? "—" : format(r.score, 1)}
                                </b>
                                <small>
                                  {r.score === null ? "нет данных" : "из 100"}
                                </small>
                              </td>
                              <td>
                                <b>{format(r.blocks.care, 1)}</b>
                                <small>вес 70%</small>
                              </td>
                              <td>
                                <b>{format(r.blocks.services, 1)}</b>
                                <small>вес 20%</small>
                              </td>
                              <td>
                                <b>{format(r.blocks.readiness, 1)}</b>
                                <small>вес 10%</small>
                              </td>
                              <td>
                                <b>
                                  {r.passed} из {r.total}
                                </b>
                                <small>
                                  {format(
                                    (r.passed / Math.max(1, r.total)) * 100,
                                    0,
                                  )}
                                  %
                                </small>
                              </td>
                              <td>
                                <span
                                  className={`trendPill ${(r.change ?? 0) > 0 ? "up" : (r.change ?? 0) < 0 ? "down" : ""}`}
                                >
                                  {r.change === null
                                    ? "нет сопоставимого набора"
                                    : `${r.change > 0 ? "↑" : r.change < 0 ? "↓" : "→"} ${format(Math.abs(r.change), 1)} балла`}
                                </span>
                              </td>
                              <td>
                                <b>{format(r.coverage, 0)}%</b>
                                <small>
                                  {r.dataCount} из {r.total}
                                </small>
                              </td>
                              <td>
                                <span
                                  className={`statusChip ${r.score === null ? "na" : r.score >= 95 ? "good" : r.score >= 80 ? "warn" : r.score >= 50 ? "bad" : "critical"}`}
                                >
                                  {r.score === null
                                    ? "Нет данных"
                                    : r.score >= 95
                                      ? "Лидер"
                                      : r.score >= 80
                                        ? "Близко к выполнению"
                                        : r.score >= 50
                                          ? "Требует внимания"
                                          : "Критическое отставание"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p className="prototypeNote">
                    Тип МО и перечень применимых показателей взяты из
                    справочника «МО по показателям». ДРКБ и РКБ занимают по
                    одному месту. ДЦ МЗ РТ и самостоятельные ССМП в сводном
                    рейтинге не участвуют.
                    Спасская ЦРБ — филиал РКБ, отдельное место ей не присваивается;
                    показатели филиала не суммируются по одному лишь OID РКБ.
                    <a href="/birt/reorganizations" style={{ marginLeft: 8 }}>Сверка филиала и OID СП</a>.
                  </p>
                </>
              )}
              </>}
            </>
          )}

          {tab === "hearings" && (
            <>
              <div className="pageHead hearingHead">
                <div>
                  <p className="eyebrow">ОПЕРАТИВНЫЙ УПРАВЛЕНЧЕСКИЙ КОНТРОЛЬ</p>
                  <h1>МО для заслушивания</h1>
                  <p>
                    Три очереди: оперативные антилидеры, закрытый месячный
                    контроль кадровых показателей и повторный контроль заслушанных МО. Все действующие МО доступны в отдельном справочном списке.
                    Спасская ЦРБ учитывается как филиал РКБ без отдельной управленческой позиции.
                    <a href="/birt/reorganizations" style={{ marginLeft: 8 }}>Справочник подразделений</a>
                  </p>
                </div>
                <div className="hearingPeriod">
                  <small>Последние срезы</small>
                  <strong>срезы по {releaseRuntime.operationalCut.period}</strong>
                  <span>период каждого показателя указан в расшифровке</span>
                </div>
              </div>
              <div className="hearingStats">
                <article>
                  <small>ТОП-10 формируют</small>
                  <strong className="red">
                    {format(hearingImpactSummary.topTenShare, 1)}%
                  </strong>
                  <span>взвешенного оперативного недостижения</span>
                </article>
                <article className="heard">
                  <small>Заслушаны</small>
                  <strong>
                    {hearingRows.filter((row) => row.heard).length}
                  </strong>
                  <span>статус и контрольная точка зафиксированы</span>
                </article>
                <article>
                  <small>Заслушать обязательно</small>
                  <strong className="red">
                    {
                      hearingRows.filter(
                        (row) => row.failedCount > 0 && row.level === "mandatory" && !row.heard,
                      ).length
                    }
                  </strong>
                  <span>ещё не заслушаны</span>
                </article>
                <article>
                  <small>Усиленный контроль</small>
                  <strong className="amber">
                    {
                      hearingRows.filter(
                        (row) => row.failedCount > 0 && row.level === "control" && !row.heard,
                      ).length
                    }
                  </strong>
                  <span>предупредить и проверить</span>
                </article>
                <article>
                  <small>Месячный контроль 500+</small>
                  <strong>{hearingRows.filter((row) => row.monthlyFailedCount > 0 && !row.heard).length}</strong>
                  <span>МО ниже плана закрытого месяца</span>
                </article>
                <article>
                  <small>Нет полных данных</small>
                  <strong>
                    {hearingRows.filter((row) => row.coverage < 100).length}
                  </strong>
                  <span>обязательный показатель отсутствует</span>
                </article>
              </div>
              <details className="hearingMethod">
                <summary>Как рассчитывается приоритет заслушивания</summary>
                <div>
                  <p>
                    <b>1</b>
                    <span>целевое количество для долей = план / 100 × знаменатель МО; для МАХ — персональный накопительный план МО</span>
                  </p>
                  <p>
                    <b>2</b>
                    <span>дефицит = MAX(0; цель − фактический числитель)</span>
                  </p>
                  <p>
                    <b>3</b>
                    <span>доля дефицита МО = дефицит МО ÷ дефицит РТ</span>
                  </p>
                  <p>
                    <b>4</b>
                    <span>оперативный вес блоков: помощь 70%, сервисы 20% (ЕПГУ, свидетельства, ТМК и ЛВН МАХ), готовность 10%</span>
                  </p>
                  <p>
                    <b>5</b>
                    <span>приоритет: влияние 60%, устойчивость 20%, ухудшение 10%, широта 10%</span>
                  </p>
                </div>
                <em>
                  500+ не входит в оперативный приоритет: закрытый месяц показан
                  отдельной очередью, неполный текущий месяц — только как траектория.
                  Отсутствие обязательных данных считается отдельным риском, а не нулём.
                </em>
              </details>
              <details className="hearingMethod hearingTopTen" open>
                <summary>
                  ТОП-10 МО по влиянию на результат Республики Татарстан
                </summary>
                <div>
                  {hearingImpactSummary.topTen.map((row, index) => (
                    <p key={row.key}>
                      <b>{index + 1}</b>
                      <span>
                        {displayMoName(row.name, row.key)} — влияние {format(row.operationalImpact, 2)} из 100
                      </span>
                    </p>
                  ))}
                </div>
                <em>
                  ТОП-10: {format(hearingImpactSummary.topTenContribution, 2)} из 100, или {format(hearingImpactSummary.topTenShare, 1)}% взвешенного оперативного недостижения.
                </em>
              </details>
              <div className="hearingQueue" role="group" aria-label="Очередь заслушивания">
                <button
                  className={hearingQueue === "operational" ? "active" : ""}
                  onClick={() => { setHearingQueue("operational"); setHearingLevel("all"); }}
                >
                  Оперативные антилидеры
                  <small>{hearingRows.filter((row) => row.failedCount > 0 && !row.heard).length} МО</small>
                </button>
                <button
                  className={hearingQueue === "monthly" ? "active" : ""}
                  onClick={() => { setHearingQueue("monthly"); setHearingLevel("all"); }}
                >
                  Месячный контроль 500+
                  <small>{hearingRows.filter((row) => row.monthlyFailedCount > 0 && !row.heard).length} МО</small>
                </button>
                <button
                  className={hearingQueue === "heard" ? "active" : ""}
                  onClick={() => { setHearingQueue("heard"); setHearingLevel("all"); }}
                >
                  Заслушаны — повторный контроль
                  <small>{hearingRows.filter((row) => row.heard).length} МО</small>
                </button>
                <button
                  className={hearingQueue === "all" ? "active" : ""}
                  onClick={() => { setHearingQueue("all"); setHearingLevel("all"); }}
                >
                  Все МО
                  <small>{hearingProfiles.length} МО</small>
                </button>
              </div>
              <div className="hearingToolbar">
                <input
                  value={hearingQuery}
                  onChange={(event) => {
                    setHearingQuery(event.target.value);
                    if (event.target.value.trim()) { setHearingQueue("all"); setHearingLevel("all"); setHearingType("Все типы МО"); }
                  }}
                  placeholder="Найти медицинскую организацию"
                />
                <select
                  value={hearingType}
                  onChange={(event) => setHearingType(event.target.value)}
                >
                  {hearingTypes.map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </select>
                {hearingQueue !== "all" && <div role="group" aria-label="Уровень контроля">
                  <button
                    className={hearingLevel === "all" ? "active" : ""}
                    onClick={() => setHearingLevel("all")}
                  >
                    Все
                  </button>
                  <button
                    className={hearingLevel === "mandatory" ? "active" : ""}
                    onClick={() => setHearingLevel("mandatory")}
                  >
                    Заслушать
                  </button>
                  <button
                    className={hearingLevel === "control" ? "active" : ""}
                    onClick={() => setHearingLevel("control")}
                  >
                    Контроль
                  </button>
                </div>}
                <span>{visibleHearingRows.length} МО</span>
              </div>
              {hearingQueue === "heard" && <div className="hearingChangeToolbar">
                <b>Динамика показателей заслушанных МО</b>
                <div role="group" aria-label="Динамика показателей">
                  <button
                    className={hearingChangeFilter === "all" ? "active" : ""}
                    onClick={() => setHearingChangeFilter("all")}
                  >
                    Все
                  </button>
                  <button
                    className={
                      hearingChangeFilter === "worsened"
                        ? "active worsened"
                        : "worsened"
                    }
                    onClick={() => setHearingChangeFilter("worsened")}
                  >
                    ↓ Ухудшились
                  </button>
                  <button
                    className={
                      hearingChangeFilter === "improved"
                        ? "active improved"
                        : "improved"
                    }
                    onClick={() => setHearingChangeFilter("improved")}
                  >
                    ↑ Улучшились
                  </button>
                  <button
                    className={
                      hearingChangeFilter === "same" ? "active same" : "same"
                    }
                    onClick={() => setHearingChangeFilter("same")}
                  >
                    → Без изменений
                  </button>
                </div>
              </div>}
              <div className="hearingList">
                {visibleHearingRows.map((row, index) => {
                  const snapshotSummary = hearingSnapshotSummary(row);
                  const directoryOnly = !row.heard && row.failedCount === 0 && row.monthlyFailedCount === 0;
                  const directoryStatus = row.missingCount > 0 ? "Нет полных данных" : row.total === 0 && row.monthlyTotal === 0 ? "Нет оцениваемых показателей" : "Нет невыполненных показателей";
                  return (
                    <article
                      key={row.key}
                      className={`${directoryOnly ? "directoryOnly" : row.level}${row.heard ? " heard" : ""}`}
                    >
                      <div className="hearingRank">
                        <i>{index + 1}</i>
                        <div>
                          <h2>{displayMoName(row.name, row.key)}</h2>
                          <p>{row.type}</p>
                        </div>
                        <strong>
                          {hearingQueue === "monthly"
                            ? `${row.monthlyFailedCount} из ${row.monthlyTotal}`
                            : format(row.priority, 1)}
                          <small>{hearingQueue === "monthly" ? "месячных показателей ниже плана" : "приоритет из 100"}</small>
                        </strong>
                        <span>
                          {directoryOnly ? directoryStatus : row.heard
                            ? "Заслушана"
                            : row.level === "mandatory"
                              ? "Заслушать"
                              : "Контроль"}
                        </span>
                      </div>
                      {row.heard && snapshotSummary.snapshot && (
                        <div className="hearingSnapshotSummary">
                          <div>
                            <small>Контрольная точка</small>
                            <b>{snapshotSummary.snapshot.fixedAt ?? hearingSnapshots.fixedAt}</b>
                            <span>
                              показатели восстановлены из версии на момент
                              фиксации статуса
                            </span>
                          </div>
                          <p className="improved">
                            <small>Улучшилось</small>
                            <b>{snapshotSummary.improved}</b>
                          </p>
                          <p className="worsened">
                            <small>Ухудшилось</small>
                            <b>{snapshotSummary.worsened}</b>
                          </p>
                          <p>
                            <small>Без изменения</small>
                            <b>{snapshotSummary.same}</b>
                          </p>
                          <p>
                            <small>Сопоставлено</small>
                            <b>{snapshotSummary.comparable}</b>
                          </p>
                          <p>
                            <small>Текущий приоритет</small>
                            <b>{format(row.priority, 1)} из 100</b>
                            <span>исторический приоритет не пересчитывается задним числом</span>
                          </p>
                        </div>
                      )}
                      <div className="hearingSignals">
                        <p>
                          <small>{hearingQueue === "monthly" ? "Месячных ниже плана" : "Оперативных ниже плана"}</small>
                          <b>
                            {hearingQueue === "monthly" ? row.monthlyFailedCount : row.failedCount} из {hearingQueue === "monthly" ? row.monthlyTotal : row.total}
                          </b>
                        </p>
                        <p>
                          <small>{hearingQueue === "monthly" ? "Минимальное выполнение плана" : "Проблемных блоков"}</small>
                          <b>{hearingQueue === "monthly" ? `${format(row.monthlyScore, 0)}%` : `${row.failedBlocks} из 3`}</b>
                        </p>
                        <p>
                          <small>Показателей с данными</small>
                          <b>{row.dataCount}</b>
                        </p>
                        <p>
                          <small>Нет обязательных данных</small>
                          <b className={row.missingCount ? "red" : ""}>
                            {row.missingCount}
                          </b>
                        </p>
                        <p>
                          <small>Полнота обязательных</small>
                          <b>{format(row.coverage, 0)}%</b>
                        </p>
                      </div>
                      <div className="hearingReason">
                        <div>
                          <small>{directoryOnly ? "Статус контроля" : "Главная причина включения"}</small>
                          <b>
                            {directoryOnly ? directoryStatus : (hearingQueue === "monthly" ? row.monthlyMainProblem : row.mainProblem)?.name ??
                              "Обязательные данные не представлены"}
                          </b>
                          {!directoryOnly && (hearingQueue === "monthly" ? row.monthlyMainProblem : row.mainProblem) && (() => {
                            const problem = hearingQueue === "monthly" ? row.monthlyMainProblem : row.mainProblem;
                            return problem ? (
                            <span>
                              {problem.fact === null
                                ? "нет актуальной строки в источнике"
                                : `${problem.count !== null && problem.volume !== null ? `${format(problem.count, 0)} из ${format(problem.volume, 0)} · ` : ""}${format(problem.fact, 2)}${problem.unit} при плане ${format(problem.plan, 2)}${problem.unit}${hearingQueue === "monthly" ? " · закрытый месяц" : ` · влияние ${format(problem.weightedImpact ?? 0, 2)} из 100`}`}
                            </span>
                            ) : null;
                          })()}
                        </div>
                        <p>
                          <small>{hearingQueue === "monthly" ? "Контур оценки" : "Взвешенное влияние"}</small>
                          <b>
                            {hearingQueue === "monthly"
                              ? "закрытый полный месяц"
                              : `${format(row.operationalImpact, 2)} из 100 · место по влиянию ${row.impactRank}`}
                          </b>
                        </p>
                      </div>
                      <details className="hearingDetails">
                        <summary>
                          Показатели по медицинской организации (
                          {
                            hearingMetricsForDisplay(row, hearingChangeFilter)
                              .length
                          }{" "}
                          из {row.metrics.length})
                        </summary>
                        <div>
                          {hearingMetricGroupsForDisplay(row, hearingChangeFilter).map(({ group, metrics }) => (
                            <section className="hearingMetricGroup" key={group.code}>
                              <h4>{group.label}</h4>
                              {metrics.map((metric) => {
                            const comparison = hearingMetricChange(
                              row.key,
                              metric,
                            );
                            const neutralMissing =
                              metric.id === "death" &&
                              metric.status === "missing";
                            return (
                              <p
                                className={`hearingMetric ${metric.status}${metric.status === "missing" ? " missingRating" : ""} change-${comparison.direction}`}
                                key={metric.id}
                              >
                                <span>
                                  {metric.name}
                                  <small>
                                    {metric.period} · срез {metric.date}
                                  </small>
                                  {metric.detail && (
                                    <small>{metric.id === "remd-registration-errors" ? "ТОП ошибок" : "Комментарий"}: {metric.detail}</small>
                                  )}
                                  <small>
                                    Статус: {metric.applicable === false
                                      ? "Неприменимо"
                                      : metric.status === "missing"
                                        ? "Нет данных"
                                        : metric.affectsPriority
                                          ? "Влияет на оперативный приоритет"
                                          : isMonthlyWorkforceMetric(metric.id) && !metric.id.startsWith("operational500_")
                                            ? "Месячный контроль"
                                          : "Справочно"}
                                    {metric.weightedImpact !== null && metric.weightedImpact !== undefined
                                      ? ` · влияние ${format(metric.weightedImpact, 2)} из 100`
                                      : ""}
                                  </small>
                                  {row.heard && comparison.baseline && (
                                    <small>
                                      на дату фиксации:{" "}
                                      {comparison.baseline.fact === null
                                        ? "нет данных"
                                        : `${format(comparison.baseline.fact, 2)}${comparison.baseline.unit}`}{" "}
                                      · срез {comparison.baseline.date}
                                    </small>
                                  )}
                                </span>
                                <b>
                                  {metric.fact === null
                                    ? "Нет данных"
                                    : `${metric.count !== null && metric.volume !== null ? `${format(metric.count, 0)} из ${format(metric.volume, 0)} · ` : ""}${format(metric.fact, 2)}${metric.unit}`}
                                  <small>
                                    {metric.plan === null
                                      ? metric.planLabel ?? "без персонального плана МО"
                                      : `план ${format(metric.plan, 2)}${metric.unit}`}
                                  </small>
                                  {metric.plan !== null && metric.planLabel && <small>{metric.planLabel}</small>}
                                </b>
                                <em className={comparison.direction}>
                                  {comparison.change === null
                                    ? neutralMissing
                                      ? "нет данных · не оценивается"
                                      : metric.applicable === false
                                        ? "неприменимо · не влияет"
                                      : metric.status === "reference"
                                        ? metric.planLabel && metric.passed !== null
                                          ? `план ${metric.passed ? "достигнут" : "не достигнут"} · справочно`
                                          : "справочно · не влияет"
                                        : metric.status === "missing"
                                          ? "обязательный показатель"
                                          : metric.passed
                                            ? "выполнен"
                                            : "не выполнен"
                                    : `${comparison.direction === "improved" ? "↑ улучшение" : comparison.direction === "worsened" ? "↓ ухудшение" : "→ без изменения"} · ${format(Math.abs(comparison.change), 2)}${metric.unit === "%" ? " п.п." : ` ${metric.unit}`}`}
                                </em>
                              </p>
                            );
                              })}
                            </section>
                          ))}
                        </div>
                      </details>
                    </article>
                  );
                })}
              </div>
            </>
          )}

          {tab === "incident38" && <><IndicatorHelp metric="incident38" name="И38 · Запись к врачу" /><Incident38Dashboard onOpenFrmrMo={(oid) => { setFrmrTargetOid(oid); setShowMatrixSections(false); setMobileMenuOpen(false); setTab("frmr"); }} /></>}
          {tab === "vitrina" && <><IndicatorHelp metric="vitrina" name="Витрина записи к врачу" /><VitrinaDashboard /></>}

          {tab === "waybill" && (
            <>
              <div className="pageHead waybillHead">
                <h1>Электронный путевой лист</h1>
                <div className="asofPanel">
                  <small>
                    {waybillMode === "week" ? "Текущая неделя" : "Полный месяц"}
                  </small>
                  <strong>
                    {waybillMode === "week"
                      ? electronicWaybillWeekly.current.period
                      : electronicWaybill.period}
                  </strong>
                </div>
              </div>
              <IndicatorHelp metric="waybill" name="Электронный путевой лист" />
              <section className="waybillDynamics">
                <div className="dynamicsHead">
                  <div>
                    <b>
                      {waybillMode === "week"
                        ? "Недельная динамика"
                        : "Последний полный месяц"}
                    </b>
                    <span>
                      {waybillMode === "week"
                        ? "Региональные итоги двух полных недель; детализация МО — по текущему срезу"
                        : "Закрытый октябрь показан отдельно от текущих недельных срезов"}
                    </span>
                  </div>
                  <div
                    className="modeSwitch"
                    role="group"
                    aria-label="Период ЭПЛ"
                  >
                    <button
                      className={waybillMode === "week" ? "active" : ""}
                      onClick={() => setWaybillMode("week")}
                    >
                      Неделя
                    </button>
                    <button
                      className={waybillMode === "month" ? "active" : ""}
                      onClick={() => setWaybillMode("month")}
                    >
                      Месяц
                    </button>
                  </div>
                </div>
                {waybillMode === "week" ? (
                  <div className="dynamicsCards waybillCards eplWeeklyCards">
                    <article>
                      <small>Предыдущая неделя</small>
                      <strong>
                        {format(
                          (electronicWaybillWeekly.previous.systemSummary
                            .vehiclesWithMovement /
                            electronicWaybillWeekly.previous.systemSummary
                              .vehicles) *
                            100,
                          2,
                        )}
                        %
                      </strong>
                      <span>
                        {format(
                          electronicWaybillWeekly.previous.systemSummary
                            .vehiclesWithMovement,
                          0,
                        )}{" "}
                        из{" "}
                        {format(
                          electronicWaybillWeekly.previous.systemSummary
                            .vehicles,
                          0,
                        )}{" "}
                        ТС · {electronicWaybillWeekly.previous.period}
                      </span>
                    </article>
                    <article>
                      <small>Текущая неделя</small>
                      <strong>
                        {format(
                          (electronicWaybillWeekly.current.systemSummary
                            .vehiclesWithMovement /
                            electronicWaybillWeekly.current.systemSummary
                              .vehicles) *
                            100,
                          2,
                        )}
                        %
                      </strong>
                      <span>
                        {format(
                          electronicWaybillWeekly.current.systemSummary
                            .vehiclesWithMovement,
                          0,
                        )}{" "}
                        из{" "}
                        {format(
                          electronicWaybillWeekly.current.systemSummary
                            .vehicles,
                          0,
                        )}{" "}
                        ТС · {electronicWaybillWeekly.current.period}
                      </span>
                    </article>
                    <article className={waybillMovementDelta >= 0 ? "positive" : "negative"}>
                      <small>Изменение движения</small>
                      <strong>
                        {waybillMovementDelta > 0 ? "↑" : waybillMovementDelta < 0 ? "↓" : "→"}{" "}
                        {format(Math.abs(waybillMovementDelta), 2)} п.п.
                      </strong>
                      <span>
                        +
                        {format(
                          electronicWaybillWeekly.current.systemSummary
                            .vehiclesWithMovement -
                            electronicWaybillWeekly.previous.systemSummary
                              .vehiclesWithMovement,
                          0,
                        )}{" "}
                        ТС с движением
                      </span>
                    </article>
                    <article className={waybillCoverageDelta >= 0 ? "positive" : "negative"}>
                      <small>ТС с путевыми листами</small>
                      <strong>
                        {waybillCoverageDelta > 0 ? "↑" : waybillCoverageDelta < 0 ? "↓" : "→"}{" "}
                        {format(Math.abs(waybillCoverageDelta), 2)} п.п.
                      </strong>
                      <span>
                        {format(
                          electronicWaybillWeekly.previous.systemSummary
                            .vehiclesWithWaybills,
                          0,
                        )}{" "}
                        →{" "}
                        {format(
                          electronicWaybillWeekly.current.systemSummary
                            .vehiclesWithWaybills,
                          0,
                        )}{" "}
                        ТС
                      </span>
                    </article>
                  </div>
                ) : (
                  <div className="dynamicsCards waybillCards">
                    <article>
                      <small>Организации в детализации</small>
                      <strong>
                        {format(electronicWaybill.detail.organizations, 0)}
                      </strong>
                      <span>номерные группы исходного отчёта</span>
                    </article>
                    <article>
                      <small>Транспортные средства</small>
                      <strong>
                        {format(electronicWaybill.detail.vehicles, 0)}
                      </strong>
                      <span>сумма строк организаций</span>
                    </article>
                    <article className="positive">
                      <small>ТС с движением более 1 км</small>
                      <strong>
                        {format(
                          (electronicWaybill.detail.vehiclesWithMovement /
                            electronicWaybill.detail.vehicles) *
                            100,
                          2,
                        )}
                        %
                      </strong>
                      <span>
                        {format(
                          electronicWaybill.detail.vehiclesWithMovement,
                          0,
                        )}{" "}
                        из {format(electronicWaybill.detail.vehicles, 0)} ТС
                      </span>
                    </article>
                    <article className="negative">
                      <small>ТС без движения</small>
                      <strong>
                        {format(
                          electronicWaybill.detail.vehicles -
                            electronicWaybill.detail.vehiclesWithMovement,
                          0,
                        )}
                      </strong>
                      <span>требуют проверки использования</span>
                    </article>
                  </div>
                )}
              </section>
              <div className="waybillSecondaryStats">
                {waybillMode === "week" ? (
                  <>
                    <article>
                      <small>ТС без движения</small>
                      <strong>
                        {format(
                          electronicWaybillWeekly.current.systemSummary
                            .vehicles -
                            electronicWaybillWeekly.current.systemSummary
                              .vehiclesWithMovement,
                          0,
                        )}
                      </strong>
                      <span>по итоговой строке текущей недели</span>
                    </article>
                    <article>
                      <small>Группы с движением</small>
                      <strong>
                        {format(
                          electronicWaybillWeekly.current.detail
                            .organizationsWithMovement,
                          0,
                        )}
                      </strong>
                      <span>
                        из{" "}
                        {format(
                          electronicWaybillWeekly.current.detail.organizations,
                          0,
                        )}{" "}
                        групп
                      </span>
                    </article>
                    <article>
                      <small>Группы без движения</small>
                      <strong>
                        {format(
                          electronicWaybillWeekly.current.detail
                            .zeroMovementOrganizations,
                          0,
                        )}
                      </strong>
                      <span>при наличии транспорта</span>
                    </article>
                    <article>
                      <small>Создано путевых листов</small>
                      <strong>
                        {format(
                          electronicWaybillWeekly.current.detail.waybills,
                          0,
                        )}
                      </strong>
                      <span>текущая неделя · группы сопоставлены</span>
                    </article>
                  </>
                ) : (
                  <>
                    <article>
                      <small>Группы с движением</small>
                      <strong>
                        {format(
                          electronicWaybill.rows.filter((r) => r.moved > 0)
                            .length,
                          0,
                        )}
                      </strong>
                      <span>
                        из {format(electronicWaybill.detail.organizations, 0)}{" "}
                        групп
                      </span>
                    </article>
                    <article>
                      <small>Группы без движения</small>
                      <strong>
                        {format(
                          electronicWaybill.detail.zeroMovementOrganizations,
                          0,
                        )}
                      </strong>
                      <span>при наличии транспорта</span>
                    </article>
                    <article>
                      <small>Создано путевых листов</small>
                      <strong>
                        {format(electronicWaybill.detail.waybills, 0)}
                      </strong>
                      <span>сумма детализации по организациям</span>
                    </article>
                    <article>
                      <small>Водители с путевыми листами</small>
                      <strong>
                        {format(
                          electronicWaybill.detail.driversWithWaybills,
                          0,
                        )}
                      </strong>
                      <span>сумма детализации по организациям</span>
                    </article>
                  </>
                )}
              </div>
              <p className="sourceDataNote" data-testid="epl-source-perimeter-warning">
                <b>Контроль состава:</b> {waybillMode === "week"
                  ? electronicWaybillWeekly.periodCorrection
                  : "В октябрьском отчёте указано 126 организаций, но имеются 123 номерные группы: 39–41 отсутствуют. Их показатели не заменяются нулём."}{" "}
                В детализации скрыты только группы с 0 ТС, недействующие учреждения и организации вне выбранного контура; исходный региональный итог не пересчитывается. Два закрытых санатория исключены из всех вариантов отбора, но сохранены в исходном отчёте. Некорректные строки (ТС с движением больше всех ТС) сохранены в таблице, исключены из рейтингов и зон выполнения.
              </p>
              <section
                className="waybillZones"
                aria-label="Зоны использования ЭПЛ"
              >
                <div>
                  <b>Зоны использования</b>
                  <span>проектные пороги · выбранный контур организаций</span>
                </div>
                <button onClick={() => setWaybillStatus("stable")}>
                  <i className="zoneStable" />
                  <strong>{waybillZones.stable}</strong>
                  <span>устойчиво · ≥80%</span>
                </button>
                <button onClick={() => setWaybillStatus("partial")}>
                  <i className="zonePartial" />
                  <strong>{waybillZones.partial}</strong>
                  <span>частично · 30–79%</span>
                </button>
                <button onClick={() => setWaybillStatus("low")}>
                  <i className="zoneLow" />
                  <strong>{waybillZones.low}</strong>
                  <span>низко · 1–29%</span>
                </button>
                <button onClick={() => setWaybillStatus("noMovement")}>
                  <i className="zoneZero" />
                  <strong>{waybillZones.noMovement}</strong>
                  <span>нет движения · 0%</span>
                </button>
              </section>
              <div className="meetingBlocks waybillRankings twoBlocks">
                <section className="rankingBlock movementLeaders">
                  <div className="rankingTitle">
                    <span>
                      <h3>Наибольшая активность</h3>
                      <small>наибольшее количество ТС с движением</small>
                    </span>
                    <b>10</b>
                  </div>
                  <div className="rankingRows">
                    {waybillLeaders.map((row, index) => (
                      <div key={row.name}>
                        <span className="miniRank">{index + 1}</span>
                        <p title={displayWaybillMoName(row.name)}>
                          {displayWaybillMoName(row.name)}
                        </p>
                        <b>{row.moved} движ.</b>
                        <strong>
                          {row.vehicles} ТС · {format(row.movementShare, 2)}%
                        </strong>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="rankingBlock bad movementAttention">
                  <div className="rankingTitle">
                    <span>
                      <h3>Требуют внимания</h3>
                      <small>наибольший вклад в региональную долю ТС без движения</small>
                    </span>
                    <b>10</b>
                  </div>
                  <div className="rankingRows">
                    {waybillAttention.map((row, index) => {
                      const idle = waybillUnrecordedMovement(row),
                        localPercent = waybillOrganizationNoMovementPercent(row),
                        influence = waybillRegionalNonMovementImpact(row, waybillRegionalVehicles),
                        previous =
                          waybillMode === "week"
                            ? previousWaybillByName.get(row.name)
                            : null,
                        persistent = Boolean(
                          previous && previous.moved === 0 && row.moved === 0,
                        );
                      return (
                        <div key={row.sourceNumber}>
                          <span className="miniRank">{index + 1}</span>
                          <p title={displayWaybillMoName(row.name)}>
                          {displayWaybillMoName(row.name)}
                            {persistent && <small>0% вторую неделю</small>}
                          </p>
                          <b>{influence === null ? "Нет данных" : `${format(influence, 2)} п.п.`}</b>
                          <strong className="waybillAttentionVolume">
                            {idle === null ? "Нет данных" : `${format(idle, 0)} из ${format(row.vehicles, 0)} ТС`}
                            <small>{localPercent === null ? "Нет данных" : `${format(localPercent, 1)}% без движения`}</small>
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                  <p className="waybillInfluenceMethod">
                    Влияние, п.п. = ТС МО без зафиксированного движения / все ТС РТ × 100.
                    Региональный знаменатель: {format(waybillRegionalVehicles, 0)} ТС.
                    Процент МО = ТС МО без движения / все ТС этой МО × 100.
                    Это не норматив простоя; устойчивость проблемы отмечена отдельно.
                  </p>
                </section>
              </div>
              <section className="waybillSignals">
                <div className="waybillSignalsHead">
                  <div>
                    <p className="eyebrow">АВТОМАТИЧЕСКИЙ КОНТРОЛЬ</p>
                    <h2>Сигналы качества и использования</h2>
                  </div>
                  <span>
                    требуют проверки, но не являются ошибкой без подтверждения
                    МО
                  </span>
                </div>
                <div>
                  {waybillSignals.map((signal) => (
                    <article key={signal.label}>
                      <strong>{signal.rows.length}</strong>
                      <p>{signal.label}</p>
                      <small>
                        {signal.rows.length
                          ? signal.rows
                              .slice(0, 2)
                              .map((r) => cleanMoName(r.name))
                              .join(" · ")
                          : "расхождений не найдено"}
                      </small>
                    </article>
                  ))}
                </div>
              </section>
              <div className="allMosHead">
                <div>
                  <p className="eyebrow">ДЕТАЛИЗАЦИЯ ПО ОРГАНИЗАЦИЯМ</p>
                  <h2>МО с транспортом</h2>
                  <small>Выбранный контур · закрытые учреждения и организации без ТС не отображаются</small>
                </div>
                <span>
                  {visibleWaybillRows.length} из {waybillRows.length}
                </span>
              </div>
              <div className="toolbar">
                <input
                  value={waybillQuery}
                  onChange={(e) => setWaybillQuery(e.target.value)}
                  placeholder="Найти медицинскую организацию"
                />
                <select
                  value={waybillStatus}
                  onChange={(e) => setWaybillStatus(e.target.value)}
                >
                  <option value="all">Все зоны</option>
                  <option value="stable">Устойчиво · ≥80%</option>
                  <option value="partial">Частично · 30–79%</option>
                  <option value="low">Низко · 1–29%</option>
                  <option value="noMovement">Нет движения · 0%</option>
                  <option value="invalid">Некорректные данные</option>
                </select>
                <select
                  aria-label="Тип учреждения ЭПЛ"
                  value={waybillOrganizationScope}
                  onChange={(e) => setWaybillOrganizationScope(e.target.value)}
                >
                  {WAYBILL_ORGANIZATION_SCOPES.map(({value,label}) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <span className="sortHint">
                  Нажмите заголовок столбца для сортировки
                </span>
              </div>
              <div className="tableWrap">
                <table className="matrix waybillTable">
                  <thead>
                    <tr>
                      <th>№</th>
                      <th>
                        <button
                          className={waybillSortKey === "name" ? "sorted" : ""}
                          onClick={() => setWaybillSort("name")}
                        >
                          Организация / группа{" "}
                          <i>
                            {sortMark(
                              waybillSortKey === "name",
                              waybillSortDirection,
                            )}
                          </i>
                        </button>
                      </th>
                      <th>
                        <button
                          className={
                            waybillSortKey === "vehicles" ? "sorted" : ""
                          }
                          onClick={() => setWaybillSort("vehicles")}
                        >
                          ТС в системе{" "}
                          <i>
                            {sortMark(
                              waybillSortKey === "vehicles",
                              waybillSortDirection,
                            )}
                          </i>
                        </button>
                      </th>
                      <th>
                        <button
                          className={waybillSortKey === "moved" ? "sorted" : ""}
                          onClick={() => setWaybillSort("moved")}
                        >
                          ТС с движением{" "}
                          <i>
                            {sortMark(
                              waybillSortKey === "moved",
                              waybillSortDirection,
                            )}
                          </i>
                        </button>
                      </th>
                      <th>
                        <button
                          className={
                            waybillSortKey === "movementShare" ? "sorted" : ""
                          }
                          onClick={() => setWaybillSort("movementShare")}
                        >
                          Доля движения{" "}
                          <i>
                            {sortMark(
                              waybillSortKey === "movementShare",
                              waybillSortDirection,
                            )}
                          </i>
                        </button>
                      </th>
                  <th>
                    <button
                      className={waybillSortKey === "weekDelta" ? "sorted" : ""}
                      onClick={() => setWaybillSort("weekDelta")}
                    >
                      К предыдущей неделе{" "}
                      <i>{sortMark(waybillSortKey === "weekDelta", waybillSortDirection)}</i>
                    </button>
                  </th>
                      <th>
                        <button
                          className={
                            waybillSortKey === "waybills" ? "sorted" : ""
                          }
                          onClick={() => setWaybillSort("waybills")}
                        >
                          Путевые листы{" "}
                          <i>
                            {sortMark(
                              waybillSortKey === "waybills",
                              waybillSortDirection,
                            )}
                          </i>
                        </button>
                      </th>
                      <th>
                        <button
                          className={
                            waybillSortKey === "driversWithWaybills"
                              ? "sorted"
                              : ""
                          }
                          onClick={() => setWaybillSort("driversWithWaybills")}
                        >
                          Активные водители{" "}
                          <i>
                            {sortMark(
                              waybillSortKey === "driversWithWaybills",
                              waybillSortDirection,
                            )}
                          </i>
                        </button>
                      </th>
                      <th>Пользователи</th>
                      <th>
                        <button
                          className={
                            waybillSortKey === "status" ? "sorted" : ""
                          }
                          onClick={() => setWaybillSort("status")}
                        >
                          Зона{" "}
                          <i>
                            {sortMark(
                              waybillSortKey === "status",
                              waybillSortDirection,
                            )}
                          </i>
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleWaybillRows.map((row, index) => {
                      const zone = waybillZone(row);
                      const driverShare =
                        row.drivers > 0
                          ? (row.driversWithWaybills / row.drivers) * 100
                          : null;
                      const previous =
                        waybillMode === "week"
                          ? previousWaybillByName.get(row.name)
                          : null;
                      const validComparison = previous && waybillUnrecordedMovement(previous) !== null && waybillUnrecordedMovement(row) !== null;
                      const movedDelta = previous && validComparison
                        ? row.moved - previous.moved
                        : null;
                      const shareDelta =
                        previous && validComparison &&
                        previous.movementShare !== null &&
                        row.movementShare !== null
                          ? row.movementShare - previous.movementShare
                          : null;
                      const direction = shareDelta ?? movedDelta;
                      const zoneLabel = {
                        stable: "Устойчиво",
                        partial: "Частично",
                        low: "Низко",
                        noMovement: "Нет движения",
                        noFleet: "Нет данных по ТС",
                        invalid: "Некорректные данные",
                      }[zone];
                      return (
                        <tr key={row.sourceNumber}>
                          <td>
                            <b className="rank">{index + 1}</b>
                          </td>
                          <td>
                            <strong>{displayWaybillMoName(row.name)}</strong>
                            <small>
                              {row.ambulanceVehicles} автомобилей СМП ·{" "}
                              {row.otherVehicles} остальных ТС
                            </small>
                            {row.components && row.components.length > 1 && (
                              <details className="waybillComponents">
                                <summary>
                                  {row.components.length} строк источника —
                                  показать состав
                                </summary>
                                <div>
                                  {row.components.map((component) => (
                                    <span key={component.name}>
                                      <b>{displayWaybillMoName(component.name)}</b>
                                      <i>
                                        {component.moved} из{" "}
                                        {component.vehicles} ТС ·{" "}
                                        {component.movementShare === null
                                          ? "—"
                                          : `${format(component.movementShare, 2)}%`}
                                      </i>
                                    </span>
                                  ))}
                                </div>
                              </details>
                            )}
                          </td>
                          <td>
                            <b>{format(row.vehicles, 0)}</b>
                          </td>
                          <td>
                            <b>{format(row.moved, 0)}</b>
                          </td>
                          <td>
                            <b
                              className={
                                zone === "noMovement"
                                  ? "badText"
                                  : zone === "stable"
                                    ? "green"
                                    : ""
                              }
                            >
                              {zone === "invalid"
                                ? "Некорректно"
                                : row.movementShare === null
                                  ? "—"
                                  : `${format(row.movementShare, 2)}%`}
                            </b>
                            <small>
                              {row.moved} из {row.vehicles}{zone === "invalid" ? " · исходные данные" : ""}
                            </small>
                          </td>
                          <td>
                            {previous && direction !== null ? (
                              <>
                                <b
                                  className={
                                    direction > 0
                                      ? "deltaUp"
                                      : direction < 0
                                        ? "deltaDown"
                                        : ""
                                  }
                                >
                                  {direction > 0
                                    ? "↑"
                                    : direction < 0
                                      ? "↓"
                                      : "→"}{" "}
                                  {shareDelta === null
                                    ? `${format(Math.abs(movedDelta ?? 0), 0)} ТС`
                                    : `${format(Math.abs(shareDelta), 2)} п.п.`}
                                </b>
                                <small>
                                  {movedDelta === null
                                    ? ""
                                    : `${movedDelta > 0 ? "+" : ""}${format(movedDelta, 0)} ТС с движением`}
                                </small>
                              </>
                            ) : (
                              <span>—</span>
                            )}
                          </td>
                          <td>
                            <b>{format(row.waybills, 0)}</b>
                            <small>
                              {row.ambulanceWaybills} СМП · {row.otherWaybills}{" "}
                              остальные
                            </small>
                          </td>
                          <td>
                            <b
                              className={
                                driverShare !== null && driverShare < 80
                                  ? "badText"
                                  : driverShare !== null && driverShare <= 100
                                    ? "green"
                                    : ""
                              }
                            >
                              {driverShare === null
                                ? "—"
                                : `${format(driverShare, 1)}%`}
                            </b>
                            <small>
                              {row.driversWithWaybills} из {row.drivers} ·
                              справочно
                            </small>
                          </td>
                          <td>
                            <span>{row.drivers} вод.</span>
                            <small>
                              {row.mechanics} мех. · {row.medics} мед.
                            </small>
                          </td>
                          <td>
                            <span
                              className={`statusChip ${zone === "stable" ? "good" : zone === "partial" ? "warn" : zone === "noFleet" ? "na" : "bad"}`}
                            >
                              {zoneLabel}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="waybillDiagnosticNote">
                <b>Диагностический показатель:</b> доля активных водителей =
                водители, на которых открывались путевые листы ÷
                зарегистрированные водители. Он помогает выявлять неиспользуемые
                учётные записи, но не влияет на рейтинг: зарегистрированный
                водитель мог не выходить на линию в отчётном месяце.
              </p>

              <section className="eplRegulation">
                <div className="eplRegulationHead">
                  <div>
                    <p className="eyebrow">УТВЕРЖДЁННЫЙ РЕГЛАМЕНТ</p>
                    <h2>Контроль и действия медицинской организации</h2>
                    <p>
                      Единый цикл работы: подготовка к выпуску, контроль на
                      линии и закрытие путевого листа после смены
                    </p>
                  </div>
                  <span>выполняется постоянно</span>
                </div>
                <div className="eplCadence">
                  <article>
                    <b>Ежедневно</b>
                    <ul>
                      <li>Авторизация водителя перед выездом.</li>
                      <li>Предрейсовые медицинский и технический осмотры.</li>
                      <li>
                        Передача координат и контроль устройств без сигнала.
                      </li>
                      <li>Закрытие рейсов послерейсовыми отметками.</li>
                    </ul>
                  </article>
                  <article>
                    <b>Еженедельно</b>
                    <ul>
                      <li>
                        Актуальность пользователей и отключение уволенных.
                      </li>
                      <li>Полнота перечня транспортных средств.</li>
                      <li>Возврат мобильных устройств после смены.</li>
                      <li>Инциденты передачи доступов и NFC-меток.</li>
                    </ul>
                  </article>
                  <article>
                    <b>Ежемесячно</b>
                    <ul>
                      <li>Статистика рейсов и использование автопарка.</li>
                      <li>Нарушения выпуска транспорта на линию.</li>
                      <li>Потери спутникового сигнала.</li>
                      <li>Работа механиков и медицинских работников.</li>
                    </ul>
                  </article>
                </div>
                <div className="eplProcess">
                  <article>
                    <span>1</span>
                    <div>
                      <b>Инвентаризация</b>
                      <p>
                        Сверить пользователей, автопарк, открытые путевые листы,
                        телефоны, SIM-карты, оборудование и NFC-метки.
                      </p>
                    </div>
                  </article>
                  <article>
                    <span>2</span>
                    <div>
                      <b>Административный контур</b>
                      <p>
                        Издать внутренний приказ, закрепить ответственных,
                        провести инструктаж и проверить доступы.
                      </p>
                    </div>
                  </article>
                  <article>
                    <span>3</span>
                    <div>
                      <b>Штатный режим</b>
                      <p>
                        Перед сменой — осмотры и открытие листа; на линии —
                        мониторинг; после смены — осмотры и закрытие листа.
                      </p>
                    </div>
                  </article>
                </div>
                <div className="eplResponsibility">
                  <div>
                    <b>Руководитель МО</b>
                    <span>приказ и организация процесса</span>
                  </div>
                  <div>
                    <b>Ответственный представитель</b>
                    <span>пользователи, транспорт, устройства и данные</span>
                  </div>
                  <div>
                    <b>Механик</b>
                    <span>технический осмотр, выпуск и мониторинг</span>
                  </div>
                  <div>
                    <b>Медицинский работник</b>
                    <span>предрейсовый и послерейсовый медосмотр</span>
                  </div>
                  <div>
                    <b>Водитель</b>
                    <span>
                      авторизация, сигнал, сохранность и закрытие смены
                    </span>
                  </div>
                </div>
                <div className="eplDeadlines">
                  <div>
                    <small>Первичная настройка и подключение</small>
                    <b>5 дней</b>
                  </div>
                  <div>
                    <small>Предоставление доступа оператором</small>
                    <b>3 дня</b>
                  </div>
                  <div>
                    <small>Отключение при кадровых изменениях</small>
                    <b>3 дня</b>
                  </div>
                  <div className="eplSupport">
                    <small>Техническая поддержка</small>
                    <b>+7 (843) 202-00-94</b>
                    <span>epl.support@tatar.ru · пн–пт 06:00–18:00</span>
                  </div>
                </div>
              </section>

              <p className="prototypeNote">
                Региональная динамика сравнивает итоговые строки за 17–23.08 и
                24–30.08.2026. Детализация текущей недели включает дочерние
                строки без номера; динамика отдельных МО временно не
                рассчитывается до второго сопоставимого среза. В месячном режиме
                показан август 2026 года; сравнение — с июлем 2026 года.
              </p>
            </>
          )}

          {tab === "remdErrors" && remdView === "errors" && <IndicatorHelp metric="remdErrors" name="Ошибки регистрации СЭМД" />}
          {tab === "remdErrors" && (
            <div className="remdSectionTabs" role="tablist" aria-label="Разделы РЭМД">
              {([
                ["errors", "Ошибки регистрации"],
                ["time", "Сроки регистрации"],
                ["semd", "Все виды СЭМД"],
              ] as const).map(([view, label]) => (
                <button key={view} type="button" role="tab" aria-selected={remdView === view}
                  className={remdView === view ? "active" : ""} onClick={() => setRemdView(view)}>
                  {label}
                </button>
              ))}
            </div>
          )}

          {(tab === "semd" || (tab === "remdErrors" && remdView === "semd")) && (
            <>
              <IndicatorHelp metric="semd" name="Все виды СЭМД" />
              <div className="pageHead semdHead">
                <div>
                  <p className="eyebrow">РЭМД · БЕЗ ДЕТАЛИЗАЦИИ ПО МО</p>
                  <h1>Все виды СЭМД</h1>
                  <p>
                    Количество документов по Республике Татарстан за период{" "}
                    {semdSummary.period}
                  </p>
                </div>
                <div className="asofPanel">
                  <small>Отчёт сформирован</small>
                  <strong>{semdSummary.formed}</strong>
                </div>
              </div>
              <div className="semdHero">
                <article>
                  <small>Всего зарегистрировано</small>
                  <strong>{format(semdSummary.total, 0)}</strong>
                  <span>СЭМД</span>
                </article>
                <article>
                  <small>Виды с регистрацией</small>
                  <strong>{semdSummary.registeredTypes}</strong>
                  <span>официальный итог исходника</span>
                </article>
                <article>
                  <small>Виды в справочнике отчёта</small>
                  <strong>{semdSummary.items.length}</strong>
                  <span>включая нулевые значения</span>
                </article>
              </div>
              <div className="semdToolbar">
                <input
                  value={semdQuery}
                  onChange={(e) => setSemdQuery(e.target.value)}
                  placeholder="Найти вид СЭМД"
                />
                <label>
                  <input
                    type="checkbox"
                    checked={semdOnlyRegistered}
                    onChange={(e) => setSemdOnlyRegistered(e.target.checked)}
                  />{" "}
                  Только с зарегистрированными документами
                </label>
                <span>Показано: {visibleSemd.length}</span>
              </div>
              <div className="semdTableWrap">
                <table className="semdTable">
                  <thead>
                    <tr>
                      <th>№</th>
                      <th>
                        <button
                          className={semdSortKey === "name" ? "sorted" : ""}
                          onClick={() => setSemdSort("name")}
                        >
                          Вид СЭМД{" "}
                          <i>
                            {sortMark(
                              semdSortKey === "name",
                              semdSortDirection,
                            )}
                          </i>
                        </button>
                      </th>
                      <th>
                        <button
                          className={semdSortKey === "format" ? "sorted" : ""}
                          onClick={() => setSemdSort("format")}
                        >
                          Формат{" "}
                          <i>
                            {sortMark(
                              semdSortKey === "format",
                              semdSortDirection,
                            )}
                          </i>
                        </button>
                      </th>
                      <th>
                        <button
                          className={semdSortKey === "count" ? "sorted" : ""}
                          onClick={() => setSemdSort("count")}
                        >
                          Количество{" "}
                          <i>
                            {sortMark(
                              semdSortKey === "count",
                              semdSortDirection,
                            )}
                          </i>
                        </button>
                      </th>
                      <th>
                        <button
                          className={semdSortKey === "share" ? "sorted" : ""}
                          onClick={() => setSemdSort("share")}
                        >
                          Доля{" "}
                          <i>
                            {sortMark(
                              semdSortKey === "share",
                              semdSortDirection,
                            )}
                          </i>
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleSemd.map((item, index) => (
                      <tr key={item.name}>
                        <td>{index + 1}</td>
                        <td>
                          <strong>{item.name}</strong>
                          {item.status && <div><small>OID {item.status.oid} · ред. {item.status.revision} · {item.status.note}</small></div>}
                        </td>
                        <td>
                          <span>{item.format}</span>
                        </td>
                        <td>
                          <b>{format(item.count, 0)}</b>
                        </td>
                        <td>
                          <div className="shareCell">
                            <i
                              style={{
                                width: `${Math.max(item.count ? 2 : 0, (item.count / semdSummary.total) * 100)}%`,
                              }}
                            />
                            <span>
                              {format(
                                (item.count / semdSummary.total) * 100,
                                2,
                              )}
                              %
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="prototypeNote">
                Количество взято из строки «Республика Татарстан» отчёта РЭМД.
                Одноимённые CDA и PDF/A-1 объединены; переключатель позволяет
                показать также виды с нулевой регистрацией.
              </p>
            </>
          )}

          {tab === "matrix" && (
            <>
              {extendedReturn && (
                <button className="extendedBack" onClick={returnToExtended}>
                  ← Расширенная сводка · пункт {extendedReturn.point}
                </button>
              )}
              <div className="mobileMetricSelect">
                <label htmlFor="mobile-metric">Показатель</label>
                <select id="mobile-metric" value={selectedFederalDetail?.key ?? matrixMetric}
                  onChange={(e) => chooseDetailMetric(e.target.value)}>
                  {metricIds.map((id) => <option key={id} value={id}>{metricDisplayName(id)}</option>)}
                  {federalSidebarCatalog.map((item) => <option key={item.key} value={item.key}>{item.row.name}</option>)}
                </select>
              </div>
              {federalDetailKey === "federal:agreement:1" ? <GisOmsOperational /> : selectedFederalDetail && selectedFederalAssessment ? (
                <section className="federalIndicatorDetail" data-testid="federal-indicator-detail">
                  <div className="pageHead compactHead indicatorTitle">
                    <div>
                      <p className="eyebrow">02 · ПОКАЗАТЕЛИ · {selectedFederalDetail.source === "agreement" ? "СОГЛАШЕНИЕ" : "КОЛЛЕГИЯ"} · № {selectedFederalDetail.row.id}</p>
                      <h1>{selectedFederalDetail.row.name}</h1>
                      {selectedFederalDetail.key !== "federal:agreement:7" && <SemdVisibleFacts metric={selectedFederalDetail.key} regionalId={selectedFederalDetail.row.regionalId} detail />}
                    </div>
                  </div>
                  <IndicatorHelp key={selectedFederalDetail.key} metric={selectedFederalDetail.key} name={selectedFederalDetail.row.name} />
                  <div className="federalDetailFacts">
                    <article><small>{selectedFederalDetail.row.regionalManualStatus === "reference" && !federalPreliminaryFrloz(selectedFederalDetail.row) ? "Справочный факт регистрации" : "Факт РТ"}</small><strong>{selectedFederalDetail.row.regionalManualStatus === "reference" && !federalPreliminaryFrloz(selectedFederalDetail.row) ? selectedFederalDetail.row.regionalFact ?? "Нет данных" : selectedFederalAssessment.fact === "—" ? "Нет данных" : selectedFederalAssessment.fact}</strong><span>{selectedFederalAssessment.period}</span></article>
                    <article><small>План</small><strong>{selectedFederalAssessment.plan}</strong><span>{selectedFederalAssessment.deviation}</span></article>
                    <article><small>Статус исполнения</small><strong>{federalDisplayStatus(selectedFederalAssessment.zone) + (selectedFederalDetail.row.regionalRegistrationOperational ? " · оперативно" : federalPreliminaryFrloz(selectedFederalDetail.row) ? " · предварительно" : "")}</strong><span>{selectedFederalAssessment.volume ?? selectedFederalAssessment.deviation}</span></article>
                  </div>
                  {!(selectedFederalDetail.source === "collegium" && federalTvspCardIds.has(selectedFederalDetail.row.id)) && <p className="sourceDataNote"><b>Источник регионального факта:</b> {selectedFederalDetail.row.regionalId && ["birth","death","tvspStationary"].includes(selectedFederalDetail.row.regionalId) ? moData[selectedFederalDetail.row.regionalId]?.note : (selectedFederalDetail.key === "federal:agreement:36" ? selectedFederalDetail.row.sourceNote?.replace(/ Должники по регистрации СЭМД за октябрь:.*?(?= Комментарий о выполнении|$)/u, "") : selectedFederalDetail.row.sourceNote) ?? "Региональный факт сохранён в перечне федерального контроля. Отдельная первичная выгрузка для этого показателя не подключена."}</p>}
                  {selectedFederalDetail.source === "agreement" && selectedFederalDetail.row.id === "6" && <FrlozTypesTable />}
                  {selectedFederalDetail.source === "agreement" && selectedFederalDetail.row.id === "8" && <FrlloOctoberTable />}
                  <SemdLinkedReference metric={selectedFederalDetail.key} />
                  <SourcePeriodAuditNotice metric={selectedFederalDetail.row.regionalId ?? selectedFederalDetail.key} />
                  {selectedFederalDetail.key === "federal:agreement:36" && (
                    <div className="federalDetailAvailability">
                      <h2>ФАП и ФП по медицинским организациям</h2>
                      <p>Оперативная выгрузка СЭМД: {moData.fapSemdCount.period}. Нулевые ФАП/ФП требуют проверки OID и статуса подключения. Это отдельный срез: из него нельзя рассчитать факт 99% по соглашению № 36 без сопоставимого перечня подключённых ФАП/ФП.</p>
                      <div className="tableWrap"><table className="matrix"><thead><tr><th>МО</th><th>ФАП/ФП в выгрузке</th><th>Без СЭМД</th><th>СЭМД</th></tr></thead><tbody>
                        {[...moData.fapSemdCount.rows].sort((a, b) => (b.zeroUnits ?? 0) - (a.zeroUnits ?? 0) || a.name.localeCompare(b.name, "ru")).map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.units ?? "Нет данных"}</td><td>{(row.zeroUnits ?? 0) > 0 ? <details><summary style={{cursor:"pointer"}}>{row.zeroUnits} · ФАП/ФП</summary>{row.zeroUnitDetails?.length ? <><table className="matrix"><thead><tr><th>ФАП/ФП</th><th>OID</th><th>МО</th></tr></thead><tbody>{row.zeroUnitDetails.map((unit, index) => <tr key={index}><td>{unit.name ?? "Нет наименования"}</td><td style={{overflowWrap:"anywhere"}}>{unit.oid ?? "Нет OID"}</td><td>{row.name}</td></tr>)}</tbody></table>{row.zeroUnitDetails.length !== row.zeroUnits && <p>Детализация неполная: {row.zeroUnitDetails.length} из {row.zeroUnits}.</p>}</> : <p>Нет детализации за {moData.fapSemdCount.period}. Нужен первичный отчёт по подразделениям.</p>}</details> : row.zeroUnits ?? "Нет данных"}</td><td>{row.fact === null ? "Нет данных" : format(row.fact, 0)}</td></tr>)}
                      </tbody></table></div>
                      <p>{moData.fapSemdCount.note}</p>
                      <details><summary style={{cursor:"pointer"}}>Федеральный контроль за октябрь 2026 — 4 ФАП (исторический срез)</summary>
                        <p>Источник: МЗ РФ, «Показатели которые не можем отследить2.xlsx». Не относится к оперативной сводке за декабрь.</p>
                        <div className="tableWrap"><table className="matrix"><thead><tr><th>ФАП</th><th>OID ФАП</th><th>МО</th></tr></thead><tbody>
                          {[
                            ["Абалачинский ФАП", "1.2.643.5.1.13.13.12.2.16.1058.0.74160", "Менделеевская ЦРБ"],
                            ["Кушкетбашский ФАП", "1.2.643.5.1.13.13.12.2.16.1081.0.87675", "Балтасинская ЦРБ"],
                            ["Абдул-Салмановский ФАП", "1.2.643.5.1.13.13.12.2.16.1161.0.88387", "Базарно-Матакская ЦРБ"],
                            ["Тюгульбаевский ФАП", "1.2.643.5.1.13.13.12.2.16.1161.0.88419", "Базарно-Матакская ЦРБ"],
                          ].map(([name, oid, organization]) => <tr key={oid}><td>{name}</td><td>{oid}</td><td>{organization}</td></tr>)}
                        </tbody></table></div>
                      </details>
                    </div>
                  )}
                  {selectedFederalDetail.row.semdEvidence && (
                    <div className="federalDetailAvailability">
                      <h2>Исторический срез регистрации СЭМД по медицинским организациям</h2>
                      <p><b>Вид документа:</b> {selectedFederalDetail.row.semdEvidence.semdName}</p>
                      <p><b>На {contractSemd.previousPeriod.match(/\d{2}\.\d{2}\.\d{4}$/u)?.[0]}:</b> {format(selectedFederalDetail.row.semdEvidence.previous, 0)} · <b>на {contractSemd.currentPeriod.match(/\d{2}\.\d{2}\.\d{4}$/u)?.[0]}:</b> {format(selectedFederalDetail.row.semdEvidence.current, 0)} · <b>прирост между срезами:</b> {format(selectedFederalDetail.row.semdEvidence.current - selectedFederalDetail.row.semdEvidence.previous, 0)}</p>
                      <p>{contractSemd.source}. {contractSemd.datePrecision} Срезы сформированы {contractSemd.previousFormed.replace("Дата формирования: ", "")} и {contractSemd.currentFormed.replace("Дата формирования: ", "")}.</p>
                      <div className="tableWrap"><table className="matrix"><thead><tr><th>Медицинская организация</th><th>На {contractSemd.previousPeriod.match(/\d{2}\.\d{2}\.\d{4}$/u)?.[0]}</th><th>На {contractSemd.currentPeriod.match(/\d{2}\.\d{2}\.\d{4}$/u)?.[0]}</th><th>Прирост</th></tr></thead><tbody>
                        {selectedFederalDetail.row.semdEvidence.organizations.map((entry) => <tr key={entry.oid}><td>{entry.name}<small>{entry.oid}</small></td><td>{format(entry.previous, 0)}</td><td>{format(entry.current, 0)}</td><td>{entry.change > 0 ? "+" : ""}{format(entry.change, 0)}</td></tr>)}
                      </tbody></table></div>
                      <p><b>Вывод:</b> Регистрации по МО приведены за указанный исторический период. Не подтверждают соблюдение всех обязательных условий федеральной методики.</p>
                    </div>
                  )}
                  {selectedFederalDetail.source === "collegium" && federalTvspCardIds.has(selectedFederalDetail.row.id) && <FederalTvspEvidence row={selectedFederalDetail.row} />}
                  {!(selectedFederalDetail.source === "collegium" && federalTvspCardIds.has(selectedFederalDetail.row.id)) && selectedFederalDetail.key !== "federal:agreement:7" && selectedFederalDetail.key !== "federal:agreement:36" && <div className="federalDetailAvailability">
                    <h2>{selectedFederalDetail.row.semdEvidence ? "Статус качественного критерия" : selectedFederalDetail.row.regionalFact ? "Региональный итог без детализации по МО" : "Региональные данные не представлены"}</h2>
                    <p>{selectedFederalDetail.row.semdEvidence ? "Имеется историческая детализация по МО. Актуальный объём регистраций приведён отдельно; статус исполнения определяется только по подтверждённым критериям. Федеральная оценка сохранена." : selectedFederalDetail.row.regionalFact
                      ? "Показано имеющееся значение по Республике Татарстан. Исходные строки медицинских организаций и подразделений к этому показателю не подключены."
                      : "В перечне есть плановый показатель, но подтверждённый факт РТ и строки медицинских организаций отсутствуют. Отсутствие данных не означает нулевое выполнение."}</p>
                    <p><b>Динамика:</b> {selectedFederalDetail.row.semdEvidence ? "прирост регистраций показан по двум накопительным срезам выше; дата каждого документа неизвестна." : "сопоставимый предыдущий срез не представлен."}</p>
                    <p><b>Рейтинг МО и приоритет заслушивания:</b> по этому региональному итогу не рассчитываются.</p>
                  </div>}
                  <details className="federalDetailSource">
                    <summary>{selectedFederalDetail.source === "collegium" && federalTvspCardIds.has(selectedFederalDetail.row.id) ? "Источник данных · федеральная оценка" : "Основание и федеральная оценка"}</summary>
                    {selectedFederalDetail.source === "collegium" && federalTvspCardIds.has(selectedFederalDetail.row.id) && <p>{selectedFederalDetail.row.sourceNote}</p>}
                    <p>{selectedFederalDetail.row.federalSource ?? federalControl.source}</p>
                    <p><b>Федеральная оценка:</b> {selectedFederalDetail.row.federal} · {selectedFederalDetail.row.federalPeriod ?? federalControl.federalPeriod}</p>
                    <p>Федеральная оценка не подставляется вместо факта РТ и не используется как предыдущий срез.</p>
                  </details>
                </section>
              ) : (
                <>
              <div className="pageHead compactHead indicatorTitle">
                <div className="indicatorTitleBody"><h1>
                  {isMaxMetric
                    ? metricDisplayName(matrixMetric)
                    : selectedDataset.name}
                </h1>
                  <SemdVisibleFacts metric={matrixMetric} detail />
                </div>
                <div
                  className={`titlePlan ${isMaxMetric ? "neutral" : selectedDataset.plan === null ? "neutral" : statusFor(isOperationalPhysicianSnapshot ? operationalRegionalCurrent : regionalFact, selectedDataset.plan, lowerIsBetter)}`}
                >
                  {preventiveTransition && !preventiveMonthMode && (preventiveSummary.denominator ?? 0) > 0 && <><small>Факт РТ · {selectedDataset.date}</small><strong>{format(regionalFact, 2)}%</strong>{selectedDataset.plan !== null && <span>Отклонение: {regionalFact - selectedDataset.plan > 0 ? "+" : ""}{format(regionalFact - selectedDataset.plan, 2)} п. п.</span>}</>}
                  <small>
                    {isMaxMetric
                      ? (maxPeriodView === "operational" ? "Месячный план" : "Накопительный план")
                      : isCountMetric
                        ? "Период"
                        : "Плановый показатель"}
                  </small>
                  <strong>
                    {isMaxMetric
                      ? format(maxIndicatorPlan, 0)
                      : isCountMetric
                        ? (selectedDataset.period ?? selectedDataset.date)
                        : selectedDataset.plan === null
                          ? "не установлен"
                          : `${rtIndicator?.reverse ? "≤" : "≥"} ${format(selectedDataset.plan, 0)}%`}
                  </strong>
                  <span>
                    {isMaxMetric
                      ? `${maxIndicatorAchievement === null ? "—" : `${format(maxIndicatorAchievement, 1)}%`} · факт ${maxIndicatorFact === null ? "Нет данных" : format(maxIndicatorFact, 0)} ${maxIndicatorDate ? `на ${maxIndicatorDate}` : "(ожидается выгрузка)"}`
                      : matrixMetric === "doctorsAll" ? "накопительный итог с 01.01 по 31.10.2026 · уникальные врачи в составе ФРМР на 31.10" : dynamicsMode === "month" ? (monthlyDataset ? "срез на 31.10.2026" : "месячный срез отсутствует") : `актуальность ${displayDatasetDate}`}
                  </span>
                </div>
              </div>
              <IndicatorHelp key={matrixMetric} metric={matrixMetric} name={selectedDataset.name} guidance={selectedGuidance} methodology={selectedMethodology} />
              <SemdLinkedReference metric={matrixMetric} />
              <SourcePeriodAuditNotice metric={matrixMetric} />
              {(matrixMetric === "egpu" || matrixMetric === "egpu2days") && (
                <section className="attachmentInflowStrip" data-testid="attachment-inflow" aria-label="Ориентир новых заявлений на прикрепление">
                  <div className="attachmentInflowValue">
                    <small>{attachmentMoInflow?.partial ? "Изменение по сопоставимым МО" : "Новые заявления · ориентир"}</small>
                    <strong>{attachmentMoInflow?.partial
                      ? `${attachmentMoInflow.count > 0 ? "+" : ""}${format(attachmentMoInflow.count, 0)}`
                      : attachmentInflow ? `+${format(attachmentInflow.count, 0)}` : "Нет сопоставимых данных"}</strong>
                  </div>
                  <div className="attachmentInflowContext">
                    <b>{attachmentMoInflow
                      ? `${attachmentMoInflow.previousDate} → ${attachmentMoInflow.currentDate}`
                      : attachmentInflow ? `${attachmentInflow.previousDate} → ${attachmentInflow.currentDate}` : "Нужны два сопоставимых накопительных среза"}</b>
                    <span>{attachmentMoInflow?.partial
                      ? `Сопоставлено ${attachmentMoInflow.organizations} МО. ${attachmentMoInflow.excludedOids.length} OID исключены из сравнения из-за изменения состава или снижения объёма. Региональный итог может включать корректировки.`
                      : attachmentInflow
                        ? `Прирост поданных: ${format(attachmentInflow.currentTotal, 0)} − ${format(attachmentInflow.previousTotal, 0)}. Возможны корректировки источника.`
                        : "Отсутствие сопоставимого среза не означает нулевое количество заявлений."} Не число уникальных новых обращений: возможны корректировки.</span>
                  </div>
                </section>
              )}
              {isMaxMetric && (
                <div className="indicatorPeriodBar" data-testid="max-indicator-period-switch">
                  {matrixMetric !== "visitMax" && <div className="maxPeriodSwitch"><button data-testid="max-archive-toggle" className={maxArchive ? "active" : ""} aria-pressed={maxArchive} onClick={() => { setMaxArchive(!maxArchive); setMaxControlMonth("2026-11"); setMaxPeriodView("operational"); }}>{maxArchive ? "К новой методике" : "Архив"}</button></div>}
                  {(!maxNewMethod || matrixMetric === "visitMax") && <><div className="maxPeriodSwitch" role="group" aria-label="Месяц контроля МАХ">
                    <button className={maxControlMonth === "2026-10" ? "active" : ""} onClick={() => { setMaxControlMonth("2026-10"); setMaxPeriodView("operational"); }}>{matrixMetric === "visitMax" ? "Октябрь · план" : "Октябрь · закрыт"}</button>
                    <button className={maxControlMonth === "2026-11" ? "active" : ""} onClick={() => { setMaxControlMonth("2026-11"); setMaxPeriodView("operational"); }}>Ноябрь · план</button>
                    {matrixMetric === "visitMax" && <button className={maxControlMonth === "2026-12" ? "active" : ""} onClick={() => { setMaxControlMonth("2026-12"); setMaxPeriodView("operational"); }}>Декабрь · {maxAppointmentPlanRaw.december.period.replace(/\.2026$/u, "")}</button>}
                  </div>
                  <div className="maxPeriodSwitch" role="group" aria-label="Период показателя МАХ">
                    <button className={maxPeriodView === "operational" ? "active" : ""} onClick={() => setMaxPeriodView("operational")}>Оперативно</button>
                    <button className={maxPeriodView === "cumulative" ? "active" : ""} onClick={() => setMaxPeriodView("cumulative")}>Накопительно</button>
                  </div></>}
                  {matrixMetric !== "visitMax" && <span>{maxArchive ? "АРХИВ · прежняя методика" : "СЭМД 40 · только декабрь. Накопительный факт ожидается в архивном контуре."}</span>}
                  <span>{matrixMetric === "visitMax" ? (maxIndicatorDate ? `${maxIndicatorMetricSource.period} · срез на ${maxIndicatorDate}` : "Утверждённый план · факт ожидается") : maxPeriodView === "operational" ? `${maxIndicatorSlice.period} · ${maxIndicatorSlice.date ? "подтверждено" : "ожидается декабрьский отчёт"}` : `${maxIndicatorSlice.period} · последний подтверждённый накопительный срез`}</span>
                </div>
              )}
              {isMaxMetric ? (
                <p className="sourceDataNote">
                  <b>Источник и ограничение:</b> {matrixMetric === "visitMax" ? (maxIndicatorMetricData.source ?? "Приказ МЗ РТ № под-2291 от 28.09.2026; факт ожидается") : maxIndicatorSlice.source ?? "Декабрьская выгрузка пока отсутствует"}. {matrixMetric === "visitMax" ? `Региональный итог: ${maxIndicatorMetricData.sourceTotal === null ? "нет данных" : format(maxIndicatorMetricData.sourceTotal, 0)}. ${maxIndicatorMetricData.sourceNote ?? "Фактическая выгрузка ожидается."}` : `В текущем периметре ${maxIndicatorMetricData.rows.length} МО; контрольный итог фактической выгрузки — ${maxIndicatorMetricData.sourceTotal === null ? "нет данных" : format(maxIndicatorMetricData.sourceTotal, 0)}.`} {matrixMetric !== "visitMax" && maxIndicatorSlice.date ? `Факт в плановом периметре подтверждён по ${(maxIndicatorMetricData.rows as Array<any>).filter((row) => row.fact !== null).length} из ${maxIndicatorMetricData.rows.length} МО; остальные строки — нет данных.` : ""} {matrixMetric !== "visitMax" && maxPeriodView === "operational" && maxControlMonth === "2026-12" && (maxSemd40Raw.operational.sourceWarnings as Array<any> | undefined)?.map((warning) => warning.code === "control_sheet_shortfall" ? `Примечание: итог основного листа принят; он выше контрольного листа на ${format(warning.difference, 0)} по ${warning.metrics.map((metric: string) => metric === "tmk" ? "ТМК" : "ЭЛН").join(" и ")}.` : warning.code === "eln_all_population_difference" ? `Примечание к общему числу закрытых ЭЛН: детализация по всем МО даёт ${format(warning.detailSheetTotal, 0)} против ${format(warning.mainSheetTotal, 0)} в основном листе (разница ${format(warning.difference, 0)} — ${warning.additionalOrganizationCount} дополнительных МО листа детализации); итоги относятся к разным совокупностям.` : "").filter(Boolean).join(" ")} Отсутствие строки не заменяется нулём. {maxIndicatorMetricData.archivedCount > 0 && `Исключено реорганизованных МО: ${maxIndicatorMetricData.archivedCount}. Их план (${format(maxIndicatorMetricData.archivedPlan, 0)}) не перераспределён без утверждения; план РТ сохранён.`}
                </p>
              ) : selectedDataset.note && matrixMetric !== "semd228" && (
                <p className="sourceDataNote">
                  <b>Источник и ограничение:</b> {isAttachmentMetric && attachmentMoInflow
                    ? `ПР_2, ${attachmentMoInflow.previousDate} → ${attachmentMoInflow.currentDate}. Сопоставлено ${attachmentMoInflow.organizations} МО. Архивные OID и OID со снижением объёма исключены из сравнения. Региональный итог включает архивные записи.`
                    : matrixMetric === "doctorsAll"
                    ? selectedDataset.note
                    : isOperationalPhysicianSnapshot
                    ? `Оперативный срез ${physicianWeeklySnapshot.periods?.[matrixMetric]?.period ?? physicianWeeklySnapshot.period}; источник — ${physicianWeeklySnapshot.periods?.[matrixMetric]?.source ?? physicianWeeklySnapshot.source}. Месячный результат: ${selectedDataset.period}. Рейтинг МО: ${ratingMonth.label}.`
                    : selectedDataset.note}
                </p>
              )}
              {matrixMetric === "doctorsAll" && (
                <p className="sourceDataNote"><b>Ноябрь — справочно:</b> 10 601 из 13 784 врачей, 76,91% за ноябрь по BI ЕГИСЗ от 19.11.2026. Месячный результат не заменяет накопительный итог января–октября 81,95% и не участвует в закрытом октябрьском рейтинге.</p>
              )}
              {matrixMetric === "egpu2days" && (
                <p className="sourceDataNote"><b>Ноябрь — справочно:</b> 4 022 из 4 185 заявлений, 96,11% за 01–19.11.2026 по ГИС ЭЗ РТ. Основной накопительный показатель: 41 610 из 48 559, 85,69%. Расхождения статусов и периода учёта 21 МО не считаются автоматически нарушением.</p>
              )}
              {matrixMetric === "smp" && (
                <details className="sourceDataNote">
                  <summary>Карты вызова СМП · статусы АСУ ССМП ({smpStatusesRaw.date})</summary>
                  <p>Зарегистрировано: {format(smpStatusesRaw.total.registered, 0)} из {format(smpStatusesRaw.total.cards, 0)}. Отправлено, ожидают регистрации: {format(smpStatusesRaw.total.sentAwaitingRegistration, 0)}; отказ: {format(smpStatusesRaw.total.rejected, 0)}; ожидают заполнения: {format(smpStatusesRaw.total.awaitingCompletion, 0)}; ожидают подписания: {format(smpStatusesRaw.total.awaitingSignature, 0)}. Прочие статусы: не отправлено {format(smpStatusesRaw.total.notSent, 0)}, не подлежит передаче {format(smpStatusesRaw.total.notForTransmission, 0)}.</p>
                  {smpStatusesRaw.rows.map((row) => <p key={row.name}><b>{row.name}:</b> принято {format(row.registered, 0)} / {format(row.cards, 0)}; отправлено {format(row.sentAwaitingRegistration, 0)}; отказ {format(row.rejected, 0)}; ожидают заполнения {format(row.awaitingCompletion, 0)}, подписания {format(row.awaitingSignature, 0)}</p>)}
                </details>
              )}
              {matrixMetric === "hospitalCount" && (
                <p className="sourceDataNote">
                  <b>Контроль полноты:</b> весь исходный файл — {format(operationalMoRaw.hospitalCount.total, 0)} случаев.
                  В действующем периметре показателя — {format(regionalFact, 0)};
                  разница {format(operationalMoRaw.hospitalCount.total - regionalFact, 0)} относится к организациям, исключённым из показателей по действующим правилам. Их исходные строки сохранены.
                </p>
              )}
              {isMaxMetric && (
                <section className="planControlHero" data-testid="max-indicator-summary">
                  <header>
                    <div>
                      <p className="eyebrow">{maxPeriodView === "operational" ? "ОПЕРАТИВНЫЙ МЕСЯЧНЫЙ СРЕЗ" : "НАКОПИТЕЛЬНЫЙ СРЕЗ"}</p>
                      <h2>{matrixMetric === "visitMax" ? (maxPeriodView === "operational" ? (maxControlMonth === "2026-10" ? "Октябрь 2026 · план" : maxControlMonth === "2026-12" ? "Декабрь 2026 · оперативный срез" : "Ноябрь 2026 · план") : "Октябрь 2026 · накопительный план") : maxDisplayedMonthLabel} · {maxIndicatorServiceKey === "visit" ? "Запись на приём" : maxIndicatorServiceKey === "tmk" ? "ТМК" : "ЛВН после ТМК"}</h2>
                    </div>
                    <span className={`statusChip ${matrixMetric === "visitMax" && maxIndicatorMetricData.factStatus === "regional_total_only" ? "na" : maxIndicatorAchievement === null ? "na" : maxIndicatorAchievement >= 100 ? "good" : maxPeriodView === "operational" && maxIndicatorForecast !== null && maxIndicatorForecast >= maxIndicatorPlan ? "warn" : "bad"}`}>
                      {matrixMetric === "visitMax" && maxIndicatorMetricData.factStatus === "regional_total_only" ? "Промежуточный срез" : maxIndicatorAchievement === null ? "Нет данных" : maxIndicatorAchievement >= 100 ? "План достигнут ✓" : maxPeriodView === "operational" && maxIndicatorForecast !== null && maxIndicatorForecast >= maxIndicatorPlan ? "Темп достаточен" : "Отставание"}
                    </span>
                  </header>
                  <div className="planControlCards">
                    <article className={`maxTone ${maxIndicatorCompletionTone}`}><small>{maxPeriodView === "operational" ? (maxIndicatorDate ? `Факт за месяц на ${maxIndicatorDate}` : "Факт за месяц — ожидаем") : maxIndicatorDate ? `Факт накопительно на ${maxIndicatorDate}` : "Накопительный факт — ожидаем"}</small><strong>{maxIndicatorFact === null ? "Нет данных" : format(maxIndicatorFact, 0)}</strong></article>
                    <article><small>{maxPeriodView === "operational" ? "План на месяц" : "Накопительный план"}</small><strong>{format(maxIndicatorPlan, 0)}</strong></article>
                    <article className={`maxTone ${maxIndicatorCompletionTone}`}><small>Выполнение плана</small><strong>{maxIndicatorAchievement === null ? "—" : `${format(maxIndicatorAchievement, 2)}%`}</strong></article>
                    <article className={`maxTone ${maxIndicatorRemaining === 0 ? "good" : maxIndicatorForecastTone === "neutral" ? maxIndicatorCompletionTone : maxIndicatorForecastTone}`}><small>Осталось до плана</small><strong>{maxIndicatorRemaining === null ? "—" : format(maxIndicatorRemaining, 0)}</strong></article>
                    {maxPeriodView === "operational" ? (
                      <article className={`forecastCard maxTone ${maxIndicatorForecastTone}`}><small>Прогноз к концу месяца</small><strong>{maxIndicatorForecast === null ? "—" : format(maxIndicatorForecast, 0)}</strong><span>{maxIndicatorForecast === null ? "нет сопоставимой динамики" : `${format((maxIndicatorForecast / maxIndicatorPlan) * 100, 1)}% плана`}</span></article>
                    ) : (
                      <article><small>Периметр расчёта</small><strong>{maxIndicatorMetricData.rows.length} МО</strong><span>утверждённый план</span></article>
                    )}
                  </div>
                  <div className="maxToneLegend" aria-label="Цвета выполнения плана"><span className="maxToneText bad">Менее 80%</span><span className="maxToneText warn">80–94,9%</span><span className="maxToneText near">95–99,9%</span><span className="maxToneText good">100% и более</span><span className="maxToneText neutral">Нет данных</span></div>
                  <div className="planTempoLine">
                    <span>{maxIndicatorPreviousDate && maxIndicatorDate ? `Изменение ${maxIndicatorPreviousDate} → ${maxIndicatorDate}` : "Динамика появится после сопоставимой выгрузки"}</span><b className={(maxIndicatorGrowth ?? 0) > 0 ? "deltaUp" : ""}>{maxIndicatorGrowth === null ? "—" : `${maxIndicatorGrowth > 0 ? "+" : ""}${format(maxIndicatorGrowth, 0)}`}</b>
                    <span>{visitElapsedDays ? "Средний темп с начала месяца" : maxPeriodView === "operational" ? "Текущий темп" : "Средний прирост"}</span><b className={`maxToneText ${maxIndicatorTempoTone}`}>{maxIndicatorRecentPace === null ? "—" : `${format(maxIndicatorRecentPace, 1)} в день`}</b>
                    {maxPeriodView === "operational" && <><span>Нужно до конца месяца</span><b className={`maxToneText ${maxIndicatorTempoTone}`}>{maxIndicatorRequiredPace === null ? "—" : `${format(maxIndicatorRequiredPace, 1)} в день`}</b></>}
                  </div>
                  <p>{matrixMetric === "visitMax" ? (maxIndicatorMetricData.factStatus === "organization_detail" ? `Факт по РТ — итог РМИАЦ; факт по плановым МО — сумма сопоставленных по OID строк. Прогноз ориентировочный, по среднему темпу за ${visitElapsedDays} календарных дней; динамика с прежним источником не рассчитывается.` : "План по приказу задан накопительным итогом. План месяца — разность соседних контрольных точек. Фактическая выгрузка по МО ожидается.") : maxPeriodView === "operational"
                    ? maxControlMonth === "2026-10"
                      ? "Факт взят напрямую из октябрьского отчёта; накопительный факт сентября из него не вычитается. Прогноз рассчитан по темпу между двумя октябрьскими выгрузками. Октябрь закрыт и сохранён."
                      : maxIndicatorSlice.date ? `Оперативный факт получен напрямую из месячной выгрузки за ${maxIndicatorSlice.period}. Выполнение плана рассчитано по плановым МО. Весь объём отчёта указан в источнике. ${maxIndicatorSlice.previousDate ? "Прогноз рассчитан по темпу между двумя ноябрьскими срезами." : "Для прогноза нужен второй ноябрьский срез."}` : "Ожидается прямая месячная выгрузка за ноябрь."
                    : `Накопительный факт подтверждён по отчёту за ${maxIndicatorSlice.period}. Динамика рассчитана по накопительным срезам. Оперативный факт берётся из отдельной месячной выгрузки.`}</p>
                </section>
              )}
              {isMaxMetric && (
                <section className="maxPlanOrganizations" data-testid="max-indicator-organization-table">
                  {matrixMetric === "visitMax" && maxIndicatorMetricData.factStatus !== "organization_detail" ? <p className="sourceDataNote">{maxIndicatorMetricData.sourceTotal !== null ? `Региональный итог ${format(maxIndicatorMetricData.sourceTotal, 0)} за ${maxIndicatorMetricData.period}; источник не содержит разбивку по МО, поэтому выполнение и рейтинг организаций не рассчитываются.` : "По записи через МАХ доступны только утверждённые планы. После поступления выгрузки по МО здесь появятся выполнение, динамика, прогноз и организации, требующие внимания."}</p> : <div className="maxPlanInsights" data-testid="max-indicator-insights">
                    {[
                      { title: "Лидеры по выполнению", note: maxPeriodView === "operational" ? "факт к месячному плану" : "факт к накопительному плану", rows: maxIndicatorLeaders, kind: "good", value: "achievement" },
                      { title: "Наибольший прирост", note: `изменение за ${maxIndicatorIntervalDays ?? "—"} дн.`, rows: maxIndicatorGrowthLeaders, kind: "growth", value: "growth" },
                      { title: "Требуют внимания", note: matrixMetric === "visitMax" ? "наибольший остаток до плана" : maxPeriodView === "operational" ? "минимальный прогноз выполнения" : "минимальное выполнение плана", rows: maxIndicatorAttention, kind: "bad", value: matrixMetric === "visitMax" ? "remaining" : maxPeriodView === "operational" ? "forecast" : "achievement" },
                    ].map((panel) => (
                      <article className={panel.kind} key={panel.title}>
                        <header><span><b>{panel.title}</b><small>{panel.note}</small></span><strong>{panel.rows.length}</strong></header>
                        <ol>{panel.rows.map((item, index) => {
                          const panelValue = panel.value === "growth"
                            ? item.growth === null ? "—" : `${item.growth > 0 ? "+" : ""}${format(item.growth, 0)}`
                            : panel.value === "remaining"
                              ? item.remaining === null ? "—" : format(item.remaining, 0)
                              : panel.value === "forecast"
                                ? item.forecastAchievement === null ? "—" : `${format(item.forecastAchievement, 1)}%`
                                : item.achievement === null ? "—" : `${format(item.achievement, 1)}%`;
                          return <li key={`${panel.title}-${item.row.oid ?? item.row.name}`}><i>{index + 1}</i><span>{displayMoName(item.row.name, item.row.oid)}</span><b>{panelValue}</b></li>;
                        })}</ol>
                      </article>
                    ))}
                  </div>}
                  <div className="allMosHead">
                    <div>
                      <p className="eyebrow">КОНТРОЛЬ ПЛАНА ПО МО</p>
                      <h2>{matrixMetric === "visitMax" && maxIndicatorMetricData.factStatus !== "organization_detail" ? "Планы МО · факт ожидается" : "От наибольшего риска к выполнению"}</h2>
                      <p>{matrixMetric === "visitMax" ? (maxIndicatorMetricData.factStatus === "organization_detail" ? "Приоритет — количественный остаток до плана; отсутствующая строка — нет данных." : "Без фактической выгрузки МО не ранжируются и не получают статус отставания.") : maxPeriodView === "operational" ? "Приоритет определяется по прогнозному выполнению месячного плана." : "Приоритет определяется по выполнению накопительного плана и количественному разрыву."}</p>
                    </div>
                    <span>{maxIndicatorRows.length} МО</span>
                  </div>
                  <div className="toolbar">
                    <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Поиск медицинской организации" />
                    <select value={moOwnership} onChange={(event) => setMoOwnership(event.target.value as "state" | "all")} aria-label="Форма собственности MAX">
                      <option value="state">Только государственные МО</option>
                      <option value="all">Все МО, включая частные</option>
                    </select>
                    <span className="sortHint">Нажмите заголовок столбца для сортировки</span>
                  </div>
                  {matrixMetric === "visitMax" && maxPeriodView === "operational" && maxControlMonth === "2026-12" && <p className="sourceDataNote">«Всего» — записи по всем каналам без отменённых талонов. По РТ — {format(maxAppointmentTotals.sourceTotal, 0)} за {maxAppointmentTotals.period}. Неоднозначные OID не сопоставляются.</p>}
                  <div className="tableWrap">
                    <table className="matrix maxPlanTable">
                      <thead><tr>{[
                        ["name", "МО"], ...(matrixMetric === "visitMax" && maxPeriodView === "operational" && maxControlMonth === "2026-12" ? [["total", "Все источники"]] : []), ["plan", maxPeriodView === "operational" ? "План месяца" : "План накопительно"], ["fact", matrixMetric === "visitMax" ? "Факт МАХ" : "Факт"], ["achievement", "Выполнение, %"], ["remaining", "Осталось"], ["growth", "Динамика"], ...(maxPeriodView === "operational" ? [["forecastDays", "Прогноз"]] : []), ["status", "Статус"],
                      ].map(([key, label]) => <th key={key}><button type="button" className={maxPlanSortKey === key ? "sorted" : ""} onClick={() => changeMaxPlanSort(key as MaxPlanSortKey)}>{label}<i>{maxPlanSortKey === key ? (maxPlanSortDirection === "asc" ? "↑" : "↓") : "↕"}</i></button></th>)}</tr></thead>
                      <tbody>{maxIndicatorRows.map((item) => (
                        <tr key={`${item.row.oid ?? item.row.name}-${maxIndicatorServiceKey}`}>
                          <td><strong>{displayMoName(item.row.name, item.row.oid)}</strong><small>{item.row.oid}</small></td>
                          {matrixMetric === "visitMax" && maxPeriodView === "operational" && maxControlMonth === "2026-12" && <td>{(maxAppointmentTotals.totals as Record<string, number>)[item.row.oid] === undefined ? "Нет данных" : format((maxAppointmentTotals.totals as Record<string, number>)[item.row.oid], 0)}</td>}
                          <td>{item.plan === null ? "—" : format(item.plan, 0)}</td>
                          <td>{item.fact === null ? "Нет данных" : format(item.fact, 0)}</td>
                          <td>{item.achievement === null ? "—" : <div className={`achievementCell maxToneText ${maxPlanTone(item.achievement)}`}><b>{format(item.achievement, 2)}%</b><span><i style={{ width: `${Math.min(Math.max(item.achievement, 0), 100)}%` }} /></span></div>}</td>
                          <td>{item.remaining === null ? "—" : format(item.remaining, 0)}</td>
                          <td><span className={`changePill ${item.growth === null || item.growth === 0 ? "neutral" : item.growth > 0 ? "up" : "down"}`}>{item.growth === null ? "—" : `${item.growth > 0 ? "+" : ""}${format(item.growth, 0)} за ${maxIndicatorIntervalDays ?? "—"} дн.`}</span></td>{maxPeriodView === "operational" && <td className={`maxToneText ${maxPlanTone(item.forecastAchievement)}`}>{item.forecast === null ? "—" : <><b>{format(item.forecast, 0)}</b><small>{format(item.forecastAchievement ?? 0, 1)}% плана</small></>}</td>}
                          <td><span className={`statusChip ${item.status === "План достигнут ✓" || item.status === "Темп достаточен" ? "good" : item.status === "Нет данных" ? "na" : "bad"}`}>{item.status}</span></td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                </section>
              )}
              {matrixMetric.startsWith("doctor500_") && physicianWeeklySnapshot.summary[matrixMetric] && (
                <section className="physicianDualSummary" data-testid="physician-monthly-operational-summary">
                  <article>
                    <small>Месячный результат</small>
                    <h2>{latestFullMonth.label}</h2>
                    <strong>{format(physicianMetrics.datasets[matrixMetric].summary.fact, 2)}%</strong>
                    <span>{format(physicianMetrics.datasets[matrixMetric].summary.numerator, 0)} / {format(physicianMetrics.datasets[matrixMetric].summary.denominator, 0)} · закрытый месячный результат</span>
                  </article>
                  <article aria-label="Оперативный недельный контроль «500+»">
                    <small>Оперативный контроль {russianMonthLabel(monthKeyFromRussianDate(physicianWeeklySnapshot.periods?.[matrixMetric]?.date ?? physicianWeeklySnapshot.date) ?? "2026-09").replace(/\s+\d{4}$/u, "").toLocaleLowerCase("ru")}</small>
                    <h2>{physicianWeeklySnapshot.previousPeriods?.[matrixMetric]?.date ?? physicianWeeklySnapshot.previousDate ?? "предыдущий срез"} → {physicianWeeklySnapshot.periods?.[matrixMetric]?.date ?? physicianWeeklySnapshot.date}</h2>
                    <strong>
                      {physicianWeeklySnapshot.previousSummary?.[matrixMetric]?.denominator
                        ? format((physicianWeeklySnapshot.previousSummary[matrixMetric].numerator / physicianWeeklySnapshot.previousSummary[matrixMetric].denominator) * 100, 2)
                        : "—"}% → {format((physicianWeeklySnapshot.summary[matrixMetric].numerator / physicianWeeklySnapshot.summary[matrixMetric].denominator) * 100, 2)}%
                    </strong>
                    <span>
                      {format(physicianWeeklySnapshot.previousSummary?.[matrixMetric]?.numerator ?? 0, 0)} / {format(physicianWeeklySnapshot.previousSummary?.[matrixMetric]?.denominator ?? 0, 0)} → {format(physicianWeeklySnapshot.summary[matrixMetric].numerator, 0)} / {format(physicianWeeklySnapshot.summary[matrixMetric].denominator, 0)}
                      {physicianWeeklySnapshot.previousSummary?.[matrixMetric]?.denominator
                        ? ` · ${((physicianWeeklySnapshot.summary[matrixMetric].numerator / physicianWeeklySnapshot.summary[matrixMetric].denominator) * 100) - ((physicianWeeklySnapshot.previousSummary[matrixMetric].numerator / physicianWeeklySnapshot.previousSummary[matrixMetric].denominator) * 100) >= 0 ? "+" : ""}${format(((physicianWeeklySnapshot.summary[matrixMetric].numerator / physicianWeeklySnapshot.summary[matrixMetric].denominator) * 100) - ((physicianWeeklySnapshot.previousSummary[matrixMetric].numerator / physicianWeeklySnapshot.previousSummary[matrixMetric].denominator) * 100), 2)} п.п.`
                        : " · нет предыдущего сопоставимого среза"}
                    </span>
                  </article>
                </section>
              )}
              {preventiveTransition && (
                <section className="registrationErrors preventiveTransition">
                  <div className="registrationHead">
                    <div>
                      <p className="eyebrow">{preventiveMonthMode ? "ВНУТРЕННИЙ МЕСЯЧНЫЙ СРЕЗ" : "ПЕРЕХОДНАЯ ФОРМУЛА 2026 ГОДА"}</p>
                      <h2>MAX СЭМД 122/228 рассчитан отдельно по каждой МО</h2>
                      <p>
                        В расчёт включены взрослые и детские медицинские организации
                      </p>
                    </div>
                    <span>{preventiveSummary.organizations} сопоставленных МО</span>
                  </div>
                  <p className="dataWarning">
                    {preventiveMonthMode ? <>MAX зарегистрированных СЭМД 122 и 228 по каждой МО ÷ закрытые случаи ДОГВН и ПМО × 100%. Накопительный срез за 01.01–31.10.2026.</> : <>{!selectedMethodology && <><b>Федеральная формула 2026 года:</b> MAX(СЭМД 122; СЭМД 228) по каждой МО ÷ обращения ФОМС с профилактической целью × 100%. СЭМД не суммируются. </>}Динамика к прежнему файлу не
                    подменяется месячным приростом: сравниваются накопительные срезы
                    на {selectedDataset.previousDate ?? "предыдущую дату"} и {selectedDataset.date}.</>}
                  </p>
                  <div className="errorSummary">
                    <div>
                      <strong>
                        {format(preventiveSummary.numerator ?? 0, 0)}
                      </strong>
                      <span>выбрано в числитель</span>
                    </div>
                    <div>
                      <strong>{format(preventiveSummary.denominator ?? 0, 0)}</strong>
                      <span>{preventiveMonthMode ? "закрыто случаев" : "обращений ФОМС"}</span>
                    </div>
                    <div>
                      <strong>{preventiveSummary.selected122 ?? 0} / {preventiveSummary.selected228 ?? 0}</strong>
                      <span>выбран СЭМД 122 / 228</span>
                    </div>
                    {(preventiveMonthMode || !((preventiveSummary.denominator ?? 0) > 0)) && <div>
                      <strong>{format(preventiveMonthMode ? currentMonthFact : regionalFact, 2)}%</strong>
                      <span>{preventiveMonthMode ? "факт по сопоставленным МО" : "факт РТ"}</span>
                    </div>}
                  </div>
                  <p className="methodNote">
                    <b>Контроль качества:</b> {preventiveMonthMode ? <>Сопоставимый сентябрьский срез по закрытым случаям отсутствует.</> : <>одна частная строка из Ижевска со
                    знаменателем 1 не сопоставилась с отчётом РЭМД и исключена
                    из расчёта. Она сохранена в аудите, а не заменена нулём.</>}
                  </p>
                </section>
              )}
              <section className="dynamicsPanel">
                <div className="dynamicsHead">
                  <div>
                    <b>Динамика показателя</b>
                    <span>
                      Оперативно — срез от 5 дней назад, иначе последний сопоставимый · месяцы —
                      закрытые срезы сентября и октября
                    </span>
                  </div>
                  <div className="dynamicsSwitch">
                    <button
                      className={dynamicsMode === "operational" ? "active" : ""}
                      onClick={() => setDynamicsMode("operational")}
                    >
                      Оперативно
                    </button>
                    <button
                      className={dynamicsMode === "month" ? "active" : ""}
                      onClick={() => setDynamicsMode("month")}
                    >
                      Месяцы
                    </button>
                  </div>
                </div>
                {dynamicsMode === "operational" ? (
                  <div className="dynamicsCards">
                    <article>
                      <small>Предыдущая выгрузка</small>
                      <strong>
                        {effectiveRegionalPrevious === null
                          ? "—"
                          : `${format(effectiveRegionalPrevious, isCountMetric ? 0 : 2)}${isCountMetric ? "" : "%"}`}
                      </strong>
                      <span>
                        {effectiveRegionalPrevious === null ? "нет сопоставимого среза" : previousSnapshot}
                        {isCumulativeShareMetric || isOperationalPhysicianSnapshot
                          ? previousRegionalComponents
                            ? ` · ${format(previousRegionalComponents.numerator, 0)} / ${format(previousRegionalComponents.denominator, 0)}`
                            : " · компоненты предыдущего среза не сохранены"
                          : ""}
                      </span>
                    </article>
                    <article>
                      <small>Текущая выгрузка</small>
                      <strong>
                        {format(operationalRegionalCurrent, isCountMetric ? 0 : 2)}
                        {isCountMetric ? "" : "%"}
                      </strong>
                      <span>
                        {currentSnapshot}
                        {currentRegionalComponents
                          ? ` · ${format(currentRegionalComponents.numerator, 0)} / ${format(currentRegionalComponents.denominator, 0)}`
                          : ""}
                      </span>
                    </article>
                    <article
                      className={
                        regionalChange === null
                          ? "neutral"
                          : (
                                lowerIsBetter
                                  ? regionalChange < 0
                                  : regionalChange > 0
                              )
                            ? "positive"
                            : "negative"
                      }
                    >
                      <small>Разница</small>
                      <strong>
                        {regionalChange === null
                          ? "—"
                          : `${regionalChange > 0 ? "↑" : regionalChange < 0 ? "↓" : "→"} ${format(Math.abs(regionalChange), isCountMetric ? 0 : 2)}${isCountMetric ? "" : " п.п."}`}
                      </strong>
                      <span>
                        {regionalChange === null
                          ? "нет сопоставимого предыдущего значения"
                          : isCountMetric && regionalRelativeChange !== null
                            ? `${regionalRelativeChange > 0 ? "+" : regionalRelativeChange < 0 ? "−" : ""}${format(Math.abs(regionalRelativeChange), 1)}% к предыдущей выгрузке`
                            : (isCumulativeShareMetric || isOperationalPhysicianSnapshot) &&
                                numeratorChange !== null &&
                                denominatorChange !== null
                              ? `числитель ${numeratorChange > 0 ? "+" : numeratorChange < 0 ? "−" : ""}${format(Math.abs(numeratorChange), 0)} · знаменатель ${denominatorChange > 0 ? "+" : denominatorChange < 0 ? "−" : ""}${format(Math.abs(denominatorChange), 0)}`
                              : lowerIsBetter
                                ? "снижение — улучшение"
                                : "рост — улучшение"}
                      </span>
                    </article>
                    <article className={cumulativeComponentAnomaly ? "negative" : ""}>
                      <small>Интервал и сопоставимость</small>
                      <strong>
                        {operationalIntervalDays === null
                          ? "—"
                          : `${operationalIntervalDays} ${operationalIntervalDays === 1 ? "день" : operationalIntervalDays >= 2 && operationalIntervalDays <= 4 ? "дня" : "дней"}`}
                      </strong>
                      <span>
                        {selectedDataset.comparisonReset
                          ? "Сравнение отключено: между срезами изменены источник или методика расчёта. Новый сопоставимый baseline формируется с текущего среза."
                          : cumulativeComponentAnomaly
                            ? `⚠ Аномалия накопительного среза: ${numeratorChange !== null && numeratorChange < 0 ? "числитель уменьшился" : ""}${numeratorChange !== null && numeratorChange < 0 && denominatorChange !== null && denominatorChange < 0 ? "; " : ""}${denominatorChange !== null && denominatorChange < 0 ? "знаменатель уменьшился" : ""}. Требуется проверка источника/состава.`
                            : isCountMetric && countRowsWithoutPrevious > 0
                              ? `${comparableCountRows.length} из ${indicatorRows.length} МО сопоставлены; ${countRowsWithoutPrevious} без предыдущего значения`
                              : isOperationalPhysician500 && !physicianOperationalPreviousSummary
                                ? "предыдущего оперативного среза 500+ в архиве нет; текущий срез сохранён как baseline для следующей выгрузки"
                              : isOperationalPhysicianSnapshot && !physicianOperationalPreviousSummary
                                ? "предыдущего сопоставимого оперативного среза нет; сравнение не выполняется"
                              : isCumulativeShareMetric && !previousRegionalComponents
                                ? "доля сопоставима, но компоненты предыдущего среза не сохранены; после следующей выгрузки будут показаны изменения числителя и знаменателя"
                                : !selectedDataset.previousDate
                                  ? "Предыдущего подтверждённого сопоставимого среза пока нет"
                                  : operationalIntervalDays !== null && operationalIntervalDays < 5
                                    ? "Среза с интервалом от 5 дней нет: использован последний сопоставимый срез"
                                    : "Текущая выгрузка сравнивается с ближайшим подтверждённым срезом не менее чем за 5 дней до неё"}
                      </span>
                    </article>
                  </div>
                ) : (
                  <div className="dynamicsCards month">
                    {[
                      { title: "Предыдущий полный месяц", label: monthlyDataset?.previousLabel ?? "Сентябрь 2026", value: previousMonthComponents },
                      { title: "Последний полный месяц", label: monthlyDataset?.currentLabel ?? "Октябрь 2026", value: currentMonthComponents },
                    ].map(({ title, label, value }) => (
                      <article key={title}>
                        <small>{title}</small>
                        <strong>{value ? `${format(value.fact, isMonthlyCount ? 0 : 2)}${isMonthlyCount ? "" : "%"}` : "Нет данных"}</strong>
                        <span>{label}{value && !isMonthlyCount ? ` · ${format(value.numerator, 0)} из ${format(value.denominator, 0)}` : ""}</span>
                      </article>
                    ))}
                    <article className={monthlyChange === null ? "" : (lowerIsBetter ? monthlyChange < 0 : monthlyChange > 0) ? "positive" : "negative"}>
                      <small>Изменение: октябрь к сентябрю</small>
                      <strong>{monthlyChange === null ? "—" : `${monthlyChange > 0 ? "+" : ""}${format(monthlyChange, isMonthlyCount ? 0 : 2)}${isMonthlyCount ? "" : " п.п."}`}</strong>
                      <span>{monthlyChange === null ? "Нет сопоставимой пары" : `По сопоставимым МО: ${matchedMonths.length}`}</span>
                    </article>
                    {!matrixMetric.startsWith("doctor") && <article className="preliminary">
                      <small>Оперативный срез</small>
                      <strong>{format(regionalFact, isCountMetric ? 0 : 2)}{isCountMetric ? "" : "%"}</strong>
                      <span>на {selectedDataset.date} · отдельная выгрузка</span>
                    </article>}
                  </div>
                )}
              </section>
              {dynamicsMode === "month" ? (
                monthlyDataset ? (
                  <MonthlyMoView
                    dataset={monthlyDataset}
                    plan={selectedDataset.plan}
                    lowerIsBetter={lowerIsBetter}
                    query={query}
                    setQuery={setQuery}
                    sortKey={moSortKey}
                    sortDirection={moSortDirection}
                    setSort={setMoSort}
                    selectedGuidance={selectedGuidance}
                    selectedMethodology={selectedMethodology}
                    ownership={moOwnership}
                    setOwnership={setMoOwnership}
                  />
                ) : (
                  <section className="monthlyNoDetail">
                    <b>Помесячной детализации по МО пока нет</b>
                    <span>
                      Для этого показателя нет подтверждённого месячного среза за сентябрь или октябрь.
                    </span>
                  </section>
                )
              ) : (
                <>
                  {selectedUnitDataset ? (
                    <>
                      <UnitMoOverview key={matrixMetric} dataset={selectedUnitDataset} previous={unitMoSnapshots[matrixMetric]?.previous} />
                      {(tvspCompositionChangesRaw as Record<string, { previousDate: string; currentDate: string; organizations: Array<{ mo: string; oid: string; previousBuildings: number | null; currentBuildings: number | null; previousRegistered: number | null; currentRegistered: number | null; excludedBuildings: string[]; excludedSubunitOids: string[]; newBuildings: string[]; newSubunitOids: string[]; status: string }> }>)[matrixMetric]?.organizations.length > 0 && (
                        <details className="unitDetail">
                          <summary>Изменения состава ТВСП · МО и OID ({tvspCompositionChangesRaw[matrixMetric as keyof typeof tvspCompositionChangesRaw].organizations.length})</summary>
                          <p>Отсутствие объекта в новой выгрузке само по себе не означает ошибку МО. Состав зданий и СП требует сверки с ФРМО.</p>
                          {tvspCompositionChangesRaw[matrixMetric as keyof typeof tvspCompositionChangesRaw].organizations.map((item) => (
                            <p key={item.oid}><b>{item.mo}</b> · OID {item.oid} · объекты {tvspCompositionChangesRaw[matrixMetric as keyof typeof tvspCompositionChangesRaw].previousDate}: {item.previousBuildings ?? "нет данных"} → {item.currentBuildings ?? "нет данных"}; передают {item.previousRegistered ?? "нет данных"} → {item.currentRegistered ?? "нет данных"} · {item.status}. {item.excludedBuildings.length ? `Исключены здания: ${item.excludedBuildings.join(", ")}. ` : ""}{item.newBuildings.length ? `Новые здания: ${item.newBuildings.join(", ")}. ` : ""}{item.excludedSubunitOids.length ? `Исключены OID СП: ${item.excludedSubunitOids.join(", ")}. ` : ""}{item.newSubunitOids.length ? `Новые OID СП: ${item.newSubunitOids.join(", ")}.` : ""}</p>
                          ))}
                          <b>Исключённые из нового перечня объекты</b>
                          {tvspExcludedObjectsRaw[matrixMetric as keyof typeof tvspExcludedObjectsRaw].map((item) => (
                            <p key={`${item.moOid}:${item.buildingId}`}>
                              <b>{item.mo}</b> · OID МО {item.moOid} · здание {item.buildingId} · OID СП {item.subunitOids || "не указан"} · прежний срез {item.previousDate}
                            </p>
                          ))}
                        </details>
                      )}
                      <UnitDetail
                        dataset={selectedUnitDataset}
                        rows={visibleUnits}
                        query={unitQuery}
                        setQuery={setUnitQuery}
                        status={unitStatus}
                        setStatus={setUnitStatus}
                        sortKey={unitSortKey}
                        sortDirection={unitSortDirection}
                        setSort={setUnitSort}
                      />
                    </>
                  ) : isMaxMetric ? null : (
                    <>
                      <div className="moStats five">
                        <article>
                          <small>
                            {isPresenceMetric
                              ? "МО в плановом перечне"
                              : "МО в исходнике"}
                          </small>
                          <strong>{evaluableIndicatorRows.length}</strong>
                          {evaluableIndicatorRows.length < indicatorRows.length && (
                            <span>{indicatorRows.length - evaluableIndicatorRows.length} МО без данных; в оценку выполнения не включены</span>
                          )}
                        </article>
                        {isCountMetric ? (
                          <>
                            {lowerIsBetter ? (
                              <>
                                <article>
                                  <small>Нулевой результат — лучше</small>
                                  <strong className="green">
                                    {
                                      indicatorRows.filter((r) => r.fact === 0)
                                        .length
                                    }
                                  </strong>
                                </article>
                                <article>
                                  <small>Есть случаи краткого ввода</small>
                                  <strong className="red">
                                    {
                                      indicatorRows.filter((r) => r.fact > 0)
                                        .length
                                    }
                                  </strong>
                                </article>
                              </>
                            ) : (
                              <>
                                <article>
                                  <small>С ненулевым результатом</small>
                                  <strong className="green">
                                    {
                                      indicatorRows.filter((r) => r.fact > 0)
                                        .length
                                    }
                                  </strong>
                                </article>
                                <article>
                                  <small>Нулевой результат</small>
                                  <strong className="red">
                                    {
                                      indicatorRows.filter((r) => r.fact === 0)
                                        .length
                                    }
                                  </strong>
                                </article>
                              </>
                            )}
                          </>
                        ) : matrixMetric === "doctorsAll" ? (
                          <>
                            <article><small>Подписали ≥1 СЭМД за январь–октябрь</small><strong>{format(doctorsAllCumulative.physician.summary.numerator, 0)}</strong></article>
                            <article><small>Врачи по ФРМР на 31.10</small><strong>{format(doctorsAllCumulative.physician.summary.denominator, 0)}</strong></article>
                          </>
                        ) : isPresenceMetric ? (
                          <>
                            <article>
                              <small>Зарегистрировали СЭМД</small>
                              <strong className="green">
                                {achievedMos}
                                {achievedMosChange !== null && (
                                  <em className={achievedMosChange >= 0 ? "moStatChange green" : "moStatChange red"}>
                                    ({achievedMosChange > 0 ? "+" : ""}{achievedMosChange})
                                  </em>
                                )}
                              </strong>
                            </article>
                            <article>
                              <small>Не зарегистрировали ни одного</small>
                              <strong className="red">
                                {evaluableIndicatorRows.length - achievedMos}
                                {notAchievedMosChange !== null && (
                                  <em className={notAchievedMosChange <= 0 ? "moStatChange green" : "moStatChange red"}>
                                    ({notAchievedMosChange > 0 ? "+" : ""}{notAchievedMosChange})
                                  </em>
                                )}
                              </strong>
                            </article>
                          </>
                        ) : (
                          <>
                            <PlanTransitionStat key={`${matrixMetric}:${previousSnapshot}:${currentSnapshot}`}
                              total={achievedMos} reached={reachedPlanRows} lost={lostPlanRows}
                              previousDate={previousSnapshot} currentDate={currentSnapshot}
                              comparable={hasPlanStatusComparison && !selectedDataset.comparisonReset}
                            />
                            <article>
                              <small>Не выполнили план</small>
                              <strong className="red">
                                {evaluableIndicatorRows.length - achievedMos}
                                {notAchievedMosChange !== null && (
                                  <em className={notAchievedMosChange <= 0 ? "moStatChange green" : "moStatChange red"}>
                                    ({notAchievedMosChange > 0 ? "+" : ""}{notAchievedMosChange})
                                  </em>
                                )}
                              </strong>
                            </article>
                          </>
                        )}
                        <article>
                          <small>
                            {isPresenceMetric
                              ? "СЭМД зарегистрированы"
                              : lowerIsBetter
                                ? "Снизили — хорошо"
                                : "Увеличили результат"}
                          </small>
                          <strong className="green">
                            {isPresenceMetric
                              ? indicatorRows.reduce(
                                  (sum, row) => sum + (row.count ?? 0),
                                  0,
                                )
                              : improvedMos}
                          </strong>
                        </article>
                        <article>
                          <small>
                            {isPresenceMetric
                              ? "Проверка перечня"
                              : lowerIsBetter
                                ? "Увеличили — плохо"
                                : "Снизили результат"}
                          </small>
                          <strong
                            className={isPresenceMetric ? "amber" : "red"}
                          >
                            {isPresenceMetric ? "OID" : worsenedMos}
                          </strong>
                        </article>
                      </div>
                      <div className="meetingBlocks">
                        <RankingBlock
                          metric={matrixMetric}
                          title={
                            isCountMetric
                              ? lowerIsBetter
                                ? "Лучший результат"
                                : "Наибольший объём"
                              : "Лидеры"
                          }
                          subtitle={
                            componentRanking
                              ? "выполнившие план — по объёму; остальные — по проценту"
                              : "10 медицинских организаций"
                          }
                          transitionFor={transitionFor}
                          rows={comparableLeaders}
                          plan={selectedDataset.plan ?? 0}
                          tone="good"
                          countMode={isCountMetric}
                          lowerIsBetter={lowerIsBetter}
                          gapMode={componentRanking}
                          showRankChange={!componentRanking}
                        />
                        <RankingBlock
                          metric={matrixMetric}
                          title={
                            isCountMetric
                              ? lowerIsBetter
                                ? "Требуют внимания"
                                : "Наименьший объём"
                              : "Требуют внимания"
                          }
                          subtitle={
                            componentRanking
                              ? "по количеству, недостающему до плана"
                              : "10 медицинских организаций"
                          }
                          transitionFor={transitionFor}
                          rows={comparableLaggards}
                          plan={selectedDataset.plan ?? 0}
                          tone="bad"
                          countMode={isCountMetric}
                          lowerIsBetter={lowerIsBetter}
                          gapMode={componentRanking}
                          showRankChange={!componentRanking}
                        />
                        <RankMovementBlock
                          metric={matrixMetric}
                          previousSnapshot={previousSnapshot}
                          currentSnapshot={currentSnapshot}
                          improved={rankImproved}
                          worsened={rankWorsened}
                          comparableCount={comparableRankRows.length}
                        />
                      </div>
                      <div className="allMosHead">
                        <div>
                          <p className="eyebrow">ДЕТАЛИЗАЦИЯ ПО ОРГАНИЗАЦИЯМ</p>
                          <h2>Все медицинские организации</h2>
                          <p>
                            Количество, факт, план и динамика — без
                            горизонтальной прокрутки
                          </p>
                        </div>
                        <span>{visibleOrgs.length} МО</span>
                      </div>
                      <div className="toolbar">
                        <input
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder="Поиск медицинской организации"
                        />
                        <select
                          value={moOwnership}
                          onChange={(e) =>
                            setMoOwnership(e.target.value as "state" | "all")
                          }
                          aria-label="Форма собственности"
                        >
                          <option value="state">
                            Только государственные МО
                          </option>
                          <option value="all">Все МО, включая частные</option>
                        </select>
                        {!isCountMetric && (
                          <select
                            value={moStatus}
                            onChange={(e) => setMoStatus(e.target.value)}
                          >
                            <option value="all">Все статусы</option>
                            <option value="achieved">
                              {isPresenceMetric
                                ? "СЭМД зарегистрирован"
                                : "План выполнен"}
                            </option>
                            <option value="lag">
                              {isPresenceMetric
                                ? "Нет зарегистрированных СЭМД"
                                : "План не выполнен"}
                            </option>
                          </select>
                        )}
                        <span className="sortHint">
                          Нажмите заголовок столбца для сортировки
                        </span>
                      </div>
                      {!isCountMetric && !isPresenceMetric && (
                        <div className="legend">
                          <span>
                            <i className="dot good" />
                            план выполнен
                          </span>
                          <span>
                            <i className="dot warn" />
                            до плана менее 10%
                          </span>
                          <span>
                            <i className="dot bad" />
                            отставание более 10%
                          </span>
                        </div>
                      )}
                      <div className="tableWrap">
                        <table
                          className={`matrix indicatorTable ${isCountMetric || isPresenceMetric ? "countTable" : ""} ${isAttachmentMetric ? "attachmentInflowTable" : ""} ${showAttachmentOverTwoDays ? "attachmentOverTwoDaysTable" : ""}`}
                        >
                          <thead>
                            <tr>
                              <th>№</th>
                              <th>
                                <button
                                  className={
                                    moSortKey === "name" ? "sorted" : ""
                                  }
                                  onClick={() => setMoSort("name")}
                                >
                                  Медицинская организация{" "}
                                  <i>
                                    {sortMark(
                                      moSortKey === "name",
                                      moSortDirection,
                                    )}
                                  </i>
                                </button>
                              </th>
                              {isCountMetric ? (
                                <>
                                  <th>
                                    <button
                                      className={
                                        moSortKey === "current" ? "sorted" : ""
                                      }
                                      onClick={() => setMoSort("current")}
                                    >
                                      Текущая выгрузка{" "}
                                      <i>
                                        {sortMark(
                                          moSortKey === "current",
                                          moSortDirection,
                                        )}
                                      </i>
                                      <small>{currentSnapshot}</small>
                                    </button>
                                  </th>
                                  <th>
                                    <button
                                      className={
                                        moSortKey === "previous" ? "sorted" : ""
                                      }
                                      onClick={() => setMoSort("previous")}
                                    >
                                      Предыдущая выгрузка{" "}
                                      <i>
                                        {sortMark(
                                          moSortKey === "previous",
                                          moSortDirection,
                                        )}
                                      </i>
                                      <small>{previousSnapshot}</small>
                                    </button>
                                  </th>
                                  <th>
                                    <button
                                      className={
                                        moSortKey === "trend" ? "sorted" : ""
                                      }
                                      onClick={() => setMoSort("trend")}
                                    >
                                      Разница{" "}
                                      <i>
                                        {sortMark(
                                          moSortKey === "trend",
                                          moSortDirection,
                                        )}
                                      </i>
                                    </button>
                                  </th>
                                  <th>
                                    <button
                                      className={
                                        moSortKey === "trend" ? "sorted" : ""
                                      }
                                      onClick={() => setMoSort("trend")}
                                    >
                                      Изменение, %{" "}
                                      <i>
                                        {sortMark(
                                          moSortKey === "trend",
                                          moSortDirection,
                                        )}
                                      </i>
                                    </button>
                                  </th>
                                  <th>
                                    <button
                                      className={
                                        moSortKey === "status" ? "sorted" : ""
                                      }
                                      onClick={() => setMoSort("status")}
                                    >
                                      Наличие данных{" "}
                                      <i>
                                        {sortMark(
                                          moSortKey === "status",
                                          moSortDirection,
                                        )}
                                      </i>
                                    </button>
                                  </th>
                                </>
                              ) : isPresenceMetric ? (
                                <>
                                  <th>
                                    <button
                                      className={
                                        moSortKey === "quantity" ? "sorted" : ""
                                      }
                                      onClick={() => setMoSort("quantity")}
                                    >
                                      Количество СЭМД{" "}
                                      <i>
                                        {sortMark(
                                          moSortKey === "quantity",
                                          moSortDirection,
                                        )}
                                      </i>
                                    </button>
                                  </th>
                                  <th>OID МО</th>
                                  <th>
                                    <button
                                      className={
                                        moSortKey === "status" ? "sorted" : ""
                                      }
                                      onClick={() => setMoSort("status")}
                                    >
                                      Статус передачи{" "}
                                      <i>
                                        {sortMark(
                                          moSortKey === "status",
                                          moSortDirection,
                                        )}
                                      </i>
                                    </button>
                                  </th>
                                </>
                              ) : (
                                <>
                                  <th>
                                    <button
                                      className={
                                        moSortKey === "quantity" ? "sorted" : ""
                                      }
                                      onClick={() => setMoSort("quantity")}
                                    >
                                      Количество
                                      <i>
                                        {sortMark(
                                          moSortKey === "quantity",
                                          moSortDirection,
                                        )}
                                      </i>
                                      <small>результат / объём</small>
                                    </button>
                                  </th>
                                  {showAttachmentOverTwoDays && (
                                    <th className="attachmentInflowColumn">
                                      <button
                                        className={moSortKey === "overTwoDays" ? "sorted" : ""}
                                        onClick={() => setMoSort("overTwoDays")}
                                        title={attachmentOverTwoDaysSource.sourceColumn}
                                      >
                                        Более 2-х дней
                                        <i>{sortMark(moSortKey === "overTwoDays", moSortDirection)}</i>
                                        <small>срез на {attachmentOverTwoDaysSource.date}</small>
                                      </button>
                                    </th>
                                  )}
                                  {isAttachmentMetric && (
                                    <th className="attachmentInflowColumn">
                                      <button
                                        className={moSortKey === "inflow" ? "sorted" : ""}
                                        onClick={() => setMoSort("inflow")}
                                        title="Чистый прирост поданных заявлений по накопительным срезам, не число уникальных заявителей"
                                      >
                                        Новые заявления
                                        <i>{sortMark(moSortKey === "inflow", moSortDirection)}</i>
                                        <small>{attachmentMoInflow
                                          ? `${attachmentMoInflow.previousDate} → ${attachmentMoInflow.currentDate}`
                                          : "нет сопоставимого среза"}</small>
                                      </button>
                                    </th>
                                  )}
                                  <th>
                                    <button
                                      className={
                                        moSortKey === "fact" ? "sorted" : ""
                                      }
                                      onClick={() => setMoSort("fact")}
                                    >
                                      Факт / план{" "}
                                      <i>
                                        {sortMark(
                                          moSortKey === "fact",
                                          moSortDirection,
                                        )}
                                      </i>
                                      <small>срез на {currentSnapshot}</small>
                                    </button>
                                  </th>
                                  <th>
                                    <button
                                      className={
                                        moSortKey === "deviation"
                                          ? "sorted"
                                          : ""
                                      }
                                      onClick={() => setMoSort("deviation")}
                                    >
                                      Отклонение{" "}
                                      <i>
                                        {sortMark(
                                          moSortKey === "deviation",
                                          moSortDirection,
                                        )}
                                      </i>
                                    </button>
                                  </th>
                                  <th>
                                    <button
                                      className={
                                        moSortKey === "trend" ? "sorted" : ""
                                      }
                                      onClick={() => setMoSort("trend")}
                                    >
                                      Разница, п.п.{" "}
                                      <i>
                                        {sortMark(
                                          moSortKey === "trend",
                                          moSortDirection,
                                        )}
                                      </i>
                                      <small>
                                        {previousSnapshot} → {currentSnapshot}
                                      </small>
                                    </button>
                                  </th>
                                  <th>
                                    <button
                                      className={
                                        moSortKey === "status" ? "sorted" : ""
                                      }
                                      onClick={() => setMoSort("status")}
                                    >
                                      Статус{" "}
                                      <i>
                                        {sortMark(
                                          moSortKey === "status",
                                          moSortDirection,
                                        )}
                                      </i>
                                    </button>
                                  </th>
                                </>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {visibleOrgs.map((o, idx) => {
                              const unavailable = isUnavailableSourceRow(o);
                              const plan = selectedDataset.plan ?? 0;
                              const deviation = o.fact - plan;
                              const s: Status = unavailable
                                ? "na"
                                : isCountMetric
                                  ? lowerIsBetter
                                    ? o.fact === 0
                                      ? "good"
                                      : "bad"
                                    : o.fact > 0
                                      ? "good"
                                      : "bad"
                                  : o.fact >= plan
                                    ? "good"
                                    : o.fact >= plan * 0.9
                                      ? "warn"
                                      : "bad";
                              const detail = getMoDetail(matrixMetric, o);
                              const moInflow = isAttachmentMetric && o.oid
                                ? attachmentMoInflow?.byOid[o.oid] ?? null
                                : null;
                              const attachmentOverTwoDaysRow = showAttachmentOverTwoDays && o.oid
                                ? attachmentOverTwoDaysByOid[o.oid]
                                : undefined;
                              const attachmentOverTwoDaysValue = attachmentOverTwoDaysRow ? -attachmentOverTwoDaysRow.sourceValue : null;
                              const trendGood =
                                o.trend !== null &&
                                (lowerIsBetter ? o.trend < 0 : o.trend > 0);
                              const trendBad =
                                o.trend !== null &&
                                (lowerIsBetter ? o.trend > 0 : o.trend < 0);
                              return (
                                <tr key={o.name}>
                                  <td>
                                    <b className="rank">{idx + 1}</b>
                                  </td>
                                  <td>
                                    <strong>
                                      {displayReportMoName(matrixMetric, o)}
                                      {transitionFor(o) && <span className={`planTransitionBadge ${transitionFor(o)}`}>
                                        {transitionFor(o) === "reached" ? "Достигли" : "Утратили"}
                                      </span>}
                                    </strong>
                                    <small>
                                      {o.sourceWarning ??
                                        `данные на ${displayDatasetDate}`}
                                    </small>
                                  </td>
                                  {isCountMetric ? (
                                    <>
                                      <td>
                                        <b className="countValue">
                                          {format(o.fact, 0)}
                                        </b>
                                      </td>
                                      <td>
                                        <b className="countValue">
                                          {format(o.previous, 0)}
                                        </b>
                                      </td>
                                      <td
                                        className={
                                          trendBad
                                            ? "badText"
                                            : trendGood
                                              ? "green"
                                              : ""
                                        }
                                      >
                                        {o.trend === null
                                          ? "—"
                                          : `${o.trend > 0 ? "+" : ""}${format(o.trend, 0)}`}
                                      </td>
                                      <td>
                                        <span
                                          className={`trendPill ${trendBad ? "down" : trendGood ? "up" : ""}`}
                                        >
                                          {o.previous === null || o.trend === null
                                            ? "нет сравнения"
                                            : o.previous === 0
                                              ? o.fact === 0
                                                ? "→ 0%"
                                                : "новое значение"
                                              : `${o.trend > 0 ? "↑" : o.trend < 0 ? "↓" : "→"} ${o.trend > 0 ? "+" : o.trend < 0 ? "−" : ""}${format(Math.abs((o.trend / o.previous) * 100), 1)}%`}
                                        </span>
                                      </td>
                                      <td>
                                        <span className={`statusChip ${s}`}>
                                          {lowerIsBetter
                                            ? o.fact === 0
                                              ? "Лучший"
                                              : "Требует снижения"
                                            : o.fact > 0
                                              ? "Есть"
                                              : "Нет"}
                                        </span>
                                      </td>
                                    </>
                                  ) : isPresenceMetric ? (
                                    <>
                                      <td>
                                        <b className="countValue">
                                          {o.count === null ||
                                          o.count === undefined
                                            ? "есть"
                                            : format(o.count, 0)}
                                        </b>
                                      </td>
                                      <td>
                                        <span className="oidCell">
                                          {o.oid || "—"}
                                        </span>
                                      </td>
                                      <td>
                                        <span
                                          className={`statusChip ${o.fact > 0 ? "good" : "bad"}`}
                                        >
                                          {o.fact > 0
                                            ? "СЭМД зарегистрирован"
                                            : "Нет зарегистрированных СЭМД"}
                                        </span>
                                      </td>
                                    </>
                                  ) : unavailable ? (
                                    <>
                                      <td>
                                        <b className="countValue">—</b>
                                      </td>
                                      {showAttachmentOverTwoDays && <td className="attachmentOverTwoDaysCell">{attachmentOverTwoDaysValue === null ? "—" : format(attachmentOverTwoDaysValue, 0)}</td>}
                                      {isAttachmentMetric && <td>—</td>}
                                      <td>
                                        <b>Нет данных</b>
                                        <small>
                                          исходная строка отсутствует
                                        </small>
                                      </td>
                                      <td>—</td>
                                      <td>—</td>
                                      <td>
                                        <span className="statusChip na">
                                          Нет данных
                                        </span>
                                      </td>
                                    </>
                                  ) : (
                                    <>
                                      <td>
                                        <b className="countValue">
                                          {detail
                                            ? `${format(detail.registered, 0)} / ${format(detail.volume, 0)}`
                                            : "—"}
                                        </b>
                                      </td>
                                      {showAttachmentOverTwoDays && (
                                        <td className="attachmentOverTwoDaysCell">
                                          <b>{attachmentOverTwoDaysValue === null ? "—" : format(attachmentOverTwoDaysValue, 0)}</b>
                                        </td>
                                      )}
                                      {isAttachmentMetric && (
                                        <td className="attachmentInflowCell">
                                          {moInflow
                                            ? <>
                                                <strong className={moInflow.delta < 0 ? "attachmentInflowCorrection" : moInflow.delta > 0 ? "attachmentInflowPositive" : ""}>
                                                  {moInflow.delta > 0 ? "+" : ""}{format(moInflow.delta, 0)}
                                                </strong>
                                                <small>{format(moInflow.previous, 0)} → {format(moInflow.current, 0)}</small>
                                                {moInflow.delta < 0 && <small>корректировка</small>}
                                              </>
                                            : <small>{o.oid && attachmentMoInflow?.excludedOids.includes(o.oid)
                                                ? "Изменился состав МО"
                                                : "Нет сопоставимых данных"}</small>}
                                        </td>
                                      )}
                                      <td>
                                        <b>{format(o.fact)}%</b>
                                        <small>
                                          план {selectedDataset.plan}%
                                        </small>
                                      </td>
                                      <td
                                        className={
                                          deviation < 0 ? "badText" : "green"
                                        }
                                      >
                                        {deviation >= 0 ? "+" : ""}
                                        {format(deviation)} п.п.
                                      </td>
                                      <td>
                                        <span
                                          className={`trendPill ${(o.trend ?? 0) < 0 ? "down" : (o.trend ?? 0) > 0 ? "up" : ""}`}
                                        >
                                          {o.trend === null
                                            ? "—"
                                            : `${o.trend > 0 ? "↑" : o.trend < 0 ? "↓" : "→"} ${format(Math.abs(o.trend))} п.п.`}
                                        </span>
                                      </td>
                                      <td>
                                        <span className={`statusChip ${s}`}>
                                          {s === "good"
                                            ? "Выполнен"
                                            : s === "warn"
                                              ? "Риск"
                                              : "Отставание"}
                                        </span>
                                      </td>
                                    </>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      {showAttachmentOverTwoDays && (
                        <p className="prototypeNote" data-testid="attachment-over-two-days-note">
                          <b>Более 2-х дней:</b> отдельный срез ГИС «ЭЗ РТ» ПР_2 за {attachmentOverTwoDaysSource.period}, выгрузка {attachmentOverTwoDaysSource.reportDate}.
                          {" "}В исходнике значение отрицательное (рассмотрено в срок минус поступило); показано количество без знака минус. Не является только числом заявлений, находящихся в работе.
                          {" "}Остальные столбцы имеют собственные даты срезов. Факт и план не пересчитываются по этому столбцу.
                        </p>
                      )}
                      {isAttachmentMetric && (
                        <p className="prototypeNote" data-testid="attachment-mo-inflow-note">
                          <b>Новые заявления по МО — ориентир:</b> разница накопительных знаменателей на {attachmentMoInflow?.previousDate ?? "предыдущую дату"} и {attachmentMoInflow?.currentDate ?? "текущую дату"}.
                          {attachmentMoInflow ? ` Сопоставлено ${attachmentMoInflow.organizations} МО. ${attachmentMoInflow.partial ? "Сумма относится только к сопоставимым МО; остальные OID исключены из сравнения." : "Состав МО совпадает."}` : " Для текущего периода нет подтверждённой пары срезов."}
                          {" "}Отрицательное изменение означает корректировку в источнике, а не отрицательное количество новых заявлений.
                          Один поток прикреплений используется в двух показателях и не суммируется.
                        </p>
                      )}
                      <p className="prototypeNote">
                        «Объём» — знаменатель показателя в актуальном исходнике;
                        «Результат» — количество событий, переданных или
                        зарегистрированных. Если исходник содержит только долю,
                        количественные поля отмечаются знаком «—».
                      </p>
                    </>
                  )}
                </>
              )}
              {matrixMetric === "death" && (
                <p className="periodComparisonNote">
                  <b>Почему количества различаются:</b> в режиме «Месяцы»
                  показан завершённый август 2026 года, а в режиме «Неделя»
                  — накопительный оперативный срез с 01.01 по 17.08.2026.
                  Поэтому числитель и знаменатель различаются; сравнивать их
                  напрямую нельзя.
                </p>
              )}
                </>
              )}
            </>
          )}

          {tab === "history" && (
            <>
              <div className="pageHead historyHead">
                <div>
                  <p className="eyebrow">ВЕРСИОННОСТЬ ДАШБОРДА</p>
                  <h1>История обновлений</h1>
                  <p>
                    Основные изменения данных, методики и интерфейса начиная с
                    версии 3.5.1
                  </p>
                </div>
                <div className="asofPanel">
                  <small>Текущая версия</small>
                  <strong>{DASHBOARD_VERSION}</strong>
                </div>
              </div>
              <div className="versionTimeline">
                {versionHistory.map((version, index) => (
                  <article
                    className={index === 0 ? "current" : ""}
                    key={version.version}
                  >
                    <div className="versionMarker">
                      <b>{version.version}</b>
                      <span>{version.date}</span>
                      {index === 0 && <i>Текущая</i>}
                    </div>
                    <ul>
                      {version.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
              <p className="prototypeNote">
                Первая цифра меняется при крупной перестройке дашборда, вторая —
                при существенном изменении методики или большом месячном выпуске
                данных, третья — при еженедельной загрузке, исправлениях и
                небольших изменениях интерфейса.
              </p>
            </>
          )}

          {tab === "remdErrors" && remdView === "time" && (
            <section className="remdTimeSection">
              <div className="pageHead">
                <div>
                  <p className="eyebrow">РЭМД · ФЕДЕРАЛЬНАЯ BI</p>
                  <h1>Сроки регистрации</h1>
                  <p>Время из графика «Рейтинг Регистрации ЭМД» по медицинским организациям за {remdRegistrationTime.period}</p>
                </div>
                <div className="asofPanel"><small>Организаций в записи</small><strong>{remdRegistrationTime.rows.length}</strong></div>
              </div>
              <p className="prototypeNote">{remdRegistrationTime.methodNote} Источник: {remdRegistrationTime.source}.</p>
              <div className="remdTimeExplanation">
                <strong>Что означает время</strong>
                <p>В федеральном графике полоса состоит из трёх последовательных интервалов: создание ЭМД → подпись; подпись → запрос на регистрацию; запрос → регистрация в РЭМД. В таблицу перенесено итоговое число справа от полосы. Отдельные значения трёх интервалов в записи не подписаны. Способ агрегирования документов внутри МО на экране не указан.</p>
              </div>
              <div className="remdTimeControls">
                <label>
                  <span>Поиск медицинской организации</span>
                  <input type="search" value={remdTimeQuery} onChange={(event) => setRemdTimeQuery(event.target.value)} placeholder="Название МО" />
                </label>
                <label>
                  <span>Срок регистрации</span>
                  <select value={remdTimeFilter} onChange={(event) => setRemdTimeFilter(event.target.value as typeof remdTimeFilter)}>
                    <option value="all">Все сроки</option>
                    <option value="overDay">Больше суток</option>
                    <option value="withinDay">До суток включительно</option>
                  </select>
                </label>
                <span className="remdTimeCount">Показано: {remdTimeRows.length} из {remdRegistrationTime.rows.length}</span>
              </div>
              <div className="remdTimeTableWrap">
                <table className="remdTimeTable">
                  <thead><tr><th>№</th><th>Медицинская организация</th><th>Время регистрации</th></tr></thead>
                  <tbody>{remdTimeRows.length ? remdTimeRows.map((row) => (
                    <tr key={row.rank}><td>{row.rank}</td><td>{row.name}{row.note && <small>Название в источнике обрезано</small>}</td><td>{displayRemdTime(row.hours, row.minutes)}</td></tr>
                  )) : <tr><td colSpan={3} className="remdTimeEmpty">По заданным условиям МО не найдены</td></tr>}</tbody>
                </table>
              </div>
            </section>
          )}

          {(tab === "errors" || (tab === "remdErrors" && remdView === "errors")) && (
            <>
              {tab === "errors" && <div className="pageHead errorHead">
                <div>
                  <p className="eyebrow">КОНТРОЛЬ МЕТОДИК И РАСЧЁТОВ</p>
                  <h1>Ошибки методик</h1>
                  <p>
                    Последняя проверка: {methodologyAudit.checkedAt} · {methodologyAudit.note}
                  </p>
                </div>
                <div className="errorBadge">
                  <strong>{calcErrors.length}</strong>
                  <span>рисков и ошибок</span>
                </div>
              </div>}
              {tab === "remdErrors" && <>
              <div className="pageHead errorHead">
                <div>
                  <p className="eyebrow">КОНТРОЛЬ ФЕДЕРАЛЬНОЙ РЕГИСТРАЦИИ</p>
                  <h1>Ошибки РЭМД</h1>
                  <p>
                    Отказы регистрации СЭМД в разрезе категорий и медицинских
                    организаций
                  </p>
                </div>
                <div className="errorBadge">
                  <strong>{format(selectedErrorData.total, 0)}</strong>
                  <span>отказов регистрации</span>
                </div>
              </div>
              <div className="errorViewTabs" role="tablist" aria-label="Период ошибок РЭМД">
                <button type="button" role="tab"
                  aria-selected={errorPeriod === "cumulative"}
                  className={errorPeriod === "cumulative" ? "active" : ""}
                  onClick={() => changeErrorPeriod("cumulative")}>
                  Накопительно с начала года
                </button>
                <button type="button" role="tab"
                  aria-selected={errorPeriod === "weekly"}
                  className={errorPeriod === "weekly" ? "active" : ""}
                  onClick={() => changeErrorPeriod("weekly")}>
                  Оперативно за неделю
                </button>
              </div>
              <p className="dataWarning">
                {errorPeriod === "cumulative"
                  ? `Накопительный срез: ${selectedErrorData.period}. Дата окончания — по последней доступной годовой выгрузке. Недельные отчёты к ней не прибавляются.`
                  : `Оперативный срез за неделю: ${selectedErrorData.period}.`}
              </p>
              <div className="registrationErrors">
                <div className="registrationHead">
                  <div>
                    <p className="eyebrow">ОТКАЗЫ ФЕДЕРАЛЬНОЙ РЕГИСТРАЦИИ</p>
                    <h2>Категории ошибок регистрации СЭМД</h2>
                    <p>
                      {selectedErrorData.period} · всего{" "}
                      {format(selectedErrorData.total, 0)} ошибок
                    </p>
                  </div>
                  <span>{selectedErrorData.items.length} категории</span>
                </div>

                <div className="errorViewTabs" role="tablist" aria-label="Разрез ошибок регистрации">
                  <button
                    type="button"
                    className={errorView === "categories" ? "active" : ""}
                    onClick={() => setErrorView("categories")}
                  >
                    По категориям
                  </button>
                  <button
                    type="button"
                    className={errorView === "organizations" ? "active" : ""}
                    onClick={() => setErrorView("organizations")}
                  >
                    По медицинским организациям
                  </button>
                </div>

                {errorBreakdown ? (
                  <div className="errorMoSummary">
                    <div>
                      <span>Отнесено к медицинским организациям</span>
                      <strong>{format(errorBreakdown.attributedErrors, 0)}</strong>
                    </div>
                    <div>
                      <span>Медицинская организация не определена</span>
                      <strong>{format(errorBreakdown.unassignedErrors, 0)}</strong>
                    </div>
                    <div>
                      <span>Полнота привязки</span>
                      <strong>{format(errorBreakdown.coveragePercent, 2)}%</strong>
                    </div>
                    <div>
                      <span>Медицинских организаций в источнике</span>
                      <strong>{format(errorBreakdown.organizationCount, 0)}</strong>
                    </div>
                  </div>
                ) : (
                  <p className="errorMoUnavailable">
                    <b>Разрез по медицинским организациям ещё не заполнен для текущего среза.</b>{" "}
                    Текущая агрегация по категориям сохранена без изменений. После повторной
                    обработки исходного файла «Отказы по регистрации ЭМД в РЭМД» здесь
                    автоматически появятся медицинские организации, структура их ошибок и контроль полноты привязки.
                  </p>
                )}

                {errorView === "categories" ? (
                  <>
                    <div className="errorListLegend">
                      <span>Категория</span>
                      <span>Количество</span>
                      <span>Структура</span>
                    </div>
                    <div className="errorCategoryList">
                      {selectedErrorData.items.map((e, idx) => (
                        <button
                          type="button"
                          className={selectedErrorCategory === e.name ? "selected" : ""}
                          key={e.name}
                          aria-controls="remd-error-guide"
                          aria-pressed={selectedErrorCategory === e.name}
                          onClick={() => showErrorGuide(e.name)}
                        >
                          <b>{idx + 1}</b>
                          <p>{e.name}</p>
                          <strong>{format(e.count, 0)}</strong>
                          <span title="Удельный вес категории в общем массиве ошибок, не показатель качества МО">
                            {format((e.count / selectedErrorData.total) * 100, 2)}%
                          </span>
                          <i
                            style={{
                              width: `${(e.count / selectedErrorData.items[0].count) * 100}%`,
                            }}
                          />
                        </button>
                      ))}
                    </div>

                    {selectedErrorCategory && errorBreakdown && (
                      <div className="errorDrilldown">
                        <div className="errorDrilldownHead">
                          <div>
                            <p className="eyebrow">ВЫБРАННАЯ КАТЕГОРИЯ</p>
                            <h3>{selectedErrorCategory}</h3>
                          </div>
                          <span>{selectedCategoryOrganizations.length} медицинских организаций</span>
                        </div>
                        <p className="errorDrilldownHint">
                          Медицинские организации, сформировавшие эту ошибку. Показано
                          абсолютное количество ошибок, без оценки качества медицинской организации.
                        </p>
                        <div className="errorMoRows compact">
                          {selectedCategoryOrganizations.map((item) => (
                            <button
                              type="button"
                              key={item.key}
                              onClick={() => {
                                setSelectedErrorOrganization(item.key);
                                setErrorView("organizations");
                              }}
                            >
                              <div>
                                <strong>{item.name}</strong>
                                {item.oid && <small>OID {item.oid}</small>}
                              </div>
                              <b>{format(item.count, 0)}</b>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : errorBreakdown ? (
                  <div className="errorMoWorkspace">
                    <div className="errorMoDirectory">
                      <div className="errorMoSearch">
                        <input
                          value={errorOrganizationQuery}
                          onChange={(event) => setErrorOrganizationQuery(event.target.value)}
                          placeholder="Поиск медицинской организации или OID"
                          aria-label="Поиск медицинской организации"
                        />
                        <span>{filteredErrorOrganizations.length} медицинских организаций</span>
                      </div>
                      <div className="errorMoRows">
                        {filteredErrorOrganizations.map((item) => (
                          <button
                            type="button"
                            key={item.key}
                            className={selectedErrorOrganization === item.key ? "selected" : ""}
                            onClick={() => setSelectedErrorOrganization(item.key)}
                          >
                            <div>
                              <strong>{item.name}</strong>
                              {item.oid && <small>OID {item.oid}</small>}
                              <p>
                                {item.topCategories.length
                                  ? item.topCategories
                                      .map(
                                        (category) =>
                                          `${category.name} — ${format(category.count, 0)}`,
                                      )
                                      .join(" · ")
                                  : "Категории не определены"}
                              </p>
                            </div>
                            <b>{format(item.count, 0)}</b>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="errorMoDetail">
                      {activeErrorOrganization ? (
                        <>
                          <div className="errorDrilldownHead">
                            <div>
                              <p className="eyebrow">СТРУКТУРА ОШИБОК МЕДИЦИНСКОЙ ОРГАНИЗАЦИИ</p>
                              <h3>{activeErrorOrganization.name}</h3>
                              {activeErrorOrganization.oid && (
                                <small>OID {activeErrorOrganization.oid}</small>
                              )}
                            </div>
                            <span>{format(activeErrorOrganization.count, 0)} ошибок</span>
                          </div>
                          <p className="errorDrilldownHint">
                            Это структура абсолютного количества ошибок данной медицинской организации. Она не
                            является «долей ошибок» или рейтингом качества: знаменатель всех
                            обработанных запросов по медицинской организации отсутствует.
                          </p>
                          <div className="errorMoCategories">
                            {activeErrorOrganization.categories.map((category, idx) => (
                              <div key={category.name}>
                                <b>{idx + 1}</b>
                                <p><button type="button" className="errorGuideLink" aria-controls="remd-error-guide" onClick={() => showErrorGuide(category.name)}>{category.name}</button></p>
                                <strong>{format(category.count, 0)}</strong>
                                <span>
                                  {format(
                                    (category.count / activeErrorOrganization.count) * 100,
                                    2,
                                  )}%
                                </span>
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="errorMoEmpty">
                          <strong>Выберите медицинскую организацию</strong>
                          <p>Справа появится полная структура её ошибок регистрации СЭМД.</p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="errorMoEmpty standalone">
                    <strong>Разрез по медицинским организациям не заполнен для текущего среза</strong>
                    <p>
                      Нужна повторная обработка исходной выгрузки. Категории и общий итог
                      текущего дашборда при этом не изменяются.
                    </p>
                  </div>
                )}

                <p className="dataWarning">
                  <b>Важно:</b> процент рядом с категорией показывает только её удельный вес
                  в массиве отказов. Это не федеральная «доля ошибок» и не рейтинг качества
                  медицинской организации. Федеральная доля не пересчитывается: в текущей
                  выгрузке отсутствует знаменатель всех обработанных запросов.
                </p>
              </div>
              <section className="errorGuide" id="remd-error-guide" aria-labelledby="remd-error-guide-title">
                <p className="eyebrow">ПОМОЩЬ ПО ОШИБКАМ</p>
                <h2 id="remd-error-guide-title">Что означает ошибка и как её устранить</h2>
                <label htmlFor="remd-error-guide-select">Выберите категорию ошибки</label>
                <select id="remd-error-guide-select" value={selectedErrorCategory ?? ""}
                  onChange={(event) => setSelectedErrorCategory(event.target.value || null)}>
                  <option value="">Выберите ошибку из списка</option>
                  {selectedErrorData.items.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
                </select>
                {selectedErrorCategory ? (
                  <div className="errorGuideBody" aria-live="polite">
                    <h3>{selectedErrorCategory}</h3>
                    {activeErrorGuide ? <>
                      <p className="errorGuideCode">Код: {activeErrorGuide.code}</p>
                      <p><b>Описание. </b>{activeErrorGuide.description}</p>
                      {activeErrorGuide.needsDetails && <p className="dataWarning">Для уточнения причины нужен полный ответ сервиса: код, поле и отклонённое значение. Одна категория может объединять разные ситуации.</p>}
                      <h4>Что проверить и сделать</h4>
                      <ol>{activeErrorGuide.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                      <div className="errorGuideMeta">
                        <p><b>К кому обратиться</b><span>{activeErrorGuide.owner}</span></p>
                        <p><b>Повторная отправка</b><span>{activeErrorGuide.retry}</span></p>
                      </div>
                    </> : <>
                      <p>Для новой категории инструкция пока не сопоставлена.</p>
                      <p>Получите полный ответ сервиса, идентификатор документа и время запроса; передайте их администратору МИС для диагностики. Повторная отправка зависит от причины и текущего статуса регистрации.</p>
                    </>}
                  </div>
                ) : <p>Нажмите категорию в общем списке, в детализации МО или выберите её здесь.</p>}
                <p className="errorGuideSource"><a href={errorGuidanceRaw.sourceUrl} target="_blank" rel="noopener noreferrer">Справочник РТ МИС: ошибки РЭМД и способы устранения</a> · проверено {errorGuidanceRaw.checkedAt}</p>
                <small>{errorGuidanceRaw.note} Ответственные указаны как рекомендуемый маршрут обращения.</small>
              </section>
              </>}
              {tab === "errors" && <>
              <div className="errorSummary">
                <div>
                  <strong>
                    {calcErrors.filter((e) => e.severity === "critical").length}
                  </strong>
                  <span>критические</span>
                </div>
                <div>
                  <strong>
                    {calcErrors.filter((e) => e.severity === "high").length}
                  </strong>
                  <span>высокий риск</span>
                </div>
                <div>
                  <strong>
                    {calcErrors.filter((e) => e.severity === "medium").length}
                  </strong>
                  <span>методические</span>
                </div>
                <div>
                  <strong>
                    {calcErrors.filter((e) => e.status === "Исправлена").length}
                  </strong>
                  <span>исправлены</span>
                </div>
              </div>
              <div className="errorList">
                {calcErrors.map((e, idx) => (
                  <article key={e.issue}>
                    <div className={`sev ${e.severity}`}>
                      <span>{String(idx + 1).padStart(2, "0")}</span>
                      <b>
                        {e.severity === "critical"
                          ? "Критично"
                          : e.severity === "high"
                            ? "Высокий риск"
                            : "Методика"}
                      </b>
                    </div>
                    <div className="errorBody">
                      <small>{e.source}</small>
                      <span
                        className={`auditStatus ${e.status?.startsWith("Исправлена") ? "fixed" : "pending"}`}
                      >
                        {e.status ?? "Требует уточнения"}
                      </span>
                      <h3>{e.issue}</h3>
                      <p>
                        <b>Влияние:</b> {e.impact}
                      </p>
                      <p className="fix">
                        <b>Как исправляем:</b> {e.fix}
                      </p>
                      {"temporary" in e && e.temporary && (
                        <p>
                          <b>Временное правило:</b> {e.temporary}
                        </p>
                      )}
                      {"needed" in e && e.needed && (
                        <p>
                          <b>Что требуется:</b> {e.needed}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              <details className="methodologyHistory">
                <summary>Архив ранее выявленных замечаний — {historicalCalcErrors.length}</summary>
                <p>Исторические наблюдения с исходными датами и значениями. Для замечаний, не вошедших в актуальную проверку, устранение не подтверждено.</p>
                {historicalCalcErrors.map((item) => (
                  <article key={item.source + item.issue}>
                    <small>{item.source}</small>
                    <h3>{item.issue}</h3>
                    <p>{item.impact}</p>
                    <p>{item.fix}</p>
                  </article>
                ))}
              </details>
              </>}
            </>
          )}

          {tab === "methods" && (
            <>
              <div className="pageHead methodsHead">
                <div>
                  <p className="eyebrow">ЕДИНЫЙ СПРАВОЧНИК</p>
                  <h1>Методика расчёта показателей</h1>
                  <p>
                    Формулы федеральных показателей приведены по методическим
                    рекомендациям от 21.12.2026; региональные абсолютные
                    показатели отмечены отдельно.
                  </p>
                </div>
                <div className="methodBadge">
                  <strong>{methodologies.length}</strong>
                  <span>методик</span>
                </div>
              </div>
              <div className="methodsToolbar">
                <input
                  value={methodQuery}
                  onChange={(e) => setMethodQuery(e.target.value)}
                  placeholder="Найти показатель или источник"
                />
                <span>
                  Показано:{" "}
                  {
                    methodologies.filter((m) =>
                      (m.name + " " + m.source)
                        .toLowerCase()
                        .includes(methodQuery.toLowerCase()),
                    ).length
                  }
                </span>
              </div>
              <div className="methodsGrid">
                {methodologies
                  .filter((m) =>
                    (m.name + " " + m.source)
                      .toLowerCase()
                      .includes(methodQuery.toLowerCase()),
                  )
                  .map((m, index) => (
                    <details className="methodCard" key={m.id} open>
                      <summary>
                        <span>
                          <b>{String(index + 1).padStart(2, "0")}</b>
                          <strong>{m.name}</strong>
                        </span>
                        <i>⌄</i>
                      </summary>
                      <div className="methodBody">
                        <div className="methodFormula">
                          <small>Формула</small>
                          <strong>{m.formula}</strong>
                        </div>
                        <div className="methodParts">
                          <article>
                            <small>Числитель / учитываемое значение</small>
                            <p>{m.numerator}</p>
                          </article>
                          <article>
                            <small>Знаменатель</small>
                            <p>{m.denominator}</p>
                          </article>
                          <article>
                            <small>Источник</small>
                            <p>{m.source}</p>
                          </article>
                          <article>
                            <small>Периодичность расчёта</small>
                            <p>{m.cadence}</p>
                          </article>
                        </div>
                        {m.note && (
                          <p className="methodNote">
                            <b>Важные условия:</b> {m.note}
                          </p>
                        )}
                        {m.legal && (
                          <p className="methodNote">
                            <b>Нормативное основание:</b> {m.legal}
                          </p>
                        )}
                        {vitacoreInstructions[m.id] && (
                          <div className="vitacoreGuide">
                            <div className="vitacoreGuideHead">
                              <b>Как сформировать СЭМД в МИС Витакор</b>
                              <span>практический маршрут для медицинской организации</span>
                            </div>
                            <div className="methodParts">
                              <article><small>Исходная учетная форма</small><p>{vitacoreInstructions[m.id].form}</p></article>
                              <article><small>Где находится</small><p>{vitacoreInstructions[m.id].path}</p></article>
                              <article><small>Действие врача</small><p>{vitacoreInstructions[m.id].action}</p></article>
                              <article><small>Результат и контроль</small><p>{vitacoreInstructions[m.id].result} {vitacoreInstructions[m.id].control}</p></article>
                            </div>
                            {vitacoreInstructions[m.id].source && (
                              <a href={vitacoreInstructions[m.id].source} target="_blank" rel="noreferrer">Открыть инструкцию Витакора ↗</a>
                            )}
                          </div>
                        )}
                      </div>
                    </details>
                  ))}
              </div>
              <p className="prototypeNote">
                Если состав плановых медицинских организаций или подразделений
                изменился в ФРМО, числитель и знаменатель должны пересчитываться
                на одну и ту же дату. Недельные, месячные и накопительные
                значения не смешиваются.
              </p>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

function PreventiveAuditTable({
  title,
  rows,
}: {
  title: string;
  rows: PreventiveAuditRow[];
}) {
  return (
    <details className="methodCard preventiveAudit" open>
      <summary>
        <span>
          <b>{rows.length}</b>
          <strong>{title}</strong>
        </span>
        <i>⌄</i>
      </summary>
      <div className="tableWrap">
        <table className="matrix">
          <thead>
            <tr>
              <th>Медицинская организация</th>
              <th>СЭМД 228</th>
              <th>Случаи ФОМС</th>
              <th>Доля только по 228</th>
              <th>Статус оценки</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.oid}-${row.name}`}>
                <td>
                  <strong>{displayMoName(row.name, row.oid)}</strong>
                </td>
                <td>
                  <b>
                    {row.semd228 === null
                      ? "Нет данных"
                      : format(row.semd228, 0)}
                  </b>
                </td>
                <td>
                  <b>
                    {row.foms === null ? "Нет данных" : format(row.foms, 0)}
                  </b>
                </td>
                <td>
                  <b>
                    {row.oldShare === null
                      ? "—"
                      : `${format(row.oldShare, 2)}%`}
                  </b>
                </td>
                <td>
                  <span className="statusChip na">Ожидается СЭМД 122</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

const tvspLabels: Record<string, string> = {
  tvspStationary: "Выписные эпикризы",
  tvspAmbulatory: "Амбулаторные эпикризы, талоны и консультации",
  tvspLaboratory: "КДЛ",
  tvspDiagnostic: "Диагностические исследования",
  smpFederal: "Карты вызова СМП",
};

function TvspObjectList({ rows }: { rows: UnitRow[] }) {
  return (
    <ul className="tvspObjectList">
      {rows.map((row) => {
        const missing = row.missingUnitOids ?? [];
        const allOids = row.unitOid === row.buildingIds ? [] : (row.unitOid ?? "").split(/[,;\s]+/).filter(Boolean);
        const otherOids = allOids.filter((oid) => !missing.includes(oid));
        return (
          <li key={JSON.stringify([row.moOid, row.buildingIds, row.unitOid, row.unit])}>
            <div className="tvspObjectHead">
              <strong>{row.unit}</strong>
              <span className={`statusChip ${!row.registered ? "bad" : row.partial ? "warn" : "good"}`}>
                {!row.registered ? "Не передаёт" : row.partial ? "Частичная передача" : "Передаёт"}
              </span>
            </div>
            <div className="tvspObjectMeta">
              {row.buildingIds && row.unit !== `Здание ${row.buildingIds}` && <span>ID здания {row.buildingIds}</span>}
              {row.plannedSubunits !== undefined && row.registeredSubunits !== undefined && (
                <span>Передают СП {row.registeredSubunits} из {row.plannedSubunits}</span>
              )}
            </div>
            {(missing.length > 0 || otherOids.length > 0) && (
              <details className="tvspOids">
                <summary>{missing.length ? `Недостающие OID · ${missing.length}` : `OID подразделений · ${otherOids.length}`}</summary>
                {missing.length > 0 && <ul aria-label="Недостающие OID">{missing.map((oid) => <li key={oid}>{oid}</li>)}</ul>}
                {missing.length > 0 && otherOids.length > 0 ? (
                  <details>
                    <summary>Остальные OID · {otherOids.length}</summary>
                    <ul>{otherOids.map((oid) => <li key={oid}>{oid}</li>)}</ul>
                  </details>
                ) : otherOids.length > 0 && <ul>{otherOids.map((oid) => <li key={oid}>{oid}</li>)}</ul>}
              </details>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function TvspOverview() {
  const datasets = Object.entries(unitData);
  const [scope, setScope] = useState("public");
  const [query, setQuery] = useState("");
  const [direction, setDirection] = useState("");
  const [allObjectsOpen, setAllObjectsOpen] = useState(false);
  const organizations = new Map<string, { name: string; problems: Map<string, UnitRow[]>; total: number }>();
  const fullDetails = new Map<string, Map<string, { name: string; rows: UnitRow[] }>>();
  const normalizedQuery = query.trim().toLocaleLowerCase("ru");

  for (const [id, dataset] of datasets) {
    if (direction && direction !== id) continue;
    const fullGroups = new Map<string, { name: string; rows: UnitRow[] }>();
    fullDetails.set(id, fullGroups);
    for (const row of dataset.rows) {
      if (isTechnicalRow(row.mo)) continue;
      if (scope === "public" && (isPrivateOrganization(row.mo) || excludedFromAttention(row.mo))) continue;
      const name = displayMoName(row.mo, row.moOid);
      if (normalizedQuery && ![name, row.mo, row.moOid].some(
        (value) => value?.toLocaleLowerCase("ru").includes(normalizedQuery),
      )) continue;
      const key = row.moOid || row.mo;
      if (allObjectsOpen) {
        const group = fullGroups.get(key) ?? { name, rows: [] };
        group.rows.push(row);
        fullGroups.set(key, group);
      }
      if (row.registered && !row.partial) continue;
      const organization = organizations.get(key) ?? { name, problems: new Map<string, UnitRow[]>(), total: 0 };
      const problems = organization.problems.get(id) ?? [];
      problems.push(row);
      organization.problems.set(id, problems);
      organization.total += 1;
      organizations.set(key, organization);
    }
  }

  const ranked = [...organizations].sort(([, a], [, b]) =>
    b.total - a.total || a.name.localeCompare(b.name, "ru"));
  const label = (id: string) => tvspLabels[id] ?? unitData[id].name;

  return (
    <div className="tvspOverview">
      <div className="pageHead"><div><h1>Передача сведений ТВСП</h1></div></div>
      <section aria-label="Региональные итоги">
        <div className="unitStats tvspCards">
          {datasets.map(([id, dataset]) => (
            <article key={id} title={dataset.name}>
              <small>{label(id)}</small>
              <strong>{format(dataset.fact, 0)} / {format(dataset.plan, 0)}</strong>
              <small>{dataset.date} · факт / план</small>
            </article>
          ))}
        </div>
      </section>
      <section className="unitDetail">
        <h2>Медицинские организации с проблемами</h2>
        <p className="unitMoMethodNote">В сводке учтены объекты без передачи или с частичной передачей по каждому направлению.</p>
        <div className="toolbar unitToolbar">
          <input aria-label="Поиск МО" placeholder="Название или OID МО" value={query} onChange={(event) => setQuery(event.target.value)} />
          <select aria-label="Направление" value={direction} onChange={(event) => setDirection(event.target.value)}>
            <option value="">Все направления</option>
            {datasets.map(([id]) => <option key={id} value={id}>{label(id)}</option>)}
          </select>
          <select aria-label="Тип МО" value={scope} onChange={(event) => setScope(event.target.value)}>
            <option value="public">Государственные МО</option>
            <option value="all">Все МО, включая частные</option>
          </select>
        </div>
        {ranked.length ? (
          <div className="tvspRanked">
            {ranked.map(([key, organization]) => (
              <details key={key}>
                <summary>
                  <span className="tvspMoHead">
                    <strong>{organization.name}</strong>
                    <span className="statusChip bad">{organization.total} <span>проблемных</span></span>
                  </span>
                  <span className="tvspBreakdown" aria-label="Проблемные объекты по направлениям">
                    {[...organization.problems].map(([id, rows]) => (
                      <small key={id} title={label(id)}>
                        {id === "tvspAmbulatory" ? "Амбулаторные" : id === "tvspStationary" ? "Выписные" : id === "tvspDiagnostic" ? "Диагностика" : label(id)}
                        <b>{rows.length}</b>
                      </small>
                    ))}
                  </span>
                </summary>
                {[...organization.problems].map(([id, rows]) => (
                  <section key={id}>
                    <h3>{label(id)} · {rows.length}</h3>
                    <TvspObjectList rows={rows} />
                  </section>
                ))}
              </details>
            ))}
          </div>
        ) : <p>По выбранным условиям проблемные объекты не найдены.</p>}
      </section>
      <details className="unitDetail" onToggle={(event) => setAllObjectsOpen(event.currentTarget.open)}>
        <summary>Все объекты ТВСП по направлениям</summary>
        {allObjectsOpen && [...fullDetails].map(([id, groups]) => (
          <details className="tvspFullDirection" key={id}>
            <summary>{label(id)} · {unitData[id].date}</summary>
            {groups.size ? [...groups].sort(([, a], [, b]) => a.name.localeCompare(b.name, "ru")).map(([key, group]) => (
              <details key={key}>
                <summary>{group.name} · {group.rows.length}</summary>
                <TvspObjectList rows={group.rows} />
              </details>
            )) : <p>По выбранным условиям объектов нет.</p>}
          </details>
        ))}
      </details>
    </div>
  );
}

function UnitMoOverview({ dataset, previous }: { dataset: UnitDataset; previous?: UnitMoSummary }) {
  const [moExpansion, setMoExpansion] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<
    "mo" | "fact" | "share" | "problems" | "status"
  >("share");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const groups = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        mo: string;
        oid: string;
        plan: number;
        fact: number;
        rows: UnitRow[];
      }
    >();
    dataset.rows.forEach((row) => {
      const key = row.moOid || row.mo;
      const item = map.get(key) ?? {
        key,
        mo: row.mo,
        oid: row.moOid,
        plan: 0,
        fact: 0,
        rows: [],
      };
      const planned = row.plannedSubunits ?? 1;
      const registered =
        row.registeredSubunits ??
        (row.registered && !row.partial
          ? planned
          : row.registered
            ? Math.max(1, planned - 1)
            : 0);
      item.plan += planned;
      item.fact += Math.min(registered, planned);
      item.rows.push(row);
      map.set(key, item);
    });
    return [...map.values()].map((item) => ({
      ...item,
      share: item.plan ? (item.fact / item.plan) * 100 : 0,
      problems: item.plan - item.fact,
      status: (item.fact === item.plan
        ? "good"
        : item.fact === 0
          ? "bad"
          : "warn") as Status,
    }));
  }, [dataset]);
  const setSort = (key: typeof sortKey) => {
    if (sortKey === key)
      setSortDirection((value) => (value === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDirection(key === "mo" ? "asc" : "desc");
    }
  };
  const mark = (key: typeof sortKey) =>
    sortKey === key ? (sortDirection === "asc" ? "↑" : "↓") : "↕";
  const visible = groups
    .filter((g) =>
      cleanMoName(g.mo).toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) => {
      const values = {
        mo: [cleanMoName(a.mo), cleanMoName(b.mo)],
        fact: [a.fact, b.fact],
        share: [a.share, b.share],
        problems: [a.problems, b.problems],
        status: [a.status, b.status],
      }[sortKey];
      const comparison =
        typeof values[0] === "string"
          ? String(values[0]).localeCompare(String(values[1]), "ru")
          : Number(values[0]) - Number(values[1]);
      return (
        (sortDirection === "asc" ? comparison : -comparison) ||
        cleanMoName(a.mo).localeCompare(cleanMoName(b.mo), "ru")
      );
    });
  const good = groups.filter((g) => g.status === "good").length,
    partial = groups.filter((g) => g.status === "warn").length,
    none = groups.filter((g) => g.status === "bad").length;
  const renderMoCount = (value: number, oldValue?: number) => (
    <>
      {value}
      {oldValue !== undefined && (
        <span className="unitMoChange">
          {value - oldValue > 0 ? "+" : ""}{value - oldValue}
        </span>
      )}
      {oldValue !== undefined && <em className="unitMoPrevious">было {oldValue}</em>}
    </>
  );
  const leaders = [...groups]
    .sort((a, b) => b.share - a.share || b.plan - a.plan)
    .slice(0, 10);
  const attention = [...groups]
    .filter((g) => g.problems > 0)
    .sort((a, b) => b.problems - a.problems || a.share - b.share)
    .slice(0, 10);
  const entity =
    dataset.entity.includes("КДЛ") ||
    dataset.entity.toLowerCase().includes("лаборатор")
      ? "КДЛ"
      : dataset.entity.includes("СМП")
        ? "станции/подстанции СМП"
        : "ТВСП";
  return (
    <section className="unitMoOverview">
      <div className="allMosHead">
        <div>
          <p className="eyebrow">ПЕРВЫЙ УРОВЕНЬ · УПРАВЛЕНЧЕСКИЙ</p>
          <h2>Сводно по медицинским организациям</h2>
          <p>
            Статус МО определяется по всем обязательным {entity}: один
            проблемный объект переводит МО в статус «Частично»
          </p>
        </div>
        <span>{groups.length} МО</span>
      </div>
      <p className="unitMoMethodNote">
        Региональная доля выше рассчитана по федеральной методике на уровне
        объектов. Управленческий статус ниже — по всем обязательным
        подразделениям, поэтому суммы двух уровней могут различаться.
      </p>
      {previous && (
        <p className="unitMoComparison">
          МО: было на {previous.date} → стало на {dataset.date}. Изменение показано рядом с текущим числом.
        </p>
      )}
      <div className="unitMoStats">
        <article>
          <small>МО участвуют</small>
          <strong>{renderMoCount(groups.length, previous?.total)}</strong>
        </article>
        <article>
          <small>Все объекты передают</small>
          <strong className="green">{renderMoCount(good, previous?.good)}</strong>
        </article>
        <article>
          <small>Передают частично</small>
          <strong className="amber">{renderMoCount(partial, previous?.partial)}</strong>
        </article>
        <article>
          <small>Не передаёт ни один</small>
          <strong className="red">{renderMoCount(none, previous?.none)}</strong>
        </article>
        <article>
          <small>МО с проблемами</small>
          <strong className="red">{renderMoCount(partial + none, previous ? previous.partial + previous.none : undefined)}</strong>
        </article>
      </div>
      <div className="unitMoPanels">
        <article className="unitMoPanel good">
          <header>
            <div>
              <h3>Лидеры</h3>
              <span>сначала 100%, затем больший плановый объём</span>
            </div>
            <b>{leaders.length}</b>
          </header>
          {leaders.map((g, i) => (
            <div className="unitMoRank" key={g.key}>
              <i>{i + 1}</i>
              <span>
                {displayMoName(g.mo, g.oid)}
                <small>
                  {format(g.fact, 0)} из {format(g.plan, 0)} {entity}
                </small>
              </span>
              <strong>{format(g.share, 2)}%</strong>
            </div>
          ))}
        </article>
        <article className="unitMoPanel bad">
          <header>
            <div>
              <h3>Требуют внимания</h3>
              <span>по количеству непередающих объектов</span>
            </div>
            <b>{attention.length}</b>
          </header>
          {attention.length ? (
            attention.map((g, i) => (
              <div className="unitMoRank" key={g.key}>
                <i>{i + 1}</i>
                <span>
                {displayMoName(g.mo, g.oid)}
                  <small>
                    {format(g.fact, 0)} из {format(g.plan, 0)} {entity}
                  </small>
                </span>
                <strong>{g.problems} не перед.</strong>
              </div>
            ))
          ) : (
            <p className="emptyRanking">Проблемных МО нет</p>
          )}
        </article>
      </div>
      <div className="allMosHead unitMoTableHead">
        <div>
          <p className="eyebrow">ВСЕ МЕДИЦИНСКИЕ ОРГАНИЗАЦИИ</p>
          <h2>Контроль полноты передачи</h2>
          <p>Проблемные подразделения раскрыты по умолчанию. Нажмите на МО, чтобы свернуть или раскрыть детализацию.</p>
        </div>
        <span>{visible.length} МО</span>
      </div>
      <div className="toolbar unitMoToolbar">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск медицинской организации"
        />
        <span className="sortHint">
          Нажмите заголовок столбца для сортировки
        </span>
      </div>
      <div className="tableWrap">
        <table className="matrix unitMoTable">
          <thead>
            <tr>
              <th>№</th>
              <th>
                <button
                  className={sortKey === "mo" ? "sorted" : ""}
                  onClick={() => setSort("mo")}
                >
                  Медицинская организация <i>{mark("mo")}</i>
                </button>
              </th>
              <th>
                <button
                  className={sortKey === "fact" ? "sorted" : ""}
                  onClick={() => setSort("fact")}
                >
                  Передают / план <i>{mark("fact")}</i>
                </button>
              </th>
              <th>
                <button
                  className={sortKey === "share" ? "sorted" : ""}
                  onClick={() => setSort("share")}
                >
                  Доля <i>{mark("share")}</i>
                </button>
              </th>
              <th>
                <button
                  className={sortKey === "problems" ? "sorted" : ""}
                  onClick={() => setSort("problems")}
                >
                  Не передают <i>{mark("problems")}</i>
                </button>
              </th>
              <th>
                <button
                  className={sortKey === "status" ? "sorted" : ""}
                  onClick={() => setSort("status")}
                >
                  Статус <i>{mark("status")}</i>
                </button>
              </th>
            </tr>
          </thead>
          {visible.map((g, index) => {
            const problemRows = g.rows.filter(
              (r) =>
                !r.registered ||
                r.partial ||
                (r.registeredSubunits ?? r.plannedSubunits) !==
                  r.plannedSubunits,
            );
            const opened = moExpansion[g.key] ?? (problemRows.length > 0);
            return (
              <tbody key={g.key} className="unitMoGroup">
                <tr className="unitMoMainRow">
                  <td>
                    <b className="rank">{index + 1}</b>
                  </td>
                  <td>
                    <button
                      className="unitMoOpen"
                      aria-expanded={opened}
                      onClick={() => setMoExpansion((prev) => ({ ...prev, [g.key]: !opened }))}
                    >
                      <span>{opened ? "▾" : "▸"}</span>
                      <strong>{displayMoName(g.mo, g.oid)}</strong>
                      <small>{g.oid || "OID не указан"}</small>
                    </button>
                  </td>
                  <td>
                    <b>
                      {format(g.fact, 0)} / {format(g.plan, 0)}
                    </b>
                  </td>
                  <td>
                    <b>{format(g.share, 2)}%</b>
                  </td>
                  <td className={g.problems ? "badText" : "green"}>
                    <b>{g.problems}</b>
                  </td>
                  <td>
                    <span className={`statusChip ${g.status}`}>
                      {g.status === "good"
                        ? "Выполнено"
                        : g.status === "warn"
                          ? "Частично"
                          : "Не выполнено"}
                    </span>
                  </td>
                </tr>
                {opened && (
                  <tr className="unitMoIssues">
                    <td colSpan={6}>
                      {problemRows.length ? (
                        <div>
                          <b>Проблемные {entity}</b>
                          {problemRows.map((r, i) => (
                            <article key={`${r.buildingIds}-${r.unitOid}-${i}`}>
                              <span>{r.unit}</span>
                              <small>
                                {r.missingUnitOids?.length
                                  ? r.missingUnitOids.map(oid => <span className="missingUnitOid" key={oid}>{oid}</span>)
                                  : `OID непередающих СП в исходнике не указаны. ID здания: ${r.buildingIds || "не указан"}` }
                              </small>
                              <strong>
                                {r.plannedSubunits !== undefined && r.registeredSubunits !== undefined
                                  ? `Не передают: ${r.plannedSubunits - r.registeredSubunits}`
                                  : "Не передаёт объект"}
                              </strong>
                            </article>
                          ))}
                        </div>
                      ) : (
                        <p>Все обязательные объекты передают документ.</p>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            );
          })}
        </table>
      </div>
    </section>
  );
}

function UnitDetail({
  dataset,
  rows,
  query,
  setQuery,
  status,
  setStatus,
  sortKey,
  sortDirection,
  setSort,
}: {
  dataset: UnitDataset;
  rows: UnitRow[];
  query: string;
  setQuery: (v: string) => void;
  status: string;
  setStatus: (v: string) => void;
  sortKey: "mo" | "unit" | "count" | "status";
  sortDirection: SortDirection;
  setSort: (k: "mo" | "unit" | "count" | "status") => void;
}) {
  const mark = (key: typeof sortKey) =>
    sortKey === key ? (sortDirection === "asc" ? "↑" : "↓") : "↕";
  return (
    <section className="unitDetail">
      <div className="unitDetailHead">
        <div>
          <p className="eyebrow">ВТОРОЙ УРОВЕНЬ · ТЕХНИЧЕСКИЙ</p>
          <h2>Детализация по подразделениям и объектам</h2>
          <p>{dataset.name} · поиск по подразделению, объекту или OID</p>
        </div>
        <span>{dataset.entity}</span>
      </div>
      <div className="unitStats">
        <article>
          <small>В плановом перечне</small>
          <strong>{dataset.plan}</strong>
        </article>
        <article>
          <small>Обеспечили передачу</small>
          <strong className="green">{dataset.fact}</strong>
        </article>
        <article>
          <small>Не передают</small>
          <strong className="red">{dataset.plan - dataset.fact}</strong>
        </article>
        <article>
          <small>Доля</small>
          <strong>{format((dataset.fact / dataset.plan) * 100, 2)}%</strong>
        </article>
      </div>
      <div className="toolbar unitToolbar">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск МО, подразделения или OID"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Все объекты</option>
          <option value="yes">Передают</option>
          <option value="no">Не передают</option>
        </select>
        <span className="sortHint">Найдено: {rows.length}</span>
      </div>
      <div className="tableWrap">
        <table className="matrix unitTable">
          <thead>
            <tr>
              <th>№</th>
              <th>
                <button
                  className={sortKey === "mo" ? "sorted" : ""}
                  onClick={() => setSort("mo")}
                >
                  Медицинская организация <i>{mark("mo")}</i>
                </button>
              </th>
              <th>
                <button
                  className={sortKey === "unit" ? "sorted" : ""}
                  onClick={() => setSort("unit")}
                >
                  Подразделение / объект <i>{mark("unit")}</i>
                </button>
              </th>
              <th>Идентификаторы</th>
              <th>
                <button
                  className={sortKey === "count" ? "sorted" : ""}
                  onClick={() => setSort("count")}
                >
                  СЭМД <i>{mark("count")}</i>
                </button>
              </th>
              <th>
                <button
                  className={sortKey === "status" ? "sorted" : ""}
                  onClick={() => setSort("status")}
                >
                  Статус <i>{mark("status")}</i>
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${row.moOid}-${row.buildingIds}-${row.unitOid}`}>
                <td>
                  <b className="rank">{index + 1}</b>
                </td>
                <td>
                  <strong>{displayMoName(row.mo, row.oid)}</strong>
                  <small>{row.moOid}</small>
                </td>
                <td>
                  <strong>{row.unit}</strong>
                  {row.plannedSubunits !== undefined && (
                    <small>
                      передают СП: {row.registeredSubunits} из{" "}
                      {row.plannedSubunits}
                    </small>
                  )}
                </td>
                <td>
                  <span className="oidCell">
                    ID здания: {row.buildingIds || "—"}
                  </span>
                  <small className="oidList">
                    Все обязательные OID СП: {row.unitOid === row.buildingIds ? "не указаны в исходнике" : row.unitOid || "—"}
                  </small>
                </td>
                <td>
                  <b className="countValue">{format(row.count, 0)}</b>
                </td>
                <td>
                  <span
                    className={`statusChip ${!row.registered ? "bad" : row.partial ? "warn" : "good"}`}
                  >
                    {!row.registered
                      ? "Не передаёт"
                      : row.partial
                        ? "Частичная передача"
                        : "Передаёт"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="prototypeNote">
        <b>Важно:</b> федеральный свод считает строки объектов/зданий,
        содержащих плановые СП. OID подразделений раскрыты внутри строки;
        «частичная передача» означает, что не все плановые СП объекта передают
        документ.
      </p>
    </section>
  );
}

function MonthlyMoView({
  dataset,
  plan,
  lowerIsBetter,
  query,
  setQuery,
  sortKey,
  sortDirection,
  setSort,
  selectedGuidance,
  selectedMethodology,
  ownership,
  setOwnership,
}: {
  dataset: MonthlyMoDataset;
  plan: number | null;
  lowerIsBetter: boolean;
  query: string;
  setQuery: (v: string) => void;
  sortKey: MoSortKey;
  sortDirection: SortDirection;
  setSort: (k: MoSortKey) => void;
  selectedGuidance?: Guidance;
  selectedMethodology?: Methodology;
  ownership: "state" | "all";
  setOwnership: (v: "state" | "all") => void;
}) {
  const countMode = dataset.unit === "count";
  const previousMonth = dataset.previousLabel ?? "Июнь";
  const currentMonth = dataset.currentLabel ?? "Июль";
  const hasPrevious = dataset.rows.some((row) => row.june !== null);
  const eligibleRows = dataset.rows.filter(
    (r) => !isExcludedFromIndicators(r.name),
  );
  const available = eligibleRows.filter((r) => r.july !== null);
  const managementRows = available.filter(
    (r) => !isPrivateOrganization(r.name) && !isTechnicalRow(r.name),
  );
  const attentionBase = managementRows.filter(
    (r) => !excludedFromAttention(r.name),
  );
  const quantity = (n) =>
    Number(
      String(n ?? "")
        .split("/")[0]
        .replace(/\s/g, ""),
    ) || 0;
  const leaders = [...managementRows]
    .sort((a, b) => {
      const av = a.july ?? 0,
        bv = b.july ?? 0;
      const primary = lowerIsBetter ? av - bv : bv - av;
      return (
        primary ||
        quantity(b.julyQuantity) - quantity(a.julyQuantity) ||
        a.name.localeCompare(b.name, "ru")
      );
    })
    .slice(0, 10);
  const attention = countMode
    ? [...attentionBase]
        .sort((a, b) =>
          lowerIsBetter
            ? (b.july ?? 0) - (a.july ?? 0)
            : (a.july ?? 0) - (b.july ?? 0),
        )
        .slice(0, 10)
    : [...attentionBase]
        .filter((r) => (r.july ?? 0) < (plan ?? 0))
        .sort((a, b) => (a.july ?? 0) - (b.july ?? 0))
        .slice(0, 10);
  const deterioration = [...attentionBase]
    .filter(
      (r) =>
        r.change !== null &&
        (lowerIsBetter ? (r.change ?? 0) > 0 : (r.change ?? 0) < 0),
    )
    .sort((a, b) =>
      lowerIsBetter
        ? (b.change ?? 0) - (a.change ?? 0)
        : (a.change ?? 0) - (b.change ?? 0),
    )
    .slice(0, 10);
  const mapped = (rows: MonthlyMoRow[]): MoRow[] =>
    rows.map((r) => ({
      name: r.name,
      fact: r.july ?? 0,
      previous: r.june,
      trend: r.change,
    }));
  const achieved =
    plan === null
      ? 0
      : available.filter((r) =>
          lowerIsBetter
            ? (r.july ?? Infinity) <= plan
            : (r.july ?? -Infinity) >= plan,
        ).length;
  const improved = available.filter(
    (r) =>
      r.change !== null &&
      (lowerIsBetter ? (r.change ?? 0) < 0 : (r.change ?? 0) > 0),
  ).length;
  const worsened = available.filter(
    (r) =>
      r.change !== null &&
      (lowerIsBetter ? (r.change ?? 0) > 0 : (r.change ?? 0) < 0),
  ).length;
  const value = (r: MonthlyMoRow) => {
    if (sortKey === "name") return cleanMoName(r.name).toLocaleLowerCase("ru");
    if (sortKey === "previous") return r.june ?? -Infinity;
    if (sortKey === "trend") return r.change ?? -Infinity;
    if (sortKey === "quantity") return quantity(r.julyQuantity);
    if (sortKey === "deviation") return (r.july ?? 0) - (plan ?? 0);
    if (sortKey === "status")
      return plan === null
        ? 0
        : (
              lowerIsBetter
                ? (r.july ?? Infinity) <= plan
                : (r.july ?? -Infinity) >= plan
            )
          ? 1
          : 0;
    return r.july ?? -Infinity;
  };
  const visible = [...eligibleRows]
    .filter((r) => ownership === "all" || !isPrivateOrganization(r.name))
    .filter((r) => r.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => {
      const av = value(a),
        bv = value(b);
      const c =
        typeof av === "string" && typeof bv === "string"
          ? av.localeCompare(bv, "ru")
          : Number(av) - Number(bv);
      return (
        (sortDirection === "asc" ? c : -c) || a.name.localeCompare(b.name, "ru")
      );
    });
  return (
    <>
      <div className="moStats five monthlyStats">
        <article>
          <small>МО в исходнике за {currentMonth.toLowerCase()}</small>
          <strong>{available.length}</strong>
        </article>
        <article>
          <small>
            {countMode ? "С ненулевым результатом" : "Выполнили план"}
          </small>
          <strong className="green">
            {countMode
              ? available.filter((r) => (r.july ?? 0) > 0).length
              : achieved}
          </strong>
        </article>
        <article>
          <small>{countMode ? "Нулевой результат" : "Не выполнили план"}</small>
          <strong className="red">
            {countMode
              ? available.filter((r) => (r.july ?? 0) === 0).length
              : available.length - achieved}
          </strong>
        </article>
        <article>
          <small>Улучшили к {previousMonth.toLowerCase()}</small>
          <strong className="green">{hasPrevious ? improved : "—"}</strong>
        </article>
        <article>
          <small>Ухудшили к {previousMonth.toLowerCase()}</small>
          <strong className="red">{hasPrevious ? worsened : "—"}</strong>
        </article>
      </div>
      <div className="meetingBlocks monthlyRankings">
        <RankingBlock
          title={countMode ? `Наибольший объём: ${currentMonth}` : `Лидеры: ${currentMonth}`}
          subtitle="по результату за полный месяц"
          rows={mapped(leaders)}
          plan={plan ?? 0}
          tone="good"
          countMode={countMode}
          lowerIsBetter={lowerIsBetter}
        />
        <RankingBlock
          title={`Требуют внимания: ${currentMonth}`}
          subtitle="по результату за полный месяц"
          rows={mapped(attention)}
          plan={plan ?? 0}
          tone="bad"
          countMode={countMode}
          lowerIsBetter={lowerIsBetter}
        />
        <RankingBlock
          title="Наибольшее ухудшение"
          subtitle={`${currentMonth.toLowerCase()} по сравнению с ${previousMonth.toLowerCase()}`}
          rows={mapped(deterioration)}
          plan={plan ?? 0}
          tone="warn"
          showTrend
          countMode={countMode}
          lowerIsBetter={lowerIsBetter}
        />
      </div>
      <div className="allMosHead">
        <div>
          <p className="eyebrow">ПОМЕСЯЧНАЯ ДЕТАЛИЗАЦИЯ ПО ОРГАНИЗАЦИЯМ</p>
          <h2>Все медицинские организации</h2>
          <p>{hasPrevious ? `Два полных месяца: ${previousMonth.toLowerCase()} и ${currentMonth.toLowerCase()}` : `Полный месяц: ${currentMonth.toLowerCase()}; сравнение появится после загрузки ${previousMonth.toLowerCase()}`}</p>
        </div>
        <span>{visible.length} МО</span>
      </div>
      <div className="toolbar">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск медицинской организации"
        />
        <select
          value={ownership}
          onChange={(e) => setOwnership(e.target.value as "state" | "all")}
          aria-label="Форма собственности"
        >
          <option value="state">Только государственные МО</option>
          <option value="all">Все МО, включая частные</option>
        </select>
        <span className="sortHint">
          Нажмите заголовок столбца для сортировки
        </span>
      </div>
      <div className="tableWrap">
        <table className="matrix indicatorTable monthlyTable">
          <thead>
            <tr>
              <th>№</th>
              <th>
                <button
                  className={sortKey === "name" ? "sorted" : ""}
                  onClick={() => setSort("name")}
                >
                  Медицинская организация{" "}
                  <i>{sortMarkStatic(sortKey === "name", sortDirection)}</i>
                </button>
              </th>
              <th>
                <button
                  className={sortKey === "previous" ? "sorted" : ""}
                  onClick={() => setSort("previous")}
                >
                  {previousMonth}{" "}
                  <i>{sortMarkStatic(sortKey === "previous", sortDirection)}</i>
                  <small>полный месяц</small>
                </button>
              </th>
              <th>
                <button
                  className={sortKey === "fact" ? "sorted" : ""}
                  onClick={() => setSort("fact")}
                >
                  {currentMonth}{" "}
                  <i>{sortMarkStatic(sortKey === "fact", sortDirection)}</i>
                  <small>полный месяц</small>
                </button>
              </th>
              <th>
                <button
                  className={sortKey === "trend" ? "sorted" : ""}
                  onClick={() => setSort("trend")}
                >
                  Изменение{" "}
                  <i>{sortMarkStatic(sortKey === "trend", sortDirection)}</i>
                  <small>{currentMonth.toLowerCase()} к {previousMonth.toLowerCase()}</small>
                </button>
              </th>
              <th>
                <button
                  className={sortKey === "deviation" ? "sorted" : ""}
                  onClick={() => setSort("deviation")}
                >
                  План / отклонение{" "}
                  <i>
                    {sortMarkStatic(sortKey === "deviation", sortDirection)}
                  </i>
                </button>
              </th>
              <th>
                <button
                  className={sortKey === "status" ? "sorted" : ""}
                  onClick={() => setSort("status")}
                >
                  Статус: {currentMonth.toLowerCase()}{" "}
                  <i>{sortMarkStatic(sortKey === "status", sortDirection)}</i>
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r, i) => {
              const july = r.july;
              const change = r.change;
              const good =
                plan === null
                  ? null
                  : lowerIsBetter
                    ? (july ?? Infinity) <= plan
                    : (july ?? -Infinity) >= plan;
              const near =
                plan !== null &&
                july !== null &&
                (lowerIsBetter ? july <= plan * 1.1 : july >= plan * 0.9);
              const status: Status = good
                ? "good"
                : near
                  ? "warn"
                  : plan === null
                    ? "na"
                    : "bad";
              const changeGood =
                change !== null && (lowerIsBetter ? change < 0 : change > 0);
              return (
                <tr key={r.name}>
                  <td>
                    <b className="rank">{i + 1}</b>
                  </td>
                  <td>
                    <strong>{displayMoName(r.name, r.oid)}</strong>
                    <small>помесячные исходники</small>
                  </td>
                  <td>
                    <b>
                      {r.june === null
                        ? "—"
                        : `${format(r.june, countMode ? 0 : 2)}${countMode ? "" : "%"}`}
                    </b>
                    {r.juneQuantity && <small>{r.juneQuantity}</small>}
                  </td>
                  <td>
                    <b>
                      {july === null
                        ? "—"
                        : `${format(july, countMode ? 0 : 2)}${countMode ? "" : "%"}`}
                    </b>
                    {r.julyQuantity && <small>{r.julyQuantity}</small>}
                  </td>
                  <td>
                    <span
                      className={`trendPill ${change === null ? "" : changeGood ? "up" : change === 0 ? "" : "down"}`}
                    >
                      {change === null
                        ? "—"
                        : `${change > 0 ? "↑" : change < 0 ? "↓" : "→"} ${format(Math.abs(change), countMode ? 0 : 2)}${countMode ? "" : " п.п."}`}
                    </span>
                  </td>
                  <td>
                    {plan === null ? (
                      "план не задан"
                    ) : (
                      <>
                        <b>
                          {format(plan, countMode ? 0 : 2)}
                          {countMode ? "" : "%"}
                        </b>
                        <small
                          className={
                            (july ?? 0) - plan < 0 ? "badText" : "green"
                          }
                        >
                          {july === null
                            ? "—"
                            : `${july - plan >= 0 ? "+" : ""}${format(july - plan, countMode ? 0 : 2)}${countMode ? "" : " п.п."}`}
                        </small>
                      </>
                    )}
                  </td>
                  <td>
                    <span className={`statusChip ${status}`}>
                      {plan === null
                        ? "Без плана"
                        : good
                          ? "Выполнен"
                          : near
                            ? "Риск"
                            : "Отставание"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="prototypeNote">
        В этом режиме рейтинги, карточки и таблица построены только по полным
        месячным исходникам. Для показателей врачей и 500+ используется полный
        август; неполный сентябрь не включён.
      </p>
    </>
  );
}

function RatingPanel({
  title,
  subtitle,
  rows,
  tone,
  showChange = false,
}: {
  title: string;
  subtitle: string;
  rows: RankRow[];
  tone: string;
  showChange?: boolean;
}) {
  return (
    <article className={`ratingPanel ${tone}`}>
      <div>
        <span>
          <b>{title}</b>
          <small>{subtitle}</small>
        </span>
        <strong>{rows.length}</strong>
      </div>
      <ol>
        {rows.map((row, index) => (
          <li key={row.key}>
            <i>{index + 1}</i>
            <span title={cleanMoName(row.name)}>{displayMoName(row.name, row.oid)}</span>
            <b>
              {showChange
                ? row.change === null
                  ? "—"
                  : `${row.change > 0 ? "↑" : row.change < 0 ? "↓" : "→"} ${format(Math.abs(row.change), 1)}`
                : format(row.score, 1)}
            </b>
          </li>
        ))}
      </ol>
    </article>
  );
}

type ExecutionCriteria = {
  source: string;
  pages: Record<string, { summary: string; extract: string }>;
  pageMap: Record<string, number>;
  relatedOnly: string[];
  regionalOnly: Record<string, string>;
};
const executionCriteria = executionCriteriaRaw as ExecutionCriteria;

function SourcePeriodAuditNotice({metric}: {metric: string}) {
  const datasets = moDataRaw as Record<string, {date: string; period?: string; numerator?: number; denominator?: number}>;
  if ((metric === "birth" || metric === "death") && hasAuditedCertificateSnapshot(metric,datasets[metric])) {
    const audit = novemberPeriodAudit[metric];
    return <section className="sourceDataNote" data-testid="certificate-period-audit" style={{borderLeft:"4px solid #d97706",padding:"12px 16px",background:"#fff7ed",color:"#7c2d12",borderRadius:8}}>
      <strong>Ноябрьский итог РТ · предварительный пересчёт по датам событий</strong>
      <p style={{margin:"6px 0"}}><b>{format(audit.numerator,0)} / {format(audit.denominator,0)} = {format(audit.numerator/audit.denominator*100,2)}%</b> за 01.01–30.11.2026. По переданным результатам аудита исключены {audit.excludedRecords} декабрьские записи. Первичные строки не доступны для независимой сверки.</p>
      <p style={{margin:"6px 0"}}>Таблица МО и основной оперативный факт ниже относятся к выгрузке от 02.12.2026 с декабрьскими записями. Они не являются закрытым ноябрьским рейтингом. Для завершения пересчёта по МО нужен исходный Excel.</p>
    </section>;
  }
  if(metric==="tvspStationary" && datasets[metric]?.date===stationaryPeriodAudit.date && datasets[metric]?.period===stationaryPeriodAudit.period) {
    return <section className="sourceDataNote" data-testid="stationary-period-audit" style={{borderLeft:"4px solid #d97706",padding:"12px 16px",background:"#fff7ed",color:"#7c2d12",borderRadius:8}}>
      <strong>Период отчёта: январь–декабрь 2026</strong>
      <p style={{margin:"6px 0"}}>Выгрузка 02.12 содержит декабрьский период, несмотря на название файла. Архивный ноябрьский срез от {stationaryPeriodAudit.novemberDate}: {stationaryPeriodAudit.novemberObjects.fact}/{stationaryPeriodAudit.novemberObjects.plan} федеральных объектов контроля; {stationaryPeriodAudit.novemberSubunits.fact}/{stationaryPeriodAudit.novemberSubunits.plan} СП. Эти уровни учёта не смешиваются. <a href={"https://github.com/shamankhanty/birt/tree/"+stationaryPeriodAudit.sourceCommit} target="_blank" rel="noopener noreferrer">Источник архивного среза</a>.</p>
    </section>;
  }
  return null;
}

type VisibleSemdRow = { name: string; label: string; november: number | null; operational: number | null; test: number | null };
type VisibleSemdFacts = { kind: string; rows: VisibleSemdRow[]; novemberPeriod: string; operationalPeriod: string; november?: number | null; operational?: number | null; total?: number; testPeriod?: string | null; novemberMissing?: number; operationalMissing?: number };
function SemdVisibleFacts({metric, regionalId, compact = false, detail = false}: {metric: string; regionalId?: string; compact?: boolean; detail?: boolean}) {
  if (detail && hasDuplicateRegistrationDetail(semdLinkedFacts, semdOperationalLinkedFacts, metric, regionalId)) return null;
  const facts = getVisibleSemdFacts(semdLinkedFacts, semdOperationalLinkedFacts, metric, regionalId) as VisibleSemdFacts | null;
  if (!facts) return null;
  const count = (n: number | null | undefined) => n == null ? "Нет данных" : format(n, 0);
  const endDate = (period: string) => period.match(/(\d{2}\.\d{2})\.\d{4}$/u)?.[1] ?? period;
  const dates = compact ? [endDate(facts.novemberPeriod), endDate(facts.operationalPeriod)] : [facts.novemberPeriod, facts.operationalPeriod];
  return <div className={"semdVisibleFacts" + (compact ? " semdVisibleCompact" : "")} data-testid="semd-visible-facts" title={(facts.kind === "sixTypes" ? "Рабочий расчёт BIRT. " : "Справочные регистрации РЭМД. ") + "Ноябрьский срез: " + facts.novemberPeriod + "; оперативный: " + facts.operationalPeriod}>
    {facts.kind === "sixTypes" ? <>
      <div className="semdVisibleLabel">РЭМД · виды ≥100</div>
      <div className="semdVisibleLine semdVisibleDates"><span>Видов</span><span>{dates[0]}</span><span>{dates[1]}</span></div>
      <div className="semdVisibleLine"><span>Выполнено</span><span>{count(facts.november)}/{facts.total}{facts.novemberMissing ? " · н/д: " + facts.novemberMissing : ""}</span><span>{count(facts.operational)}/{facts.total}{facts.operationalMissing ? " · н/д: " + facts.operationalMissing : ""}</span></div>
    </> : <>
      <div className="semdVisibleLabel">{facts.kind === "types" ? "Виды с регистрацией · справочно" : "Регистрации РЭМД · справочно"}</div>
      <div className="semdVisibleLine semdVisibleDates"><span>Вид</span><span>{dates[0]}</span><span>{dates[1]}</span></div>
      {facts.kind === "types" ? <div className="semdVisibleLine"><span>ФРЛОЗ</span><span>{facts.november == null ? "Нет данных" : count(facts.november) + "/" + facts.total}</span><span>{facts.operational == null ? "Нет данных" : count(facts.operational) + "/" + facts.total}</span></div> :
        facts.rows.map((row, i) => <div className="semdVisibleLine" key={row.name + i}><span title={row.name}>{facts.rows.length === 1 ? "СЭМД" : row.label}</span><span>{count(row.november)}</span><span>{count(row.operational)}</span></div>)}
    </>}
  </div>;
}

function SemdLinkedReference({metric}: {metric: string}) {
  const rows = semdLinkedFacts.references[metric];
  if (!rows?.length) return null;
  const operationalRows = semdOperationalLinkedFacts.references[metric] ?? [];
  if (metric === "federal:agreement:7") return <SixSemdTypesTable directions={["Направление на госпитализацию для оказания высокотехнологичной медицинской помощи", "Направление на госпитализацию для оказания специализированной медицинской помощи"].map(name => semdSummaryRaw.items.find(x => x.name === name)?.count ?? null)}  november={rows} operational={operationalRows} novemberPeriod={semdLinkedFacts.period} operationalPeriod={semdOperationalLinkedFacts.period} novemberFormed={semdLinkedFacts.formed} operationalFormed={semdOperationalLinkedFacts.formed} />;
  return <details className="federalDetailAvailability" data-testid="semd-linked-reference">
    <summary><b>Регистрации СЭМД в РЭМД · ноябрьский и оперативный срезы</b></summary>
    <p>Накопительный ноябрьский срез: {semdLinkedFacts.period}, сформирован {semdLinkedFacts.formed}; не является итогом полного календарного месяца. Оперативный срез: {semdOperationalLinkedFacts.period}, сформирован {semdOperationalLinkedFacts.formed}. Промышленная сводка, сопоставление по названию без OID и детализации по МО. Для отдельных бинарных показателей используется как оперативный критерий регистрации; не заменяет федеральный числитель.</p>
    <div className="tableWrap"><table className="matrix"><thead><tr><th>Вид СЭМД</th><th>Прод · на 30.11</th><th>Прод · оперативно</th></tr></thead><tbody>
      {rows.map((entry,i) => <tr key={entry.name + i}><td>{entry.name}{entry.oid && <small>Требуемый OID: {entry.oid}</small>}</td><td>{entry.count === null ? "Нет данных" : format(entry.count,0)}</td><td>{operationalRows[i]?.count == null ? "Нет данных" : format(operationalRows[i].count,0)}</td></tr>)}
    </tbody></table></div>
    <small>Источники: {semdLinkedFacts.source}; {semdOperationalLinkedFacts.source}.</small>
  </details>;
}

type FederalFormula = NonNullable<ReturnType<typeof simpleFederalFormula>>;
function MethodologySymbol({ value }: { value: string }) {
  return <span>{value.slice(0, 1)}<sub style={{ fontSize: "0.68em" }}>{value.slice(1)}</sub></span>;
}

function FederalFraction({ formula }: { formula: FederalFormula }) {
  return <div role="math" aria-label={`${formula.result} = ${formula.numerator} / ${formula.denominator} × 100${formula.percent}`} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 9, padding: "14px 8px", background: "#f3f6f7", borderRadius: 8, fontSize: 20, fontWeight: 500, minWidth: 0 }}>
    <MethodologySymbol value={formula.result} /><span>=</span>
    <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "stretch", textAlign: "center", maxWidth: "100%" }}>
      <span style={{ borderBottom: "1.5px solid currentColor", padding: "0 9px 3px", overflowWrap: "anywhere" }}><MethodologySymbol value={formula.numerator} /></span>
      <span style={{ padding: "3px 9px 0", overflowWrap: "anywhere" }}><MethodologySymbol value={formula.denominator} /></span>
    </span><span>× 100{formula.percent}</span>
  </div>;
}

function MethodologyExpression({ value }: { value: string }) {
  return <>{value.split(/([ДКФ][\p{L}\d_]+|x_i)/gu).map((token, i) => /^[ДКФ][\p{L}\d_]+$/u.test(token) ? <MethodologySymbol key={i} value={token} /> : token === "x_i" ? <span key={i}>x<sub>i</sub></span> : <span key={i}>{token}</span>)}</>;
}

function VerifiedFederalEquation({ formula }: { formula: NonNullable<ReturnType<typeof verifiedFormula>> }) {
  const box = { display: "flex", flexWrap: "wrap" as const, alignItems: "center", justifyContent: "center", gap: 8, padding: "14px 8px", background: "#f3f6f7", borderRadius: 8, fontSize: 17, fontWeight: 500, minWidth: 0 };
  return <div role="math" aria-label={formula.kind === "fraction" ? `${formula.result} = (${formula.numerator}) / (${formula.denominator}) × ${formula.factor}` : formula.result + ": " + formula.lines.join("; ")} style={box}>
    <MethodologySymbol value={formula.result} /><span>=</span>
    {formula.kind === "fraction" ? <><span style={{ display: "inline-flex", flexDirection: "column", alignItems: "stretch", textAlign: "center", maxWidth: "100%", overflowWrap: "anywhere" }}>
      <span style={{ borderBottom: "1.5px solid currentColor", padding: "0 6px 3px" }}><MethodologyExpression value={formula.numerator} /></span>
      <span style={{ padding: "3px 6px 0" }}><MethodologyExpression value={formula.denominator} /></span>
    </span><span>× {formula.factor}</span></> : <span style={{ borderLeft: "2px solid currentColor", paddingLeft: 10, maxWidth: "100%" }}>{formula.lines.map((line, i) => <span key={i} style={{ display: "block" }}><MethodologyExpression value={line} /></span>)}</span>}
  </div>;
}

function FederalMethodologyFormula({ extract, page, related }: { extract: string; page: number | string; related: boolean }) {
  const verified = verifiedFormula(page);
  const formula = simpleFederalFormula(extract);
  if (!formula && !verified) return null;
  return <section data-testid="federal-methodology-formula" style={{ display: "grid", gap: 10, minWidth: 0 }}>
    <strong>{related ? "Связанная федеральная формула (справочно)" : "Федеральная формула расчёта"}</strong>
    {verified ? <VerifiedFederalEquation formula={verified} /> : formula && <FederalFraction formula={formula} />}
    {formula && [[ "Числитель", formula.numerator, formula.numeratorText ],[ "Знаменатель", formula.denominator, formula.denominatorText ]].map(([label, symbol, value]) => <div key={label} style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: 9 }}>
      <b>{label} · <MethodologySymbol value={symbol} /></b><p style={{ margin: "4px 0 0", fontSize: 15, lineHeight: 1.55 }}>{value}</p>
    </div>)}
    {Number(page) === 70 && <p style={{ margin: 0, fontSize: 14, color: "#475569" }}>Обозначения воспроизведены из федерального PDF: в формуле указан Ктехош, а в расшифровке — Ктех. Самостоятельная замена обозначений не выполнялась.</p>}
  </section>;
}

function VerifiedOidTable({ page }: { page: number | string }) {
  const rows = verifiedOidList(page);
  if (!rows.length) return null;
  return <section data-testid="federal-methodology-oid-list" style={{ display: "grid", gap: 8, minWidth: 0 }}>
    <strong>Виды СЭМД и OID</strong>
    <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden" }}>{rows.map(([oid, name]) => <div key={oid} style={{ display: "grid", gridTemplateColumns: "minmax(65px, 85px) minmax(0, 1fr)", gap: 9, padding: "8px 10px", borderBottom: "1px solid #e2e8f0", fontSize: 14 }}>
      <b>{oid}</b><span>{name}</span>
    </div>)}</div>
    {Number(page) === 45 && <small>В оригинале: OID 324, 330, 331 — публикация в тестовой среде в мае 2026 г., в продуктивной — в июле; OID 332, 333, 334 — в тестовой среде в июне, в продуктивной — в сентябре 2026 г.</small>}
    <small>Соответствие OID и названий сверено с расположением строк в оригинале федеральной методики, стр. {page}.</small>
    <a href="https://nsi.rosminzdrav.ru/dictionaries/1.2.643.5.1.13.13.11.1520" target="_blank" rel="noopener noreferrer" style={{ fontSize: 14 }}>Справочник «ЭМД»</a>
  </section>;
}

function readableFederalExtract(extract: string, page: number | string) {
  // The original, unchanged extraction is available separately. Remove only the visually
  // verified OID-list regions from the readable duplicate; the source table is shown above.
  const ranges: Record<number, [string, string | null]> = {
    39: ["\nВиды СЭМД, включенные в расчет показателя", null],
    40: ["\nВиды СЭМД, включенные в расчет показателя", "\nКритерии расчета показателя:"],
    45: ["\nЭпикриз в стационаре выписной (онкологический);", null],
    46: ["\nOID 58 Медицинское свидетельство о смерти", null],
    63: ["\nВиды СЭМД, включенные в расчет показателя", "\nМетодические рекомендации"],
  };
  const range = ranges[Number(page)];
  if (!range) return extract;
  const from = extract.indexOf(range[0]);
  const to = range[1] ? extract.indexOf(range[1], from + 1) : extract.length;
  return from >= 0 && to > from ? extract.slice(0, from) + "\n" + extract.slice(to) : extract;
}

function FederalMethodologyText({ extract, page }: { extract: string; page: number | string }) {
  const blocks = methodologyBlocks(hideVerifiedFormula(readableFederalExtract(extract, page), page), page);
  const formula = simpleFederalFormula(extract);
  const rendered = [];
  for (let i = 0; i < blocks.length; i++) {
    const value = blocks[i];
    if (formula) {
      const first = value === formula.result + " =" ? 1 : value === formula.result && blocks[i + 1] === "=" ? 2 : 0;
      if (first && blocks[i + first] === formula.numerator && blocks[i + first + 1] === formula.denominator && /^×\s*100\s*%?$/u.test(blocks[i + first + 2] ?? "")) {
        rendered.push(<FederalFraction key={i} formula={formula} />);
        i += first + 2;
        continue;
      }
    }
    const heading = /^(?:Источники информации:|Критерии расч[её]та показателя:|Периодичность расч[её]та показателя:|Виды СЭМД[^:]*:?)$/u.test(value);
    const bullet = /^[•●▪]/u.test(value);
    rendered.push(heading ? <h4 key={i} style={{ margin: "10px 0 0", fontSize: 15 }}>{value}</h4> : <p key={i} style={{ margin: 0, paddingLeft: bullet ? 12 : 0, lineHeight: 1.55 }}>{value}</p>);
  }
  return <div style={{ display: "grid", gap: 8, marginTop: 12, fontSize: 14, color: "#172b45", overflowWrap: "anywhere" }}>
    {rendered}
    <details style={{ borderTop: "1px solid #e2e8f0", paddingTop: 8 }}>
      <summary style={{ cursor: "pointer", color: "#475569" }}>Исходная текстовая выгрузка (без изменений)</summary>
      <div style={{ whiteSpace: "pre-wrap", marginTop: 8, fontSize: 13 }}>{extract}</div>
    </details>
  </div>;
}

function IndicatorExecutionRequirements({ metric, methodology }: { metric: string; methodology?: Methodology }) {
  const specialSix = metric === "federal:agreement:7";
  const specialSixContent = specialSix ? <section style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 14 }}><h3 style={{ margin: "0 0 8px", fontSize: 17 }}>Рабочий расчёт BIRT (промышленный РЭМД)</h3><p>План: не менее 100 успешных регистраций в промышленном РЭМД по каждому из шести видов СЭМД. Выполнение: количество видов с фактом не менее 100 / 6 × 100%. Избыток документов одного вида не компенсирует недостаток другого.</p><p>Источник: BI ЕГИСЗ, накопительные сводки РЭМД. Сопоставление по точному названию, поскольку OID в сводке отсутствует. Отсутствие строки — нет данных, а не ноль. Срез на 30.11 сформирован утром и не является итогом полного месяца.</p><p>Это рабочий региональный расчёт BIRT; федеральная методика для тестовой среды приведена отдельно ниже.</p></section> : null;
  const pageNumber = executionCriteria.pageMap[metric];
  const official = pageNumber ? executionCriteria.pages[String(pageNumber)] : undefined;
  const regional = executionCriteria.regionalOnly[metric];
  const isRelated = specialSix || executionCriteria.relatedOnly.includes(metric);
  const federalPeriod = pageNumber ? verifiedPeriod(pageNumber) : null;
  const federalRows = [
    ...federalControl.agreement.map(row => ({ row, source: "agreement" })),
    ...federalControl.collegium.map(row => ({ row, source: "collegium" })),
  ];
  const matched = federalRows.filter(({ row, source }) =>
    metric === `federal:${source}:${row.id}` || (!metric.startsWith("federal:") && row.regionalId === metric));
  const dataset = moData[metric];
  const localPlan = metric === "visitMax" ? "654 000 записей за 2026 год" :
    metric === "tmkMaxCount" ? "193 000 ТМК за 2026 год" :
    metric === "elnMaxCount" ? "99 000 ЛВН за 2026 год" :
    dataset?.plan !== null && dataset?.plan !== undefined ?
      `${dataset.direction === "lower" ? "Не более " : "Не менее "}${format(dataset.plan, 2)}${dataset.unit === "%" ? "%" : dataset.unit ? " " + dataset.unit : ""}` : null;
  const important = official?.summary ?? regional ?? methodology?.note;
  if (!specialSix && !important && !matched.length && !localPlan) return null;
  const mismatch: Record<string, string> = {
    semd228: "В рабочем расчёте BIRT используется MAX(122; 228) по каждой МО; отдельный компонент репродуктивного здоровья требует подключения исходника. Федеральный итог — за II полугодие.",
    ambulatoryCase: "Рабочий знаменатель BIRT — случаи, поданные на оплату. Для федеральной оценки необходимы предусмотренные методикой категории ФОМС за сопоставимый период.",
    smp: "Рабочий расчёт BIRT использует АСУ СМП; федеральный знаменатель — ФОМС. Сопоставимость требует проверки.",
    "federal:agreement:15": "Промышленная регистрация заключений водителей не доказывает выполнение федерального критерия.",
    "federal:agreement:38": "Общий объём выписок ВК не подтверждает требуемую цель. Необходимо проверить содержимое документа и отчёт о внедрении.",
    "federal:agreement:39": "Оба вида рецептов обязательны; количество одного вида не компенсирует отсутствие другого.",
    "federal:agreement:6": "Сопоставление по названию из сводной выгрузки без OID предварительное; требуется проверка перечня и автоматизированного формирования.",
    doctorsAll: "Федеральный показатель накопительный; оперативная месячная выгрузка не заменяет накопительный расчёт.",
  };
  return (
    <div data-testid="indicator-execution-requirements" style={{ display: "grid", gap: 12, minWidth: 0 }}>
      {specialSixContent}
      {specialSix && official && <h3 style={{ margin: "4px 0 0", fontSize: 17 }}>Федеральная методика (тестовый РЭМД)</h3>}
      {matched.length > 0 && <div style={{ padding: 14, borderRadius: 8, background: "#eef8f3", borderLeft: "4px solid #166354", color: "#14532d" }}>
        <strong style={{ display: "block" }}>Целевое значение / план</strong>
        {matched.map(({ row, source }) => <p key={source + ":" + row.id} style={{ margin: "5px 0 0", fontWeight: 600 }}>{source === "agreement" ? "Соглашение" : "Коллегия"} · № {row.id}: {row.plan}</p>)}
      </div>}
      {localPlan && !metric.startsWith("federal:") && <div style={{ padding: 14, borderRadius: 8, background: "#eef8f3", borderLeft: "4px solid #166354", color: "#14532d" }}><strong>Рабочий план BIRT: {localPlan}</strong><p style={{ margin: "4px 0 0", fontSize: 14 }}>Период и периметр рабочего плана указаны в карточке. Федеральная оценка может иметь иной период.</p></div>}
      {official && <FederalMethodologyFormula extract={official.extract} page={pageNumber} related={isRelated} />}
      {federalPeriod && <div data-testid="federal-methodology-period" style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: 10 }}><strong>Федеральный период расчёта</strong><p style={{ margin: "4px 0 0" }}>{federalPeriod}</p></div>}
      {important && <div style={{ padding: "12px 0", borderTop: "1px solid #e2e8f0", borderBottom: "1px solid #e2e8f0" }}>
        <strong style={{ display: "block", fontSize: 17, marginBottom: 8 }}>{isRelated ? "Связанный федеральный критерий (не равен рабочему показателю)" : official ? "Обязательные требования к выполнению" : "Условия расчёта и ограничения"}</strong>
        <p style={{ margin: 0, fontWeight: 400 }}>{important}</p>
      </div>}
      {mismatch[metric] && <div style={{ padding: 14, borderRadius: 8, background: "#fff7ed", borderLeft: "4px solid #c2410c", color: "#7c2d12" }}><strong style={{ display: "block" }}>Внимание: условие зачёта</strong><p style={{ margin: "4px 0 0" }}>{mismatch[metric]}</p></div>}
      {official && <VerifiedOidTable page={pageNumber} />}
      {official && <div style={{ padding: "12px 0", borderTop: "1px solid #e2e8f0", color: "#172b45" }}>
        <strong style={{ display: "block" }}>Источник федеральной методики</strong>
        <p style={{ margin: "4px 0 8px" }}>{executionCriteria.source}, стр. {pageNumber}. {isRelated ? "Приведена связанная методика; не применять её автоматически к рабочему показателю." : "Для зачёта применяются все условия, перечисленные в источнике."}</p>
        <details><summary style={{ cursor: "pointer", fontWeight: 600 }}>Все условия и полный текст страницы методики</summary><FederalMethodologyText extract={official.extract} page={pageNumber} /></details>
      </div>}
      {!official && (regional || matched.length > 0) && <p style={{ margin: 0, color: "#475569", fontSize: 14 }}>Источник: план и рабочая методика BIRT. Отдельная федеральная формула в проверенном документе не подтверждена; неизвестные условия не заменяются предположениями.</p>}
    </div>
  );
}

function IndicatorHelp({ metric, name, guidance, methodology }: { metric: string; name: string; guidance?: Guidance; methodology?: Methodology }) {
  const [panel, setPanel] = useState<"purpose" | "method" | "mis" | "actions" | "faq" | null>(null);
  const questions = knowledgeItems.filter((item) => item.metrics.includes(metric));
  const reference = (indicatorReferenceData as Record<string, { navigatorId: string; purpose: string; mis?: { action: string; title: string; url: string } }>)[metric];
  const purpose = reference?.purpose;
  const hasExecutionRequirements = Boolean(executionCriteria.pageMap[metric] || executionCriteria.regionalOnly[metric]);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const close = useCallback(() => {
    setPanel(null);
    triggerRef.current?.focus();
  }, []);
  useEffect(() => {
    if (!panel) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, close]);
  const controlStyle = { padding: "5px 10px", border: "1px solid #d5dfe9", borderRadius: 6, background: "transparent", color: "inherit", font: "inherit", fontSize: 13, cursor: "pointer" };
  const controls = [ ...(purpose ? [{ key: "purpose" as const, label: "Что это и зачем" }] : []), ...(methodology || hasExecutionRequirements ? [{ key: "method" as const, label: "Методика расчёта" }] : []), ...(reference?.mis ? [{ key: "mis" as const, label: "Как выполнить в МИС" }] : []), ...(guidance || indicatorOwners[metric] ? [{ key: "actions" as const, label: "Что делать МО" }] : []), ...(questions.length ? [{ key: "faq" as const, label: `Вопросы и ответы (${questions.length})` }] : []) ];
  const hasMaxElnGuide = metric === "elnMaxCount" || metric === "tmkMaxCount";
  if (!controls.length && !hasMaxElnGuide) return null;
  return (
    <section data-testid="indicator-help" aria-label="Справка о показателе" style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "8px 0 12px" }}>
      {controls.map(({ key, label }) => (
        <button key={key} type="button" className="indicatorHelpControl" aria-expanded={panel === key} aria-controls="indicator-help-panel" onClick={(event) => { triggerRef.current = event.currentTarget; if (panel === key) close(); else setPanel(key); }}>
          <span aria-hidden="true" style={{ marginRight: 6 }}>{key === "purpose" ? "ⓘ" : key === "method" ? "≡" : key === "actions" ? "✓" : "?"}</span>{label}
        </button>
      ))}
      {hasMaxElnGuide && (
        <a className="indicatorHelpControl" data-testid="max-eln-guide-download" href="./instructions/max-eln-guide.docx" download="Оформление ЭЛН для закрытия через ТМК в МАХ.docx" style={{ display: "inline-flex", alignItems: "center", gap: 6, textDecoration: "none" }}>
          <span aria-hidden="true">↓</span> Инструкция по ЭЛН · Word
        </a>
      )}
      {panel && (
        <aside id="indicator-help-panel" aria-labelledby="indicator-help-heading" style={{ position: "fixed", zIndex: 1000, top: 0, right: 0, bottom: 0, width: "min(620px, 100vw)", boxSizing: "border-box", padding: "24px", overflowY: "auto", background: "#ffffff", color: "#172b45", borderLeft: "1px solid #cbd5e1", boxShadow: "-8px 0 30px rgba(15,23,42,0.15)", fontSize: 16, lineHeight: 1.65, overflowWrap: "anywhere", overscrollBehavior: "contain" }}>
          <div style={{ display: "flex", alignItems: "start", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
            <div style={{ minWidth: 0 }}>
              <small>{name}</small>
              <h2 id="indicator-help-heading" style={{ margin: "4px 0 14px", fontSize: 20 }}>{controls.find((control) => control.key === panel)?.label}</h2>
            </div>
            <button ref={closeRef} type="button" style={{ ...controlStyle, flexShrink: 0 }} onClick={close} aria-label="Закрыть справочную панель">Закрыть ×</button>
          </div>
          {panel === "purpose" && purpose ? (
            <p>{purpose}</p>
          ) : panel === "mis" && reference?.mis ? (
            <div style={{ display: "grid", gap: 16 }}>
              <p style={{ margin: 0 }}>{reference.mis.action}</p>
              <a href={reference.mis.url} target="_blank" rel="noopener noreferrer">Инструкция Wiki Витакор: {reference.mis.title} ↗</a>
            </div>
          ) : panel === "method" && (methodology || hasExecutionRequirements) ? (
            <div data-testid="egpu-panel-method" style={{ display: "grid", gap: 16, minWidth: 0 }}>
              <IndicatorExecutionRequirements metric={metric} methodology={methodology} />
              {methodology && <>
              {hasExecutionRequirements && <h3 style={{ margin: "4px 0 0", fontSize: 17 }}>Рабочий расчёт BIRT</h3>}
              <div style={{ padding: 16, borderRadius: 10, background: "#eef5f4", overflowWrap: "anywhere" }}>
                <small style={{ display: "block", color: "#475569", marginBottom: 6 }}>Формула</small>
                <strong style={{ fontSize: 17 }}>{methodology.formula}</strong>
              </div>
              {[
                ["Числитель / учитываемое значение", methodology.numerator],
                ["Знаменатель", methodology.denominator],
                ["Источник", methodology.source],
                ["Период расчёта", methodology.cadence],
                ...(methodology.note ? [["Важные условия", methodology.note]] : []),
              ].map(([label, value]) => (
                <div key={label} style={{ minWidth: 0, paddingBottom: 12, borderBottom: "1px solid #e2e8f0" }}>
                  <strong style={{ display: "block", marginBottom: 4 }}>{label}</strong>
                  <p style={{ margin: 0, overflowWrap: "anywhere" }}>{value}</p>
                </div>
              ))}
              </>}
            </div>
          ) : panel === "actions" && (guidance || indicatorOwners[metric]) ? (
            <div data-testid="egpu-panel-actions" style={{ display: "grid", gap: 16, minWidth: 0 }}>
              {guidance && <p style={{ margin: 0, padding: 14, background: "#eef5f4", borderRadius: 10, overflowWrap: "anywhere" }}>{guidance.goal}</p>}
              {guidance && <ol style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 10, margin: 0, padding: 0, listStyle: "none" }}>
                {guidance.actions.map((action, index) => (
                  <li key={index} style={{ display: "grid", gridTemplateColumns: "28px minmax(0, 1fr)", gap: 12, alignItems: "start", padding: "12px 0", borderBottom: "1px solid #e2e8f0", minWidth: 0 }}>
                    <span aria-hidden="true" style={{ display: "grid", placeItems: "center", width: 28, height: 28, borderRadius: 8, color: "#fff", background: "#166354", fontWeight: 600 }}>{index + 1}</span>
                    <span style={{ overflowWrap: "anywhere", minWidth: 0 }}>{action}</span>
                  </li>
                ))}
              </ol>}
              <div style={{ display: "grid", gap: 12, padding: 16, background: "#f3f6f8", borderRadius: 10, minWidth: 0 }}>
                <div><small style={{ display: "block", color: "#475569" }}>Ответственные</small><strong style={{ overflowWrap: "anywhere" }}>{indicatorOwners[metric] ?? guidance?.owner}</strong></div>
                {guidance && <div><small style={{ display: "block", color: "#475569" }}>Контроль</small><strong style={{ overflowWrap: "anywhere" }}>{guidance.cadence}</strong></div>}
                {guidance?.caution && <p style={{ margin: 0, overflowWrap: "anywhere" }}>{guidance.caution}</p>}
              </div>
            </div>
          ) : panel === "faq" ? (
            <div style={{ display: "grid", gap: 12 }}>
              {questions.map((item) => (
                <details key={item.id} style={{ border: "1px solid #d5dfe9", borderRadius: 8, padding: 12 }}>
                  <summary style={{ cursor: "pointer", fontWeight: 600, overflowWrap: "anywhere" }}>№ {item.sourceNumber}. {item.question}</summary>
                  <div style={{ minWidth: 0, marginTop: 12 }}><FaqBody item={item} field="answer" fallback="Ответ в проработке" /></div>
                  {item.source && <small style={{ display: "block", marginTop: 12 }}>Источник: {item.source}</small>}
                  {item.updatedAt && <small style={{ display: "block" }}>Актуализация: {item.updatedAt}</small>}
                  <a href={`?tab=faq&faq=question-${item.id}`} style={{ display: "inline-block", marginTop: 8 }}>Ссылка на вопрос</a>
                </details>
              ))}
            </div>
          ) : null}
        </aside>
      )}
    </section>
  );
}

function ActionGuide({ guidance, expanded = false }: { guidance: Guidance; expanded?: boolean }) {
  const content = (
    <>
      <summary>
        <span>
          <b>Что сделать медицинской организации</b>
          <small>{guidance.goal}</small>
        </span>
        <i>⌄</i>
      </summary>
      <div className="actionGuideBody">
        <ol>
          {guidance.actions.map((action) => (
            <li key={action}>{action}</li>
          ))}
        </ol>
        <div>
          <span>
            <small>Ответственные</small>
            <b>{guidance.owner}</b>
          </span>
          <span>
            <small>Контроль</small>
            <b>{guidance.cadence}</b>
          </span>
          {guidance.caution && <p>{guidance.caution}</p>}
        </div>
      </div>
    </>
  );
  return expanded ? <details className="actionGuide" open={true}>{content}</details> : <details className="actionGuide">{content}</details>;
}

function MethodologyGuide({ methodology }: { methodology: Methodology }) {
  return (
    <details className="methodCard indicatorMethodology" open>
      <summary>
        <span>
          <b>М</b>
          <strong>Методика расчёта</strong>
        </span>
        <i>⌄</i>
      </summary>
      <div className="methodBody">
        <div className="methodFormula">
          <small>Формула</small>
          <strong>{methodology.formula}</strong>
        </div>
        <div className="methodParts">
          <article>
            <small>Числитель / учитываемое значение</small>
            <p>{methodology.numerator}</p>
          </article>
          <article>
            <small>Знаменатель</small>
            <p>{methodology.denominator}</p>
          </article>
          <article>
            <small>Источник</small>
            <p>{methodology.source}</p>
          </article>
          <article>
            <small>Период расчёта</small>
            <p>{methodology.cadence}</p>
          </article>
        </div>
        {methodology.note && (
          <p className="methodNote">
            <b>Важные условия:</b> {methodology.note}
          </p>
        )}
      </div>
    </details>
  );
}

function sortMarkStatic(active: boolean, direction: SortDirection) {
  return active ? (direction === "asc" ? "↑" : "↓") : "↕";
}

function RankMovementBlock({
  metric,
  previousSnapshot,
  currentSnapshot,
  improved,
  worsened,
  comparableCount,
}: {
  metric: string;
  previousSnapshot: string;
  currentSnapshot: string;
  improved: MoRow[];
  worsened: MoRow[];
  comparableCount: number;
}) {
  const renderRow = (row: MoRow, index: number, tone: "up" | "down") => {
    const displayName = displayReportMoName(metric, row);
    const places = Math.abs(row.rankChange ?? 0);
    return (
      <div className="movementRow" key={`${tone}-${row.name}`}>
        <span className="miniRank">{index + 1}</span>
        <p title={displayName}>{displayName}</p>
        <div className="movementDelta">
          <b className={tone === "up" ? "rankUp" : "rankDown"}>
            {tone === "up" ? "↑" : "↓"} {places} мест
          </b>
          <strong>
            {row.previousRank} → {row.currentRank}
          </strong>
        </div>
      </div>
    );
  };
  return (
    <article className="rankingBlock movementBlock warn">
      <div className="rankingTitle">
        <div>
          <h3>Динамика мест</h3>
          <span>срез {previousSnapshot} → {currentSnapshot}</span>
        </div>
        <div className="movementCount" aria-label={`${comparableCount} сопоставимых медицинских организаций`}>
          <b>{comparableCount}</b>
          <span>сопоставимых МО</span>
        </div>
      </div>
      {comparableCount === 0 ? (
        <p className="emptyRanking">Нет сопоставимых строк МО для расчёта места</p>
      ) : (
        <div className="movementRows">
          <section>
            <header><b>Стали выше</b><small>Наибольший подъём в рейтинге</small></header>
            {improved.length ? improved.map((row, index) => renderRow(row, index, "up")) : <p>Перемещений вверх нет</p>}
          </section>
          <section>
            <header><b>Стали ниже</b><small>Наибольшее падение в рейтинге</small></header>
            {worsened.length ? worsened.map((row, index) => renderRow(row, index, "down")) : <p>Перемещений вниз нет</p>}
          </section>
        </div>
      )}
    </article>
  );
}

function RankingBlock({
  metric,
  title,
  subtitle,
  rows,
  plan,
  tone,
  showTrend = false,
  countMode = false,
  lowerIsBetter = false,
  gapMode = false,
  showRankChange = false,
  transitionFor,
  emptyText = "Нет данных для сравнения периодов",
}: {
  transitionFor?: (row: MoRow) => "reached" | "lost" | null;
  metric?: string;
  title: string;
  subtitle: string;
  rows: MoRow[];
  plan: number;
  tone: string;
  showTrend?: boolean;
  countMode?: boolean;
  lowerIsBetter?: boolean;
  gapMode?: boolean;
  showRankChange?: boolean;
  emptyText?: string;
}) {
  const max = Math.max(...rows.map((r) => r.fact), 1);
  return (
    <article
      className={`rankingBlock ${tone} ${showTrend ? "changeBlock" : ""} ${gapMode ? "gapRanking" : ""}`}
    >
      <div className="rankingTitle">
        <div>
          <h3>{title}</h3>
          <span>{subtitle}</span>
        </div>
        <b>{rows.length}</b>
      </div>
      <div className="rankingRows">
        {rows.length === 0 ? (
          <p className="emptyRanking">{emptyText}</p>
        ) : (
          rows.map((r, i) => {
            const displayName = metric
              ? displayReportMoName(metric, r)
              : displayMoName(r.name, r.oid);
            const target =
              r.volume === null || r.volume === undefined
                ? null
                : Math.ceil((r.volume * plan) / 100);
            const gap =
              target === null
                ? null
                : Math.max(0, target - Number(r.count ?? 0));
            return (
              <div key={r.name}>
                <span className="miniRank">{i + 1}</span>
                <p title={displayName}>
                  {displayName}
                  {transitionFor?.(r) && <span className={`planTransitionBadge ${transitionFor(r)}`}>
                    {transitionFor(r) === "reached" ? "Достигли" : "Утратили"}
                  </span>}
                  {gapMode && (
                    <small>
                      {format(r.count ?? 0, 0)} из {format(r.volume ?? 0, 0)}
                    </small>
                  )}
                </p>
                {gapMode ? (
                  <b className={r.fact >= plan ? "green" : "badText"}>
                    <span>{format(r.fact, 2)}%</span>
                    {gap !== null && gap > 0 && (
                      <small>не хватает {format(gap, 0)}</small>
                    )}
                    {showRankChange && r.rankChange !== null && r.rankChange !== undefined && (
                      <small className={r.rankChange > 0 ? "rankUp" : r.rankChange < 0 ? "rankDown" : "rankStable"}>
                        {r.rankChange > 0 ? "↑" : r.rankChange < 0 ? "↓" : "→"} {Math.abs(r.rankChange)} мест
                      </small>
                    )}
                  </b>
                ) : showTrend ? (
                  <b
                    className={
                      !countMode && r.fact < plan ? "badText" : "green"
                    }
                  >
                    {format(r.fact, countMode ? 0 : 2)}
                    {countMode ? "" : "%"}
                  </b>
                ) : (
                  <div className="miniBar">
                    <i
                      style={{
                        width: `${Math.min((r.fact / (countMode ? max : Math.max(plan, 1))) * 100, 100)}%`,
                      }}
                    />
                  </div>
                )}
                {!gapMode && (
                  <strong
                    className={
                      showTrend &&
                      r.trend !== null &&
                      (lowerIsBetter ? r.trend > 0 : r.trend < 0)
                        ? "badText"
                        : ""
                    }
                  >
                    {showTrend && r.trend !== null
                      ? `${r.trend > 0 ? "↑" : r.trend < 0 ? "↓" : "→"} ${format(Math.abs(r.trend), countMode ? 0 : 2)}${countMode ? "" : " п.п."}`
                      : `${format(r.fact, countMode ? 0 : 2)}${countMode ? "" : "%"}`}
                    {showRankChange && r.rankChange !== null && r.rankChange !== undefined && (
                      <small className={r.rankChange > 0 ? "rankUp" : r.rankChange < 0 ? "rankDown" : "rankStable"}>
                        {r.rankChange > 0 ? "↑" : r.rankChange < 0 ? "↓" : "→"} {Math.abs(r.rankChange)} мест
                      </small>
                    )}
                  </strong>
                )}
              </div>
            );
          })
        )}
      </div>
    </article>
  );
}
