import type { Page, Transaction } from "../api/types";
import { formatDate, formatMoney } from "../utils/format";

interface Props {
  page: Page<Transaction>;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  onPageChange: (offset: number) => void;
}

export function TransactionList({ page, onEdit, onDelete, onPageChange }: Props) {
  if (page.total === 0) {
    return <p className="empty">Nenhuma transação encontrada.</p>;
  }

  const first = page.offset + 1;
  const last = page.offset + page.items.length;

  return (
    <>
      <div className="table-wrap">
        <table className="tx-table">
          <thead>
            <tr>
              <th>Data</th>
              <th>Descrição</th>
              <th>Categoria</th>
              <th className="num">Valor</th>
              <th>
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {page.items.map((tx) => (
              <tr key={tx.id}>
                <td>{formatDate(tx.date)}</td>
                <td>{tx.description}</td>
                <td>
                  <span className="tag">{tx.category}</span>
                </td>
                <td className="num" data-type={tx.type}>
                  {tx.type === "expense" ? "− " : "+ "}
                  {formatMoney(tx.amount)}
                </td>
                <td className="actions">
                  <button className="btn-ghost" onClick={() => onEdit(tx)}>
                    Editar
                  </button>
                  <button className="btn-ghost danger" onClick={() => onDelete(tx)}>
                    Excluir
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav className="pagination" aria-label="Paginação">
        <span>
          {first}–{last} de {page.total}
        </span>
        <button
          className="btn-ghost"
          disabled={page.offset === 0}
          onClick={() => onPageChange(Math.max(0, page.offset - page.limit))}
        >
          ← Anterior
        </button>
        <button
          className="btn-ghost"
          disabled={last >= page.total}
          onClick={() => onPageChange(page.offset + page.limit)}
        >
          Próxima →
        </button>
      </nav>
    </>
  );
}
