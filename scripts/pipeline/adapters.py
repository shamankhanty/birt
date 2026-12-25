#!/usr/bin/env python3
"""Deterministic source adapters for stage-8 staging updates.

Adapters may write only to a supplied staging app directory. They never touch
ROOT/app directly. They preserve the stage-6 registry as the authority for
metadata; source workbooks provide facts/components only.
"""
from __future__ import annotations

import calendar
import json
import math
import re
import shutil
import subprocess
import tempfile
from collections import Counter, defaultdict
from dataclasses import dataclass, asdict
from datetime import date, datetime
from pathlib import Path
from typing import Iterable

import openpyxl
from io import BytesIO

if __package__:
    from .physician500_audit import reconcile_physician500_detail
else:
    from physician500_audit import reconcile_physician500_detail


def open_workbook(path, **kwargs):
    # Read the snapshot into memory so Windows does not retain source file locks.
    return openpyxl.load_workbook(BytesIO(Path(path).read_bytes()), **kwargs)


@dataclass
class AdapterResult:
    adapter: str
    families: list[str]
    status: str
    changedFiles: list[str]
    sourceFiles: list[str]
    facts: dict
    warnings: list[str]
    errors: list[str]

    def dict(self):
        return asdict(self)


def load(app: Path, name: str):
    data = json.loads((app / name).read_text(encoding="utf-8"))
    if name == "operational-history.json":
        for path in sorted(app.glob("operational-history-20261225-*.json")):
            for key, cuts in json.loads(path.read_text(encoding="utf-8")).items():
                target = data.setdefault(key, [])
                for cut in cuts:
                    index = next((i for i, item in enumerate(target) if item.get("date") == cut.get("date")), None)
                    if index is None: target.append(cut)
                    else: target[index] = cut
    return data


def save(app: Path, name: str, data):
    (app / name).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def n(v) -> int:
    try:
        return int(float(v or 0))
    except (TypeError, ValueError):
        return 0


def norm(v) -> str:
    s = str(v or "").lower().replace("ё", "е")
    s = re.sub(r'["«»]', "", s)
    s = re.sub(r'^(?:гауз|гбуз|гбу|фгбу|фгауз|фгаоу\s*во|ао|ооо|чуз)(?:\s+рт)?\s+', '', s)
    # Source exports use both "№7" and "№ 7" for the same organization.
    s = re.sub(r'№\s*', '№', s)
    return re.sub(r'[^а-яa-z0-9№]+', ' ', s).strip()


def is_total(value):
    return bool(re.match(r'^\s*(?:итого|всего)(?:\s|:|$)', str(value or ''), re.I))


def resolve_rows(rows, metric):
    root=Path(__file__).resolve().parents[2]
    payload={'metric':metric,'rows':rows,'registry':load(root/'app','mo-registry.json')}
    result=subprocess.run(['node',str(root/'scripts/pipeline/resolve-organizations.mjs')],
        input=json.dumps(payload,ensure_ascii=False),text=True,encoding='utf-8',capture_output=True,check=True)
    return json.loads(result.stdout)


def source_rows(rows, metric):
    """Aggregate source facts only after the same deterministic MO resolution as the UI."""
    grouped={}
    resolved = resolve_rows(rows,metric)
    parent_oid = '1.2.643.5.1.13.13.12.2.16.1094'
    for row in resolved:
        if row.get('oid') == parent_oid and any(row.get(k) for k in ('spOid', 'subunitOid', 'buildingId', 'OID СП МО', 'ID здания')):
            raise ValueError('РКБ/Спасск: принадлежность подразделения не подтверждает аддитивность строк; требуется отдельная проверка периода и дубликатов ЭМД')
    if any(r.get('reportingEntityId') == 'context:spassk-crb' for r in resolved) and any(r.get('oid') == parent_oid and not r.get('reportingEntityId') for r in resolved):
        raise ValueError('РКБ/Спасск: общий итог юридического лица нельзя складывать со строкой филиала')
    for row in resolved:
        key=row.get('reportingEntityId') or row.get('oid') or norm(row['name'])
        if key not in grouped:
            grouped[key]=row.copy()
        else:
            for field in ('count','volume'):
                if field in row: grouped[key][field]+=row[field]
        item=grouped[key]
        item['fact']=(item['count']/item['volume']*100 if item['volume'] else None) if 'volume' in item else item['count']
        if not item.get('oid') and is_external_source_name(item['name']): item['sourceStatus']='external_source'
    return list(grouped.values())


def previous_resolved(base, metric):
    return previous_rows_from_dataset({'rows':resolve_rows(base.get('rows',[]),metric)})


def is_external_source_name(name: str) -> bool:
    """Rows from providers outside the approved MO registry stay visible,
    but must not be interpreted as an unresolved state/municipal MO."""
    return bool(re.match(r'\s*(?:ООО|Общество\s+с\s+ограниченной\s+ответственностью|ЧУЗ|ФГБОУ|КГМА|НМЧУ)\b', str(name or ''), re.I))


def loose_source_key(value: str) -> str:
    """Conservative alias key used only to avoid duplicate no-row markers."""
    value = norm(value)
    value = re.sub(r'\bг\s*(?:казани|казань|н\s*челны|наб(?:ережные)?\s*челны)\b', '', value)
    replacements = {
        'дгп': 'детская городская поликлиника',
        'гп': 'городская поликлиника',
        'гб': 'городская больница',
        'гвв': 'госпиталь для ветеранов войн',
    }
    for short, full in replacements.items():
        value = re.sub(rf'\b{short}\b', full, value)
    return re.sub(r'\s+', ' ', value).strip()


def retain_no_source_rows(previous: dict[str, dict], rows: list[dict]) -> list[dict]:
    """Keep previously present MO as an explicit no-source-row status.

    A missing line is evidence about source coverage, not a zero fact.
    """
    present = {str(row.get("oid")) if row.get("oid") else norm(row.get("name")) for row in rows}
    present_loose = {loose_source_key(row.get("name")) for row in rows}
    for key, old in previous.items():
        old_name = old.get("name", "")
        if key in present or loose_source_key(old_name) in present_loose:
            continue
        rows.append({
            "name": old.get("name", "МО"), "oid": old.get("oid"),
            "fact": None, "count": None, "previous": old.get("fact"),
            "trend": None, "sourceStatus": "external_source" if old.get('sourceStatus')=='external_source' else "no_source_row",
            "sourceWarning": "Нет строки в актуальной выгрузке; значение не заменено нулём.",
        })
    return rows


def parse_iso(s: str | None) -> date | None:
    return date.fromisoformat(s) if s else None


def date_ru(d: date) -> str:
    return d.strftime("%d.%m.%Y")


def parse_ru_date(value: str) -> date:
    return datetime.strptime(value, "%d.%m.%Y").date()


def assert_cumulative_not_decreased(metric: str, previous_rows: list[dict], current_rows: list[dict]) -> None:
    previous_total = sum((row.get('count') or 0) for row in previous_rows)
    current_total = sum((row.get('count') or 0) for row in current_rows)
    if current_total < previous_total:
        raise ValueError(
            f'{metric}: накопительный итог снизился с {previous_total} до {current_total}; '
            'подтвердите состав источника и реорганизации МО'
        )


def archived_oids_for_date(value: date) -> set[str]:
    """Return predecessor OIDs archived by the single approved registry."""
    try:
        payload = json.loads((Path(__file__).resolve().parents[2] / "config/mo-reorganizations.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return set()
    out = set()
    for group in payload.get("groups", []):
        effective = group.get("effectiveDate")
        if not effective or value < date.fromisoformat(effective):
            continue
        out.update(str(item.get("oldOid")) for item in group.get("predecessors", []) if item.get("oldOid"))
    return out


def period_cumulative(d: date) -> str:
    return f"01.01–{date_ru(d)}"


def month_label(d: date) -> str:
    months = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"]
    return f"{months[d.month-1]} {d.year}"


def previous_month_label(d: date) -> str:
    y, m = (d.year - 1, 12) if d.month == 1 else (d.year, d.month - 1)
    return month_label(date(y, m, 1)).capitalize()


def is_full_month(d: date) -> bool:
    return d.day == calendar.monthrange(d.year, d.month)[1]


def current_label(d: date) -> str:
    return f"На {date_ru(d)[:5]}"


def source_period(path: Path, end: date, kind: str = "cumulative") -> str:
    text = path.name
    # Full dates in filenames, e.g. 07_09_2026_13_09_2026.
    full=[]
    for d,m,y in re.findall(r'(?<!\d)(\d{1,2})[._-](\d{1,2})[._-](20\d{2})(?!\d)', text):
        try: full.append(date(int(y),int(m),int(d)))
        except ValueError: pass
    if len(full) >= 2:
        start,end_date=min(full),max(full)
        return f"{date_ru(start)}–{date_ru(end_date)}"
    # Short date ranges without a year, e.g. 31_08_06_09 or 07.09 - 13.09.
    for pattern in [
        r'(?<!\d)(\d{1,2})[._](\d{1,2})[_-](\d{1,2})[._](\d{1,2})(?![._-]\d)',
        r'(?<!\d)(\d{1,2})[._](\d{1,2})\s*[-–]\s*(\d{1,2})[._](\d{1,2})(?![._-]\d)',
    ]:
        m=re.search(pattern,text)
        if not m: continue
        sd,sm,ed,em=map(int,m.groups())
        sy=end.year - (1 if sm > em else 0)
        try:
            start=date(sy,sm,sd); finish=date(end.year,em,ed)
            return f"{date_ru(start)}–{date_ru(finish)}"
        except ValueError:
            pass
    if kind == "weekly":
        # If the catalog has already established a non-standard explicit period
        # (for example a 4-day operational REMD slice), the caller should pass it
        # through rather than collapsing it to the end date. Filename parsing above
        # remains the preferred source when the range is encoded in the name.
        return date_ru(end)
    return period_cumulative(end)

def previous_fields(old: dict | None, same_cut: bool, current_fact):
    if not old:
        return None, None
    if same_cut:
        return old.get("previous"), old.get("trend")
    pv=old.get("fact")
    return pv, None if pv is None or current_fact is None else current_fact-pv


def previous_cut_metadata(base: dict, end: date) -> dict:
    same_cut = base.get("date") == date_ru(end)
    return {
        "previousDate": base.get("previousDate") if same_cut else base.get("date"),
        "previousPeriod": base.get("previousPeriod") if same_cut else base.get("period"),
    }


def previous_summary_metadata(base: dict, end: date) -> dict:
    """Carry numerator/denominator of the immediately previous comparable export.

    This is dataset-level metadata for cumulative shares. Missing components stay
    missing and are never reconstructed from the percentage alone.
    """
    same_cut = base.get("date") == date_ru(end)
    return {
        "previousNumerator": base.get("previousNumerator") if same_cut else base.get("numerator"),
        "previousDenominator": base.get("previousDenominator") if same_cut else base.get("denominator"),
    }


def previous_rows_from_dataset(ds: dict) -> dict[str, dict]:
    return {(str(r.get("oid")) if r.get("oid") else norm(r.get("name"))): r for r in ds.get("rows", [])}


def monthly_payload(previous_rows: dict[str, dict], current_rows: list[dict], d: date, unit: str = "%") -> dict:
    out = []
    for x in current_rows:
        k = str(x.get("oid")) if x.get("oid") else norm(x.get("name"))
        old = previous_rows.get(k)
        pv = old.get("fact") if old else None
        cq = x.get("quantity")
        if cq is None and x.get("count") is not None and x.get("volume") is not None:
            cq = f"{x['count']:,} / {x['volume']:,}".replace(",", " ")
        pq = None
        if old:
            if old.get("count") is not None and old.get("volume") is not None:
                pq = f"{old['count']:,} / {old['volume']:,}".replace(",", " ")
            else:
                pq = old.get("quantity")
        out.append({
            "name": x["name"], "oid": x.get("oid"), "june": pv, "july": x.get("fact"),
            "change": None if pv is None else x.get("fact") - pv,
            "juneQuantity": pq, "julyQuantity": cq,
        })
    current_keys = {str(x.get("oid")) if x.get("oid") else norm(x.get("name")) for x in current_rows}
    for key, old in previous_rows.items():
        if key not in current_keys:
            out.append({
                "name": old.get("name", "МО"), "oid": old.get("oid"),
                "june": old.get("fact"), "july": None, "change": None,
                "juneQuantity": old.get("quantity"), "julyQuantity": None,
                "sourceStatus": "no_source_row",
            })
    prev_end_month = d.month - 1 or 12
    prev_year = d.year if d.month > 1 else d.year - 1
    prev_end = date(prev_year, prev_end_month, calendar.monthrange(prev_year, prev_end_month)[1])
    return {"unit": unit, "previousLabel": current_label(prev_end), "currentLabel": current_label(d), "rows": out}


def _sheet(wb, preferred: Iterable[str]):
    for name in preferred:
        if name in wb.sheetnames:
            return wb[name]
    return wb.active


def parse_egpu(path: Path, col: int) -> list[dict]:
    wb = open_workbook(path, read_only=True, data_only=True)
    ws = _sheet(wb, ["Отчет", "Отчёт"])
    out = []
    for r in ws.iter_rows(min_row=4, values_only=True):
        if len(r) <= col or not r[2] or is_total(r[2]):
            continue
        den, num = n(r[4]), n(r[col])
        out.append({"name": str(r[2]), "oid": str(r[3] or ""), "fact": num / den * 100 if den else 0, "count": num, "volume": den})
    if not out:
        raise ValueError("ПР_2: не найдено строк данных")
    return out


def adapt_egpu(app: Path, source: Path, end: date, only_metric=None) -> AdapterResult:
    mo, details, oids, monthly = (load(app, x) for x in ["mo-data.json", "mo-details.json", "mo-detail-oids.json", "monthly-mo.json"])
    facts = {}
    for metric, col, title in [
        ("egpu", 5, "Доля заявлений на прикрепление с финальным статусом"),
        ("egpu2days", 6, "Доля заявлений на прикрепление, рассмотренных за 2 рабочих дня"),
    ]:
        if only_metric and metric!=only_metric: continue
        cur = parse_egpu(source, col)
        prev = previous_rows_from_dataset(mo.get(metric, {}))
        dn, do, rows = {}, {}, []
        same_cut = mo.get(metric, {}).get("date") == date_ru(end)
        for x in cur:
            old = prev.get(x["oid"] or norm(x["name"]))
            pv, trend = previous_fields(old, same_cut, x["fact"])
            row = {"name": x["name"], "oid": x["oid"], "fact": x["fact"], "count": x["count"],
                   "previous": pv, "trend": trend}
            rows.append(row)
            d = {"volume": x["volume"], "registered": x["count"]}
            dn[norm(x["name"])] = d
            if x["oid"]: do[x["oid"]] = d
        base = mo.get(metric, {})
        previous_date = base.get("previousDate") if same_cut else base.get("date")
        previous_period = base.get("previousPeriod") if same_cut else base.get("period")
        note = f"Оперативный накопительный срез на {date_ru(end)}. Отрицательные производные остатки источника не используются; отсутствие данных не заменяется нулём."
        current_numerator = sum(x["count"] for x in cur)
        current_denominator = sum(x["volume"] for x in cur)
        mo[metric] = {**base, "name": base.get("name", title), "date": date_ru(end), "period": period_cumulative(end),
                      "previousDate": previous_date, "previousPeriod": previous_period,
                      **previous_summary_metadata(base, end),
                      "numerator": current_numerator, "denominator": current_denominator, "note": note,
                      "rows": retain_no_source_rows(prev, rows)}
        details[metric], oids[metric] = dn, do
        if is_full_month(end):
            monthly[metric] = monthly_payload(prev, cur, end)
        facts[metric] = {"rows": len(rows), "numerator": sum(x["count"] for x in cur), "denominator": sum(x["volume"] for x in cur)}
    for name, data in [("mo-data.json", mo), ("mo-details.json", details), ("mo-detail-oids.json", oids), ("monthly-mo.json", monthly)]: save(app, name, data)
    return AdapterResult("core_monthly", ["egpu_attachment"], "PASS", ["mo-data.json","mo-details.json","mo-detail-oids.json","monthly-mo.json"], [source.name], facts, [], [])


def parse_hospital_cases(path: Path) -> list[dict]:
    """Self-contained hospital export: D denominator, E+F numerator."""
    wb = open_workbook(path, read_only=True, data_only=True)
    ws = _sheet(wb, ["Лист3", "2", "v2"])
    out = []
    for r in ws.iter_rows(min_row=6, values_only=True):
        if len(r) < 6 or not r[1] or not r[2] or is_total(r[1]):
            continue
        if r[3] is None:
            raise ValueError('Госпитализации: отсутствует количество случаев в столбце D')
        volume, inpatient, maternity = n(r[3]), n(r[4]), n(r[5])
        out.append({"name": str(r[1]), "oid": str(r[2]), "volume": volume,
                    "inpatient": inpatient, "maternity": maternity,
                    "count": inpatient + maternity})
    if not out:
        raise ValueError("Госпитализации: не найдено строк D/E/F с OID")
    return out


def parse_remd_hospital_numerators(path: Path) -> dict[str, dict]:
    """REMD numerator: maternity discharge + inpatient discharge summaries."""
    wb = open_workbook(path, read_only=True, data_only=True)
    ws = _sheet(wb, ["Отчет РЭМД по МО", "Отчёт РЭМД по МО"])
    out: dict[str, dict] = {}
    for r in ws.iter_rows(min_row=8, values_only=True):
        if len(r) < 11 or not r[1] or not r[2]:
            continue
        oid = str(r[2])
        maternity, inpatient = n(r[9]), n(r[10])
        item = out.setdefault(oid, {"name": str(r[1]), "maternity": 0, "inpatient": 0, "count": 0})
        item["maternity"] += maternity
        item["inpatient"] += inpatient
        item["count"] += maternity + inpatient
    if not out:
        raise ValueError("РЭМД: не найдено строк для выписных эпикризов")
    return out


def adapt_hospital(app: Path, source: Path, end: date, remd_source: Path | None = None) -> AdapterResult:
    mo, details, oids, monthly = (load(app, x) for x in ["mo-data.json", "mo-details.json", "mo-detail-oids.json", "monthly-mo.json"])
    hospital_rows = parse_hospital_cases(source)
    # Multiple departments can share one legal MO OID. Sum both components
    # before joining, otherwise the last numerator is reused for each row.
    grouped = {}
    for item in hospital_rows:
        if item["oid"] not in grouped:
            grouped[item["oid"]] = item.copy()
        else:
            for field in ("volume", "count", "inpatient", "maternity"):
                grouped[item["oid"]][field] += item[field]
    denominators = list(grouped.values())
    numerators = grouped
    base = mo.get("hospital", {})
    prev = previous_rows_from_dataset(base)
    same_cut = base.get("date") == date_ru(end)
    # The current production baseline is the first cut after the REMD numerator
    # correction. It stays non-comparable with the legacy calculation. Once a
    # later cut arrives, the immediately preceding corrected cut becomes a valid
    # comparison baseline and its components are carried forward.
    corrected_baseline_exists = bool(base.get("sourceNumerator") and base.get("sourceDenominator"))
    comparable_to_previous = same_cut and not base.get("comparisonReset", False) or (not same_cut and corrected_baseline_exists)
    rows, dn, do = [], {}, {}
    matched = 0
    numerator_total = 0
    denominator_total = 0
    for item in denominators:
        oid = item["oid"]
        denominator_total += item["volume"]
        num = numerators.get(oid)
        old = prev.get(oid)
        if num is None:
            row = {
                "name": item["name"], "oid": oid, "fact": None, "count": None,
                "previous": None, "trend": None, "sourceStatus": "no_source_row",
                "sourceWarning": "Нет строки МО в источнике числителя РЭМД ЕГИСЗ; значение не заменено нулём.",
            }
            detail = {"volume": item["volume"], "registered": None}
        else:
            matched += 1
            count = num["count"]
            numerator_total += count
            fact = count / item["volume"] * 100 if item["volume"] else None
            if comparable_to_previous:
                pv, trend = previous_fields(old, same_cut, fact)
            else:
                # Первый срез после исправления источника не сравнивается со старой методикой.
                pv, trend = None, None
            row = {
                "name": item["name"], "oid": oid, "fact": fact, "count": count,
                "previous": pv, "trend": trend,
            }
            detail = {
                "volume": item["volume"], "registered": count,
                "inpatient": num["inpatient"], "maternity": num["maternity"],
            }
        rows.append(row)
        dn[norm(item["name"])] = detail
        do[oid] = detail
    if comparable_to_previous:
        previous_meta = {**previous_cut_metadata(base, end), **previous_summary_metadata(base, end)}
    else:
        previous_meta = {
            "previousDate": base.get("previousDate") if same_cut else None,
            "previousPeriod": base.get("previousPeriod") if same_cut else None,
            "previousNumerator": base.get("previousNumerator") if same_cut else None,
            "previousDenominator": base.get("previousDenominator") if same_cut else None,
        }
    comparison_reset = base.get("comparisonReset", True) if same_cut else not corrected_baseline_exists
    mo["hospital"] = {
        **base,
        "date": date_ru(end),
        "period": period_cumulative(end),
        **previous_meta,
        "numerator": numerator_total,
        "denominator": denominator_total,
        "fact": (numerator_total / denominator_total * 100 if denominator_total else None),
        "comparisonReset": comparison_reset,
        "note": "Числитель — столбцы E+F, знаменатель — столбец D одного отчёта ГИС по госпитализациям. Строка OID 1094 названа в отчёте РКБ МЗ РТ; раздельного факта центральной больницы и Спасской ЦРБ нет.",
        "source": "ГИС ЭЗ РТ: отчёт по госпитализациям v2, столбцы E+F / D",
        "sourceNumerator": source.name,
        "sourceDenominator": source.name,
        "rows": retain_no_source_rows(prev, rows),
    }
    details["hospital"], oids["hospital"] = dn, do
    # Неполный сентябрьский срез не заменяет месячный августовский набор.
    if is_full_month(end):
        current = [
            {"name": r["name"], "oid": r["oid"], "fact": r["fact"], "count": r["count"], "volume": do[r["oid"]]["volume"]}
            for r in rows if r.get("fact") is not None
        ]
        monthly["hospital"] = monthly_payload(prev, current, end)
    for name, data in [("mo-data.json",mo),("mo-details.json",details),("mo-detail-oids.json",oids),("monthly-mo.json",monthly)]:
        save(app,name,data)
    warnings = []
    if matched != len(denominators):
        warnings.append(f"В РЭМД сопоставлено {matched} из {len(denominators)} МО знаменателя; отсутствующие строки не заменены нулём.")
    status = "WARNING" if warnings else "PASS"
    return AdapterResult(
        "hospital_pair", ["hospital_cases", "elmk"], status,
        ["mo-data.json","mo-details.json","mo-detail-oids.json","monthly-mo.json"],
        [source.name],
        {"rows": len(rows), "matched": matched, "numerator": numerator_total, "denominator": denominator_total,
         "fact": (numerator_total / denominator_total * 100 if denominator_total else None)},
        warnings, []
    )

def parse_ambulatory_cases(path: Path) -> list[dict]:
    wb = open_workbook(path, read_only=True, data_only=True)
    out = []
    missing = []
    for r in wb.active.iter_rows(min_row=5, values_only=True):
        if len(r) < 4 or not r[0] or not r[1] or is_total(r[0]):
            continue
        if r[2] is not None and r[3] is None:
            missing.append((str(r[0]), str(r[1]), n(r[2])))
            continue
        denominator, numerator = n(r[2]), n(r[3])
        out.append({"name": str(r[0]), "oid": str(r[1]), "fact": numerator / denominator * 100 if denominator else 0, "count": numerator, "volume": denominator})
    blocking = [(name, oid, volume) for name, oid, volume in missing if not is_external_source_name(name)]
    if blocking:
        raise ValueError(f"Амбулаторный эпикриз: пустой числитель у {len(blocking)} строк при {sum(volume for _, _, volume in blocking)} случаях знаменателя; нулём не заменяется. OID: {', '.join(oid for _, oid, _ in blocking[:5])}")
    if not out:
        raise ValueError("Амбулаторный эпикриз: не найдено строк данных")
    return out


def adapt_hospital_count(app: Path, source: Path, end: date) -> AdapterResult:
    """Absolute case count from D, independently of discharge SEMD in E/F."""
    items = parse_hospital_cases(source)
    grouped = {}
    seen = set()
    for item in items:
        identity = (item['oid'], item['name'], item['volume'], item['inpatient'], item['maternity'])
        if identity in seen:
            raise ValueError('Госпитализации: повтор идентичной строки источника')
        seen.add(identity)
        if item['oid'] not in grouped:
            grouped[item['oid']] = {**item, 'sourceRows': 1}
        else:
            grouped[item['oid']]['volume'] += item['volume']
            grouped[item['oid']]['sourceRows'] += 1
    operational = load(app, 'operational-mo.json')
    base = operational.get('hospitalCount', {})
    previous = previous_rows_from_dataset(base)
    same_cut = base.get('date') == date_ru(end)
    rows = []
    for item in grouped.values():
        count = item['volume']
        old = previous.get(item['oid'])
        pv, trend = previous_fields(old, same_cut, count)
        rows.append({'name': item['name'], 'oid': item['oid'], 'fact': count,
                     'count': count, 'previous': pv, 'trend': trend, 'sourceRows': item['sourceRows']})
    rows = retain_no_source_rows(previous, rows)
    if same_cut:
        for row in rows:
            old = previous.get(row.get("oid"))
            if row.get("fact") is None and old:
                row["previous"] = old.get("previous")
    total = sum(item['volume'] for item in items)
    operational['hospitalCount'] = {
        **base, 'name': base.get('name', 'Количество госпитализаций'), 'plan': None,
        'unit': '', 'mode': 'count', 'date': date_ru(end), 'period': period_cumulative(end),
        **previous_cut_metadata(base, end), 'source': source.name, 'total': total,
        'note': 'Количество завершённых случаев стационарной помощи: столбец D отчёта по госпитализациям. Столбцы E и F содержат СЭМД и в количество случаев не суммируются.',
        'rows': rows,
    }
    save(app, 'operational-mo.json', operational)
    changed = ['operational-mo.json']
    if is_full_month(end):
        monthly = load(app, 'monthly-mo.json')
        monthly['hospitalCount'] = monthly_payload(previous, rows, end, unit='')
        save(app, 'monthly-mo.json', monthly)
        changed.append('monthly-mo.json')
    return AdapterResult('hospital_count', ['hospital_cases'], 'PASS', changed, [source.name],
                         {'sourceRows': len(items), 'organizations': len(grouped), 'total': total}, [], [])


def adapt_ambulatory_cases(app: Path, source: Path, end: date) -> AdapterResult:
    mo, details, oids, monthly = (load(app, x) for x in ["mo-data.json", "mo-details.json", "mo-detail-oids.json", "monthly-mo.json"])
    raw_current = parse_ambulatory_cases(source)
    base = mo.get("ambulatoryCase", {})
    previous = previous_rows_from_dataset(base)
    same_cut = base.get("date") == date_ru(end)

    # The source can contain multiple subdivisions of one private provider
    # with the same legal OID. Keep their entire numerator and denominator
    # but expose one organization row and one OID detail, never last-row-wins.
    grouped = {}
    for item in raw_current:
        oid = item["oid"]
        if oid not in grouped:
            grouped[oid] = {**item, "sourceRows": 1, "sourceNames": [item["name"]]}
            continue
        agg = grouped[oid]
        if is_external_source_name(agg["name"]) != is_external_source_name(item["name"]):
            raise ValueError(f"Амбулаторный эпикриз: OID {oid} одновременно у внешней и внутренней МО")
        agg["count"] += item["count"]
        agg["volume"] += item["volume"]
        agg["sourceRows"] += 1
        if item["name"] not in agg["sourceNames"]:
            agg["sourceNames"].append(item["name"])
        agg["fact"] = agg["count"] / agg["volume"] * 100 if agg["volume"] else 0

    previous_oid_counts = {}
    for old_row in base.get("rows", []):
        old_oid = old_row.get("oid")
        if old_oid:
            previous_oid_counts[old_oid] = previous_oid_counts.get(old_oid, 0) + 1

    rows, details_by_name, details_by_oid = [], {}, {}
    for item in grouped.values():
        oid = item["oid"]
        # When the previous slice itself had duplicate OIDs, its last row
        # was not a legal-organization total. Reset that row's comparison.
        old = previous.get(oid) if previous_oid_counts.get(oid, 0) == 1 else None
        previous_fact = (old.get("previous") if same_cut else old.get("fact")) if old else None
        trend = item["fact"] - previous_fact if previous_fact is not None and item["fact"] is not None else None
        row = {"name": item["name"], "oid": oid, "fact": item["fact"], "count": item["count"],
               "previous": previous_fact, "trend": trend}
        if item["sourceRows"] > 1:
            row["sourceRows"] = item["sourceRows"]
            row["sourceNames"] = item["sourceNames"]
        if any(is_external_source_name(name) for name in item["sourceNames"]):
            row["sourceStatus"] = "external_source"
        rows.append(row)
        detail = {"volume": item["volume"], "registered": item["count"]}
        for source_name in item["sourceNames"]:
            details_by_name[norm(source_name)] = detail
        details_by_oid[oid] = detail

    current_numerator = sum(item["count"] for item in grouped.values())
    current_denominator = sum(item["volume"] for item in grouped.values())
    mo["ambulatoryCase"] = {**base, "date": date_ru(end), "period": period_cumulative(end),
                            **previous_cut_metadata(base, end), **previous_summary_metadata(base, end),
                            "numerator": current_numerator, "denominator": current_denominator,
                            "fact": current_numerator / current_denominator * 100 if current_denominator else None,
                            "source": f"ГИС ЭЗ РТ: эпикризы по законченному амбулаторному случаю на {date_ru(end)}",
                            "rows": retain_no_source_rows(previous, rows)}
    details["ambulatoryCase"], oids["ambulatoryCase"] = details_by_name, details_by_oid
    if is_full_month(end):
        monthly["ambulatoryCase"] = monthly_payload(previous, list(grouped.values()), end)
    for name, data in [("mo-data.json", mo), ("mo-details.json", details), ("mo-detail-oids.json", oids), ("monthly-mo.json", monthly)]:
        save(app, name, data)
    return AdapterResult("core_monthly", ["ambulatory_cases"], "PASS",
                         ["mo-data.json", "mo-details.json", "mo-detail-oids.json", "monthly-mo.json"],
                         [source.name], {"rows": len(rows), "sourceRows": len(raw_current),
                                         "mergedOids": sum(1 for item in grouped.values() if item["sourceRows"] > 1),
                                         "numerator": current_numerator, "denominator": current_denominator}, [], [])


def parse_certificates(path: Path, end: date | None = None, metric: str | None = None) -> list[dict]:
    """When a reporting cutoff is supplied, use an explicitly labelled event date.

    Do not infer event dates from the file name, export date, issue date or
    an unlabelled cell. Ambiguous/missing dates block this source, not a zero.
    """
    wb = open_workbook(path, read_only=True, data_only=True)
    ws = wb.active
    g = defaultdict(lambda: [0, 0])
    seen = set()
    event_col = None
    event_prefixes = {
        "birth": ("дата рождения", "дата события"),
        "death": ("дата смерти", "дата события"),
    }.get(metric, ("дата рождения", "дата смерти", "дата события"))
    try:
        for index, r in enumerate(ws.iter_rows(values_only=True), 1):
            if len(r) < 4:
                continue
            headers = [i for i, v in enumerate(r) if isinstance(v, str)
                       and any(norm(v) == p or norm(v).startswith(p + " ") for p in event_prefixes)]
            if headers:
                if len(headers) != 1 or (event_col is not None and event_col != headers[0]):
                    raise ValueError("Свидетельства: неоднозначная колонка даты события")
                event_col = headers[0]
                continue
            name = str(r[0] or "").strip()
            number = str(r[1] or "").strip()
            state = str(r[3] or "").strip()
            if not name or not number or is_total(name) or name.startswith(("Учреждение", "Где в столбце")):
                continue
            if norm(number) in {"номер", "номер свидетельства", "серия и номер свидетельства"}:
                continue
            if end is not None:
                if event_col is None:
                    raise ValueError("Свидетельства: не подтверждена колонка даты события; требуется сверка заголовка исходного отчёта")
                value = r[event_col] if event_col < len(r) else None
                if isinstance(value, datetime):
                    event = value.date()
                elif isinstance(value, date):
                    event = value
                elif isinstance(value, str):
                    event = None
                    for pattern in ("%d.%m.%Y", "%d.%m.%Y %H:%M:%S", "%d.%m.%Y %H:%M", "%Y-%m-%d"):
                        try:
                            event = datetime.strptime(value.strip(), pattern).date()
                            break
                        except ValueError:
                            pass
                else:
                    event = None
                if event is None:
                    raise ValueError(f"Свидетельства: дата события не определена в строке {index}")
                if event < date(end.year, 1, 1) or event > end:
                    continue
            if number in seen:
                raise ValueError("Дубль свидетельства в выбранном периоде")
            seen.add(number)
            g[name][0] += 1
            g[name][1] += int(state.casefold() == "зарегистрирован")
    finally:
        wb.close()
    out = [{"name": name, "fact": num / den * 100, "count": num, "volume": den}
           for name, (den, num) in g.items()]
    if not out:
        raise ValueError("Свидетельства: не найдено строк данных в выбранном периоде")
    return out


def adapt_certificates(app: Path, source: Path, end: date, metric: str, family: str, *, accepted_report_period=False) -> AdapterResult:
    mo,details,monthly=(load(app,x) for x in ["mo-data.json","mo-details.json","monthly-mo.json"])
    raw = parse_certificates(source, None if accepted_report_period else end, metric)
    if metric == "death":
        # The source identifies the Kazan branch explicitly.  Do not let the
        # similarly named Naberezhnye Chelny organization inherit its cases.
        for item in raw:
            if norm(item.get("name")) in {"городская поликлиника №7 г казани", "городская поликлиника №7 г казань"}:
                item["name"] = 'ГАУЗ "Городская поликлиника №7" г.Казани'
            elif norm(item.get("name")) == "городская поликлиника №7":
                # The existing source-name convention assigns this unqualified
                # legal name to Kazan; Chelny has a distinct OID and alias.
                item["name"] = 'ГАУЗ "Городская поликлиника №7" г.Казани'
    base = mo.get(metric, {})
    history_path = app / "operational-history.json"
    candidates = [base, *(load(app, "operational-history.json").get(metric, []) if history_path.exists() else [])]
    # The 30 November-labelled source included December events. Its original
    # rows remain available for coverage auditing but never serve as a previous
    # November comparator.
    contaminated = {"birth": (29355, 29397), "death": (37778, 38085)}
    def comparable_cut(cut):
        if not cut.get("date"):
            return False
        if cut.get("date") == "30.11.2026" and (cut.get("numerator"), cut.get("denominator")) == contaminated.get(metric):
            return False
        try:
            return parse_ru_date(cut["date"]) < end
        except ValueError:
            return False
    comparable = [cut for cut in candidates if comparable_cut(cut)]
    previous_base = max(comparable, key=lambda cut: parse_ru_date(cut["date"])) if comparable else {}
    cur = source_rows(raw, metric)
    prev = previous_resolved(previous_base, metric)
    rows = []
    dn = {}
    if previous_base:
        assert_cumulative_not_decreased(metric, list(prev.values()), cur)
    for x in cur:
        old=prev.get(x.get('oid') or norm(x["name"]))
        previous=old.get("fact") if old else None
        trend=None if previous is None or x["fact"] is None else x["fact"]-previous
        row={"name":x["name"],"oid":x.get('oid'),"fact":x["fact"],"count":x["count"],"previous":previous,"trend":trend}
        if is_external_source_name(x["name"]) or norm(x["name"]) == "спасская црб":
            row["sourceStatus"]="external_source"
            row["sourceWarning"]="Строка источника не сопоставлена с утверждённым OID; не включена в рейтинг МО."
        rows.append(row)
        dn[norm(x["name"]) ]={"volume":x["volume"],"registered":x["count"]}
    total=sum(x["volume"] for x in cur); num=sum(x["count"] for x in cur)
    final_rows=retain_no_source_rows(previous_resolved(base, metric), rows)
    if metric == "death":
        chelny_oid="1.2.643.5.1.13.13.12.2.16.1115"
        if not any(row.get("oid") == chelny_oid for row in final_rows):
            final_rows.append({"name": "ГП №7 г.Наб.Челны", "oid": chelny_oid,
                "fact": None, "count": None, "previous": None, "trend": None,
                "sourceStatus": "no_source_row",
                "sourceWarning": "Нет данных в актуальной выгрузке по ГП №7 Набережных Челнов; случаи не подтверждены, значение не заменено нулём."})
    mo[metric]={**base,"date":date_ru(end),"period":period_cumulative(end),
                **previous_cut_metadata(previous_base,end),**previous_summary_metadata(previous_base,end),
                "numerator":num,"denominator":total,"rows":final_rows}; details[metric]=dn
    # Only the previous calendar month-end is a valid comparator for the closed month.
    if is_full_month(end):
        previous_month_end = end.replace(day=1).toordinal() - 1
        previous_month_date = date.fromordinal(previous_month_end)
        comparator = next((cut for cut in comparable if cut.get("date") == date_ru(previous_month_date)), None)
        monthly[metric] = monthly_payload(previous_resolved(comparator, metric) if comparator else {}, cur, end)
    mo[metric]["note"] = ("ГИС ЭЗ РТ; весь согласованный отчёт за 01.01–" + date_ru(end) + ". Уникальные номера свидетельств, статус «Зарегистрирован». Дата выдачи не подменяет дату события или среза.") if accepted_report_period else "ГИС ЭЗ РТ; включены только записи по явно указанной дате события до конца отчётного периода включительно. Уникальные номера свидетельств, статус «Зарегистрирован». Дата формирования файла не заменяет период."
    for name,data in [("mo-data.json",mo),("mo-details.json",details),("monthly-mo.json",monthly)]:save(app,name,data)
    return AdapterResult("core_monthly",[family],"PASS",["mo-data.json","mo-details.json","monthly-mo.json"],[source.name],{"rows":len(rows),"numerator":num,"denominator":total,"fact":num/total*100 if total else None},[],[])


def parse_max(path: Path, col: int) -> list[dict]:
    """Read MAX by column headings, including exports with an inserted OID."""
    wb = open_workbook(path, read_only=True, data_only=True)
    try:
        ws = _sheet(wb, ["Лист1", "1"])
        rows = ws.iter_rows(values_only=True)
        for header in rows:
            headings = [norm(v) for v in header]
            if ("наименование мо" in headings and
                "количество проведенных тмк" in headings and
                "количество закрытых элн по мах" in headings):
                break
        else:
            raise ValueError("MAX: не найдены заголовки основного листа")
        name_col = headings.index("наименование мо")
        oid_col = headings.index("oid") if "oid" in headings else None
        value_col = headings.index("количество проведенных тмк" if col == 3 else "количество закрытых элн по мах")
        out, totals = [], []
        for row in rows:
            name = row[name_col] if len(row) > name_col else None
            if not name: continue
            value = row[value_col] if len(row) > value_col else None
            if is_total(name):
                if value is not None: totals.append(n(value))
                continue
            if value is None:
                raise ValueError(f"MAX: отсутствует значение для МО {name}")
            if not isinstance(value, (int, float)) or value < 0:
                raise ValueError(f"MAX: некорректное значение для МО {name}")
            item = {"name": str(name), "fact": n(value), "count": n(value)}
            if oid_col is not None and row[oid_col]: item["oid"] = str(row[oid_col])
            out.append(item)
        if not out: raise ValueError("ТМК_МАХ: не найдено строк данных")
        if totals and any(total != sum(r["count"] for r in out) for total in totals):
            raise ValueError("MAX: строка Итого не равна сумме МО")
        return out
    finally:
        wb.close()


def adapt_max(app: Path, source: Path, end: date, only_metric=None, *, december_only=False) -> AdapterResult:
    operational,monthly=(load(app,x) for x in ["operational-mo.json","monthly-mo.json"]); facts={}
    for metric,col in [("tmkMaxCount",3),("elnMaxCount",4)]:
        if only_metric and metric!=only_metric: continue
        base=operational.get(metric,{})
        cur=source_rows(parse_max(source,col),metric)
        reset=december_only and not str(base.get('period','')).startswith('01.12')
        prev=previous_resolved(base,metric) if not reset else {}; rows=[]
        if not reset and base.get('date') and end > parse_ru_date(base['date']):
            assert_cumulative_not_decreased(metric, list(prev.values()), cur)
        same_cut=base.get("date")==date_ru(end)
        for x in cur:
            old=prev.get(x.get('oid') or norm(x["name"])); pv,trend=previous_fields(old,same_cut,x["fact"]); rows.append({**x,"previous":pv,"trend":trend})
        final_rows = retain_no_source_rows(prev, rows)
        if "спасская црб" in {loose_source_key(row.get("name")) for row in rows}:
            # Approved MAX source convention: this label is the contextual
            # Spassk row, not a second line in addition to РКБ МЗ РТ.
            final_rows = [row for row in final_rows if not (row.get("sourceStatus") == "no_source_row" and "ркб мз рт" in norm(row.get("name")))]
        operational[metric]={**base,"date":date_ru(end),"period":f"01.12–{date_ru(end)}" if december_only else period_cumulative(end),
            "previousDate": None if reset else base.get("previousDate") if same_cut else base.get("date"),
            "previousPeriod": None if reset else base.get("previousPeriod") if same_cut else base.get("period"),
            "rows":final_rows}
        if december_only:
            operational[metric]["periodKind"]="operational"
            operational[metric]["note"]="ГИС ЭЗ РТ, СЭМД 40: только декабрьский факт. Сравнение только с предыдущей декабрьской выгрузкой."
            if reset: operational[metric]["comparisonReset"]=True
            else: operational[metric].pop("comparisonReset",None)
        if is_full_month(end): monthly[metric]=monthly_payload(prev,cur,end,"count")
        facts[metric]={"rows":len(rows),"total":sum(x["count"] for x in cur)}
    save(app,"operational-mo.json",operational);save(app,"monthly-mo.json",monthly)
    return AdapterResult("core_monthly",["max_tmk_eln"],"PASS",["operational-mo.json","monthly-mo.json"],[source.name],facts,[],[])


def parse_errors(path: Path) -> dict:
    """Parse the REMD rejection report without losing the source MO fields.

    Category aggregation remains identical to the legacy import: description
    (or message code when description is blank) + weighted ``Количество``.
    Organization attribution is independent from the dashboard MO registry: a
    source OID or a usable source MO name is enough to consider an error
    attributed. Registry matching is used only to choose an approved display
    name when possible.
    """
    wb = open_workbook(path, read_only=True, data_only=True)
    ws = wb.active
    categories = Counter()
    organizations: dict[str, dict] = {}
    unassigned = Counter()
    source_rows = 0
    attributed_rows = 0

    for r in ws.iter_rows(min_row=7, values_only=True):
        if len(r) <= 9 or is_total(r[0]) or is_total(r[2]):
            continue
        count = n(r[9])
        # Count every actual error row. When both source MO identifiers are
        # absent, preserve it explicitly as "МО не определена" instead of
        # silently dropping it from the completeness check.
        if count <= 0:
            continue
        category = str(r[8] or r[7] or "Без описания").strip()
        oid = str(r[1] or "").strip()
        source_name = str(r[2] or "").strip()
        categories[category] += count
        source_rows += 1

        if oid or source_name:
            key = f"oid:{oid}" if oid else f"name:{norm(source_name)}"
            item = organizations.setdefault(key, {
                "key": key, "oid": oid or None, "sourceName": source_name or None,
                "count": 0, "rows": 0, "categories": Counter(),
            })
            item["count"] += count
            item["rows"] += 1
            item["categories"][category] += count
            attributed_rows += 1
        else:
            unassigned[category] += count

    if not categories:
        raise ValueError("Отказы РЭМД: не найдено категорий")
    return {
        "categories": categories, "organizations": organizations,
        "unassigned": unassigned, "sourceRows": source_rows,
        "attributedRows": attributed_rows,
    }


def adapt_errors(app: Path, source: Path, end: date, start: date | None = None) -> AdapterResult:
    parsed = parse_errors(source)
    counts: Counter = parsed["categories"]
    total = sum(counts.values())

    registry = load(app, "mo-registry.json")
    by_oid = {str(x.get("oid")): x for x in registry.get("organizations", []) if x.get("oid")}
    organizations = []
    registry_matched_errors = 0
    for raw in parsed["organizations"].values():
        reg = by_oid.get(str(raw.get("oid"))) if raw.get("oid") else None
        if reg:
            registry_matched_errors += raw["count"]
        display_name = (reg or {}).get("shortName") or (reg or {}).get("name") or raw.get("sourceName") or raw.get("oid") or "МО не определена"
        category_rows = [{"name": k, "count": v} for k, v in raw["categories"].most_common()]
        organizations.append({
            "key": raw["key"], "oid": raw.get("oid"), "name": display_name,
            "sourceName": raw.get("sourceName"), "count": raw["count"],
            "topCategories": category_rows[:3], "categories": category_rows,
        })
    organizations.sort(key=lambda x: (-x["count"], x["name"]))

    unassigned: Counter = parsed["unassigned"]
    unassigned_errors = sum(unassigned.values())
    attributed_errors = total - unassigned_errors
    coverage = attributed_errors / total * 100 if total else 100.0
    registry_coverage = registry_matched_errors / total * 100 if total else 100.0
    period = f"{date_ru(start)}–{date_ru(end)}" if start else source_period(source, end, "weekly")
    breakdown = {
        "status": "available", "sourcePeriod": period,
        "totalErrors": total, "attributedErrors": attributed_errors,
        "unassignedErrors": unassigned_errors, "coveragePercent": coverage,
        "sourceRows": parsed["sourceRows"], "attributedRows": parsed["attributedRows"],
        "organizationCount": len(organizations),
        "registryMatchedErrors": registry_matched_errors,
        "registryCoveragePercent": registry_coverage,
        "organizations": organizations,
        "unassignedCategories": [{"name": k, "count": v} for k, v in unassigned.most_common()],
    }

    cumulative = start is not None and start.month == 1 and start.day == 1
    target = "error-cumulative.json" if cumulative else "error-categories.json"
    payload = load(app, target)
    payload.update({
        "total": total, "period": period, "share": None,
        "shareDate": date_ru(end),
        "shareSource": "Доля не рассчитана: в выгрузке отказов отсутствует знаменатель всех обработанных запросов",
        "successfulRequests": None,
        "items": [{"name": k, "count": v} for k, v in counts.most_common()],
        "organizationBreakdown": breakdown,
    })
    if cumulative:
        payload["periodKind"] = "cumulative"
    save(app, target, payload)
    # Keep the standalone drill-down payload in sync with the category payload.
    # The UI imports both files and must never present an August organisation
    # breakdown next to a newer operational total.
    if not cumulative:
        save(app, "error-organizations.json", breakdown)
    warnings = []
    if unassigned_errors:
        warnings.append(f"МО не определена для {unassigned_errors} ошибок ({100-coverage:.2f}%)")
    return AdapterResult(
        "errors", ["remd_errors"], "PASS", [target] if cumulative else [target, "error-organizations.json"], [source.name],
        {"errors": total, "categories": len(payload["items"]),
         "organizations": len(organizations), "attributedErrors": attributed_errors,
         "unassignedErrors": unassigned_errors, "coveragePercent": coverage},
        warnings, [],
    )


SPECIALTIES={"Акушер-гинеколог":"doctor500_obgyn","Врач общей практики":"doctor500_gp","Кардиолог":"doctor500_cardiologist","Онколог":"doctor500_oncologist","Офтальмолог":"doctor500_ophthalmologist","Педиатр":"doctor500_pediatrician","Стоматолог":"doctor500_dentist","Терапевт":"doctor500_therapist","Хирург":"doctor500_surgeon"}

def parse_physicians(path: Path, registry_path: Path, only_metric=None, audit_out=None) -> dict:
    wb=open_workbook(path,read_only=True,data_only=True); registry=json.loads(registry_path.read_text(encoding="utf-8"))["organizations"]; roids={str(x["oid"]) for x in registry}
    all_rows=[r for r in wb["Все врачи_Детализация по МО"].iter_rows(values_only=True) if r[0]=="Республика Татарстан" and r[1]]
    specialty_rows=[r for r in wb["Врачи по спец-тям_По МО"].iter_rows(min_row=9,values_only=True) if r[0]=="Республика Татарстан" and r[1] and r[4] in SPECIALTIES]
    if only_metric:
        specialty_rows=[r for r in specialty_rows if SPECIALTIES[r[4]]==only_metric]
        if only_metric.startswith('doctor500_'): all_rows=[]
        elif only_metric=='doctorsLevel3': all_rows=[r for r in all_rows if r[3]=='III уровень']
    unmatched=({str(r[1]) for r in all_rows}|{str(r[1]) for r in specialty_rows})-roids
    if unmatched: raise ValueError(f"Врачи: неизвестные OID {sorted(unmatched)[:10]}")
    for r in specialty_rows:
        den,signed,under,between,over=map(n,r[5:10])
        if signed!=under+between+over or signed>den: raise ValueError(f"Врачи: категории не сходятся {r[1]} {r[4]}")
        if len(r)>13 and r[13] is not None and not math.isclose(float(r[13]),over/den*100 if den else 0,abs_tol=0.01): raise ValueError(f"Врачи: доля источника не сходится {r[1]} {r[4]}")
    def mk(rows,numi,deni):
        return [{"name":str(r[2]),"oid":str(r[1]),"fact":n(r[numi])/n(r[deni])*100 if n(r[deni]) else 0,"count":n(r[numi]),"volume":n(r[deni])} for r in rows]
    out={"doctorsAll":mk(all_rows,6,4),"doctorsLevel3":mk([r for r in all_rows if r[3]=="III уровень"],6,4)}
    for sp,key in SPECIALTIES.items(): out[key]=mk([r for r in specialty_rows if r[4]==sp],9,5)
    if "Врачи по спец-тям_По субъекту" in wb.sheetnames:
        subject=wb["Врачи по спец-тям_По субъекту"]
        subject_values={str(r[1]):(n(r[2]),n(r[6])) for r in subject.iter_rows(min_row=10,values_only=True) if r[0]=="Республика Татарстан" and r[1] in SPECIALTIES}
        for sp,key in SPECIALTIES.items():
            if sp not in subject_values or (only_metric and key!=only_metric): continue
            expected=subject_values[sp]; actual=(sum(x["volume"] for x in out[key]),sum(x["count"] for x in out[key]))
            if expected!=actual: raise ValueError(f"Врачи: региональная сверка не сходится {sp}: {expected} != {actual}")
    # Quality control only: compare aggregated physician results with the
    # worker-OID detail, but NEVER recalculate approved numerator/denominator.
    # Differences in the FRMR population / eligibility require manual review.
    detail_sheet = wb["Все врачи_Детализация по врачам"] if "Все врачи_Детализация по врачам" in wb.sheetnames else None
    audit = reconcile_physician500_detail(
        detail_sheet.iter_rows(min_row=8, values_only=True) if detail_sheet else None,
        out,
    )
    if audit_out is not None:
        audit_out.update(audit)
    return {k:v for k,v in out.items() if not only_metric or k==only_metric}


def adapt_physicians(app: Path, source: Path, end: date, registry_path: Path, only_metric=None) -> AdapterResult:
    # «500+» — месячный показатель. Неполный календарный месяц разрешён
    # только как отдельный недельный контроль раздела 02 и не меняет
    # утверждённые августовские datasets/rating.
    if not is_full_month(end):
        physician_audit = {}
        current = parse_physicians(source, registry_path, only_metric, physician_audit)
        if not any(current.values()):
            raise ValueError(
                "Выгрузка врачей не содержит детализации ни по одной МО/специальности "
                "(в итогах источника нули); прежний оперативный срез сохранён"
            )
        facts = {
            metric: {
                "numerator": sum(row["count"] for row in rows),
                "denominator": sum(row["volume"] for row in rows),
                "fact": (sum(row["count"] for row in rows) / sum(row["volume"] for row in rows) * 100) if sum(row["volume"] for row in rows) else None,
            }
            for metric, rows in current.items()
        }
        weekly = load(app, "physician-weekly-snapshot.json") if (app / "physician-weekly-snapshot.json").exists() else {}
        new_date = date_ru(end)
        if weekly.get("date") and weekly.get("date") != new_date:
            weekly["previousSource"] = weekly.get("source")
            weekly["previousDate"] = weekly.get("date")
            weekly["previousPeriod"] = weekly.get("period")
            weekly["previousDatasets"] = weekly.get("datasets", {})
            weekly["previousSummary"] = weekly.get("summary", {})
        operational_period = f"01.{end.month:02d}.{end.year}–{new_date}"
        weekly.update({"source": source.name, "date": new_date, "period": operational_period, "datasets": current, "summary": facts})
        save(app, "physician-weekly-snapshot.json", weekly)
        save(app, "physician500-audit.json", {
            "schemaVersion": 1,
            "sourceFile": source.name,
            "date": new_date,
            "period": operational_period,
            "statusSummary": physician_audit.get("statusSummary", {}),
            "skippedDetailRows": physician_audit.get("skippedDetailRows", 0),
            "issues": [
                {**item, "period": operational_period, "sourceFile": source.name}
                for item in physician_audit.get("issues", [])
            ],
        })
        return AdapterResult("physician_weekly_snapshot", ["physicians"], "PASS", ["physician-weekly-snapshot.json", "physician500-audit.json"], [source.name], facts, ["Неполный текущий месяц сохранён только для оперативного контроля; рейтинг и последний полный месяц не изменены."], [])

    physician_audit = {}
    phys,monthly=(load(app,x) for x in ["physician-metrics.json","monthly-mo.json"]); current=parse_physicians(source,registry_path,only_metric,physician_audit); facts={}
    for metric,cur in current.items():
        old_ds=phys.get("datasets",{}).get(metric,{}); prev=previous_rows_from_dataset(old_ds); rows=[]
        for x in cur:
            old=prev.get(x["oid"]); warning="Справочно: в МО только 1–2 врача этой специальности; в заслушивании не оценивается." if metric.startswith("doctor500_") and x["volume"]<3 else None
            previous = old.get("fact") if old else None
            rows.append({**x,"previous":previous,"trend":None if previous is None else x["fact"]-previous,"sourceWarning":" ".join(p for p in (warning,x.get("sourceWarning")) if p) or None})
        num=sum(x["count"] for x in cur); den=sum(x["volume"] for x in cur)
        full_month = is_full_month(end)
        period = month_label(end) if full_month else period_cumulative(end)
        ds={**old_ds,"date":date_ru(end),"period":period,"periodType":"month" if full_month else "snapshot","rows":rows,"summary":{"numerator":num,"denominator":den,"fact":num/den*100 if den else 0}}
        ds["rows"] = retain_no_source_rows(prev, rows)
        phys.setdefault("datasets",{})[metric]=ds
        # Partial September is an operational snapshot, not a replacement for
        # the accepted full-August rating period.
        if full_month:
            monthly[metric]=monthly_payload(prev,cur,end)
            monthly[metric]["previousLabel"]=previous_month_label(end);monthly[metric]["currentLabel"]=month_label(end).capitalize()
        facts[metric]=ds["summary"]
    full_month = is_full_month(end)
    if not only_metric:
        phys["source"]=source.name;phys["formed"]=date_ru(end);phys["period"]=month_label(end) if full_month else period_cumulative(end);phys["periodType"]="month" if full_month else "snapshot";phys["quality"]={"allMoRows":len(current["doctorsAll"]),"specialtyRows":sum(len(current[k]) for k in SPECIALTIES.values()),"unmatchedOids":0,"categoryErrors":0}
    save(app,"physician-metrics.json",phys);save(app,"monthly-mo.json",monthly)
    audit_period = month_label(end)
    save(app, "physician500-audit.json", {
        "schemaVersion": 1,
        "sourceFile": source.name,
        "date": date_ru(end),
        "period": audit_period,
        "statusSummary": physician_audit.get("statusSummary", {}),
        "skippedDetailRows": physician_audit.get("skippedDetailRows", 0),
        "issues": [
            {**item, "period": audit_period, "sourceFile": source.name}
            for item in physician_audit.get("issues", [])
        ],
    })
    return AdapterResult("physician_import",["physicians"],"PASS",["physician-metrics.json","monthly-mo.json","physician500-audit.json"],[source.name],facts,[],[])


def parse_remd(path: Path) -> dict:
    wb=open_workbook(path,read_only=True,data_only=True); ws=_sheet(wb,["Отчет РЭМД по МО"]); out={}
    if ws.max_column < 80:
        for r in ws.iter_rows(min_row=5,values_only=True):
            if len(r)>13 and r[1] and r[2]: out[str(r[2])]={"name":str(r[1]),"s122":n(r[9]),"s228":n(r[13])}
        if not out: raise ValueError("Закрытые случаи ДОГВН/ПМО: не найдено СЭМД 122/228")
        return out
    for r in ws.iter_rows(min_row=8,values_only=True):
        if len(r)>107 and r[2]: out[str(r[2])]={"name":str(r[1]),"s122":n(r[80]),"s228":n(r[107])}
    if not out: raise ValueError("РЭМД 122/228: не найдено строк данных")
    return out


def parse_foms(path: Path) -> dict:
    wb=open_workbook(path,read_only=True,data_only=True); ws=wb.active; out={}
    header=list(ws.iter_rows(min_row=4,max_row=4,values_only=True))[0]
    # Current export: name / OID / encounters / registered 228. Legacy: # / name / OID / encounters.
    modern=len(header)>1 and 'oid' in str(header[1]).lower()
    ni,oi,di=(0,1,2) if modern else (1,2,3)
    for r in ws.iter_rows(min_row=5,values_only=True):
        if len(r)>di and r[ni] and r[oi] and not is_total(r[ni]):
            oid=str(r[oi]).strip()
            if not re.fullmatch(r'\d+(?:\.\d+)+',oid): raise ValueError('ФОМС: неверный столбец OID')
            if oid in out: raise ValueError(f'ФОМС: повтор OID {oid}')
            if r[di] is None: raise ValueError(f'ФОМС: отсутствует знаменатель {oid}')
            out[oid]={"name":str(r[ni]),"den":n(r[di])}
    if not out: raise ValueError("ФОМС профилактика: не найдено строк данных")
    return out


def adapt_preventive(app: Path, remd: Path, foms_path: Path, end: date, registry_path: Path, approved_missing_oids=()) -> AdapterResult:
    rr,ff=parse_remd(remd),parse_foms(foms_path); mo,details,oids,monthly=(load(app,x) for x in ["mo-data.json","mo-details.json","mo-detail-oids.json","monthly-mo.json"]); base=mo.get("semd228",{}); same_cut=base.get("date")==date_ru(end); prev=previous_rows_from_dataset(base); rows=[]; audit_rows=[]; dn={};do={};excluded=[]
    child_oids={str(o["oid"]) for o in json.loads(registry_path.read_text(encoding="utf-8"))["organizations"] if re.search(r"детск|\b(?:адрб|дркб|ндрб|кдмц)\b",(str(o.get("type",""))+" "+str(o.get("name",""))).casefold())}
    attribution=json.loads((Path(__file__).resolve().parents[2]/'config/rkb-spassk-branch.json').read_text(encoding='utf-8')).get('preventiveAttribution',{})
    for oid,v in ff.items():
        source_name=v['name']
        if oid == '1.2.643.5.1.13.13.12.2.18.1384':
            excluded.append({"oid":oid,"name":source_name,"denominator":v["den"],
                             "reason":"out_of_region_organization"})
            continue
        if oid == attribution.get('sourceOid'):
            v={**v,'name':attribution['name']}
        rv=rr.get(oid)
        if not rv: excluded.append({"oid":oid,"name":v["name"],"denominator":v["den"]});continue
        num=max(rv["s122"],rv["s228"]) if end.year<=2026 else rv['s228']; den=v["den"]; fact=num/den*100 if den else None; old=prev.get(oid); oldfact=(old.get("previous") if same_cut else old.get("fact")) if old else None
        selected="122" if rv["s122"]>=rv["s228"] else "228"; audit_rows.append({"name":v["name"],"oid":oid,"child":oid in child_oids,"semd122":rv["s122"],"semd228":rv["s228"],"selected":num,"selectedType":selected,"foms":den,"share":fact,"oldShare":oldfact,"change":None if oldfact is None or fact is None else fact-oldfact,"issues":[] if fact is None or fact<=100 else ["Значение выше 100%"]})
        row={"name":v["name"],"oid":oid,"fact":fact,"count":num,"previous":oldfact,"trend":None if oldfact is None or fact is None else fact-oldfact}
        if oid == attribution.get('sourceOid'):
            audit_rows[-1].update(sourceName=source_name,reportingEntityId=attribution['reportingEntityId'],attributionBasis=attribution['basis'])
            row['reportingEntityId']=attribution['reportingEntityId']
        if is_external_source_name(v["name"]): row["sourceStatus"]="external_source"
        rows.append(row);d={"volume":den,"registered":num};dn[norm(v["name"])]=d;do[oid]=d
    if not rows: raise ValueError('СЭМД 122/228: ни один OID числителя не сопоставлен со знаменателем')
    # An organization outside the regional source perimeter may legitimately be
    # present only in the FOMS denominator.  Keep it visible in the audit as
    # missing data; never turn that absence into a synthetic zero numerator.
    unapproved = [r for r in excluded
                  if r.get('reason') != 'out_of_region_organization'
                  and r['oid'] not in approved_missing_oids
                  and not is_external_source_name(r['name'])]
    if unapproved: raise ValueError(f'СЭМД 122/228: отсутствует числитель для {len(unapproved)} МО; показатель сохранен целиком')
    assessed=len(rows); num=sum(r["selected"] for r in audit_rows); den=sum(r["foms"] for r in audit_rows); share=num/den*100 if den else None
    audit={"summary":{"status":"ready","year":end.year,"formula":"MAX(СЭМД 122; СЭМД 228) по каждой МО" if end.year<=2026 else "СЭМД 228","period122":period_cumulative(end),"period228":period_cumulative(end),"source122":remd.name,"source228":remd.name,"sourceDenominator":foms_path.name,"organizations":assessed,"numerator":num,"denominator":den,"share":share,"selected122":sum(r["selectedType"]=="122" for r in audit_rows),"selected228":sum(r["selectedType"]=="228" for r in audit_rows),"selectedEqual":sum(r["semd122"]==r["semd228"] for r in audit_rows),"over100":sum((r["share"] or 0)>100 for r in audit_rows),"missing":len(excluded),"excluded":excluded,"note":"Включены взрослые и детские МО из ФОМС; строки без соответствия РЭМД остаются в аудите и не оцениваются."},"excluded":excluded,"rows":audit_rows}
    mo["semd228"]={**base,"date":date_ru(end),"period":period_cumulative(end),
                    **previous_cut_metadata(base,end),**previous_summary_metadata(base,end),
                    "numerator":num,"denominator":den,"fact":share,
                    "rows":retain_no_source_rows(prev,rows)};details["semd228"]=dn;oids["semd228"]=do
    cur=[{"name":r["name"],"oid":r["oid"],"fact":r["share"] or 0,"count":r["selected"],"volume":r["foms"]} for r in audit_rows]
    if is_full_month(end): monthly["semd228"]=monthly_payload(prev,cur,end)
    for name,data in [("preventive-semd-audit.json",audit),("mo-data.json",mo),("mo-details.json",details),("mo-detail-oids.json",oids),("monthly-mo.json",monthly)]:save(app,name,data)
    warnings=[]
    if any(r.get('reason') == 'out_of_region_organization' for r in excluded):
        warnings.append('Внерегиональная МО исключена из расчета и сохранена в audit')
    if any(r.get('reason') != 'out_of_region_organization' for r in excluded):
        warnings.append('Есть строки ФОМС без РЭМД; сохранены в audit')
    return AdapterResult("preventive_pair",["preventive_remd","preventive_foms"],"PASS",["preventive-semd-audit.json","mo-data.json","mo-details.json","mo-detail-oids.json","monthly-mo.json"],[remd.name,foms_path.name],{"organizations":assessed,"numerator":num,"denominator":den,"share":share,"excluded":len(excluded)},warnings,[])


def extract_waybill(path: Path, period: str) -> dict:
    wb=open_workbook(path,read_only=True,data_only=True); ws=_sheet(wb,["Лист1","Лист2","Статистика"])
    header = next((index for index, row in enumerate(ws.iter_rows(values_only=True), start=1)
                   if str(row[0] or "").strip() == "№ п/п" and "Наименование организации" in str(row[1] or "")), None)
    if header is None:
        raise ValueError("ЭЛП: не найдена строка заголовков детализации")
    start=header+1; groups={}; current_group=None; source_rows=0; grand_total=None
    fields=['vehicles','ambulanceVehicles','otherVehicles','moved','drivers','mechanics','medics','waybills','ambulanceWaybills','otherWaybills','driversWithWaybills']
    for source_row,v in enumerate(ws.iter_rows(min_row=start,values_only=True),start):
        if len(v)<13 or not v[1]:continue
        if str(v[1]).strip().casefold()=='итого':
            grand_total=v;break
        if isinstance(v[0],(int,float)):
            current_group=n(v[0])
            if current_group in groups:raise ValueError(f'ЭЛП: повтор номера группы {current_group}')
            groups[current_group]={'sourceNumber':current_group,'name':str(v[1]).strip(),**{k:0 for k in fields},'components':[]}
        if current_group is None:raise ValueError('ЭЛП: строка подразделения до первой группы')
        if any(not isinstance(v[i],(int,float)) or v[i]<0 or int(v[i])!=v[i] for i in range(2,13)):
            raise ValueError(f'ЭЛП: отсутствуют или некорректны числа в строке {source_row}')
        part={'name':str(v[1]).strip(),**{k:int(v[i]) for i,k in enumerate(fields,2)}}
        if part['vehicles']!=part['ambulanceVehicles']+part['otherVehicles'] or part['waybills']!=part['ambulanceWaybills']+part['otherWaybills'] or part['moved']>part['vehicles']:
            raise ValueError(f'ЭЛП: нарушен баланс строки {source_row}')
        part['movementShare']=part['moved']/part['vehicles']*100 if part['vehicles'] else None
        group=groups[current_group];group['components'].append(part)
        for k in fields:group[k]+=part[k]
        source_rows+=1
    rows=list(groups.values())
    for row in rows:row['movementShare']=row['moved']/row['vehicles']*100 if row['vehicles'] else None
    if grand_total is None:raise ValueError('ЭЛП: нет строки Итого для проверки полноты')
    for i,k in enumerate(fields,2):
        if sum(r[k] for r in rows)!=grand_total[i]:raise ValueError(f'ЭЛП: сумма детализации не совпадает с Итого: {k}')
    if not rows:raise ValueError("ЭЛП: не найдено строк детализации")
    vehicles=sum(r["vehicles"] for r in rows); moved=sum(r["moved"] for r in rows)
    detail={"organizations":len(rows),"vehicles":vehicles,"vehiclesWithMovement":moved,"movementShare":moved/vehicles*100 if vehicles else None,"waybills":sum(r["waybills"] for r in rows),"driversWithWaybills":sum(r["driversWithWaybills"] for r in rows),"organizationsWithMovement":sum(r["vehicles"]>0 and r["moved"]>0 for r in rows),"zeroMovementOrganizations":sum(r["vehicles"]>0 and r["moved"]==0 for r in rows),"zeroVehicleOrganizations":sum(r["vehicles"]==0 for r in rows)}
    summary_rows={}
    for values in ws.iter_rows(max_row=header-1, values_only=True):
        label=str(values[1] or "").strip().casefold() if len(values)>1 else ""
        if label: summary_rows[label]=values
    organizations=summary_rows.get("организации")
    vehicles_row=summary_rows.get("транспортные средства")
    if not organizations or not vehicles_row:
        raise ValueError("ЭЛП: не найдены строки регионального итога")
    system_summary={
        "organizations":n(organizations[2]),"vehicles":n(vehicles_row[2]),
        "vehiclesWithWaybills":n(vehicles_row[4]),"vehiclesWithMovement":n(vehicles_row[7]),
    }
    if system_summary['organizations']!=len(rows) or system_summary['vehicles']!=vehicles or system_summary['vehiclesWithMovement']!=moved:
        raise ValueError('ЭЛП: группы не воспроизводят региональный итог')
    heading=next((str(value).strip() for values in ws.iter_rows(max_row=header-1, values_only=True)
                  for value in values if isinstance(value,str) and "электронный путевой лист" in value.casefold()), "")
    return {"source":path.name,"period":period,"sourceHeading":heading,"systemSummary":system_summary,"sourceRows":source_rows,"detail":detail,"rows":rows}


def adapt_waybill(app: Path, source: Path, end: date, previous_source: Path|None=None, previous_end: date|None=None) -> AdapterResult:
    payload=load(app,"electronic-waybill-weekly.json"); period=source_period(source,end,"weekly"); current=extract_waybill(source,period)
    if previous_source and previous_end:
        previous=extract_waybill(previous_source,source_period(previous_source,previous_end,"weekly"))
    elif payload.get("current",{}).get("period")==period:
        previous=payload.get("previous")
    else:
        previous=payload.get("current") or payload.get("previous")
    out={"previous":previous,"current":current,"comparisonRule":payload.get("comparisonRule","Недельная динамика и рейтинг рассчитаны по сумме строк детализации по организациям."),"periodCorrection":None}
    save(app,"electronic-waybill-weekly.json",out)
    sources=[source.name] if not previous_source else [previous_source.name,source.name]
    return AdapterResult("waybill",["electronic_waybill"],"PASS",["electronic-waybill-weekly.json"],sources,current["detail"],[],[])



def oid_list(v) -> list[str]:
    if not v or str(v).strip().casefold() == "нет":
        return []
    return re.findall(r"\d+(?:\.\d+)+", str(v))


def _aggregate_unit_metric(app: Path, metric: str, units_payload: dict, end: date, period: str, subunit_mode: bool) -> None:
    mo, details, oids = (load(app, x) for x in ["mo-data.json", "mo-details.json", "mo-detail-oids.json"])
    prev = previous_rows_from_dataset(mo.get(metric, {}))
    grouped = defaultdict(lambda: {"name": "", "volume": 0, "registered": 0})
    for row in units_payload["rows"]:
        key = str(row.get("moOid") or norm(row.get("mo")))
        g = grouped[key]; g["name"] = row["mo"]
        if subunit_mode:
            g["volume"] += n(row.get("plannedSubunits")); g["registered"] += n(row.get("registeredSubunits"))
        else:
            g["volume"] += 1; g["registered"] += int(bool(row.get("registered")))
    rows=[]; dn={}; do={}
    for oid,g in grouped.items():
        fact=g["registered"]/g["volume"]*100 if g["volume"] else 0
        old=prev.get(oid) or prev.get(norm(g["name"])); pv=old.get("fact") if old else None
        rows.append({"name":g["name"],"oid":oid if "." in oid and oid[0].isdigit() else "","fact":fact,"count":g["registered"],"previous":pv,"trend":None if pv is None else fact-pv})
        d={"volume":g["volume"],"registered":g["registered"]}; dn[norm(g["name"])]=d
        if "." in oid and oid[0].isdigit(): do[oid]=d
    base=mo.get(metric,{})
    current_numerator=sum(g["registered"] for g in grouped.values())
    current_denominator=sum(g["volume"] for g in grouped.values())
    mo[metric]={**base,"name":base.get("name",units_payload["name"]),"date":date_ru(end),"period":period,
                **previous_cut_metadata(base,end),**previous_summary_metadata(base,end),
                "numerator":current_numerator,"denominator":current_denominator,
                "rows":retain_no_source_rows(prev, rows)}
    details[metric]=dn;oids[metric]=do
    save(app,"mo-data.json",mo);save(app,"mo-details.json",details);save(app,"mo-detail-oids.json",oids)


def adapt_tvsp_subunits(app: Path, source: Path, end: date, metric: str, family: str, title: str, entity: str) -> AdapterResult:
    wb=open_workbook(source,read_only=True,data_only=True)
    ws=_sheet(wb,["Детализация по СП"]); old_units=load(app,"unit-data.json").get(metric,{})
    old_counts={(str(r.get("moOid","")),str(r.get("buildingIds",r.get("unitOid","")))):n(r.get("count")) for r in old_units.get("rows",[])}
    rows=[]
    for r in ws.iter_rows(min_row=7,values_only=True):
        if len(r)<6 or str(r[0] or "").strip()!="Республика Татарстан" or not r[1]: continue
        planned=sorted(set(oid_list(r[4]))); passed=sorted(set(oid_list(r[5]))); registered=sorted(set(planned)&set(passed))
        if not planned: continue
        bid=str(r[3] or ""); oid=str(r[2] or "")
        rows.append({"mo":str(r[1]),"moOid":oid,"unit":f"Здание {bid}","unitOid":", ".join(planned),"buildingIds":bid,"registered":bool(registered),"partial":0<len(registered)<len(planned),"count":old_counts.get((oid,bid),0),"plannedSubunits":len(planned),"registeredSubunits":len(registered),"missingUnitOids":sorted(set(planned)-set(registered))})
    if not rows: raise ValueError(f"{family}: не найдено строк детализации")
    plan=len(rows); fact=sum(bool(r["registered"]) for r in rows)
    if "Сводный" in wb.sheetnames:
        vals=next(wb["Сводный"].iter_rows(min_row=7,max_row=7,values_only=True),None)
        if vals and len(vals)>3 and n(vals[2])>0: plan=n(vals[2]);fact=n(vals[3])
    snapshots=load(app,"unit-mo-snapshots.json")
    if old_units.get("date") and old_units.get("rows") and old_units["date"] != date_ru(end):
        snapshots[metric]={"previous":{"date":old_units["date"],**_unit_mo_status_summary(old_units["rows"])}}
        save(app,"unit-mo-snapshots.json",snapshots)
    units=load(app,"unit-data.json");units[metric]={"name":title,"entity":entity,"plan":plan,"fact":fact,"date":date_ru(end),"rows":rows};save(app,"unit-data.json",units)
    _aggregate_unit_metric(app,metric,units[metric],end,f"январь–{month_label(end)}",True)
    return AdapterResult("tvsp",[family],"PASS",["unit-data.json","unit-mo-snapshots.json","mo-data.json","mo-details.json","mo-detail-oids.json"],[source.name],{"objects":len(rows),"plan":plan,"fact":fact,"subunits":sum(r["plannedSubunits"] for r in rows),"registeredSubunits":sum(r["registeredSubunits"] for r in rows)},[],[])


def _unit_mo_status_summary(rows):
    groups={}
    for row in rows:
        key=row.get("moOid") or row.get("mo")
        group=groups.setdefault(key,{"plan":0,"fact":0})
        planned=row.get("plannedSubunits",1)
        registered=row.get("registeredSubunits")
        if registered is None:
            registered=planned if row.get("registered") and not row.get("partial") else max(1,planned-1) if row.get("registered") else 0
        group["plan"]+=planned
        group["fact"]+=min(registered,planned)
    good=sum(g["fact"]==g["plan"] for g in groups.values())
    none=sum(g["fact"]==0 for g in groups.values())
    return {"total":len(groups),"good":good,"partial":len(groups)-good-none,"none":none}


def adapt_tvsp_buildings(app: Path, source: Path, end: date, metric: str, family: str, title: str, entity: str, start_row: int) -> AdapterResult:
    wb=open_workbook(source,read_only=True,data_only=True);ws=_sheet(wb,["Факт передачи"])
    old_units=load(app,"unit-data.json").get(metric,{})
    old_counts={(str(r.get("moOid","")),str(r.get("buildingIds",r.get("unitOid","")))):n(r.get("count")) for r in old_units.get("rows",[])}
    seen={}
    for r in ws.iter_rows(min_row=start_row,values_only=True):
        if len(r)<7 or str(r[1] or "").strip()!="Республика Татарстан" or not r[2]: continue
        oid,bid=str(r[3] or ""),str(r[4] or "");k=(oid,bid)
        seen[k]={"mo":str(r[2]),"moOid":oid,"unit":str(r[5] or f"Здание {bid}"),"unitOid":bid,"buildingIds":bid,"registered":str(r[6] or "").strip().casefold()=="да","count":old_counts.get(k,0)}
    rows=list(seen.values())
    if not rows: raise ValueError(f"{family}: не найдено объектных строк")
    units=load(app,"unit-data.json");units[metric]={"name":title,"entity":entity,"plan":len(rows),"fact":sum(r["registered"] for r in rows),"date":date_ru(end),"rows":rows};save(app,"unit-data.json",units)
    _aggregate_unit_metric(app,metric,units[metric],end,period_cumulative(end),False)
    return AdapterResult("tvsp",[family],"PASS",["unit-data.json","mo-data.json","mo-details.json","mo-detail-oids.json"],[source.name],{"objects":len(rows),"fact":units[metric]["fact"]},[],[])


def _elmk_counts(source: Path) -> dict[str,int]:
    wbv=open_workbook(source,read_only=True,data_only=True);ws=wbv["Отчет РЭМД по МО"]
    cols=[]
    try:
        wbf=open_workbook(source,read_only=True,data_only=False);h=wbf["Отчет РЭМД по МО"]
        names=list(h.iter_rows(min_row=5,max_row=5,values_only=True))[0]; fmts=list(h.iter_rows(min_row=6,max_row=6,values_only=True))[0]; last=""
        for idx,(a,b) in enumerate(zip(names,fmts),start=1):
            if a: last=str(a)
            text=(last+" "+str(b or "")).casefold()
            if ("элмк" in text and "подсистем" in text) or ("медицинское заключение" in text and "осмотр" in text): cols.append(idx-1)
    except Exception: pass
    if not cols: cols=[125]
    out=defaultdict(int)
    for r in ws.iter_rows(min_row=8,values_only=True):
        if len(r)>2 and r[2]: out[str(r[2])]+=sum(n(r[c]) for c in cols if c<len(r))
    if not out: raise ValueError("ЭЛМК: не найдено строк по МО")
    return dict(out)


def adapt_presence(app: Path, source: Path, end: date, family: str) -> AdapterResult:
    status=load(app,"organization-status.json")
    if family=="tmk_remd":
        wb=open_workbook(source,read_only=True,data_only=True);ws=_sheet(wb,["Детализированный отчет"])
        counts={str(r[3]):n(r[4]) for r in ws.iter_rows(min_row=7,values_only=True) if len(r)>4 and str(r[1] or "").strip()=="Республика Татарстан" and r[3]}
        key="tmkRemd"
    else:
        counts=_elmk_counts(source);key="elmk"
    elmk_inapplicable_oids = {
        "1.2.643.5.1.13.13.12.2.16.1079": "МКДЦ: лицензия отозвана",
    }
    rows=[]
    for old in status[key]["rows"]:
        oid=str(old.get('oid',''))
        if oid in archived_oids_for_date(end):
            # The legal entity remains in historical snapshots, but it is no
            # longer an active target after the approved reorganization date.
            continue
        if family == "elmk" and oid in elmk_inapplicable_oids:
            continue
        if oid not in counts: raise ValueError(f'{key}: отсутствует строка плановой МО {oid}; отсутствие не заменяется нулем')
        count=counts[oid];fact=100 if count>0 else 0;prev=old.get("fact")
        rows.append({**old,"count":count,"fact":fact,"previous":prev,"trend":None if prev is None else fact-prev})
    positive=sum(r["fact"]>0 for r in rows); total=len(rows)
    note=(f"Плановый перечень — {total} МО; {positive} МО передают протоколы ТМК в РЭМД." if family=="tmk_remd" else f"Применимый перечень — {total} МО. МКДЦ исключён: лицензия отозвана. На {date_ru(end)} передача подтверждена у {positive} МО.")
    base=status[key]
    same_cut = base.get("date") == date_ru(end)
    comparison_reset = bool(base.get("comparisonReset")) if same_cut else False
    status[key].update({"date":date_ru(end),"period":period_cumulative(end),
                        **previous_cut_metadata(base,end),**previous_summary_metadata(base,end),
                        "fact": positive / total * 100 if total else None,
                        "quantity": positive,
                        "quantityLabel": f"из {total} применимых медицинских организаций" if family == "elmk" else f"из {total} медицинских организаций",
                        "numerator":positive,"denominator":total,
                        "comparisonReset":comparison_reset,
                        "comparisonResetReason": base.get("comparisonResetReason") if comparison_reset else None,
                        "note":note,"rows":rows});save(app,"organization-status.json",status)
    return AdapterResult("status_detail",[family],"PASS",["organization-status.json"],[source.name],{"planOrganizations":total,"transmitting":positive},[],[])


def adapt_semd_summary(app: Path, source: Path, end: date) -> AdapterResult:
    """Refresh the aggregate REMD summary and the federal-control facts derived from it."""
    ws=_sheet(open_workbook(source,read_only=True,data_only=True),["Отчет РЭМД"])
    rows=list(ws.iter_rows(values_only=True))
    title=next((str(r[0]) for r in rows if r and r[0] and "Отчет РЭМД за период" in str(r[0])),"")
    formed=next((str(r[0]) for r in rows if r and r[0] and str(r[0]).startswith("Дата формирования:")),"")
    hi=next((i for i,r in enumerate(rows) if r and r[0] and "Наименование субъекта" in str(r[0])),None)
    pm=re.search(r"(\d{2}\.\d{2}\.20\d{2})\s*[-–]\s*(\d{2}\.\d{2}\.20\d{2})",title)
    fm=re.search(r"(\d{2}\.\d{2}\.20\d{2}\s+\d{2}:\d{2})",formed)
    if hi is None or not pm or not fm: raise ValueError("Сводка РЭМД: не найдены заголовки таблицы, периода или даты формирования")
    d1,d2=pm.groups(); src_end=date(int(d2[6:]),int(d2[3:5]),int(d2[:2]))
    if src_end!=end: raise ValueError("Сводка РЭМД: дата источника не совпадает с датой поступившего среза")
    header,formats=rows[hi],rows[hi+1]
    region=next((r for r in rows[hi+2:] if r and str(r[0] or "").strip()=="Республика Татарстан"),None)
    if region is None: raise ValueError("Сводка РЭМД: отсутствует строка Республики Татарстан")
    total=n(region[2]); items=[]; name=None
    for col in range(3,min(len(header),len(region))):
        if header[col]: name=str(header[col]).strip()
        if not name or region[col] is None: continue
        try: count=int(float(region[col]))
        except (ValueError,TypeError): raise ValueError(f"Сводка РЭМД: некорректное значение в столбце {col+1}")
        item=next((x for x in items if x["name"]==name),None)
        if item is None: item={"name":name,"count":0,"formats":[]};items.append(item)
        item["count"]+=count
        fmt=str(formats[col]).strip() if col<len(formats) and formats[col] else "—"
        if fmt!="—" and fmt not in item["formats"]: item["formats"].append(fmt)
    if total<=0 or sum(x["count"] for x in items)!=total: raise ValueError("Сводка РЭМД: сумма видов СЭМД не равна региональному итогу")
    registered=n(region[1]) or sum(x["count"]>0 for x in items)
    period=f"{d1}–{d2}"; short_period=f"{d1[:5]}–{d2[:5]}.{d2[6:]}"
    summary={"period":period,"formed":fm.group(1),"source":f"BI ЕГИСЗ: 1. Отчёт СЭМД РЭМД, строка «Республика Татарстан», период {short_period}, сформирован {fm.group(1)[:10]}, {registered} зарегистрированных видов СЭМД","total":total,"registeredTypes":registered,"items":[{"name":x["name"],"count":x["count"],"format":" / ".join(x["formats"]) or "—"} for x in items]}
    save(app,"semd-summary.json",summary)
    control=load(app,"federal-control.json"); by_id={str(x.get("id")):x for x in control.get("agreement",[])}
    targets={"37":"экстренное извещение об инфекционном заболевании","38":"выписка из протокола решения врачебной комиссии","39":"льготный рецепт на лекарственный препарат","39.1":"льготный рецепт на лекарственный препарат","39.2":"рецепт на лекарственный препарат"}
    names={norm(x["name"]):x["count"] for x in items}
    for ident,needle in targets.items():
        row=by_id.get(ident)
        if row is None: raise ValueError(f"Сводка РЭМД: в федеральном контроле отсутствует строка {ident}")
        count=next((v for k,v in names.items() if (k.startswith(needle) if ident=="39.2" else needle in k)),None)
        if count is None: raise ValueError(f"Сводка РЭМД: не найден тип СЭМД для строки {ident}")
        row["regionalFact"]=f"{count:,} СЭМД".replace(","," "); row["regionalPeriod"]=short_period
        row["sourceNote"]=f"Источник: отчёт РЭМД ЕГИСЗ за {short_period}, сформирован {fm.group(1)}; зарегистрированные СЭМД указанного вида. Автоматизированный способ формирования отдельно не верифицирован."
    save(app,"federal-control.json",control)
    return AdapterResult("semd_summary",["elmk"],"PASS",["semd-summary.json","federal-control.json"],[source.name],{"total":total,"registeredTypes":registered,"types":len(items),"linkedControlRows":len(targets)},[],[])


def adapt_short_input(app: Path, source: Path, end: date, only_metric=None) -> AdapterResult:
    wb=open_workbook(source,read_only=True,data_only=True);ws=_sheet(wb,["Краткий ввод"]);grouped={}
    for r in ws.iter_rows(min_row=7,values_only=True):
        if len(r)<7 or not r[0] or str(r[0]).strip().casefold().startswith("итого"): continue
        name,oid=str(r[0]).strip(),str(r[1] or "").strip();key=oid or norm(name)
        item=grouped.setdefault(key,[name,oid,0,0])
        item[2]+=n(r[3])+n(r[6]);item[3]+=n(r[4])+n(r[5])
    raw=list(grouped.values())
    if not raw: raise ValueError("Краткий ввод: не найдено строк")
    op=load(app,"operational-mo.json");facts={}
    for key,title in [("shortInput","Количество случаев краткого ввода — всего"),("shortInputAmb","Количество случаев краткого ввода — амбулаторно"),("shortInputHosp","Количество случаев краткого ввода — стационар")]:
        if only_metric and key!=only_metric: continue
        prev=previous_rows_from_dataset(op.get(key,{}));rows=[]
        for name,oid,amb,hosp in raw:
            fact=amb+hosp if key=="shortInput" else amb if key=="shortInputAmb" else hosp;old=prev.get(oid) or prev.get(norm(name));pv=old.get("fact") if old else None
            row={"name":name,"oid":oid,"fact":fact,"count":fact,"previous":pv,"trend":None if pv is None else fact-pv}
            if is_external_source_name(name): row["sourceStatus"]="external_source"
            if pv is not None and fact<pv: row["sourceWarning"]="Накопительное значение уменьшилось; корректировка источника требует уточнения."
            rows.append(row)
        base=op.get(key,{})
        op[key]={**base,"name":title,"date":date_ru(end),"period":period_cumulative(end),**previous_cut_metadata(base,end),"mode":"count","direction":"lower","note":"Справочный накопительный показатель без норматива: не влияет на рейтинг и приоритет заслушивания. Уменьшение накопительного значения отмечается как риск качества источника.","rows":rows};facts[key]=sum(r["fact"] for r in rows)
    save(app,"operational-mo.json",op);return AdapterResult("operational",["short_input"],"PASS",["operational-mo.json"],[source.name],facts,[],[])


def adapt_fap(app: Path, source: Path, end: date) -> AdapterResult:
    wb=open_workbook(source,read_only=True,data_only=True);ws=_sheet(wb,["Лист1"]);grouped=defaultdict(lambda:{"count":0,"units":0,"zero":0,"zero_details":[]})
    for r in ws.iter_rows(min_row=5,values_only=True):
        if len(r)<4 or not r[0] or is_total(r[0]):continue
        g=grouped[str(r[0])];v=n(r[3]);g["count"]+=v;g["units"]+=1;g["zero"]+=int(v==0)
        # Preserve only explicit source zeroes in the detail; an empty/invalid
        # value is not a confirmed zero. B/C contain the source unit identity.
        try:
            explicit_zero = r[3] is not None and str(r[3]).strip() != "" and float(r[3]) == 0
        except (TypeError, ValueError):
            explicit_zero = False
        if explicit_zero:
            identity = [str(x).strip() for x in r[1:3] if x is not None and str(x).strip()]
            oid = next((x for x in identity if re.fullmatch(r"[0-9]+(?:\.[0-9]+)+", x)), None)
            unit_name = next((x for x in identity if x != oid and re.search(r"[А-Яа-яЁёA-Za-z]", x)), None)
            g["zero_details"].append({"name":unit_name,"oid":oid})
    if not grouped: raise ValueError("ФАП/ФП: не найдено строк")
    op=load(app,"operational-mo.json");prev=previous_rows_from_dataset(op.get("fapSemdCount",{}));rows=[]
    for name,v in sorted(grouped.items(),key=lambda x:norm(x[0])):
        old=prev.get(norm(name));pv=old.get("fact") if old else None;row={"name":name,"fact":v["count"],"count":v["count"],"previous":pv,"trend":None if pv is None else v["count"]-pv,"units":v["units"],"zeroUnits":v["zero"]}
        row["zeroUnitDetails"]=v["zero_details"]
        if v["zero"]:row["sourceWarning"]=f'{v["zero"]} ФАП/ФП с нулевым результатом из {v["units"]}'
        if "зеленодольск" in norm(name) and pv is not None and v["count"] < pv:
            row["sourceWarning"] = (f'Возможный сбой исходного отчёта: {pv:,} → {v["count"]:,} СЭМД; '
                                    f'{v["zero"]} из {v["units"]} ФАП/ФП с нулём. Сверить по OID; нарушение МО не установлено.').replace(',', ' ')
        rows.append(row)
    base=op.get("fapSemdCount",{})
    op["fapSemdCount"]={**base,"name":"Количество зарегистрированных СЭМД по ФАП и ФП","date":date_ru(end),"period":period_cumulative(end),**previous_cut_metadata(base,end),"mode":"count","note":"Предварительный источник: резкое снижение по Зеленодольской ЦРБ может быть сбоем отчёта. Нулевые подразделения требуют сверки OID и статуса, не являются доказанным нарушением МО.","rows":rows};save(app,"operational-mo.json",op)
    return AdapterResult("federal",["fap_fp"],"PASS",["operational-mo.json"],[source.name],{"organizations":len(rows),"units":sum(v["units"] for v in grouped.values()),"zeroUnits":sum(v["zero"] for v in grouped.values()),"documents":sum(v["count"] for v in grouped.values())},[],[])


def _asu_rows(path: Path):
    if path.suffix.casefold()==".xlsx":
        wb=open_workbook(path,read_only=False,data_only=True);ws=wb.active
        header_seen = False
        for row in ws.iter_rows():
            vals = [c.value for c in row]
            if str(vals[0] or "").strip() == "Станция СМП" and "Количество карт" in str(vals[1]):
                header_seen = True
                continue
            if header_seen:
                yield vals, bool(row[0].font.bold)
        return
    try:
        import xlrd  # type: ignore
        book=xlrd.open_workbook(str(path),formatting_info=True);sh=book.sheet_by_index(0)
        header_seen=False
        for i in range(sh.nrows):
            vals=[sh.cell_value(i,c) for c in range(sh.ncols)]
            if str(vals[0]).strip()=="Станция СМП" and "Количество карт" in str(vals[1]):
                header_seen=True
                continue
            if not header_seen:continue
            cell=sh.cell(i,0);bold=bool(book.font_list[book.xf_list[cell.xf_index].font_index].bold)
            yield vals,bold
        return
    except ImportError:
        soffice=shutil.which("soffice") or shutil.which("libreoffice")
        if not soffice:
            raise RuntimeError("Для legacy .xls АСУ СМП нужен xlrd либо LibreOffice/soffice для безопасного staging-конвертирования")
        with tempfile.TemporaryDirectory() as td:
            proc=subprocess.run([soffice,"--headless","--convert-to","xlsx","--outdir",td,str(path)],text=True,capture_output=True)
            converted=Path(td)/(path.stem+".xlsx")
            if proc.returncode or not converted.exists():
                raise RuntimeError(f"Не удалось прочитать legacy .xls АСУ СМП: {proc.stderr[-500:]}")
            wb=open_workbook(converted,read_only=False,data_only=True);ws=wb.active
            header_seen=False
            for row in ws.iter_rows():
                vals=[c.value for c in row]
                if str(vals[0] or "").strip()=="Станция СМП" and "Количество карт" in str(vals[1]):
                    header_seen=True
                    continue
                if header_seen: yield vals,bool(row[0].font.bold)
            wb.close()
        return


def adapt_asu_smp(app: Path, source: Path, end: date) -> AdapterResult:
    mo,details=(load(app,x) for x in ["mo-data.json","mo-details.json"]);base=mo.get("smp",{});prev=previous_rows_from_dataset(base);rows=[];same_cut=base.get("date")==date_ru(end)
    source_totals=None;status_rows=[];status_totals=None
    status_fields={2:"ready",3:"awaitingCompletion",6:"awaitingSignature",7:"sentAwaitingRegistration",8:"notSent",9:"rejected",10:"registered",11:"notForTransmission"}
    def status_values(r):
        if len(r)<12:return None
        return {"cards":n(r[1]),**{key:n(r[index]) for index,key in status_fields.items()}}
    for r,bold in _asu_rows(source):
        if is_total(r[0]) and len(r)>10 and isinstance(r[1],(int,float)):
            source_totals=(n(r[1]),n(r[10]))
            status_totals=status_values(r)
        if len(r)<=10 or not bold or not str(r[0] or "").strip() or is_total(r[0]):continue
        name=str(r[0]).strip();vol=n(r[1]);reg=n(r[10]);fact=reg/vol*100 if vol else 0;old=prev.get(norm(name));pv,trend=previous_fields(old,same_cut,fact)
        rows.append({"name":name,"fact":fact,"count":reg,"volume":vol,"registered":reg,"previous":pv,"trend":trend})
        status=status_values(r)
        if status is not None:status_rows.append({"name":name,**status})
    if not rows:raise ValueError("АСУ СМП: не найдено итоговых строк организаций")
    base=mo.get("smp",{})
    current_numerator=sum(r["registered"] for r in rows); current_denominator=sum(r["volume"] for r in rows)
    if source_totals is None or (current_denominator,current_numerator)!=source_totals:
        raise ValueError(f"АСУ СМП: сумма МО {current_denominator}/{current_numerator} не совпадает с итогом источника {source_totals}")
    if status_totals is None or not status_rows:
        raise ValueError("АСУ СМП: в источнике отсутствуют итоги или строки по статусам карт вызова")
    for field in status_totals:
        reconciled=sum(row[field] for row in status_rows)
        if reconciled!=status_totals[field]:
            raise ValueError(f"АСУ СМП: статусы по МО не сходятся с итогом источника ({field}: {reconciled} != {status_totals[field]})")
    statuses={"source":"АСУ ССМП, РЭМД 74 — передача карты вызова","period":period_cumulative(end),"date":date_ru(end),"total":status_totals,"rows":status_rows}
    mo["smp"]={**base,"date":date_ru(end),"period":period_cumulative(end),
               **previous_cut_metadata(base,end),**previous_summary_metadata(base,end),
               "numerator":current_numerator,"denominator":current_denominator,
               "note":"Числитель — статус «Принято» АСУ СМП, принимаемый как регистрация в РЭМД; знаменатель — количество карт вызова АСУ СМП за тот же период.","rows":rows};details["smp"]={norm(r["name"]):{"volume":r["volume"],"registered":r["registered"]} for r in rows};save(app,"mo-data.json",mo);save(app,"mo-details.json",details);save(app,"smp-statuses.json",statuses)
    return AdapterResult("federal",["asu_smp"],"PASS",["mo-data.json","mo-details.json","smp-statuses.json"],[source.name],{"organizations":len(rows),"volume":sum(r["volume"] for r in rows),"registered":sum(r["registered"] for r in rows)},[],[])

SUPPORTED_FAMILIES={
    "egpu_attachment","hospital_cases","ambulatory_cases","preventive_remd","preventive_foms","birth_certificates","death_certificates","max_tmk_eln","physicians","remd_errors","electronic_waybill",
    "tvsp_ambulatory","tvsp_stationary","tvsp_laboratory","tvsp_diagnostic","smp_tvsp","tmk_remd","elmk","short_input","fap_fp","asu_smp"
}

def run_family(app:Path,family:str,source:Path,end:date,root:Path,start:date|None=None)->AdapterResult:
    if family=="egpu_attachment": return adapt_egpu(app,source,end)
    if family=="hospital_cases": return adapt_hospital(app,source,end)
    if family=="ambulatory_cases": return adapt_ambulatory_cases(app,source,end)
    if family=="birth_certificates": return adapt_certificates(app,source,end,"birth",family)
    if family=="death_certificates": return adapt_certificates(app,source,end,"death",family)
    if family=="max_tmk_eln": return adapt_max(app,source,end)
    if family=="physicians": return adapt_physicians(app,source,end,root/"app/mo-registry.json")
    if family=="remd_errors": return adapt_errors(app,source,end,start)
    if family=="electronic_waybill": return adapt_waybill(app,source,end)
    if family=="tvsp_ambulatory": return adapt_tvsp_subunits(app,source,end,"tvspAmbulatory",family,"Амбулаторные ТВСП, передающие эпикриз/талон и/или протокол консультации","объект контроля с ТВСП")
    if family=="tvsp_stationary": return adapt_tvsp_subunits(app,source,end,"tvspStationary",family,"ТВСП, передающие выписные эпикризы","объект контроля с ТВСП")
    if family=="tvsp_laboratory": return adapt_tvsp_subunits(app,source,end,"tvspLaboratory",family,"КДЛ, передающие протокол лабораторного исследования","КДЛ / лаборатория")
    if family=="tvsp_diagnostic": return adapt_tvsp_buildings(app,source,end,"tvspDiagnostic",family,"ТВСП, передающие протоколы диагностических исследований","объект контроля",8)
    if family=="smp_tvsp": return adapt_tvsp_buildings(app,source,end,"smpFederal",family,"Станции и подстанции СМП, передающие карты вызова","станция / подстанция СМП",7)
    if family in {"tmk_remd","elmk"}: return adapt_presence(app,source,end,family)
    if family=="short_input": return adapt_short_input(app,source,end)
    if family=="fap_fp": return adapt_fap(app,source,end)
    if family=="asu_smp": return adapt_asu_smp(app,source,end)
    raise KeyError(family)
