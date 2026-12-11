"""Regras de negócio de relatórios, isoladas da camada HTTP para facilitar testes."""

from calendar import monthrange
from datetime import date
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Transaction, TransactionType
from app.schemas import CategoryTotal, MonthlySummary

ZERO = Decimal("0.00")


def monthly_summary(db: Session, user_id: int, year: int, month: int) -> MonthlySummary:
    first_day = date(year, month, 1)
    last_day = date(year, month, monthrange(year, month)[1])
    in_period = (
        Transaction.owner_id == user_id,
        Transaction.date >= first_day,
        Transaction.date <= last_day,
    )

    totals = dict(
        db.execute(
            select(Transaction.type, func.sum(Transaction.amount))
            .where(*in_period)
            .group_by(Transaction.type)
        ).all()
    )
    income = Decimal(totals.get(TransactionType.INCOME) or ZERO).quantize(ZERO)
    expense = Decimal(totals.get(TransactionType.EXPENSE) or ZERO).quantize(ZERO)

    by_category = db.execute(
        select(Transaction.category, func.sum(Transaction.amount).label("total"))
        .where(*in_period, Transaction.type == TransactionType.EXPENSE)
        .group_by(Transaction.category)
        .order_by(func.sum(Transaction.amount).desc())
    ).all()

    return MonthlySummary(
        year=year,
        month=month,
        income=income,
        expense=expense,
        balance=income - expense,
        expenses_by_category=[
            CategoryTotal(category=c, total=Decimal(t).quantize(ZERO)) for c, t in by_category
        ],
    )
