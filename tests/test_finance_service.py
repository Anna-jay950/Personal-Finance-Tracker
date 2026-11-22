import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

from modules import backups, data_manager, finance_service


class FinanceServiceTests(unittest.TestCase):
    def setUp(self):
        temporary_directory = tempfile.TemporaryDirectory()
        self.addCleanup(temporary_directory.cleanup)
        data_file = Path(temporary_directory.name) / "transactions.json"
        backup_directory = Path(temporary_directory.name) / "backups"
        self.enterContext(patch.object(data_manager, "DATA_FILE", data_file))
        self.enterContext(patch.object(backups, "DATA_FILE", data_file))
        self.enterContext(patch.object(backups, "DATA_BACKUP_DIR", backup_directory))

    def test_create_transaction_persists_minor_units_and_automatic_backup(self):
        result = finance_service.create_transaction(
            "expense", "Lunch", "12.34", "Food"
        )

        self.assertEqual(result["transaction"]["amount"], 1234)
        self.assertIsNone(result["backup_warning"])
        self.assertEqual(len(data_manager.load_transactions()), 1)
        self.assertEqual(len(finance_service.list_backups()), 1)

    def test_create_transaction_rejects_invalid_amounts(self):
        for amount in ("0", "-1.00", "1.234", "not-money"):
            with self.subTest(amount=amount):
                with self.assertRaises(ValueError):
                    finance_service.create_transaction(
                        "expense", "Lunch", amount, "Food"
                    )

    def test_summary_and_filters_use_saved_records(self):
        data_manager.save_transactions(
            [
                {
                    "id": "income-1",
                    "type": "income",
                    "description": "Pay",
                    "amount": 50000,
                    "category": "Salary",
                    "date": "2026-03-02",
                },
                {
                    "id": "expense-1",
                    "type": "expense",
                    "description": "Market",
                    "amount": 1250,
                    "category": "Food",
                    "date": "2026-03-03",
                },
            ]
        )

        self.assertEqual(
            finance_service.get_summary(),
            {"income": 50000, "expenses": 1250, "balance": 48750},
        )
        self.assertEqual(
            [item["id"] for item in finance_service.get_transactions(
                search="market",
                transaction_type="expense",
                date_from=date(2026, 3, 1),
            )],
            ["expense-1"],
        )

    def test_restore_creates_a_safety_backup(self):
        original = [
            {
                "id": "original",
                "type": "income",
                "description": "Pay",
                "amount": 50000,
                "category": "Salary",
                "date": "2026-03-02",
            }
        ]
        data_manager.save_transactions(original)
        backup_path = backups.create_backup("manual")
        data_manager.save_transactions([])

        restored = finance_service.restore_transactions(backup_path.name)

        self.assertEqual(restored, original)
        self.assertEqual(len(finance_service.list_backups()), 2)

    def test_restore_rejects_paths_outside_the_backup_directory(self):
        with self.assertRaises(ValueError):
            finance_service.restore_transactions("..\\transactions.json")


if __name__ == "__main__":
    unittest.main()
