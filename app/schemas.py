import datetime as dt
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models import TransactionType

CENTS = Decimal("0.01")


def _to_cents(value: Decimal | None) -> Decimal | None:
    return None if value is None else value.quantize(CENTS)


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TransactionBase(BaseModel):
    description: str = Field(min_length=1, max_length=255)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    type: TransactionType
    category: str = Field(min_length=1, max_length=50)
    date: dt.date

    _normalize_amount = field_validator("amount")(_to_cents)


class TransactionCreate(TransactionBase):
    pass


class TransactionUpdate(BaseModel):
    description: str | None = Field(default=None, min_length=1, max_length=255)
    amount: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    type: TransactionType | None = None
    category: str | None = Field(default=None, min_length=1, max_length=50)
    date: dt.date | None = None

    _normalize_amount = field_validator("amount")(_to_cents)


class TransactionOut(TransactionBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


class Page[T](BaseModel):
    items: list[T]
    total: int
    limit: int
    offset: int


class CategoryTotal(BaseModel):
    category: str
    total: Decimal


class MonthlySummary(BaseModel):
    year: int
    month: int
    income: Decimal
    expense: Decimal
    balance: Decimal
    expenses_by_category: list[CategoryTotal]
