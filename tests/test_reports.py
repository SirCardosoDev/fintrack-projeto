from tests.conftest import make_user


def add(client, headers, amount, type_, category, date):
    client.post(
        "/transactions",
        json={
            "description": "x",
            "amount": amount,
            "type": type_,
            "category": category,
            "date": date,
        },
        headers=headers,
    )


def test_monthly_summary(client, auth_headers):
    add(client, auth_headers, "5000.00", "income", "salario", "2026-11-05")
    add(client, auth_headers, "1500.00", "expense", "moradia", "2026-11-10")
    add(client, auth_headers, "300.50", "expense", "alimentacao", "2026-11-15")
    add(client, auth_headers, "200.00", "expense", "alimentacao", "2026-11-30")
    add(client, auth_headers, "999.00", "expense", "lazer", "2026-12-01")  # fora do mês

    resp = client.get("/reports/monthly?year=2026&month=11", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["income"] == "5000.00"
    assert data["expense"] == "2000.50"
    assert data["balance"] == "2999.50"
    assert data["expenses_by_category"] == [
        {"category": "moradia", "total": "1500.00"},
        {"category": "alimentacao", "total": "500.50"},
    ]


def test_empty_month(client, auth_headers):
    data = client.get("/reports/monthly?year=2026&month=1", headers=auth_headers).json()
    assert data["balance"] == "0.00"
    assert data["expenses_by_category"] == []


def test_summary_is_per_user(client):
    alice = make_user(client, "alice@example.com")
    bob = make_user(client, "bob@example.com")
    add(client, alice, "100.00", "income", "freela", "2026-11-01")
    data = client.get("/reports/monthly?year=2026&month=11", headers=bob).json()
    assert data["income"] == "0.00"


def test_invalid_month(client, auth_headers):
    assert (
        client.get("/reports/monthly?year=2026&month=13", headers=auth_headers).status_code == 422
    )
