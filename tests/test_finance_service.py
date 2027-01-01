import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException

from backend import api
from modules import backups, data_manager, finance_service, transactions
from modules.calculations import top_expense_categories


def _record(amount, category, day, transaction_type="expense"):
    return {
        "id": f"{day}-{category}-{amount}",
        "type": transaction_type,
        "description": "Test entry",
        "amount": amount,
        "category": category,
        "date": day,
    }


class TopExpenseCategoriesTests(unittest.TestCase):
    def test_no_expenses(self):
        empty = {"month": None, "categories": []}
        income_only = [_record(50000, "Salary", "2026-03-02", "income")]

        self.assertEqual(top_expense_categories([]), empty)
        self.assertEqual(top_expense_categories(income_only), empty)

    def test_sums_each_category_and_picks_the_biggest(self):
        records = [
            _record(600, "Food", "2026-03-01"),
            _record(1000, "Transport", "2026-03-02"),
            _record(700, "Food", "2026-03-03"),
        ]

        self.assertEqual(
            top_expense_categories(records),
            {"month": "2026-03", "categories": [{"name": "Food", "amount": 1300}]},
        )

    def test_newer_income_does_not_change_the_month_or_total(self):
        records = [
            _record(500, "Food", "2026-03-01"),
            _record(90000, "Food", "2026-03-05", "income"),
            _record(50000, "Salary", "2026-04-02", "income"),
        ]

        self.assertEqual(
            top_expense_categories(records),
            {"month": "2026-03", "categories": [{"name": "Food", "amount": 500}]},
        )

    def test_latest_month_is_used_across_years_in_any_saved_order(self):
        records = [
            _record(100, "Data", "2026-01-02"),
            _record(9000, "Rent", "2025-12-30"),
            _record(8000, "Food", "2025-01-15"),
        ]

        self.assertEqual(
            top_expense_categories(records),
            {"month": "2026-01", "categories": [{"name": "Data", "amount": 100}]},
        )

    def test_returns_every_tied_category(self):
        records = [
            _record(500, "Food", "2026-03-01"),
            _record(500, "Transport", "2026-03-02"),
            _record(100, "Data", "2026-03-03"),
        ]
        two_way = [
            {"name": "Food", "amount": 500},
            {"name": "Transport", "amount": 500},
        ]

        self.assertEqual(top_expense_categories(records)["categories"], two_way)
        records.append(_record(400, "Data", "2026-03-04"))
        self.assertEqual(
            top_expense_categories(records)["categories"],
            [*two_way, {"name": "Data", "amount": 500}],
        )

    def test_ignores_capitals_and_keeps_the_first_spelling(self):
        records = [
            _record(300, "Food", "2026-03-01"),
            _record(400, "Transport", "2026-03-02"),
            _record(300, "food ", "2026-03-03"),
        ]

        self.assertEqual(
            top_expense_categories(records)["categories"],
            [{"name": "Food", "amount": 600}],
        )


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

    def test_cli_add_transaction_creates_an_automatic_backup(self):
        # Typed answers: type, description, amount, category number (1 is Food),
        # date (blank means today).
        answers = ["expense", "Lunch", "12.34", "1", ""]
        self.enterContext(patch.object(transactions, "transactions", []))
        self.enterContext(patch("builtins.input", side_effect=answers))
        self.enterContext(patch("builtins.print"))

        transactions.add_transaction()

        backup_files = list(backups.DATA_BACKUP_DIR.glob("backup_automatic_*.json"))
        self.assertEqual(len(backup_files), 1)
        saved = backups.validate_backup(backup_files[0])
        self.assertEqual(
            [(item["description"], item["amount"]) for item in saved],
            [("Lunch", 1234)],
        )

    def _add_with_cli(self, *date_answers):
        """Run the command line add with these date answers; return what it printed."""
        answers = ["expense", "Lunch", "12.34", "1", *date_answers]
        with (
            patch.object(transactions, "transactions", []) as ledger,
            patch("builtins.input", side_effect=answers),
            patch("builtins.print") as printed,
        ):
            ledger.extend(data_manager.load_transactions())
            transactions.add_transaction()
        return [str(call.args[0]) for call in printed.call_args_list]

    def test_cli_saves_blank_today_and_past_dates(self):
        today = date.today()
        yesterday = (today - timedelta(days=1)).isoformat()

        for typed in ("", today.isoformat(), yesterday):
            self._add_with_cli(typed)

        self.assertEqual(
            [item["date"] for item in data_manager.load_transactions()],
            [today.isoformat(), today.isoformat(), yesterday],
        )

    def test_cli_asks_again_after_a_bad_or_future_date(self):
        tomorrow = (date.today() + timedelta(days=1)).isoformat()

        printed = self._add_with_cli(
            tomorrow, "abc", "2026-02-30", "20260105", "2026-01-05"
        )

        self.assertEqual(printed.count("Date cannot be in the future."), 1)
        self.assertEqual(printed.count("Enter a real date as YYYY-MM-DD."), 3)
        self.assertEqual(
            [item["date"] for item in data_manager.load_transactions()],
            ["2026-01-05"],
        )
        self.assertEqual(len(finance_service.list_backups()), 1)

    def test_create_transaction_saves_blank_today_and_past_dates(self):
        today = date.today().isoformat()
        yesterday = (date.today() - timedelta(days=1)).isoformat()

        for typed, saved in ((None, today), ("", today), (today, today), (yesterday, yesterday)):
            with self.subTest(typed=typed):
                result = finance_service.create_transaction(
                    "expense", "Lunch", "1.00", "Food", typed
                )
                self.assertEqual(result["transaction"]["date"], saved)

    def test_create_transaction_rejects_bad_and_future_dates(self):
        tomorrow = (date.today() + timedelta(days=1)).isoformat()

        for typed in (tomorrow, "abc", "2026-02-30"):
            with self.subTest(typed=typed):
                with self.assertRaises(ValueError):
                    finance_service.create_transaction(
                        "expense", "Lunch", "1.00", "Food", typed
                    )

        self.assertFalse(data_manager.DATA_FILE.exists())
        self.assertEqual(finance_service.list_backups(), [])

    def test_api_passes_the_date_through_and_rejects_a_future_one(self):
        entry = {"type": "expense", "description": "Lunch", "amount": "1.00", "category": "Food"}
        tomorrow = (date.today() + timedelta(days=1)).isoformat()

        result = api.add_transaction(api.TransactionInput(**entry, date="2026-01-05"))
        with self.assertRaises(HTTPException) as raised:
            api.add_transaction(api.TransactionInput(**entry, date=tomorrow))

        self.assertEqual(result["transaction"]["date"], "2026-01-05")
        self.assertEqual(raised.exception.status_code, 422)
        self.assertEqual(raised.exception.detail, "Date cannot be in the future.")

    def test_older_entry_sorts_by_date_and_keeps_the_newer_top_category(self):
        data_manager.save_transactions([_record(500, "Food", "2026-03-03")])

        finance_service.create_transaction("expense", "Old bill", "90.00", "Rent", "2026-01-05")

        self.assertEqual(
            [item["date"] for item in finance_service.get_transactions()],
            ["2026-03-03", "2026-01-05"],
        )
        self.assertEqual(finance_service.get_summary()["expenses"], 9500)
        self.assertEqual(
            finance_service.get_top_spending(),
            {"month": "2026-03", "categories": [{"name": "Food", "amount": 500}]},
        )

    def test_saved_future_dates_still_load(self):
        tomorrow = (date.today() + timedelta(days=1)).isoformat()
        records = [_record(500, "Food", tomorrow)]
        data_manager.save_transactions(records)

        self.assertEqual(finance_service.get_transactions(), records)
        self.assertEqual(backups.validate_backup(data_manager.DATA_FILE), records)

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

    def test_top_spending_reads_saved_records(self):
        data_manager.save_transactions([_record(1250, "Food", "2026-03-03")])
        expected = {"month": "2026-03", "categories": [{"name": "Food", "amount": 1250}]}

        self.assertEqual(finance_service.get_top_spending(), expected)
        self.assertEqual(api.top_spending(), expected)

    def test_top_spending_reports_corrupt_data(self):
        data_manager.DATA_FILE.write_text("not json", encoding="utf-8")

        with self.assertRaises(finance_service.FinanceDataError):
            finance_service.get_top_spending()
        with self.assertRaises(HTTPException) as raised:
            api.top_spending()
        self.assertEqual(raised.exception.status_code, 500)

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
