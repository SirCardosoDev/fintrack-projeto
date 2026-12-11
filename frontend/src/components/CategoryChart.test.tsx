import { fireEvent, render, screen } from "@testing-library/react";
import { CategoryChart } from "./CategoryChart";

const data = [
  { category: "moradia", total: "1500.00" },
  { category: "alimentacao", total: "500.00" },
];

describe("CategoryChart", () => {
  it("mostra mensagem quando não há despesas", () => {
    render(<CategoryChart data={[]} />);
    expect(screen.getByText(/nenhuma despesa/i)).toBeInTheDocument();
  });

  it("dimensiona as barras proporcionalmente ao maior valor", () => {
    const { container } = render(<CategoryChart data={data} />);
    const bars = container.querySelectorAll<HTMLElement>(".bar");
    expect(bars[0].style.width).toBe("100%");
    expect(parseFloat(bars[1].style.width)).toBeCloseTo(33.33, 1);
  });

  it("exibe o percentual da categoria ao passar o mouse", () => {
    render(<CategoryChart data={data} />);
    fireEvent.mouseEnter(screen.getByRole("rowheader", { name: "moradia" }).closest("tr")!);
    expect(screen.getByRole("status")).toHaveTextContent("75,0% das despesas");
  });
});
