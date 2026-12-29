import hashlib, os, time, secrets, re, sqlite3, hmac
from contextlib import contextmanager
from contextvars import ContextVar
from pathlib import Path
from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

root = Path(os.getenv("SHIFT_DATA", "data"))
root.mkdir(mode=0o700, parents=True, exist_ok=True)
actor = ContextVar("actor", default=None)
router = APIRouter(prefix="/account")
DAY = 86400


@contextmanager
def store():
    c = sqlite3.connect(root / "accounts.db", timeout=10)
    c.row_factory = sqlite3.Row
    try:
        with c:
            yield c
    finally:
        c.close()


with store() as c:
    c.executescript("""
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,team TEXT,workspace TEXT,role TEXT,password TEXT,recovery TEXT,active INTEGER DEFAULT 1,UNIQUE(team,name COLLATE NOCASE));
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,expires INTEGER);
    CREATE TABLE IF NOT EXISTS invites(code TEXT PRIMARY KEY,owner INTEGER,expires INTEGER);
    CREATE TABLE IF NOT EXISTS attempts(bucket TEXT,stamp INTEGER);
    CREATE INDEX IF NOT EXISTS throttle ON attempts(bucket,stamp);
    """)


def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()


def password(s, salt=None):
    salt = salt or secrets.token_hex(16)
    return (
        salt
        + ":"
        + hashlib.scrypt(
            s.encode(), salt=bytes.fromhex(salt), n=32768, r=8, p=3, maxmem=67108864
        ).hex()
    )


def matches(s, stored):
    return hmac.compare_digest(password(s, stored.split(":")[0]), stored)


def require(ok, msg, status=400):
    if not ok:
        raise HTTPException(status, msg)


def limit(request, email):
    now = int(time.time())
    with store() as c:
        c.execute("delete from attempts where stamp<?", (now - 300,))
        for bucket, maximum in [(digest(email), 15), (digest(request.client.host), 70)]:
            require(
                c.execute(
                    "select count(*) from attempts where bucket=?", (bucket,)
                ).fetchone()[0]
                < maximum,
                "Too many attempts. Try again in five minutes.",
                429,
            )
            c.execute("insert into attempts values(?,?)", (bucket, now))


def session(req):
    return digest(req.cookies.get("shift_session", ""))


def auth(req):
    with store() as c:
        row = c.execute(
            "select id,email,name,team,workspace,role from users join sessions on uid=id where token=? and expires>? and active=1",
            (session(req), time.time()),
        ).fetchone()
        return dict(row) if row else None


async def guard(req, call_next):
    if req.method == "POST" and req.headers.get("x-aftershift") != "1":
        return JSONResponse({"detail": "Invalid request"}, 403)
    protected = req.url.path.startswith(("/api", "/account/"))
    who = auth(req) if protected else None
    if (
        protected
        and not who
        and req.url.path
        not in [
            "/account/signup",
            "/account/login",
            "/account/demo",
            "/account/recover",
            "/account/logout",
        ]
    ):
        return JSONResponse({"detail": "Please sign in again."}, 401)
    if who and req.headers.get("x-shift-user", str(who["id"])) != str(who["id"]):
        return JSONResponse({"detail": "Account changed. Reload."}, 401)
    token = actor.set(who)
    try:
        response = await call_next(req)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        return response
    finally:
        actor.reset(token)


def start(req, res, c, uid, age=7 * DAY):
    token = secrets.token_urlsafe(32)
    c.execute(
        "delete from sessions where expires<? or token=?", (time.time(), session(req))
    )
    c.execute(
        "insert into sessions values(?,?,?)",
        (digest(token), uid, int(time.time()) + age),
    )
    res.set_cookie(
        "shift_session",
        token,
        max_age=age,
        httponly=True,
        samesite="lax",
        secure=req.url.scheme == "https"
        or req.headers.get("x-forwarded-proto") == "https"
        or os.getenv("SHIFT_SECURE") == "1",
    )


class Credentials(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(min_length=1, max_length=128)
    name: str = Field(default="", max_length=40)
    workspace: str = Field(default="", max_length=48)
    samples: bool = False
    code: str = Field(default="", max_length=128)


def valid(s):
    require(len(s) >= 12, "Use at least 12 characters for your password.")


@router.post("/signup")
def signup(x: Credentials, request: Request, response: Response):
    email = x.email.strip().lower()
    limit(request, email)
    valid(x.password)
    require(
        re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email) and x.name.strip(),
        "Enter your name and a valid email.",
    )
    team = secrets.token_hex(16)
    recovery = secrets.token_urlsafe(24)
    workspace = x.workspace.strip() or x.name.strip() + "’s team"
    with store() as c:
        c.execute("begin immediate")
        if x.code:
            owner = c.execute(
                "select team,workspace from invites join users on users.id=owner where code=? and expires>?",
                (digest(x.code.strip()), time.time()),
            ).fetchone()
            require(owner, "Invite invalid or expired.")
            team, workspace = owner
            c.execute("delete from invites where code=?", (digest(x.code.strip()),))
        try:
            uid = c.execute(
                "insert into users(email,name,team,workspace,role,password,recovery) values(?,?,?,?,?,?,?)",
                (
                    email,
                    x.name.strip(),
                    team,
                    workspace,
                    "member" if x.code else "owner",
                    password(x.password),
                    digest(recovery),
                ),
            ).lastrowid
        except sqlite3.IntegrityError:
            raise HTTPException(409, "Email or team display name already in use.")
        start(request, response, c, uid)
    if x.samples and not x.code:
        from app import init

        ctx = actor.set(dict(team=team, role="demo"))
        try:
            init()
        finally:
            actor.reset(ctx)
    return {"code": recovery}


@router.post("/login")
def login(x: Credentials, request: Request, response: Response):
    email = x.email.strip().lower()
    limit(request, email)
    with store() as c:
        u = c.execute(
            "select * from users where email=? and active and role!='demo'", (email,)
        ).fetchone()
        ok = matches(x.password, u["password"] if u else "00" * 16 + ":" + "00" * 64)
        require(u and ok, "Incorrect credentials or inactive account.", 401)
        start(request, response, c, u["id"])
    return {}


@router.post("/demo")
def demo(request: Request, response: Response):
    limit(request, secrets.token_hex(16))
    with store() as c:
        uid = c.execute(
            "insert into users(name,team,workspace,role) values('Maya Chen',?,'Sandbox','demo')",
            (secrets.token_hex(16),),
        ).lastrowid
        start(request, response, c, uid, DAY)
    return {}


@router.post("/logout")
def logout(request: Request, response: Response):
    with store() as c:
        c.execute("delete from sessions where token=?", (session(request),))
    response.delete_cookie("shift_session")
    return {}


@router.get("/me")
def me():
    u = actor.get()
    with store() as c:
        members = [
            dict(r)
            for r in c.execute(
                "select id,name,role from users where team=? and active order by id",
                (u["team"],),
            )
        ]
        disabled = (
            [
                dict(r)
                for r in c.execute(
                    "select id,name from users where team=? and active=0", (u["team"],)
                )
            ]
            if u["role"] == "owner"
            else []
        )
    return {k: v for k, v in u.items() if k != "team"} | {
        "members": members,
        "disabled": disabled,
    }


def owner():
    u = actor.get()
    require(u["role"] == "owner", "Owner access required.", 403)
    return u


@router.post("/invite")
def invite():
    u = owner()
    code = secrets.token_urlsafe(18)
    with store() as c:
        c.execute("delete from invites where owner=?", (u["id"],))
        c.execute(
            "insert into invites values(?,?,?)",
            (digest(code), u["id"], int(time.time()) + DAY),
        )
    return {"code": code}


@router.post("/revoke")
def revoke():
    with store() as c:
        c.execute("delete from invites where owner=?", (owner()["id"],))
    return {}


@router.post("/disable/{uid}")
def disable(uid: int):
    u = owner()
    with store() as c:
        require(
            c.execute(
                "update users set active=0 where team=? and id=? and role='member'",
                (u["team"], uid),
            ).rowcount,
            "Unknown member",
        )
        c.execute("delete from sessions where uid=?", (uid,))
    return {}


@router.post("/recover")
def recover(x: Credentials, request: Request, response: Response):
    email = x.email.strip().lower()
    limit(request, email)
    valid(x.password)
    with store() as c:
        c.execute("begin immediate")
        u = c.execute(
            "select * from users where email=? and recovery=? and active",
            (email, digest(x.code.strip())),
        ).fetchone()
        require(u, "Invalid recovery details.")
        code = secrets.token_urlsafe(24)
        c.execute(
            "update users set password=?, recovery=? where id=?",
            (password(x.password), digest(code), u["id"]),
        )
        c.execute("delete from sessions where uid=?", (u["id"],))
        start(request, response, c, u["id"])
    return {"code": code}


class Change(BaseModel):
    current: str = Field(max_length=128)
    new: str = Field(max_length=128)


@router.post("/password")
def change(x: Change, request: Request, response: Response):
    u = actor.get()
    require(u["role"] != "demo", "Demo account")
    limit(request, u["email"])
    valid(x.new)
    with store() as c:
        c.execute("begin immediate")
        stored = c.execute(
            "select password from users where id=?", (u["id"],)
        ).fetchone()[0]
        require(matches(x.current, stored), "Incorrect current password.")
        c.execute("update users set password=? where id=?", (password(x.new), u["id"]))
        c.execute("delete from sessions where uid=?", (u["id"],))
        start(request, response, c, u["id"])
    return {}


@router.post("/enable/{uid}")
def enable(uid: int):
    u = owner()
    with store() as c:
        require(
            c.execute(
                "update users set active=1 where team=? and id=? and role='member'",
                (u["team"], uid),
            ).rowcount,
            "Unknown member",
        )
    return {}
