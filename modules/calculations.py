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


def calculate_balance():
    totals = calculate_totals(transactions)

    print("\n===Financial Statement===\n")
    print(f"Total Income: GH₵{Decimal(totals['income']) / 100:.2f}")
    print(f"Total Expenses: GH₵{Decimal(totals['expenses']) / 100:.2f}")
    print(f"Available Balance: GH₵{Decimal(totals['balance']) / 100:.2f}")

