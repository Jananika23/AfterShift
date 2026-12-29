const cases = [
  {
    name: "A slow checkout",
    skill: "Read the evidence",
    detail:
      "Customers are timing out. A restart and a rollback both failed. Database connections are at 98% and a nightly import started just before the spike.",
    q: "What should the next engineer check?",
    answers: [
      "Restart the same servers again",
      "Compare database wait times with the import window",
      "Roll back one more release",
    ],
    correct: 1,
    why: "The timing makes the import worth checking. Correlation alone cannot confirm the cause. The timeline already rules out two unhelpful retries.",
  },
  {
    name: "Two different outcomes",
    skill: "Resolve contradictions",
    detail:
      "At 09:10 a cache flush had no effect in Europe. At 09:30 another engineer reported that a flush helped in Asia. The error rate is still high globally.",
    q: "What belongs in the handoff?",
    answers: [
      "Cache flushes always work",
      "Discard the older observation",
      "Record both regions and compare traffic and cache hit rates",
    ],
    correct: 2,
    why: "These results describe different conditions. Keep both timestamps and regions so the next engineer can reproduce the comparison.",
  },
  {
    name: "The recovery window",
    skill: "Verify recovery",
    detail:
      "After a queue limit change, errors dropped for one minute. Earlier in this incident, the error rate rose again after five minutes. A shift change is due now.",
    q: "How should you transfer ownership?",
    answers: [
      "Report the improvement and assign a follow-up beyond the previous relapse window",
      "Mark the incident resolved immediately",
      "Leave out the earlier relapse",
    ],
    correct: 0,
    why: "A short improvement is useful evidence. Pass along the baseline, the prior relapse and a specific follow-up before declaring recovery.",
  },
];
const reading = () => "field.v1." + (account?.id || "guest");
function done() {
  return cases.filter((_, i) => localStorage.getItem(reading() + i)).length;
}
function practice(i = 0) {
  const c = cases[i];
  popup(
    "Practice lab",
    `<div class="lesson"><small>Exercise ${i + 1} of 3 · ${done()} complete on this browser</small><h2>${c.name}</h2><p>${c.detail}</p><b>${c.q}</b>
 ${c.answers.map((a, j) => `<button type=button data-answer="${j}">${a}</button>`).join("")}<p id=feedback role=status></p><div id=next></div></div>`,
  );
  $("dialog").classList.add("quiz");
  $("dialog").addEventListener(
    "close",
    () => {
      $("dialog").classList.remove("quiz");
      if ($("#progress"))
        $("#progress").textContent = done() + " of 3 completed";
    },
    { once: true },
  );
  document.querySelectorAll("[data-answer]").forEach(
    (b) =>
      (b.onclick = () => {
        if (+b.dataset.answer !== c.correct) {
          b.disabled = true;
          $("#feedback").textContent =
            "Try again. Which option keeps the strongest evidence available for the next shift?";
          return;
        }
        localStorage.setItem(reading() + i, "1");
        if ($("#progress"))
          $("#progress").textContent = done() + " of 3 completed";
        b.classList.add("right");
        document
          .querySelectorAll("[data-answer]")
          .forEach((el) => (el.disabled = true));
        $("#feedback").textContent = c.why;
        $("#next").innerHTML =
          `<button class="primary wide" type=button onclick="${i < 2 ? "practice(" + (i + 1) + ")" : "this.closest('dialog').close()"}">${i < 2 ? "Next exercise →" : "Finish practice"}</button>`;
      }),
  );
}
function dictation(form, modal) {
  const note = form.elements.note;
  if (!note) return;
  const Recognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  note
    .closest("label")
    .insertAdjacentHTML(
      "afterend",
      '<button class="talk" type=button>Dictate note</button><small id="privacy"></small>',
    );
  const talk = form.querySelector(".talk"),
    status = $("#privacy");
  if (!Recognition) {
    talk.hidden = true;
    talk.style.display = "none";
    status.textContent = "Voice input unavailable here. Type your note above.";
    return;
  }
  status.textContent =
    "Your browser may send audio to its speech service. Review the text before saving.";
  let rec;
  talk.onclick = () => {
    if (rec) {
      rec.stop();
      return;
    }
    const prefix = note.value.trim();
    const engine = new Recognition();
    rec = engine;
    engine.lang = "en-US";
    engine.interimResults = false;
    engine.onresult = (e) => {
      if (!modal.open || !note.isConnected) return;
      const full = (prefix + " " + e.results[0][0].transcript).trim();
      note.value = full.slice(0, 600);
      note.dispatchEvent(new Event("input", { bubbles: true }));
      status.textContent =
        full.length > 600
          ? "Trimmed to 600 characters. Review before saving."
          : "Review your transcript before saving.";
    };
    engine.onerror = () => {
      status.textContent =
        "No speech captured. Check microphone permission or type instead.";
    };
    engine.onend = () => {
      rec = null;
      talk.textContent = "Dictate note";
      note.readOnly = false;
      form.lastElementChild.disabled = false;
    };
    try {
      engine.start();
      talk.textContent = "Stop listening";
      note.readOnly = true;
      form.lastElementChild.disabled = true;
    } catch {
      engine.onend();
      status.textContent = "Cannot access speech recognition. Type instead.";
    }
  };
  modal.addEventListener(
    "close",
    () => {
      if (rec) {
        rec.onend = null;
        rec.abort();
      }
    },
    { once: true },
  );
}
function landing() {
  document.body.classList.add("home");
  $("#gate").innerHTML = `<section class="vista">
 <nav><a href="/" class=brand>${$("strong").innerHTML}</a><div class=links><a href="#product">How it works</a><a href="#lab">Practice lab</a><a href="#faq">FAQ</a></div><div class=loginlinks><a href="/login">Sign in</a><a class="pill ink" href="/signup">Get started ↗</a></div></nav>
 <div class=intro><h1>Change shifts.<br><em>Keep the context.</em></h1>
 <p>Voice notes, shared incident history and clear handoffs<br class=desk> for engineers on call.</p>
 <div class=actions><button id=demo class="pill bluebtn">Try the workspace <span>→</span></button><a class="pill ghost" href="#lab">Practice a handoff</a></div>
 <div id=error role=alert></div></div>
 <div class=audio-wrap><button id=listen aria-label="Play sample handoff"><span id=play>▶</span><span class=record><b>Sample handoff</b><small>Checkout API · Maya</small></span><span id=wave>${Array.from({ length: 42 }, (_, i) => `<i style="height:${5 + Math.round(Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.23)) * 26)}px"></i>`).join("")}</span><span id=clock>0:00</span></button>
 <audio preload=metadata src="/static/handoff.mp3"></audio><a href="#product">Read transcript ↓</a> <a id="fullDemo" href="/static/AfterShift.mp4">Watch demo · 1:31</a></div>
 </section>
 <section class=paper id=product><div class=kicker>01 &nbsp; / &nbsp; THE HANDOFF</div><h2>From a quick note to a <em>shift brief.</em></h2>
 <div class=columns><div class=stages>${["Capture the update", "Check earlier attempts", "Pass it on"].map((t, i) => `<button data-stage="${i}"><span>0${i + 1}</span>${t} <span>↗</span></button>`).join("")}</div><article id=example></article></div></section>
 <section id=lab><div class=paper><div class=kicker>02 &nbsp; / &nbsp; PRACTICE LAB</div><h2>Learn by <em>taking the next shift.</em></h2><p>Three short decisions with feedback. Your practice stays out of the incident log.</p>
 <div class=lessons>${cases.map((c, i) => `<button onclick="practice(${i})"><small>0${i + 1} / ${c.skill}</small><b>${c.name}</b><span>Start exercise &nbsp; →</span></button>`).join("")}</div><small id=progress>${done()} of 3 completed</small></div></section>
 <section class=paper id=faq><h2>Common <em>questions</em></h2>
 <details><summary>Can I try it without an account?</summary><p>Yes. Try the workspace opens a private sandbox with fictional incidents. Demo access lasts up to 24 hours and ends when you sign out.</p></details>
 <details><summary>Where do voice notes go?</summary><p>Supported browsers can transcribe English speech in the update and handoff forms. Your browser may send audio to its speech provider. AfterShift saves the reviewed text when you submit it. You can also type.</p></details>
 <details><summary>How do I work with a teammate?</summary><p>Create a workspace, then open Team &amp; account to issue a single-use invitation. Your teammate can enter it during sign-up.</p></details>
 <details><summary>What powers incident memory?</summary><p>SQLite stores the team timeline. An optional Meko connection recalls previous resolutions for the same service. The demo uses local records and a rule-based agent.</p></details>
 <div class=bottom><a class=brand href="/">${$("strong").innerHTML}</a><a href="/signup">Create a workspace ↗</a></div></section>`;
  $("#fullDemo").onclick = (event) => {
    event.preventDefault();
    $("audio").pause();
    const dialog = $("dialog");
    dialog.classList.add("cinema");
    popup(
      "AfterShift walkthrough",
      '<video controls playsinline preload="metadata" src="/static/AfterShift.mp4" aria-label="Narrated incident handoff walkthrough"></video>',
    );
    const film = dialog.querySelector("video");
    film.play().catch(() => {});
    dialog.addEventListener(
      "close",
      () => {
        film.pause();
        film.remove();
        dialog.classList.remove("cinema");
      },
      { once: true },
    );
  };
  scrollScene();
  const samples = [
    [
      "Sample transcript",
      "“Hey Sam, quick update before I sign off. Checkout is still slow. We restarted the servers and rolled back the release. Neither helped. The database pool is almost full. Can you check when the overnight import started?”",
    ],
    [
      "Failed attempts",
      "Server restart · No improvement<br>Release rollback · No improvement<br><br>Check the earlier evidence before repeating either action.",
    ],
    [
      "Brief for Sam",
      "Checkout is still slow after a restart and rollback. The database pool is almost full. Compare pool usage with the start of the overnight import.",
    ],
  ];
  document.querySelectorAll("[data-stage]").forEach(
    (b) =>
      (b.onclick = () => {
        document
          .querySelectorAll("[data-stage]")
          .forEach((el) => el.classList.toggle("chosen", el === b));
        const sample = samples[b.dataset.stage];
        $("#example").innerHTML =
          "<small>" + sample[0] + "</small><p>" + sample[1] + "</p>";
      }),
  );
  $("[data-stage]").click();
  $(".audio-wrap a").onclick = () => $("[data-stage]").click();
  if (account) {
    $(".loginlinks").innerHTML =
      '<a class="pill ink" href="/">My workspace ↗</a>';
    $("#demo").textContent = "Back to workspace →";
    $(".bottom a:last-child").textContent = "Open workspace ↗";
    $(".bottom a:last-child").href = "/";
  }
  $("#demo").onclick = async (e) => {
    if (account) {
      location.assign("/");
      return;
    }
    const b = e.currentTarget;
    b.disabled = true;
    try {
      await accountApi("demo", {});
      location.replace("/");
    } catch (err) {
      $("#error").textContent = err.message;
      b.disabled = false;
    }
  };
  const audio = $("audio"),
    bars = document.querySelectorAll("#wave i");
  $("#listen").onclick = () => {
    if (audio.paused)
      audio
        .play()
        .catch(
          () =>
            ($("#error").textContent =
              "Playback unavailable. Read the transcript below."),
        );
    else audio.pause();
  };
  audio.ontimeupdate = () => {
    $("#clock").textContent =
      "0:" + String(Math.floor(audio.currentTime)).padStart(2, "0");
    bars.forEach((b, i) =>
      b.classList.toggle(
        "played",
        i < (bars.length * audio.currentTime) / audio.duration,
      ),
    );
  };
  audio.onplay = audio.onpause = () => {
    $("#play").textContent = audio.paused ? "▶" : "Ⅱ";
    $("#listen").setAttribute(
      "aria-label",
      (audio.paused ? "Play" : "Pause") + " sample handoff",
    );
  };
}
