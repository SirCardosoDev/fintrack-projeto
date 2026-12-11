import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { parseAmount, TransactionForm } from "./TransactionForm";

describe("parseAmount", () => {
  it.each([
    ["1.234,56", 1234.56],
    ["10,5", 10.5],
    ["1234.56", 1234.56],
    ["abc", NaN],
  ])("converte %s", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });
});

describe("TransactionForm", () => {
  it("envia os dados normalizados", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<TransactionForm onSubmit={onSubmit} />);

    await user.click(screen.getByLabelText("Receita"));
    await user.type(screen.getByLabelText("Descrição"), "Salário");
    await user.type(screen.getByLabelText("Valor (R$)"), "5.000,00");
    await user.type(screen.getByLabelText("Categoria"), "Salario");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        description: "Salário",
        amount: "5000.00",
        type: "income",
        category: "salario",
      }),
    );
  });

  it("bloqueia valor zero ou negativo", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<TransactionForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText("Descrição"), "Teste");
    await user.type(screen.getByLabelText("Valor (R$)"), "0");
    await user.type(screen.getByLabelText("Categoria"), "lazer");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(screen.getByRole("alert")).toHaveTextContent("maior que zero");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("mostra o erro devolvido pela API", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Falha no servidor"));
    const user = userEvent.setup();
    render(<TransactionForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText("Descrição"), "Teste");
    await user.type(screen.getByLabelText("Valor (R$)"), "10");
    await user.type(screen.getByLabelText("Categoria"), "lazer");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Falha no servidor");
  });
});
