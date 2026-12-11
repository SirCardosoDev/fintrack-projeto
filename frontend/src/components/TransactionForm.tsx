import { useState } from "react";
import type { FormEvent } from "react";
import type { Transaction, TransactionInput, TransactionType } from "../api/types";
import { todayIso } from "../utils/format";

const SUGGESTED_CATEGORIES = [
  "alimentacao",
  "moradia",
  "transporte",
  "saude",
  "educacao",
  "lazer",
  "salario",
  "freelance",
  "investimentos",
];

/** Aceita "1.234,56" (pt-BR) e "1234.56". */
export function parseAmount(input: string): number {
  const text = input.trim();
  const normalized = text.includes(",") ? text.replace(/\./g, "").replace(",", ".") : text;
  return Number(normalized);
}

interface Props {
  initial?: Transaction | null;
  onSubmit: (data: TransactionInput) => Promise<void>;
  onCancel?: () => void;
}

export function TransactionForm({ initial, onSubmit, onCancel }: Props) {
  const [description, setDescription] = useState(initial?.description ?? "");
  const [amount, setAmount] = useState(initial?.amount ?? "");
  const [type, setType] = useState<TransactionType>(initial?.type ?? "expense");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [date, setDate] = useState(initial?.date ?? todayIso());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // Aceita vírgula como separador decimal (padrão brasileiro).
    const value = parseAmount(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        description: description.trim(),
        amount: value.toFixed(2),
        type,
        category: category.trim().toLowerCase(),
        date,
      });
      if (!initial) {
        setDescription("");
        setAmount("");
        setCategory("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <fieldset className="segmented">
        <legend className="sr-only">Tipo</legend>
        {(["expense", "income"] as const).map((t) => (
          <label key={t} data-checked={type === t}>
            <input
              type="radio"
              name="type"
              value={t}
              checked={type === t}
              onChange={() => setType(t)}
            />
            {t === "expense" ? "Despesa" : "Receita"}
          </label>
        ))}
      </fieldset>

      <label>
        Descrição
        <input
          required
          maxLength={255}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>

      <div className="form-row">
        <label>
          Valor (R$)
          <input
            required
            inputMode="decimal"
            placeholder="0,00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <label>
          Data
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>

      <label>
        Categoria
        <input
          required
          maxLength={50}
          list="categories"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
        <datalist id="categories">
          {SUGGESTED_CATEGORIES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
        )}
        <button type="submit" disabled={saving}>
          {saving ? "Salvando…" : initial ? "Salvar alterações" : "Adicionar"}
        </button>
      </div>
    </form>
  );
}
