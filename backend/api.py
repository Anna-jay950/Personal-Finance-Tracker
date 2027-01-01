from datetime import date
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from modules import finance_service

app = FastAPI(title="Personal Finance Tracker")


class TransactionInput(BaseModel):
    type: Literal["income", "expense"]
    description: str = Field(min_length=1)
    amount: str = Field(min_length=1)
    category: str = Field(min_length=1)
    date: str | None = None


class RestoreInput(BaseModel):
    confirmed: bool


@app.get("/api/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/summary")
def summary():
    try:
        return finance_service.get_summary()
    except finance_service.FinanceDataError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error


@app.get("/api/top-spending")
def top_spending():
    try:
        return finance_service.get_top_spending()
    except finance_service.FinanceDataError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error


@app.get("/api/transactions")
def transactions(
    search: str | None = None,
    transaction_type: Literal["income", "expense"] | None = Query(
        default=None, alias="type"
    ),
    category: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
):
    try:
        return finance_service.get_transactions(
            search=search,
            transaction_type=transaction_type,
            category=category,
            date_from=date_from,
            date_to=date_to,
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except finance_service.FinanceDataError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error


@app.get("/api/categories")
def categories(transaction_type: Literal["income", "expense"] | None = Query(
    default=None, alias="type"
)):
    try:
        return finance_service.get_categories(transaction_type)
    except finance_service.FinanceDataError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error


@app.post("/api/transactions", status_code=201)
def add_transaction(transaction: TransactionInput):
    try:
        return finance_service.create_transaction(
            transaction.type,
            transaction.description,
            transaction.amount,
            transaction.category,
            transaction.date,
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except finance_service.FinanceDataError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    except OSError as error:
        raise HTTPException(
            status_code=500,
            detail="The transaction could not be saved.",
        ) from error


@app.get("/api/backups")
def backups():
    return finance_service.list_backups()


@app.post("/api/backups", status_code=201)
def create_backup():
    try:
        backup_path = finance_service.create_manual_backup()
        return {"name": backup_path.name, "type": "manual"}
    except FileNotFoundError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except OSError as error:
        raise HTTPException(
            status_code=500,
            detail="A backup could not be created.",
        ) from error


@app.post("/api/backups/{filename}/restore")
def restore_backup(filename: str, request: RestoreInput):
    if not request.confirmed:
        raise HTTPException(
            status_code=400,
            detail="Confirm the restore action before continuing.",
        )
    try:
        restored = finance_service.restore_transactions(filename)
        return {"restored_count": len(restored)}
    except FileNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except finance_service.FinanceDataError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    except OSError as error:
        raise HTTPException(
            status_code=500,
            detail="The backup could not be restored.",
        ) from error


frontend_dist = Path(__file__).resolve().parents[1] / "frontend" / "dist"
if frontend_dist.is_dir():
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")
