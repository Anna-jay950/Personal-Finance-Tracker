import re
import threading
import uuid
from datetime import datetime
from decimal import Decimal, InvalidOperation

from modules import backups, data_manager
from modules.calculations import calculate_totals, top_expense_categories
from modules.transactions import (
    expense_categories,
    income_categories,
    parse_transaction_date,
)

_data_lock = threading.RLock()
_BACKUP_NAME = re.compile(
    r"backup_(automatic|manual|safety)_(\d{8}_\d{6}_\d{6})\.json"
)


class FinanceDataError(Exception):
    pass


def _read_transactions():
    try:
        if data_manager.DATA_FILE.exists():
            return backups.validate_backup(data_manager.DATA_FILE)
        return data_manager.load_transactions()
    except ValueError as error:
        raise FinanceDataError("The saved transaction data is invalid.") from error
    except OSError as error:
        raise FinanceDataError("The saved transaction data could not be read.") from error


def get_summary():
    with _data_lock:
        return calculate_totals(_read_transactions())


def get_top_spending():
    with _data_lock:
        return top_expense_categories(_read_transactions())


def get_transactions(search=None, transaction_type=None, category=None, date_from=None, date_to=None):
    if transaction_type and transaction_type not in ("income", "expense"):
        raise ValueError("Transaction type must be income or expense.")
    if date_from and date_to and date_from > date_to:
        raise ValueError("The start date must be on or before the end date.")

    with _data_lock:
        records = _read_transactions()

    search_term = search.strip().casefold() if search else ""
    filtered = []
    for transaction in records:
        if transaction_type and transaction["type"] != transaction_type:
            continue
        if category and transaction["category"] != category:
            continue
        if date_from and transaction["date"] < date_from.isoformat():
            continue
        if date_to and transaction["date"] > date_to.isoformat():
            continue
        if search_term and search_term not in (
            f"{transaction['description']} {transaction['category']}".casefold()
        ):
            continue
        filtered.append(transaction)

    indexed = sorted(
        enumerate(filtered),
        key=lambda item: (item[1]["date"], item[0]),
        reverse=True,
    )
    return [transaction for _, transaction in indexed]


def get_categories(transaction_type=None):
    if transaction_type not in (None, "income", "expense"):
        raise ValueError("Transaction type must be income or expense.")

    if transaction_type == "income":
        categories = income_categories
    elif transaction_type == "expense":
        categories = expense_categories
    else:
        categories = [*income_categories, *expense_categories]

    with _data_lock:
        records = _read_transactions()

    existing = [
        transaction["category"]
        for transaction in records
        if transaction_type is None or transaction["type"] == transaction_type
    ]
    return list(dict.fromkeys([*categories, *existing]))


def create_transaction(
    transaction_type, description, amount, category, transaction_date=None
):
    if transaction_type not in ("income", "expense"):
        raise ValueError("Transaction type must be income or expense.")

    description = description.strip()
    if not description:
        raise ValueError("Description cannot be empty.")

    category = category.strip()
    if not category:
        raise ValueError("Category cannot be empty.")

    try:
        parsed_amount = Decimal(amount.strip())
        if (
            not parsed_amount.is_finite()
            or parsed_amount <= 0
            or parsed_amount != parsed_amount.quantize(Decimal("0.01"))
        ):
            raise ValueError("Amount must be positive and have no more than two decimal places.")
    except InvalidOperation as error:
        raise ValueError("Enter a valid amount with no more than two decimal places.") from error

    amount_minor = int(parsed_amount * 100)
    if amount_minor <= 0:
        raise ValueError("Amount must be at least GH₵0.01.")

    transaction = {
        "id": str(uuid.uuid4()),
        "type": transaction_type,
        "description": description,
        "amount": amount_minor,
        "category": category,
        "date": parse_transaction_date(transaction_date),
    }

    with _data_lock:
        records = _read_transactions()
        records.append(transaction)
        data_manager.save_transactions(records)

        backup_warning = None
        try:
            backups.create_backup("automatic")
        except OSError:
            backup_warning = (
                "The transaction was saved, but its automatic backup could not be created."
            )

    return {"transaction": transaction, "backup_warning": backup_warning}


def list_backups():
    backup_dir = backups.DATA_BACKUP_DIR
    if not backup_dir.exists():
        return []

    entries = []
    for path in backup_dir.glob("backup_*.json"):
        match = _BACKUP_NAME.fullmatch(path.name)
        if not match:
            continue
        created_at = datetime.strptime(match.group(2), "%Y%m%d_%H%M%S_%f")
        entries.append(
            {
                "name": path.name,
                "type": match.group(1),
                "created_at": created_at.isoformat(),
            }
        )

    return sorted(entries, key=lambda backup: backup["name"], reverse=True)


def create_manual_backup():
    with _data_lock:
        return backups.create_backup("manual")


def restore_transactions(filename):
    if not _BACKUP_NAME.fullmatch(filename):
        raise ValueError("Choose a valid backup file.")

    backup_dir = backups.DATA_BACKUP_DIR.resolve()
    backup_path = (backup_dir / filename).resolve()
    if backup_path.parent != backup_dir:
        raise ValueError("Choose a valid backup file.")
    if not backup_path.is_file():
        raise FileNotFoundError("The selected backup is no longer available.")

    with _data_lock:
        return backups.restore_backup(backup_path)
