import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../auth/AuthContext";
import { LoginPage } from "./LoginPage";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderPage() {
  return render(
    <AuthProvider>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe("LoginPage", () => {
  it("faz login e guarda o token", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(200, { access_token: "tok123" }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 1, email: "ana@example.com" }));
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText("E-mail"), "ana@example.com");
    await user.type(screen.getByLabelText("Senha"), "senha-forte-123");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    await vi.waitFor(() => expect(localStorage.getItem("fintrack.token")).toBe("tok123"));
    expect(fetchMock.mock.calls[0][0]).toBe("/api/auth/login");
    const meHeaders = new Headers(fetchMock.mock.calls[1][1]?.headers);
    expect(meHeaders.get("Authorization")).toBe("Bearer tok123");
  });

  it("exibe mensagem de erro da API", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      jsonResponse(401, { detail: "E-mail ou senha incorretos" }),
    );
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText("E-mail"), "ana@example.com");
    await user.type(screen.getByLabelText("Senha"), "senha-errada");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos");
  });

  it("alterna para o modo de cadastro", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: /cadastre-se/i }));
    expect(screen.getByRole("heading", { name: "Criar conta" })).toBeInTheDocument();
  });
});
