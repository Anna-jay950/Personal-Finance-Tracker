from decimal import Decimal
from modules.transactions import transactions


def calculate_totals(records):
    total_income = 0
    total_expense = 0

    for transaction in records:
        if transaction["type"] == "income":
            total_income += transaction["amount"]
        else:
            total_expense += transaction["amount"]

    return {
        "income": total_income,
        "expenses": total_expense,
        "balance": total_income - total_expense,
    }


def top_expense_categories(records):
    """Return the biggest expense categories in the latest month with expenses."""
    expenses = [record for record in records if record["type"] == "expense"]
    if not expenses:
        return {"month": None, "categories": []}

    month = max(record["date"][:7] for record in expenses)
    names = {}
    totals = {}
    for record in expenses:
        if record["date"][:7] != month:
            continue
        name = record["category"].strip()
        key = name.casefold()
        names.setdefault(key, name)
        totals[key] = totals.get(key, 0) + record["amount"]

    highest = max(totals.values())
    return {
        "month": month,
        "categories": [
            {"name": names[key], "amount": amount}
            for key, amount in totals.items()
            if amount == highest
        ],
    }


def calculate_balance():
    totals = calculate_totals(transactions)

    print("\n===Financial Statement===\n")
    print(f"Total Income: GH₵{Decimal(totals['income']) / 100:.2f}")
    print(f"Total Expenses: GH₵{Decimal(totals['expenses']) / 100:.2f}")
    print(f"Available Balance: GH₵{Decimal(totals['balance']) / 100:.2f}")

