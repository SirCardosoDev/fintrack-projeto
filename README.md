# 💰 FinTrack API

![CI](https://github.com/SEU-USUARIO/fintrack-api/actions/workflows/ci.yml/badge.svg)
![Python](https://img.shields.io/badge/python-3.13-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.167-009688)

API REST para controle de finanças pessoais: cadastro de usuários com autenticação JWT,
registro de receitas e despesas e relatórios mensais por categoria.

## ✨ Funcionalidades

- **Autenticação JWT** (registro, login, rota `/auth/me`), senhas com hash PBKDF2-SHA256 + salt
- **CRUD de transações** com validação (valores positivos, 2 casas decimais, tipos fixos)
- **Filtros e paginação**: por tipo, categoria e intervalo de datas
- **Relatório mensal**: receitas, despesas, saldo e despesas agrupadas por categoria (agregação no banco)
- **Isolamento entre usuários**: ninguém acessa dados de outro usuário (retorna 404, sem vazar existência)
- Documentação interativa automática (Swagger) em `/docs`

## 🏗️ Arquitetura

```
app/
├── main.py          # criação da aplicação e registro das rotas
├── config.py        # configuração via variáveis de ambiente (12-factor)
├── database.py      # engine e sessão SQLAlchemy 2.0
├── models.py        # entidades do banco (ORM)
├── schemas.py       # contratos de entrada/saída (Pydantic v2)
├── security.py      # hash de senha e tokens JWT
├── deps.py          # injeção de dependências (sessão, usuário autenticado)
├── routers/         # camada HTTP (auth, transactions, reports)
└── services/        # regras de negócio, independentes de HTTP
tests/               # testes de integração com banco em memória
```

**Decisões técnicas**

| Decisão | Motivo |
|---|---|
| `Decimal` / `NUMERIC(12,2)` para valores | `float` gera erros de arredondamento com dinheiro |
| Regras de relatório em `services/` | Separa domínio de transporte e facilita testes |
| SQLite em testes, PostgreSQL no Docker | Testes rápidos e isolados; produção com banco robusto |
| 404 para recursos de outros usuários | Evita enumeração de IDs |
| Container roda como usuário sem privilégios | Boa prática de segurança |

## 🚀 Como executar

### Com Docker (recomendado)

```bash
cp .env.example .env
docker compose up --build
```

Acesse a documentação em http://localhost:8000/docs

### Localmente

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```

Sem `.env`, a aplicação usa SQLite local (`fintrack.db`).

## 🧪 Testes e qualidade

```bash
pytest          # 16 testes de integração
ruff check .    # lint
ruff format .   # formatação
```

O pipeline de CI (GitHub Actions) roda lint, testes e build da imagem Docker a cada push e pull request.

## 📡 Exemplo de uso

```bash
# Registrar e autenticar
curl -X POST localhost:8000/auth/register -H "Content-Type: application/json" \
  -d '{"email":"ana@example.com","password":"senha-forte-123"}'

TOKEN=$(curl -s -X POST localhost:8000/auth/login \
  -d "username=ana@example.com&password=senha-forte-123" | jq -r .access_token)

# Criar uma despesa
curl -X POST localhost:8000/transactions -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"description":"Aluguel","amount":"1200","type":"expense","category":"moradia","date":"2026-12-01"}'

# Relatório do mês
curl "localhost:8000/reports/monthly?year=2026&month=12" -H "Authorization: Bearer $TOKEN"
```

Resposta:

```json
{
  "year": 2026, "month": 12,
  "income": "0.00", "expense": "1200.00", "balance": "-1200.00",
  "expenses_by_category": [{"category": "moradia", "total": "1200.00"}]
}
```

## 🗺️ Próximos passos

- [ ] Migrações com Alembic
- [ ] Refresh tokens e rate limiting no login
- [ ] Orçamentos mensais por categoria com alertas
- [ ] Importação de extratos (CSV/OFX)
- [ ] Deploy (Render, Fly.io ou AWS) com link público

## 📄 Licença

MIT
