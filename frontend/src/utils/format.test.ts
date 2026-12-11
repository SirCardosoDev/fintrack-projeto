import { formatDate, formatMoney, formatMonth, monthRange } from "./format";

describe("format", () => {
  it("formata moeda em real", () => {
    expect(formatMoney("1234.5")).toMatch(/R\$\s?1\.234,50/);
  });

  it("formata data ISO sem depender de fuso horário", () => {
    expect(formatDate("2026-12-01")).toBe("01/12/2026");
  });

  it("formata nome do mês com inicial maiúscula", () => {
    expect(formatMonth(2026, 3)).toBe("Março de 2026");
  });

  it("calcula o último dia do mês, inclusive em ano bissexto", () => {
    expect(monthRange(2028, 2)).toEqual({ start: "2028-02-01", end: "2028-02-29" });
    expect(monthRange(2026, 12)).toEqual({ start: "2026-12-01", end: "2026-12-31" });
  });
});
