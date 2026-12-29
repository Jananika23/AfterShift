let account = null;
async function accountApi(route, body) {
  const r = await fetch(
    "/account/" + route,
    body
      ? {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Aftershift": "1",
            ...(account ? { "X-Shift-User": account.id } : {}),
          },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (r.status === 401 && account) location.replace("/login");
  const out = await r.json();
  if (!r.ok)
    throw Error(
      typeof out.detail === "string"
        ? out.detail
        : "Check the information you entered.",
    );
  return out;
}
function gate() {
  if (location.pathname === "/") return landing();
  const route = location.pathname.slice(1);
  const signup = route === "signup",
    reset = route === "recover",
    login = !signup && !reset;
  const input = (
    label,
    name,
    type = "text",
    auto = "off",
    extra = "required",
  ) =>
    `<label>${label}<input type="${type}" name="${name}" autocomplete="${auto}" ${extra}></label>`;
  $("#gate").innerHTML =
    `<div class="entry"><a href="/" class=brand>${$("strong").innerHTML}</a>
 <form id=access>
 <h1>${signup ? "Create an account" : reset ? "Reset password" : "Welcome back"}</h1>
 <p>${signup ? "Start a new workspace or join your team." : reset ? "Use the recovery code you saved when you signed up." : "Sign in to your incident workspace."}</p>
 ${signup ? input("Full name", "name", "text", "name", "required maxlength=40") : ""}
 ${input("Email address", "email", "email", "username", "required maxlength=254")}
 ${reset ? input("Recovery code", "code") : ""}
 ${input(login ? "Password" : reset ? "New password" : "Password · 12 characters minimum", "password", "password", login ? "current-password" : "new-password", "required maxlength=128 minlength=" + (login ? 1 : 12))}
 <div class="row options"><label><input id=show type=checkbox> Show password</label>${login ? '<a href="/recover">Forgot password?</a>' : ""}</div>
 ${signup ? "<label>Workspace<select id=join><option>Create a workspace</option><option>Join with invitation</option></select></label><div id=workspace></div>" : ""}
 <div role=alert id=error></div>
 <button class="primary wide">${login ? "Sign in" : signup ? "Create account" : "Reset password"} →</button>
 <p class=switch>${login ? 'New to AfterShift? <a href="/signup">Sign up</a>' : '<a href="/login">Back to sign in</a>'}</p>
 ${login ? '<button type=button class="wide demo" id=demo>Explore a demo workspace</button>' : ""}
 </form><small>AfterShift &nbsp; / &nbsp; On-call operations</small></div>
 <div class=poster><div class=caption><div>AFTERSHIFT &nbsp; / &nbsp; FIELD NOTES &nbsp; 01</div><h2>Change shifts.<br>Keep the context.</h2><p>See what failed, what worked and who’s on call.</p></div></div>`;
  if (signup) {
    const update = () =>
      ($("#workspace").innerHTML = $("#join").selectedIndex
        ? input("Invitation code", "code")
        : input(
            "Workspace name",
            "workspace",
            "text",
            "organization",
            "required maxlength=48",
          ) +
          "<div class=options><label><input type=checkbox name=samples> Include sample incidents</label></div>");
    $("#join").onchange = update;
    update();
  }
  $("#show").onchange = (e) =>
    ($("#access [name=password]").type = e.target.checked
      ? "text"
      : "password");
  async function submit(action, x) {
    const form = $("#access");
    form.querySelectorAll("button").forEach((b) => (b.disabled = true));
    try {
      let out = await accountApi(action, x);
      if (out.code) {
        form.innerHTML = `<h1>Save your recovery code</h1><p>Store this privately in your password manager. You’ll need it to reset your password. This code works once.</p><code>${esc(out.code)}</code><button type=button class="primary wide" onclick="location.replace('/')">I saved it · Open workspace →</button>`;
      } else location.replace("/");
    } catch (e) {
      $("#error").textContent = e.message;
      form.querySelectorAll("button").forEach((b) => (b.disabled = false));
    }
  }
  if (login) $("#demo").onclick = () => submit("demo", {});
  $("#access").onsubmit = (e) => {
    e.preventDefault();
    submit(login ? "login" : route, Object.fromEntries(new FormData(e.target)));
  };
}
function empty() {
  items = [];
  d = null;
  sidebar();
  $("#mode").textContent = "Team workspace";
  $("#team").textContent = account.workspace + " · Settings";
  $("#identity").innerHTML = avatar(user) + "<span>" + esc(user) + " ▾</span>";
  $("#content").innerHTML =
    `<div class=empty><div class=mono>${esc(account.workspace)}</div><h1>No incidents yet</h1><p>Open your first incident to start a shared timeline.</p><div class=row><button class=primary onclick="edit('new')">New incident</button><button onclick="settings()">${account.role === "owner" ? "Invite a teammate" : "Team settings"}</button></div></div>`;
}
const closeBtn =
  '<button class=plain type=button aria-label="Close" onclick="this.closest(\'dialog\').close()">✕</button>';
function popup(title, body) {
  const f = $("#form");
  f.onsubmit = (e) => e.preventDefault();
  f.innerHTML =
    "<div class=row><h2>" +
    title +
    "</h2><div class=spacer></div>" +
    closeBtn +
    "</div>" +
    body +
    "<p role=alert id=message></p>";
  $("dialog").showModal();
}
async function settings() {
  account = await accountApi("me");
  const owner = account.role === "owner";
  popup(
    "Team & account",
    `<h3>${esc(account.workspace)}</h3><p>${esc(account.email || "Private demo · Expires in 24 hours")}</p>
 ${account.members.map((m) => `<div class="row member">${avatar(m.name)}${esc(m.name)}<div class=spacer></div><small>${m.role}</small>${owner && m.role === "member" ? `<button type=button onclick="disableMember(${m.id})">Disable</button>` : ""}</div>`).join("")}
 ${account.disabled.map((m) => `<div class="row member">${esc(m.name)}<div class=spacer></div><small>Inactive</small><button type=button onclick="accountApi('enable/${m.id}',{}).then(settings)">Restore</button></div>`).join("")}
 ${owner ? "<p><small>Invite a new user to hand off incidents. Each code works once for 24 hours. A new code replaces the previous one.</small></p><div class=row><button type=button id=invite>Create invite</button><button type=button id=revoke>Revoke invite</button></div><div id=code></div>" : ""}
 ${account.role !== "demo" ? "<details><summary>Change password</summary><label>Current password<input type=password name=current required autocomplete=current-password></label><label>New password<input type=password minlength=12 required name=new autocomplete=new-password></label><button class=wide>Update password</button></details>" : ""}
 <button type=button id=logout class=wide>Sign out</button>`,
  );
  if (owner) {
    $("#invite").onclick = async () => {
      $("#code").innerHTML =
        "<code>" +
        esc((await accountApi("invite", {})).code) +
        "</code><small>Share privately. The recipient selects Sign up → Join with invitation.</small>";
    };
    $("#revoke").onclick = async () => {
      await accountApi("revoke", {});
      $("#code").textContent = "Invite revoked.";
    };
  }
  $("#logout").onclick = async () => {
    await accountApi("logout", {});
    location.replace("/login");
  };
  $("#form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await accountApi("password", Object.fromEntries(new FormData(e.target)));
      e.target.reset();
      $("#message").textContent =
        "Password updated. Other sessions signed out.";
    } catch (e) {
      $("#message").textContent = e.message;
    }
  };
}
async function disableMember(id) {
  if (
    confirm(
      "Disable this account and sign it out? You can restore access later.",
    )
  ) {
    await accountApi("disable/" + id, {});
    await settings();
  }
}
function report() {
  const text =
    brief() +
    "\n\nFull timeline (UTC)\n" +
    [...d.events]
      .reverse()
      .map(
        (e) =>
          fmt(e.stamp) +
          " · " +
          e.author +
          " · " +
          e.kind +
          " · " +
          e.action +
          "\n" +
          e.note,
      )
      .join("\n\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  a.download = "INC-" + d.id + ".txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const seen = () => "aftershift.seen." + account.id;
async function updates() {
  const list = (await api()).sort((a, b) => b.revision - a.revision);
  const last = Number(localStorage.getItem(seen()) || 0);
  popup(
    "Inbox",
    list
      .map(
        (x) =>
          `<button type=button class="wide inboxrow" onclick="this.closest('dialog').close();go(${x.id})"><small>${x.revision > last ? "● New · " : ""}INC-${x.id} · ${esc(x.owner)}</small>${esc(x.title)}</button>`,
      )
      .join("") || "<p>No updates yet.</p>",
  );
  localStorage.setItem(seen(), list[0]?.revision || 0);
  $("#inbox").textContent = "Inbox";
}
async function poll() {
  if (!account || document.hidden || typeof d === "undefined") return;
  const list = await api();
  const n = list.filter(
    (x) => x.revision > Number(localStorage.getItem(seen()) || 0),
  ).length;
  $("#inbox").textContent = "Inbox" + (n ? " " + n : "");
  if (!$("dialog").open && JSON.stringify(list) !== JSON.stringify(items))
    await load();
}
$("#filter").onchange = sidebar;
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
window.addEventListener("unhandledrejection", (e) => {
  if ($("#message")) $("#message").textContent = e.reason.message;
  else notify(e.reason.message);
});
(async () => {
  try {
    account = await accountApi("me");
  } catch {
    gate();
    return;
  }
  if (location.search === "?home") return landing();
  if (location.pathname !== "/") history.replaceState(null, "", "/");
  user = account.name;
  document.body.classList.remove("signedout");
  await load();
  await poll();
  setInterval(poll, 15000);
})();
