from datetime import date
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, Response, status
from sqlalchemy import func, select

from app.deps import CurrentUser, DbSession
from app.models import Transaction, TransactionType
from app.schemas import Page, TransactionCreate, TransactionOut, TransactionUpdate

router = APIRouter(prefix="/transactions", tags=["transactions"])


def _get_owned(db: DbSession, user: CurrentUser, transaction_id: int) -> Transaction:
    tx = db.get(Transaction, transaction_id)
    # Retorna 404 (e não 403) para não revelar a existência de recursos de outros usuários.
    if tx is None or tx.owner_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Transação não encontrada")
    return tx


@router.post("", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
def create_transaction(payload: TransactionCreate, db: DbSession, user: CurrentUser) -> Transaction:
    tx = Transaction(**payload.model_dump(), owner_id=user.id)
    db.add(tx)
    db.commit()
    return tx


@router.get("", response_model=Page[TransactionOut])
def list_transactions(
    db: DbSession,
    user: CurrentUser,
    type: TransactionType | None = None,
    category: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Page[TransactionOut]:
    conditions = [Transaction.owner_id == user.id]
    if type:
        conditions.append(Transaction.type == type)
    if category:
        conditions.append(Transaction.category == category)
    if start_date:
        conditions.append(Transaction.date >= start_date)
    if end_date:
        conditions.append(Transaction.date <= end_date)

    total = db.scalar(select(func.count()).select_from(Transaction).where(*conditions)) or 0
    rows = db.scalars(
        select(Transaction)
        .where(*conditions)
        .order_by(Transaction.date.desc(), Transaction.id.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    return Page[TransactionOut](
        items=[TransactionOut.model_validate(r) for r in rows],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/{transaction_id}", response_model=TransactionOut)
def get_transaction(transaction_id: int, db: DbSession, user: CurrentUser) -> Transaction:
    return _get_owned(db, user, transaction_id)


@router.patch("/{transaction_id}", response_model=TransactionOut)
def update_transaction(
    transaction_id: int, payload: TransactionUpdate, db: DbSession, user: CurrentUser
) -> Transaction:
    tx = _get_owned(db, user, transaction_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        if value is None:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT, f"'{field}' não pode ser nulo"
            )
        setattr(tx, field, value)
    db.commit()
    return tx


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(transaction_id: int, db: DbSession, user: CurrentUser) -> Response:
    tx = _get_owned(db, user, transaction_id)
    db.delete(tx)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
