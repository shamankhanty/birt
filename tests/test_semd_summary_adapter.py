import json
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts" / "pipeline"))
from adapters import adapt_semd_summary


class SemdSummaryAdapterTest(unittest.TestCase):
    def test_summary_and_linked_facts_update_without_changing_status(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp); app = root / "app"; app.mkdir()
            wb = openpyxl.Workbook(); ws = wb.active; ws.title = "Отчет РЭМД"
            ws.append(["Отчет РЭМД за период 01.01.2026 - 30.11.2026"])
            ws.append(["Дата формирования: 30.11.2026 08:45"])
            ws.append([None]); ws.append([None])
            ws.append(["Наименование субъекта Российской Федерации", "Количество уникальных видов СЭМД", "Количество СЭМД", "Экстренное извещение об инфекционном заболевании", "Выписка из протокола решения врачебной комиссии", "Льготный рецепт на лекарственный препарат", "Рецепт на лекарственный препарат"])
            ws.append([None, None, None, "CDA", "CDA", "CDA", "CDA"])
            ws.append(["Итого"])
            ws.append(["Республика Татарстан", 4, 150, 10, 20, 100, 20])
            source = root / "source.xlsx"; wb.save(source)
            rows = []
            for ident in ("37", "38", "39", "39.1", "39.2"):
                rows.append({"id": ident, "regionalFact": "old", "regionalPeriod": "old", "sourceNote": "old", "status": "Справочно", "regionalManualStatus": "reference"})
            (app / "federal-control.json").write_text(json.dumps({"agreement": rows}), encoding="utf-8")

            result = adapt_semd_summary(app, source, date(2026, 11, 30))
            summary = json.loads((app / "semd-summary.json").read_text(encoding="utf-8"))
            control = json.loads((app / "federal-control.json").read_text(encoding="utf-8"))
            self.assertEqual(result.status, "PASS")
            self.assertEqual(summary["total"], 150)
            self.assertEqual(summary["registeredTypes"], 4)
            self.assertEqual(len(summary["items"]), 4)
            self.assertEqual([r["regionalFact"] for r in control["agreement"]], ["10 СЭМД", "20 СЭМД", "100 СЭМД", "100 СЭМД", "20 СЭМД"])
            self.assertTrue(all(r["status"] == "Справочно" and r["regionalManualStatus"] == "reference" for r in control["agreement"]))


if __name__ == "__main__":
    unittest.main()
