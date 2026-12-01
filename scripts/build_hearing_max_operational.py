#!/usr/bin/env python3
"""Build source-backed MAX facts for the current hearing-priority cut."""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts" / "pipeline"))
from adapters import norm, parse_max, source_rows  # noqa: E402

GDB1_SOURCE = 'ГАУЗ "Городская детская больница №1 имени М.Ш.Уразаевой" г. Казани'
GDB1_OID = "1.2.643.5.1.13.13.12.2.16.1148"


def checked_period(path: Path, start: str, end: str) -> str:
    import openpyxl

    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    try:
        heading = str(wb["Лист1"]["A1"].value or "")
    finally:
        wb.close()
    match = re.search(r"за период с (\d{2}\.\d{2}\.\d{4}) по (\d{2}\.\d{2}\.\d{4})", heading)
    if not match or match.groups() != (start, end):
        raise ValueError(f"Не подтверждён период источника {path.name}: {heading}")
    return heading


def facts(path: Path, metric: str, column: int) -> tuple[dict, int, int]:
    raw = parse_max(path, column)
    resolved = source_rows(raw, metric)
    orgs = {}
    for row in resolved:
        oid = row.get("oid")
        if not oid and norm(row["name"]) == norm(GDB1_SOURCE):
            oid = GDB1_OID
        if not oid:
            continue
        entry = orgs.setdefault(oid, {"oid": oid, "sourceName": row["name"]})
        entry["fact"] = entry.get("fact", 0) + row["count"]
    return orgs, sum(row["count"] for row in raw), len(raw)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--cumulative", type=Path, required=True)
    parser.add_argument("--monthly", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=ROOT / "app" / "max-hearing-november-202611.json")
    args = parser.parse_args()
    checked_period(args.cumulative, "01.01.2026", "30.11.2026")
    checked_period(args.monthly, "01.11.2026", "30.11.2026")

    registry = json.loads((ROOT / "app" / "mo-registry.json").read_text(encoding="utf-8"))["organizations"]
    target_data = json.loads((ROOT / "config" / "max-targets-2026.json").read_text(encoding="utf-8"))
    plans = target_data["organizationPlans"]
    names = {row["oid"]: row["name"] for row in registry}
    organizations = {}
    audit = {}
    for metric, column, service in (("tmkMaxCount", 3, "tmk"), ("elnMaxCount", 4, "eln")):
        cumulative, cumulative_total, cumulative_rows = facts(args.cumulative, metric, column)
        monthly, monthly_total, monthly_rows = facts(args.monthly, metric, column)
        for oid in set(plans) | set(cumulative) | set(monthly):
            organizations.setdefault(oid, {"oid": oid, "name": names.get(oid, plans.get(oid, {}).get("name", oid))})
            organizations[oid][service] = cumulative.get(oid, {}).get("fact")
            organizations[oid][f"{service}November"] = monthly.get(oid, {}).get("fact")
            if oid in cumulative:
                organizations[oid][f"{service}SourceName"] = cumulative[oid]["sourceName"]
        planned = [row for oid, row in organizations.items() if oid in plans and row.get(service) is not None]
        target_total = sum(plans[row["oid"]][service]["2026-11"] for row in planned)
        audit[service] = {
            "cumulativeSourceTotal": cumulative_total,
            "cumulativeRows": cumulative_rows,
            "mappedCumulative": sum(row.get(service) or 0 for row in organizations.values()),
            "cumulativeOidRows": sum(row.get(service) is not None for row in organizations.values()),
            "cumulativePlannedOrganizations": len(planned),
            "cumulativeNovemberControlPoint": target_total,
            "monthlySourceTotal": monthly_total,
            "monthlyRows": monthly_rows,
            "mappedMonthly": sum(row.get(f"{service}November") or 0 for row in organizations.values()),
            "monthlyOidRows": sum(row.get(f"{service}November") is not None for row in organizations.values()),
            "monthlyPlannedOrganizations": sum(row.get(f"{service}November") is not None for row in organizations.values()),
        }

    payload = {
        "schemaVersion": 2,
        "date": "30.11.2026",
        "period": "01.01–30.11.2026",
        "monthlyPeriod": "01.11–30.11.2026",
        "source": args.cumulative.name,
        "monthlySource": args.monthly.name,
        "status": "operational_partial_month",
        "note": "Накопительный факт нового источника СЭМД 40 сравнивается с утверждённой накопительной контрольной точкой ноября. Ноябрьская часть приведена отдельно как оперативная; прошлый источник другой методики не используется как база динамики. Отсутствие строки остаётся отсутствием данных.",
        "metrics": {
            "tmk": "Количество проведённых ТМК посредством МАХ",
            "eln": "Количество ЛВН, закрытых после ТМК посредством МАХ",
        },
        "organizations": organizations,
        "coverage": {
            "plannedOrganizations": len(plans),
            "cumulativeMappedRows": audit["tmk"]["cumulativeOidRows"],
            "monthlyMappedRows": audit["tmk"]["monthlyOidRows"],
            "audit": audit,
        },
    }
    args.output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Refresh the month-only MAX view separately. It remains an open operational
    # cut and never replaces an accepted closed-month rating.
    old_path = ROOT / "app" / "max-semd40-20261127.json"
    old = json.loads(old_path.read_text(encoding="utf-8"))
    old_operational = old["operational"]
    new_operational = {
        **{key: value for key, value in old_operational.items() if key != "metrics"},
        "date": "30.11.2026",
        "period": "01.11–30.11.2026",
        "previousDate": old_operational["date"],
        "previousPeriod": old_operational["period"],
        "source": args.monthly.name,
        "previousSource": old_operational["source"],
        "status": "partial_november_source",
        "metrics": {},
    }
    for metric, column, service in (("tmkMaxCount", 3, "tmk"), ("elnMaxCount", 4, "eln")):
        mapped, source_total, source_row_count = facts(args.monthly, metric, column)
        old_metric = old_operational["metrics"][service]
        old_by_oid = {row["oid"]: row for row in old_metric["rows"]}
        rows = []
        for oid, target in plans.items():
            source_row = mapped.get(oid)
            previous_row = old_by_oid.get(oid)
            fact = source_row["fact"] if source_row else None
            previous = previous_row.get("fact") if previous_row else None
            plan = target[service]["2026-11"] - target[service]["2026-10"]
            rows.append({
                "name": target["name"],
                "oid": oid,
                "fact": fact,
                "previous": previous,
                "plan": plan,
            })
        matched = sum(row["fact"] is not None for row in rows)
        planned_fact = sum(row["fact"] for row in rows if row["fact"] is not None)
        new_operational["metrics"][service] = {
            **{key: value for key, value in old_metric.items() if key != "rows"},
            "sourceTotal": source_total,
            "previousSourceTotal": old_metric["sourceTotal"],
            "plannedMoFact": planned_fact,
            "previousPlannedMoFact": old_metric["plannedMoFact"],
            "plannedCoverage": {"matched": matched, "missing": len(rows) - matched},
            "sourceRowCount": source_row_count,
            "sourcePerimeterNote": "Оперативная выгрузка по методике СЭМД 40. Строки без однозначного OID не распределялись по МО; отсутствующая строка считается отсутствием данных, а не нулём. Ноябрьский срез не является закрытым месячным рейтингом.",
            "rows": rows,
        }
    operational_file = ROOT / "app" / "max-semd40-20261130.json"
    refreshed = {**old, "operational": new_operational, "sourceAudit": {
        "sheet": "Лист1",
        "rowCount": 93,
        "previousRowCount": old.get("sourceAudit", {}).get("rowCount"),
        "totals": {service: new_operational["metrics"][service]["sourceTotal"] for service in ("tmk", "eln")},
        "sourceColumns": {"tmk": 3, "eln": 4},
        "unresolvedSourceRowCount": 9,
        "notes": [
            "Срез на 30.11.2026 используется только для оперативного контроля.",
            "Неоднозначные названия без OID не распределялись; ГДБ №1 Казани сопоставлена по точному наименованию и утверждённому OID.",
            "Закрытый октябрьский рейтинг не менялся.",
        ],
    }}
    operational_file.write_text(json.dumps(refreshed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"date": payload["date"], "period": payload["period"], "coverage": payload["coverage"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
