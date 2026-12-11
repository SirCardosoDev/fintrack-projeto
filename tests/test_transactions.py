from tests.conftest import make_user

SALARY = {
    "description": "Salário",
    "amount": "5000.00",
    "type": "income",
    "category": "salario",
    "date": "2026-11-05",
}
MARKET = {
    "description": "Supermercado",
    "amount": "350.40",
    "type": "expense",
    "category": "alimentacao",
    "date": "2026-11-10",
}


def test_crud_flow(client, auth_headers):
    created = client.post("/transactions", json=MARKET, headers=auth_headers)
    assert created.status_code == 201
    tx_id = created.json()["id"]

    got = client.get(f"/transactions/{tx_id}", headers=auth_headers)
    assert got.json()["amount"] == "350.40"

    patched = client.patch(
        f"/transactions/{tx_id}", json={"amount": "400.00"}, headers=auth_headers
    )
    assert patched.status_code == 200
    assert patched.json()["amount"] == "400.00"
    assert patched.json()["description"] == "Supermercado"

    assert client.delete(f"/transactions/{tx_id}", headers=auth_headers).status_code == 204
    assert client.get(f"/transactions/{tx_id}", headers=auth_headers).status_code == 404


def test_amount_must_be_positive(client, auth_headers):
    resp = client.post("/transactions", json={**MARKET, "amount": "-10"}, headers=auth_headers)
    assert resp.status_code == 422


def test_patch_rejects_null(client, auth_headers):
    tx_id = client.post("/transactions", json=MARKET, headers=auth_headers).json()["id"]
    resp = client.patch(f"/transactions/{tx_id}", json={"amount": None}, headers=auth_headers)
    assert resp.status_code == 422


def test_list_filters_and_pagination(client, auth_headers):
    client.post("/transactions", json=SALARY, headers=auth_headers)
    for i in range(3):
        client.post("/transactions", json={**MARKET, "date": f"2026-11-1{i}"}, headers=auth_headers)

    page = client.get("/transactions?limit=2", headers=auth_headers).json()
    assert page["total"] == 4
    assert len(page["items"]) == 2
    assert page["items"][0]["date"] == "2026-11-12"  # mais recente primeiro

    expenses = client.get("/transactions?type=expense", headers=auth_headers).json()
    assert expenses["total"] == 3

    ranged = client.get(
        "/transactions?start_date=2026-11-11&end_date=2026-11-12", headers=auth_headers
    ).json()
    assert ranged["total"] == 2


def test_users_cannot_see_each_other_transactions(client):
    alice = make_user(client, "alice@example.com")
    bob = make_user(client, "bob@example.com")

    tx_id = client.post("/transactions", json=MARKET, headers=alice).json()["id"]

    assert client.get(f"/transactions/{tx_id}", headers=bob).status_code == 404
    assert client.delete(f"/transactions/{tx_id}", headers=bob).status_code == 404
    assert client.get("/transactions", headers=bob).json()["total"] == 0


def test_amount_is_normalized_to_cents(client, auth_headers):
    resp = client.post("/transactions", json={**MARKET, "amount": "1200"}, headers=auth_headers)
    assert resp.json()["amount"] == "1200.00"
