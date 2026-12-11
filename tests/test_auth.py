from app.security import hash_password, verify_password


def test_password_hash_roundtrip():
    stored = hash_password("minha-senha")
    assert stored != "minha-senha"
    assert verify_password("minha-senha", stored)
    assert not verify_password("outra-senha", stored)


def test_register_and_login(client):
    resp = client.post("/auth/register", json={"email": "a@b.com", "password": "12345678"})
    assert resp.status_code == 201
    assert resp.json()["email"] == "a@b.com"
    assert "password" not in resp.json() and "hashed_password" not in resp.json()

    resp = client.post("/auth/login", data={"username": "a@b.com", "password": "12345678"})
    assert resp.status_code == 200
    token = resp.json()["access_token"]

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.json()["email"] == "a@b.com"


def test_duplicate_email_is_rejected(client):
    body = {"email": "a@b.com", "password": "12345678"}
    client.post("/auth/register", json=body)
    assert client.post("/auth/register", json=body).status_code == 409


def test_short_password_is_rejected(client):
    resp = client.post("/auth/register", json={"email": "a@b.com", "password": "123"})
    assert resp.status_code == 422


def test_wrong_password(client):
    client.post("/auth/register", json={"email": "a@b.com", "password": "12345678"})
    resp = client.post("/auth/login", data={"username": "a@b.com", "password": "errada!!"})
    assert resp.status_code == 401


def test_protected_route_requires_token(client):
    assert client.get("/transactions").status_code == 401
    bad = client.get("/transactions", headers={"Authorization": "Bearer token-invalido"})
    assert bad.status_code == 401
