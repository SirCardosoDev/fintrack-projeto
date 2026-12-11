import { useState } from "react";
import type { CategoryTotal } from "../api/types";
import { formatMoney } from "../utils/format";

interface Tooltip {
  category: string;
  total: string;
  share: number;
}

/**
 * Barras horizontais de despesas por categoria (série única, ordenada do maior
 * para o menor). Cada linha traz rótulo e valor em texto, então o gráfico também
 * funciona como tabela para leitores de tela.
 */
export function CategoryChart({ data }: { data: CategoryTotal[] }) {
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);

  if (data.length === 0) {
    return <p className="empty">Nenhuma despesa registrada neste mês.</p>;
  }

  const values = data.map((d) => Number(d.total));
  const max = Math.max(...values);
  const sum = values.reduce((a, b) => a + b, 0);

  return (
    <div className="chart" onMouseLeave={() => setTooltip(null)}>
      <table className="bars">
        <caption className="sr-only">Despesas por categoria</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Categoria</th>
            <th scope="col">Distribuição</th>
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => {
            const value = Number(d.total);
            const info = { category: d.category, total: d.total, share: value / sum };
            return (
              <tr
                key={d.category}
                className="bar-row"
                tabIndex={0}
                onMouseEnter={() => setTooltip(info)}
                onFocus={() => setTooltip(info)}
                onBlur={() => setTooltip(null)}
              >
                <th scope="row" className="bar-label">
                  {d.category}
                </th>
                <td className="bar-track" aria-hidden="true">
                  <div className="bar" style={{ width: `${(value / max) * 100}%` }} />
                </td>
                <td className="bar-value">{formatMoney(d.total)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="chart-tooltip" role="status" aria-live="polite">
        {tooltip ? (
          <>
            <strong>{tooltip.category}</strong>: {formatMoney(tooltip.total)} ·{" "}
            {(tooltip.share * 100).toFixed(1).replace(".", ",")}% das despesas
          </>
        ) : (
          <span className="muted">Passe o mouse sobre uma categoria para ver o percentual.</span>
        )}
      </div>
    </div>
  );
}
