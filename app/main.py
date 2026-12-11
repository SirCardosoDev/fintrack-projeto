from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.config import get_settings
from app.database import Base, engine
from app.routers import auth, reports, transactions


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Em produção, prefira migrações (ex.: Alembic). create_all mantém o exemplo simples.
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=get_settings().app_name,
    description="API REST para controle de finanças pessoais.",
    version="1.0.0",
    lifespan=lifespan,
)

app.include_router(auth.router)
app.include_router(transactions.router)
app.include_router(reports.router)


@app.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}
