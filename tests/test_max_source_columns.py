import sys
import tempfile
import unittest
from pathlib import Path
from openpyxl import Workbook

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "pipeline"))
from adapters import parse_max


class MaxSourceColumnsTest(unittest.TestCase):
    def test_oid_and_legacy_columns(self):
        for with_oid in (False, True):
            with self.subTest(with_oid=with_oid), tempfile.TemporaryDirectory() as folder:
                wb = Workbook()
                ws = wb.active
                ws.title = "1"
                ws.append(["Отчёт"])
                header = ["Наименование МО"] + (["OID"] if with_oid else []) + [
                    "Создано слотов на ТМК", "Количество занятых слотов на ТМК (по MAX)",
                    "Количество проведенных ТМК", "Количество закрытых ЭЛН (по МАХ)"]
                ws.append(header)
                ws.append(["МО"] + (["1.2.3"] if with_oid else []) + [100, 50, 30, 20])
                path = Path(folder) / "max.xlsx"
                wb.save(path)
                self.assertEqual(parse_max(path, 3)[0]["count"], 30)
                self.assertEqual(parse_max(path, 4)[0]["count"], 20)
                self.assertEqual(parse_max(path, 3)[0].get("oid"), "1.2.3" if with_oid else None)


if __name__ == "__main__":
    unittest.main()
