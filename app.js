const paths = {
  activity:
    '\n  <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />\n',
  "panels-top-left":
    '\n  <rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M3 9h18" />\n  <path d="M9 21V9" />\n',
  "book-open":
    '\n  <path d="M12 5v16" />\n  <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z" />\n',
  history:
    '\n  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />\n  <path d="M3 3v5h5" />\n  <path d="M12 7v5l4 2" />\n',
  "circle-x":
    '\n  <circle cx="12" cy="12" r="10" />\n  <path d="m15 9-6 6" />\n  <path d="m9 9 6 6" />\n',
  plus: '\n  <path d="M5 12h14" />\n  <path d="M12 5v14" />\n',
  server:
    '\n  <rect width="20" height="8" x="2" y="2" rx="2" ry="2" />\n  <rect width="20" height="8" x="2" y="14" rx="2" ry="2" />\n  <line x1="6" x2="6.01" y1="6" y2="6" />\n  <line x1="6" x2="6.01" y1="18" y2="18" />\n',
  "arrow-right-left":
    '\n  <path d="m16 3 4 4-4 4" />\n  <path d="M20 7H4" />\n  <path d="m8 21-4-4 4-4" />\n  <path d="M4 17h16" />\n',
  "panel-left":
    '\n  <rect width="18" height="18" x="3" y="3" rx="2" />\n  <path d="M9 3v18" />\n',
  users:
    '\n  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />\n  <path d="M16 3.128a4 4 0 0 1 0 7.744" />\n  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />\n  <circle cx="9" cy="7" r="4" />\n',
  clock: '\n  <circle cx="12" cy="12" r="10" />\n  <path d="M12 6v6l4 2" />\n',
  search:
    '\n  <path d="m21 21-4.34-4.34" />\n  <circle cx="11" cy="11" r="8" />\n',
  "refresh-cw":
    '\n  <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />\n  <path d="M21 3v5h-5" />\n  <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />\n  <path d="M8 16H3v5" />\n',
  sparkles:
    '\n  <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />\n  <path d="M20 2v4" />\n  <path d="M22 4h-4" />\n  <circle cx="4" cy="20" r="2" />\n',
  "list-filter":
    '\n  <path d="M2 5h20" />\n  <path d="M6 12h12" />\n  <path d="M9 19h6" />\n',
  workflow:
    '\n  <rect width="8" height="8" x="3" y="3" rx="2" />\n  <path d="M7 11v4a2 2 0 0 0 2 2h4" />\n  <rect width="8" height="8" x="13" y="13" rx="2" />\n',
  "circle-check":
    '\n  <circle cx="12" cy="12" r="10" />\n  <path d="m16 9-5.5 5.5L8 12" />\n',
  "arrows-up-from-line":
    '\n  <path d="m4 6 3-3 3 3" />\n  <path d="M7 17V3" />\n  <path d="m14 6 3-3 3 3" />\n  <path d="M17 17V3" />\n  <path d="M4 21h16" />\n',
};
const icon = (k) =>
  '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  paths[k] +
  "</svg>";
const $ = (s) => document.querySelector(s),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
let user = "",
  items = [],
  d,
  tab = 0,
  seq = 0,
  timer;
function notify(s) {
  $("#toast").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 5500);
}
async function api(path = "", body) {
  let r = await fetch(
    "/api" + path,
    body
      ? {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Aftershift": "1",
            "X-Shift-User": account.id,
          },
          body: JSON.stringify(body),
        }
      : { headers: { "X-Shift-User": account.id } },
  );
  if (r.status === 401) location.replace("/login");
  let out = await r.json();
  if (!r.ok)
    throw Error(
      typeof out.detail === "string"
        ? out.detail
        : "Please check all fields and use a lowercase service name.",
    );
  return out;
}
const avatar = (name) =>
  '<span class="avatar ' +
  (name === user ? "" : "blue") +
  '">' +
  esc(
    name
      .trim()
      .split(/\s+/)
      .map((x) => x[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),
  ) +
  "</span>";
const fmt = (t) =>
  new Date(t * 1000).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }) + " UTC";
function sidebar() {
  $("#search").placeholder = "Search incidents";
  $("#list").innerHTML = [0, 1]
    .map((c) => {
      let arr = items.filter(
        (x) =>
          x.closed === c &&
          (!$("#filter").value ||
            ($("#filter").value === "Assigned to me"
              ? x.owner === user
              : x.sev === $("#filter").value)) &&
          (x.title + x.service + x.id)
            .toLowerCase()
            .includes($("#search").value.toLowerCase()),
      );
      return (
        "<div class=label>" +
        (c ? "Resolved" : "Active") +
        " · " +
        arr.length +
        "</div>" +
        arr
          .map(
            (x) =>
              `<button class="item ${x.id === d?.id ? "active" : ""}" onclick="go(${x.id})"><small><i class=dot style="background:${c ? "#18a87c" : x.sev === "SEV 1" ? "#ed506a" : x.sev === "SEV 2" ? "#efa333" : "#609af6"}"></i>INC-${x.id}<em>${c ? "✓" : x.sev}</em></small>${esc(x.title)}</button>`,
          )
          .join("")
      );
    })
    .join("");
}
function go(id) {
  $("aside").classList.remove("open");
  tab = 0;
  $("#filter").value = "";
  $("#search").value = "";
  if (location.hash === "#" + id) load();
  else location.hash = id;
}
async function load() {
  const n = ++seq;
  $("#sync").textContent = "Loading…";
  try {
    let a = await api();
    if (n !== seq) return;
    if (!a.length) {
      empty();
      return;
    }
    let next = await api(
      "/" + (a.find((x) => "#" + x.id === location.hash)?.id || a[0].id),
    );
    if (n !== seq) return;
    items = a;
    d = next;
    render();
  } catch (e) {
    notify(e.message);
  } finally {
    if (n === seq) $("#sync").innerHTML = icon("refresh-cw") + " Refresh";
  }
}
function brief() {
  return [
    `INC-${d.id} · ${d.title} · ${d.sev}`,
    d.service + " / Owner: " + d.owner,
    "",
    "Latest evidence",
    ...d.events
      .slice(0, 4)
      .map(
        (e) =>
          "E" +
          e.id +
          " · " +
          e.author +
          " · " +
          e.kind +
          " — " +
          e.action +
          ": " +
          e.note,
      ),
    "",
    "Failed attempts",
    ...failed().map((e) => "E" + e.id + " · " + e.action + ": " + e.note),
    failed().length ? "" : "None recorded",
    "Next: " + d.recommendation,
    d.why,
    ...d.refs.map((e) => "Source: INC-" + e.incident + " / E" + e.id),
  ].join("\n");
}
const failed = () => d.events.filter((e) => e.kind === "Failed");

const orb =
  '<svg class="terrain" viewBox="0 0 400 106" preserveAspectRatio="none" aria-hidden="true">' +
  Array.from({ length: 42 }, (_, i) => {
    const t = i / 41;
    return `<path fill="none" stroke="hsl(${163 + t * 37},90%,${70 - t * 32}%)" opacity="${0.88 - t * 0.54}" stroke-width=".85" d="M-10 ${62 + t * 37} C100 ${60 + t * 50} 95 ${5 + t * 133} 165 ${53 + t * 45} S240 ${-40 + t * 164} 309 ${35 + t * 55} S370 ${21 + t * 74} 420 ${26 + t * 67}"/>`;
  }).join("") +
  "</svg>";
function trace() {
  const records = d.events.slice(0, 8).reverse();
  return `<section class="trace"><div class=row>${icon("activity")}<b>Incident path</b><small>${d.events.length > 8 ? "Last 8 events" : "Oldest to newest"}</small><div class=spacer></div><span class=mono>UTC</span></div><div class=rail>${records.map((e) => `<button class="stop ${e.kind}" onclick="source(${e.id})" title="${esc(e.action)}"><span>${new Date(e.stamp * 1000).toISOString().slice(11, 16)}</span><i></i><b>${e.kind === "Handoff" ? "Handoff to " : ""}${esc(e.action)}</b></button>`).join("")}</div></section>`;
}
function cite(e) {
  return `<button class=cite onclick="source(${e.id})">${icon("history")} INC-${e.incident} · E${e.id}</button>`;
}
function source(id) {
  tab = d.events.some((e) => e.id === id) ? 0 : 2;
  render();
  const el = $("#e" + id);
  el?.scrollIntoView({ block: "center", behavior: "smooth" });
  el?.classList.add("focus");
  setTimeout(() => el?.classList.remove("focus"), 2400);
}
function timeline(e) {
  return `<div class=event id=e${e.id}>${avatar(e.author)}<div class=spacer><div class=row><b>${esc(e.author)}</b><span class="tag ${e.kind}">${e.kind}</span><div class=spacer></div><time>E${e.id} · ${fmt(e.stamp)}</time></div><h3>${e.kind === "Handoff" ? "Transferred to " : ""}${esc(e.action)}</h3><p>${esc(e.note)}</p></div></div>`;
}
function render() {
  sidebar();
  $("#crumb").innerHTML =
    icon("panels-top-left") +
    " " +
    esc(account.workspace) +
    " <span>/</span> Incidents <span>/</span> <b>INC-" +
    d.id +
    "</b>";
  $("#new").innerHTML = icon("plus") + " New incident";
  $("#menu").innerHTML = icon("panel-left");
  $("#mode").textContent = d.mode;
  $("#team").textContent = account.workspace + " · Settings";
  $("#identity").innerHTML = avatar(user) + "<span>" + esc(user) + " ▾</span>";
  const closed = d.events[0].kind === "Resolved",
    p = d.prior;
  const panel = [
    `<div class=row><h2>Activity timeline</h2><div class=spacer></div><button onclick="edit('${closed ? "Reopened" : "update"}')">${closed ? "Reopen" : "＋ Log update"}</button></div>` +
      d.events.map(timeline).join(""),
    `<div class=card><h2>Shift brief</h2><p class=brief>${esc(brief())}</p><button onclick="copyBrief()">Copy brief</button></div>`,
    p
      ? `<div class=card id=e${p.id}><span class="tag Resolved">Resolved</span> <small>INC-${p.incident} · ${fmt(p.stamp)}</small><h2 style="margin-top:15px">${esc(p.action)}</h2><p>${esc(p.note)}</p><small>Latest resolution for ${esc(d.service)} from ${esc(d.mode)}. Verify conditions before applying.</small>${items.some((x) => x.id === p.incident) ? `<button class=wide onclick="go(${p.incident})">Open incident →</button>` : ""}</div>`
      : "No previous resolution recalled for this service.",
  ][tab];
  $("#content").innerHTML =
    `<div class=row><span class=mono>INC-${d.id}</span><span class="tag sev${d.sev.at(-1)}">${d.sev}</span><span class="tag ${closed ? "Resolved" : ""}"><i class=dot></i>${closed ? "Resolved" : "Investigating"}</span></div>
 <div class="row hero"><div><h1>${esc(d.title)}</h1><div class="row meta"><span>${icon("server")} ${esc(d.service)}</span> <span>${icon("users")} Owner <b>${esc(d.owner)}</b></span> <span>${icon("clock")} ${d.events.length} updates</span></div></div>
 ${closed ? "" : `<button class=primary onclick="edit('Handoff')">${icon("arrow-right-left")} Hand off shift</button>`}</div>
 <div class=tabs>${["Overview", "Shift brief", "Past resolution"].map((s, i) => `<button class="${tab === i ? "selected" : ""}" onclick="tab=${i};render()">${icon(["panels-top-left", "book-open", "history"][i])}${s}</button>`).join("")}<button class="export" onclick="report()">Export ↓</button></div>
 ${tab === 0 ? trace() : ""}<div class=grid><div class=panel>${panel}</div><div><div class="card agent">${orb}<div class=label>${icon("sparkles")} Shift agent</div><h2>${esc(d.recommendation)}</h2><p>${esc(d.why)}</p>${d.refs.map(cite).join("")}${d.ai && !closed ? '<div id="reason"><button class=wide onclick="ask(this)">Ask AI for a diagnostic question</button></div>' : ""}</div>
 <div class=card><div class=row>${icon("circle-x")}<h2>Failed attempts</h2><div class=spacer></div><span class="tag Failed">${failed().length}</span></div>${
   failed()
     .map(
       (e) =>
         `<div class=avoid><div class=row><b>${esc(e.action)}</b><div class=spacer></div><button class=plain onclick="source(${e.id})">E${e.id} →</button></div><p>${esc(e.note)}</p></div>`,
     )
     .join("") || "<p>No failures reported.</p>"
 }</div></div></div>`;
}
async function copyBrief() {
  try {
    await navigator.clipboard.writeText(brief());
    notify("Brief copied");
  } catch {
    notify("Select the brief text to copy manually.");
  }
}
async function edit(type) {
  if (type === "Handoff" && account.role !== "demo") {
    account = await accountApi("me");
    if (account.members.length < 2) {
      await settings();
      $("#message").textContent = "Invite a teammate before handing off.";
      return;
    }
  }
  const f = $("#form"),
    modal = $("dialog"),
    hand = type === "Handoff",
    create = type === "new",
    version = d?.events[0].id,
    id = d?.id;
  const field = (label, name, placeholder = "", val = "", max = 100) =>
    `<label>${label}<input required name="${name}" maxlength="${max}" placeholder="${placeholder}" value="${esc(val)}"></label>`;
  f.innerHTML =
    `<div class=row><h2>${create ? "New incident" : hand ? "Hand off shift" : type === "Reopened" ? "Reopen incident" : "Log update"}</h2><div class=spacer></div><button type=button class=plain aria-label=Close onclick="this.closest('dialog').close()">✕</button></div>
 <small>${"Recording as " + esc(user) + " · Keep secrets out of notes."}</small>` +
    (create
      ? field("Incident title", "title", "Elevated payment errors") +
        field(
          "Service (lowercase letters, numbers, hyphens)",
          "service",
          "checkout-api",
          "",
          48,
        ) +
        "<label>Severity<select name=sev><option>SEV 1</option><option selected>SEV 2</option><option>SEV 3</option></select></label>"
      : (type === "update"
          ? "<label>Outcome<select name=kind><option>Observation</option><option>Failed</option><option>Helped</option><option>Resolved</option></select></label>"
          : "") +
        (hand && account.role !== "demo"
          ? '<label>Incoming engineer<select name="action" required>' +
            account.members
              .filter((m) => m.id !== account.id)
              .map((m) => "<option>" + esc(m.name) + "</option>")
              .join("") +
            "</select></label>"
          : field(
              hand ? "Incoming engineer" : "Action or finding",
              "action",
              hand ? "Jordan Lee" : "Short description",
              "",
              hand ? 40 : 100,
            )) +
        `<label>${hand ? "What should they check first?" : "Evidence"}<textarea required maxlength=600 name=note></textarea></label>`) +
    '<div id=warning role=alert></div><button class="primary wide">' +
    (create ? "Create incident" : hand ? "Transfer ownership" : "Save update") +
    "</button>";
  let override = false;
  f.oninput = () => {
    override = false;
    $("#warning").textContent = "";
    if (type === "update") f.lastElementChild.textContent = "Save update";
  };
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    let x = Object.fromEntries(new FormData(f));
    let btn = f.lastElementChild;
    btn.disabled = true;
    try {
      if (create) {
        let i = await api("", { ...x, owner: user });
        go(i);
      } else {
        let out = await api("/" + id, {
          ...x,
          kind: x.kind || type,
          version,
          author: user,
          override,
        });
        if (out.warning) notify(out.warning);
        tab = hand ? 1 : 0;
        await load();
      }
      modal.close();
    } catch (e) {
      $("#warning").textContent = e.message;
      if (e.message.startsWith("Already failed")) {
        override = true;
        btn.textContent = "Record deliberate retry";
      }
    } finally {
      btn.disabled = false;
    }
  };
  if (!create) dictation(f, modal);
  modal.showModal();
}
$("#search").oninput = sidebar;
$("#new").onclick = () => edit("new");
$("#menu").onclick = () => $("aside").classList.toggle("open");
$("#identity").onclick = () => settings();
$("#sync").onclick = load;
window.onhashchange = () => {
  if (!account || document.body.classList.contains("home")) return;
  window.scrollTo(0, 0);
  load();
};
async function ask(btn) {
  const snapshot = d;
  btn.disabled = true;
  btn.textContent = "Checking evidence…";
  try {
    const result = await api("/" + d.id + "/reason", {});
    if (snapshot !== d) return;
    $("#reason").innerHTML =
      "<h3>AI hypothesis</h3><p>" +
      esc(result.question) +
      "</p>" +
      [...d.events, d.prior]
        .filter((e) => e && result.refs.includes(e.id))
        .map(cite)
        .join("");
  } catch (e) {
    notify(e.message);
    btn.disabled = false;
    btn.textContent = "Try again";
  }
}
