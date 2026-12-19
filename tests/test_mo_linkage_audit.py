import unittest

from scripts.audit_mo_linkage import is_valid_no_current_source_row


class MoLinkageAuditTests(unittest.TestCase):
    def test_external_death_without_current_row_is_na(self):
        self.assertTrue(is_valid_no_current_source_row("death", {
            "sourceStatus": "external_source", "fact": None, "count": None,
            "sourceWarning": "нет строки в текущем источнике", "oid": None,
        }))

    def test_canonical_death_without_components_is_not_bypassed(self):
        self.assertFalse(is_valid_no_current_source_row("death", {
            "sourceStatus": None, "fact": None, "count": None,
            "sourceWarning": "нет строки в текущем источнике",
            "oid": "1.2.643.5.1.13.13.12.2.16.1094",
        }))

    def test_external_death_with_current_values_is_checked(self):
        self.assertFalse(is_valid_no_current_source_row("death", {
            "sourceStatus": "external_source", "fact": 100, "count": 44,
            "sourceWarning": "", "oid": None,
        }))

    def test_documented_ambulatory_na_remains_missing_and_numeric_rows_are_checked(self):
        for oid in ("1.2.643.5.1.13.13.12.4.16.1135", "1.2.643.5.1.13.13.12.2.16.30686"):
            row = {
                "sourceStatus": "external_source", "fact": None, "count": None,
                "previous": None, "trend": None, "oid": oid,
                "sourceWarning": "Нет подтверждённых компонентов в актуальном отчёте; значение не заменено нулём.",
            }
            self.assertTrue(is_valid_no_current_source_row("ambulatoryCase", row))
            self.assertFalse(is_valid_no_current_source_row("ambulatoryCase", {**row, "fact": 0}))
            self.assertFalse(is_valid_no_current_source_row("ambulatoryCase", {**row, "count": 0}))
            self.assertFalse(is_valid_no_current_source_row("ambulatoryCase", {**row, "oid": "other"}))
            self.assertFalse(is_valid_no_current_source_row("ambulatoryCase", {**row, "sourceWarning": ""}))

    def test_other_metrics_do_not_get_global_exception(self):
        self.assertFalse(is_valid_no_current_source_row("semd228", {
            "sourceStatus": "external_source", "fact": None, "count": None,
            "sourceWarning": "нет строки", "oid": None,
        }))


if __name__ == "__main__":
    unittest.main()
