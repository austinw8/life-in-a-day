{
  const LE = { m: 76.5, f: 81.4, x: 79.0 };
  const NAMES = {
    m: "an average US man",
    f: "an average US woman",
    x: "the average American",
  };
  const YEAR = 365.2425 * 864e5;
  const $ = (id) => document.getElementById(id);
  const bd = $("bd"),
    form = $("f");
  const SAMPLE = "1996-03-14";

  /* today as local YYYY-MM-DD */
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  bd.max = todayStr;
  bd.min = "1900-01-01";

  /* analog face: 60 minute ticks, 1 to 12 numerals */
  const ticks = [];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2,
      s = Math.sin(a),
      c = -Math.cos(a),
      major = i % 5 === 0,
      r1 = major ? 172 : 180,
      r2 = 188;
    ticks.push(
      `<line x1="${(s * r1).toFixed(1)}" y1="${(c * r1).toFixed(1)}" x2="${(s * r2).toFixed(1)}" y2="${(c * r2).toFixed(1)}" stroke="${major ? "#f4f4f2" : "#9a9c9f"}" stroke-width="${major ? 3 : 1.5}" stroke-linecap="round"/>`,
    );
  }
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    ticks.push(
      `<text x="${(Math.sin(a) * 146).toFixed(1)}" y="${(-Math.cos(a) * 146 + 9).toFixed(1)}" text-anchor="middle" font-family="'Josefin Sans',sans-serif" font-weight="200" font-size="26" fill="#f4f4f2">${h}</text>`,
    );
  }
  $("ticks").innerHTML = ticks.join("");

  const clock = (h) => {
    const tot = Math.floor(h * 3600),
      hh = Math.floor(tot / 3600) % 24,
      mm = Math.floor((tot % 3600) / 60);
    const ap = hh < 12 ? "AM" : "PM",
      h12 = hh % 12 || 12;
    return { txt: `${h12}:${pad(mm)}`, ap };
  };
  const dur = (h) => {
    const m = Math.round(h * 60),
      H = Math.floor(m / 60),
      M = m % 60;
    return H ? `${H}h ${pad(M)}m` : `${M}m`;
  };

  /* keep each hand sweeping clockwise between renders */
  const prev = { hourHand: 0, minHand: 0 };
  const turn = (id, deg) => {
    while (deg < prev[id] - 180) deg += 360;
    prev[id] = deg;
    $(id).style.transform = `rotate(${deg}deg)`;
  };
  function render() {
    const sex = form.sex.value,
      le = LE[sex];
    const v = bd.value;
    $("scale").innerHTML =
      `At ${le} years, <b>each minute on the clock is about ${((le * 365.2425) / 1440).toFixed(1)} real days</b>, and each hour is about ${((le / 24) * 12).toFixed(1)} months.`;
    $("sample").style.display = v === SAMPLE && !stored ? "block" : "none";
    if (!v) {
      showErr("Pick a birthdate to start the clock.");
      return;
    }
    const [y, mo, d] = v.split("-").map(Number);
    const birth = new Date(y, mo - 1, d);
    const age = (Date.now() - birth) / YEAR;
    if (isNaN(age) || y < 1900) {
      showErr("That date doesn’t look right.");
      return;
    }
    if (age < 0) {
      showErr("That birthday hasn’t happened yet. The clock hasn’t started.");
      return;
    }
    const frac = age / le,
      hRaw = frac * 24;
    const over = hRaw >= 24,
      h = over ? 24 : hRaw;
    const { txt, ap } = over ? { txt: "12:00", ap: "AM" } : clock(h);
    $("when").textContent = over
      ? "Your day has rolled past midnight"
      : "If your life were one day, it would be";
    $("time").innerHTML = `${txt}<small>${ap}</small>`;
    $("bar").style.width = Math.min(100, frac * 100).toFixed(2) + "%";
    $("fAge").textContent = age.toFixed(1);
    $("fPct").textContent = (frac * 100).toFixed(1) + "%";
    $("fLeft").textContent = over ? "Bonus" : dur(24 - h);
    months(age, le);
    people(age, le, sex);
    const hc = over ? 0 : h % 12;
    turn("hourHand", (hc / 12) * 360);
    turn("minHand", (hc % 1) * 360);
    try {
      localStorage.setItem("tng", JSON.stringify({ bd: v, sex }));
    } catch (e) {}
  }
  /* one square per month, grouped into decade blocks of 10 rows x 12; runs to life expectancy or past it if you have */
  const NOTE = "One square per month, one row per year, one block per decade.";
  function months(age, le) {
    const lived = Math.floor(age * 12),
      total = Math.max(Math.ceil(le * 12), lived + 1);
    let html = "";
    for (let d = 0; d * 120 < total; d++) {
      html += `<div class="dec"><span>${d * 10}</span><div class="sq">`;
      for (let i = d * 120; i < Math.min(total, d * 120 + 120); i++)
        html += `<i${i < lived ? ' class="on"' : i === lived ? ' class="now"' : ""}></i>`;
      html += "</div></div>";
    }
    $("grid").innerHTML = html;
    const txt = `${lived.toLocaleString()} months lived, about ${(total - lived - 1).toLocaleString()} to go. ${NOTE}`;
    $("weeksNote").textContent = txt;
    $("grid").setAttribute("aria-label", txt);
  }
  const WHO = [
    "Family",
    "Friends",
    "Partner",
    "Children",
    "Coworkers",
    "Alone",
  ];
  /* total hours between ages a and b; ages past 80 reuse the age-80 average, before 15 count as zero */
  const hoursBetween = (perDay, a, b) => {
    let t = 0;
    for (let y = Math.max(15, Math.floor(a)); y < b; y++) {
      const span = Math.min(b, y + 1) - Math.max(a, y);
      if (span > 0) t += perDay[Math.min(y, 80) - 15] * span * 365.2425;
    }
    return t;
  };
  const span = (hrs) => {
    const d = hrs / 24;
    return d >= 730
      ? `${(d / 365.2425).toFixed(1)} years`
      : `${Math.round(d)} days`;
  };
  function people(age, le, sex) {
    $("people").innerHTML = PEOPLE[sex]
      .map((perDay, i) => {
        const done = hoursBetween(perDay, 0, Math.min(age, le)),
          left = hoursBetween(perDay, Math.min(age, le), le),
          pct = done + left ? (done / (done + left)) * 100 : 0;
        return `<li><span class="who">${WHO[i]}</span><span class="pbar"><i style="width:${pct.toFixed(1)}%"></i></span><span class="pnum"><b>${Math.round(pct)}%</b> behind you, about ${span(left)} left</span></li>`;
      })
      .join("");
  }
  function showErr(t) {
    $("people").innerHTML = "";
    $("grid").innerHTML = "";
    $("weeksNote").textContent = NOTE;
    $("when").textContent = t;
    $("time").innerHTML = "--:--";
    $("bar").style.width = "0";
    ["fAge", "fPct", "fLeft"].forEach((i) => ($(i).textContent = "–"));
  }

  let stored = null;
  try {
    stored = JSON.parse(localStorage.getItem("tng") || "null");
  } catch (e) {}
  if (stored && stored.bd) {
    bd.value = stored.bd;
    const r = form.querySelector(`input[value="${stored.sex}"]`);
    if (r) r.checked = true;
  } else bd.value = SAMPLE;

  bd.addEventListener("input", () => {
    stored = stored || {};
    render();
  });
  form.addEventListener("change", render);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    render();
  });
  const how = $("how");
  $("helpBtn").addEventListener("click", () => how.showModal());
  $("howClose").addEventListener("click", () => how.close());
  how.addEventListener("click", (e) => e.target === how && how.close()); // backdrop click
  requestAnimationFrame(render);
}
