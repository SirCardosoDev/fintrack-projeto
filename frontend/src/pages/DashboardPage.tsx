import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import type {
  MonthlySummary,
  Page,
  Transaction,
  TransactionInput,
  TransactionType,
} from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { CategoryChart } from "../components/CategoryChart";
import { SummaryCards } from "../components/SummaryCards";
import { TransactionForm } from "../components/TransactionForm";
import { TransactionList } from "../components/TransactionList";
import { formatMonth, monthRange } from "../utils/format";

const PAGE_SIZE = 10;

export function DashboardPage() {
  const { user, logout } = useAuth();
  const now = new Date();
  const [period, setPeriod] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [typeFilter, setTypeFilter] = useState<TransactionType | "">("");
  const [offset, setOffset] = useState(0);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [page, setPage] = useState<Page<Transaction> | null>(null);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { start, end } = monthRange(period.year, period.month);
    try {
      const [s, p] = await Promise.all([
        api.monthlySummary(period.year, period.month),
        api.listTransactions({
          start_date: start,
          end_date: end,
          type: typeFilter,
          limit: PAGE_SIZE,
          offset,
        }),
      ]);
      setSummary(s);
      setPage(p);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar dados.");
    }
  }, [period, typeFilter, offset]);

  useEffect(() => {
    load();
  }, [load]);

  function shiftMonth(delta: number) {
    setPeriod(({ year, month }) => {
      const d = new Date(year, month - 1 + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() + 1 };
    });
    setOffset(0);
  }

  async function handleCreate(data: TransactionInput) {
    await api.createTransaction(data);
    await load();
  }

  async function handleUpdate(data: TransactionInput) {
    if (!editing) return;
    await api.updateTransaction(editing.id, data);
    setEditing(null);
    await load();
  }

  async function handleDelete(tx: Transaction) {
    if (!window.confirm(`Excluir "${tx.description}"?`)) return;
    await api.deleteTransaction(tx.id);
    // Se a página ficou vazia, volta uma página.
    if (page && page.items.length === 1 && offset > 0) setOffset(offset - PAGE_SIZE);
    else await load();
  }

  return (
    <>
      <header className="topbar">
        <span className="brand">FinTrack</span>
        <div className="topbar-user">
          <span className="muted">{user?.email}</span>
          <button className="btn-ghost" onClick={logout}>
            Sair
          </button>
        </div>
      </header>

      <main className="container">
        <div className="month-nav">
          <button className="btn-ghost" aria-label="Mês anterior" onClick={() => shiftMonth(-1)}>
            ←
          </button>
          <h1>{formatMonth(period.year, period.month)}</h1>
          <button className="btn-ghost" aria-label="Próximo mês" onClick={() => shiftMonth(1)}>
            →
          </button>
        </div>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        {summary && <SummaryCards summary={summary} />}

        <div className="grid">
          <section className="card">
            <h2>Despesas por categoria</h2>
            {summary && <CategoryChart data={summary.expenses_by_category} />}
          </section>

          <section className="card">
            <h2>{editing ? "Editar transação" : "Nova transação"}</h2>
            <TransactionForm
              // key força remontar o formulário ao trocar a transação em edição
              key={editing?.id ?? "new"}
              initial={editing}
              onSubmit={editing ? handleUpdate : handleCreate}
              onCancel={editing ? () => setEditing(null) : undefined}
            />
          </section>
        </div>

        <section className="card">
          <div className="card-header">
            <h2>Transações</h2>
            <label className="inline">
              Tipo
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as TransactionType | "");
                  setOffset(0);
                }}
              >
                <option value="">Todas</option>
                <option value="income">Receitas</option>
                <option value="expense">Despesas</option>
              </select>
            </label>
          </div>
          {page && (
            <TransactionList
              page={page}
              onEdit={setEditing}
              onDelete={handleDelete}
              onPageChange={setOffset}
            />
          )}
        </section>
      </main>
    </>
  );
}
