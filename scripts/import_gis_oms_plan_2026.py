#!/usr/bin/env python3
"""Import the two federal GIS OMS plan appendices; never infer actual completion."""
import argparse
import json
from pathlib import Path
from openpyxl import load_workbook

REGION = "Республика Татарстан"
KEYS = ("included", "identify", "attachment", "fpump100", "pmsp", "stationary", "smp")


def binary(value, oid, key):
    if value not in (0, 1):
        raise ValueError(f"{oid}: {key} must be 0 or 1, got {value!r}")
    return bool(value)


def build(summary_path, roster_path):
    summary_book = load_workbook(summary_path, read_only=True, data_only=True)
    roster_book = load_workbook(roster_path, read_only=True, data_only=True)
    summary_rows = [r for r in summary_book.active.values if len(r) > 1 and r[1] == REGION]
    if len(summary_rows) != 1:
        raise ValueError("Expected exactly one Татарстан summary row")
    summary = {k: summary_rows[0][j] for j, k in enumerate(KEYS, 2)}
    rows = []
    for r in roster_book.active.values:
        if r[0] != REGION:
            continue
        oid = str(r[1] or "").strip()
        if not oid.startswith("1.2.643.") or not r[2] or not r[3] or r[4] != 16:
            raise ValueError(f"Invalid Татарстан roster row: {r[:5]}")
        flags = {k: binary(r[j], oid, k) for j, k in enumerate(KEYS, 5)}
        if not flags["included"] or not flags["identify"] or not flags["fpump100"]:
            raise ValueError(f"Unexpected core applicability for {oid}")
        rows.append({"oid": oid, "name": str(r[3]).strip(), "fullName": str(r[2]).strip(), "plan": flags})
    if len(rows) != len({r["oid"] for r in rows}):
        raise ValueError("Duplicate OID in Татарстан roster")
    actual = {k: sum(r["plan"][k] for r in rows) for k in KEYS}
    if actual != summary:
        raise ValueError(f"The two appendices disagree: {summary} != {actual}")
    summary_book.close()
    roster_book.close()
    return {"source": [summary_path.name, roster_path.name], "sourceDate": None,
            "subject": REGION, "plans": actual, "rows": sorted(rows, key=lambda r: r["name"].casefold())}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("summary", type=Path)
    parser.add_argument("roster", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.write_text(json.dumps(build(args.summary, args.roster), ensure_ascii=False, indent=2) + "\n")
    print(f"GIS OMS plan: {args.output}")


if __name__ == "__main__":
    main()
