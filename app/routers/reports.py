from typing import Annotated

from fastapi import APIRouter, Query

from app.deps import CurrentUser, DbSession
from app.schemas import MonthlySummary
from app.services.reports import monthly_summary

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/monthly", response_model=MonthlySummary)
def get_monthly_summary(
    db: DbSession,
    user: CurrentUser,
    year: Annotated[int, Query(ge=2000, le=2100)],
    month: Annotated[int, Query(ge=1, le=12)],
) -> MonthlySummary:
    return monthly_summary(db, user.id, year, month)
