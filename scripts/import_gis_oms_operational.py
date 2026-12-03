#!/usr/bin/env python3
"""Manually import a new TECH-002 operational snapshot for Tatarstan without overwriting history.

Usage: python3 scripts/import_gis_oms_operational.py REPORT.xlsx
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
from pathlib import Path
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
DEFAULT = ROOT / "app" / "gis-oms-operational.json"
REGION = "Республика Татарстан (Татарстан)"


def number(value, field):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or value < 0 or int(value) != value:
        raise ValueError(f"{field}: expected an explicit nonnegative integer, got {value!r}")
    return int(value)


def flag(value):
    if value not in ("Да", "Нет"):
        raise ValueError(f"Unknown applicability: {value!r}")
    return value == "Да"


def date(value):
    if isinstance(value, dt.datetime):
        return value.date()
    if isinstance(value, dt.date):
        return value
    return dt.date.fromisoformat(str(value))


def build(path, names):
    workbook = load_workbook(path, read_only=True, data_only=True)
    stats = workbook["Статистика"]
    start, end = date(stats["B3"].value), date(stats["B4"].value)
    if start > end:
        raise ValueError("Invalid source period")
    period = start.strftime("%d.%m") + "–" + end.strftime("%d.%m.%Y") if start.year == end.year else start.strftime("%d.%m.%Y") + "–" + end.strftime("%d.%m.%Y")
    rows = []
    for row in workbook["Статистика по МО"].iter_rows(min_row=2, values_only=True):
        if row[3] != REGION:
            continue
        oid, code = str(row[10] or "").strip(), str(row[1] or "").strip()
        if not oid.startswith("1.") or not code or not row[0]:
            raise ValueError("Missing or invalid OID/code/name")
        total, success, ident, attach = [number(row[i], f"{code} column {i+1}") for i in (4,5,7,9)]
        if success > total or ident + attach > success:
            raise ValueError(f"Inconsistent requests for {code}")
        rows.append(dict(code=code, oid=oid, name=names.get(oid, str(row[0]).strip()), total=total, success=success, identPlan=flag(row[6]), ident=ident, attachPlan=flag(row[8]), attach=attach))
    if not rows or len(set(r["oid"] for r in rows)) != len(rows) or len(set(r["code"] for r in rows)) != len(rows):
        raise ValueError("No Tatarstan rows or duplicate MO identifiers")
    error_rows, region_totals = [], []
    for row in stats.iter_rows(min_row=12, values_only=True):
        if row[0] != REGION:
            continue
        success, flk, e409, e500, total = [number(row[i], f"Statistics column {i+1}") for i in (4,5,6,7,8)]
        if success + flk + e409 + e500 != total:
            raise ValueError("Inconsistent error statistics")
        if not row[3]:
            region_totals.append((success, flk, e409, e500, total))
            continue
        error_rows.append(dict(code=str(row[3]).strip(), success=success, flk=flk, e409=e409, e500=e500))
    derived_stats = tuple(sum(r[k] for r in error_rows) for k in ("success","flk","e409","e500"))
    if len(region_totals) != 1 or (*derived_stats, sum(derived_stats)) != region_totals[0]:
        raise ValueError("Statistics detail does not match regional total")
    summary = [r for r in workbook["Отчет по интеграции МО для МЗ"].iter_rows(min_row=2, values_only=True) if r[0] == REGION]
    if len(summary) != 1:
        raise ValueError("Missing or duplicated regional summary")
    keys = ("plan","done","identPlan","identFact","attachPlan","attachFact","active","inactive")
    fields = (2,4,5,6,8,9,11,12)
    reported = {key:number(summary[0][i], key) for key,i in zip(keys,fields)}
    actual = dict(plan=len(rows), done=sum((not r["identPlan"] or r["ident"]>0) and (not r["attachPlan"] or r["attach"]>0) for r in rows), identPlan=sum(r["identPlan"] for r in rows), identFact=sum(r["identPlan"] and r["ident"]>0 for r in rows), attachPlan=sum(r["attachPlan"] for r in rows), attachFact=sum(r["attachPlan"] and r["attach"]>0 for r in rows), active=sum(r["total"]>0 for r in rows), inactive=sum(r["total"]==0 for r in rows))
    if actual != reported:
        raise ValueError(f"Summary and MO detail disagree: {reported} != {actual}")
    if number(summary[0][14],"successful total") != sum(r["success"] for r in rows):
        raise ValueError("Summary successful requests differ from MO detail")
    history = [r for r in workbook["Историчность"].iter_rows(min_row=6, values_only=True) if r[0] == REGION]
    if len(history) != 1:
        raise ValueError("Missing or duplicated history row")
    history_note = f"Исторический итог: {number(history[0][1],'historical MO')} МО, {number(history[0][2],'historical requests')} запросов; не является сопоставимым недельным срезом."
    workbook.close()
    return dict(period=period,source=path.name,rows=rows,errorRows=error_rows,officialFerzl=actual,fpump=None,historyNote=history_note)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("--output",type=Path,default=DEFAULT)
    args = parser.parse_args()
    archive=json.loads(args.output.read_text(encoding="utf-8")) if args.output.exists() else {"snapshots":[]}
    names = {r["oid"]:r["name"] for s in archive["snapshots"] for r in s["rows"]}
    snapshot=build(args.source,names)
    previous=next((s for s in archive["snapshots"] if s["period"]==snapshot["period"]),None)
    if previous:
        snapshot["fpump"]=previous.get("fpump")
    archive["snapshots"]=[s for s in archive["snapshots"] if s["period"]!=snapshot["period"]]+[snapshot]
    archive["snapshots"].sort(key=lambda s:dt.datetime.strptime(s["period"].split("–")[-1],"%d.%m.%Y"))
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(archive,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(f"Saved {snapshot['period']}: {snapshot['officialFerzl']}; snapshots={len(archive['snapshots'])}")


if __name__=="__main__":
    main()
