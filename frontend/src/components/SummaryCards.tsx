import type { MonthlySummary } from "../api/types";
import { formatMoney } from "../utils/format";

export function SummaryCards({ summary }: { summary: MonthlySummary }) {
  const balance = Number(summary.balance);
  return (
    <section className="stats" aria-label="Resumo do mês">
      <div className="stat">
        <span className="stat-label">Receitas</span>
        <strong className="stat-value">{formatMoney(summary.income)}</strong>
      </div>
      <div className="stat">
        <span className="stat-label">Despesas</span>
        <strong className="stat-value">{formatMoney(summary.expense)}</strong>
      </div>
      <div className="stat">
        <span className="stat-label">Saldo</span>
        <strong className="stat-value" data-negative={balance < 0}>
          {formatMoney(summary.balance)}
        </strong>
        {/* O estado é dito em texto, não só por cor. */}
        <span className="stat-note">
          {balance < 0 ? "▼ Gastou mais do que recebeu" : "▲ Dentro do orçamento"}
        </span>
      </div>
    </section>
  );
}
