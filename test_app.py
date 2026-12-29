import os, tempfile, unittest
from unittest.mock import patch, AsyncMock

tmp = tempfile.TemporaryDirectory()
os.environ["SHIFT_DATA"] = tmp.name
for k in ("MEKO_API_KEY", "MEKO_DATAPACK_ID", "OPENAI_API_KEY"):
    os.environ.pop(k, None)
import app
from fastapi.testclient import TestClient

import secrets


def browser():
    return TestClient(app.app, headers={"x-aftershift": "1"})


def creds(name="Alex", **kwargs):
    return dict(
        name=name,
        email=secrets.token_hex(6) + "@example.org",
        password=secrets.token_urlsafe(20),
        **kwargs
    )


def register(c, **kw):
    x = creds(**kw)
    r = c.post("/account/signup", json=x)
    assert r.status_code == 200, r.text
    return x, r.json()["code"]


class Workflow(unittest.TestCase):
    def test_handoff(self):
        client = browser()
        register(client)
        i = client.post(
            "/api",
            json=dict(owner="Alex", service="billing", title="Timeout", sev="SEV 2"),
        ).json()
        path = "/api/" + str(i)
        data = lambda: client.get(path).json()
        payload = dict(
            author="Alex",
            kind="Failed",
            action="Restart pods",
            note="Still slow",
            version=data()["events"][0]["id"],
        )
        self.assertEqual(client.post(path, json=payload).status_code, 200)
        self.assertEqual(client.post(path, json=payload).status_code, 409)
        payload.update(
            version=data()["events"][0]["id"],
            kind="Helped",
            action="Reboot pods",
            note="Latency down",
        )
        self.assertEqual(client.post(path, json=payload).status_code, 422)
        client.post(path, json=dict(**payload, override=True))
        self.assertIn("conflicting", data()["recommendation"])
        self.assertIsNone(data()["prior"])

    @patch("app.key", "mock")
    @patch("app.meko", new_callable=AsyncMock)
    def test_remote(self, m):
        client = browser()
        register(client, samples=True)
        from accounts import store

        with store() as db:
            team = db.execute(
                "select team from users where id=?",
                (client.get("/account/me").json()["id"],),
            ).fetchone()[0]
        m.return_value = [
            {
                "text": "AfterShift "
                + team
                + ' checkout-api {"id":42,"kind":"Resolved","action":"Fix","note":"Remote clue","stamp":12,"incident":55}'
            }
        ]
        self.assertEqual(client.get("/api/1042").json()["why"], "Remote clue")
        self.assertIsNone(client.get("/api/1041").json()["prior"])
        m.side_effect = TimeoutError()
        self.assertIn("unavailable", client.get("/api/1042").json()["mode"])

    def test_private(self):
        a, b, c = browser(), browser(), browser()
        self.assertEqual(a.get("/api").status_code, 401)
        self.assertEqual(TestClient(app.app).post("/account/demo").status_code, 403)
        register(a)
        self.assertEqual(a.get("/api").json(), [])
        i = a.post(
            "/api",
            json=dict(owner="Spoof", service="api", title="Timeout", sev="SEV 1"),
        ).json()
        self.assertEqual(a.get("/api").json()[0]["owner"], "Alex")
        register(c)
        self.assertEqual(c.get("/api/" + str(i)).status_code, 404)
        self.assertEqual(c.get("/api").json(), [])
        code = a.post("/account/invite").json()["code"]
        register(b, name="Sam", code=code)
        self.assertEqual(b.get("/api").json()[0]["id"], i)
        self.assertEqual(b.post("/account/invite").status_code, 403)
        self.assertEqual(
            browser()
            .post("/account/signup", json=creds("Other", code=code))
            .status_code,
            400,
        )
        uid = b.get("/account/me").json()["id"]
        self.assertEqual(c.post("/account/disable/" + str(uid)).status_code, 400)
        self.assertEqual(a.post("/account/disable/" + str(uid)).status_code, 200)
        self.assertEqual(b.get("/api").status_code, 401)

    def test_recovery(self):
        a, b = browser(), browser()
        x, code = register(a)
        self.assertEqual(b.post("/account/login", json=x).status_code, 200)
        new = secrets.token_urlsafe(20)
        self.assertEqual(
            a.post(
                "/account/password", json=dict(current=x["password"], new=new)
            ).status_code,
            200,
        )
        self.assertEqual(b.get("/api").status_code, 401)
        self.assertEqual(b.post("/account/login", json=x).status_code, 401)
        x.update(code=code, password=secrets.token_urlsafe(16))
        self.assertEqual(b.post("/account/recover", json=x).status_code, 200)
        self.assertEqual(a.get("/api").status_code, 401)
        self.assertEqual(a.post("/account/recover", json=x).status_code, 400)
        b.post("/account/logout")
        self.assertEqual(b.get("/api").status_code, 401)
        self.assertEqual(b.post("/account/login", json=x).status_code, 200)
