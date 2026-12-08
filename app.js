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

  /* dial ticks: 24 hour marks, labels every 6 */
  const ticks = [];
  for (let h = 0; h < 24; h++) {
    const a = (h / 24) * Math.PI * 2,
      s = Math.sin(a),
      c = -Math.cos(a);
    const major = h % 6 === 0,
      r1 = major ? 168 : 174,
      r2 = 186;
    ticks.push(
      `<line x1="${(s * r1).toFixed(1)}" y1="${(c * r1).toFixed(1)}" x2="${(s * r2).toFixed(1)}" y2="${(c * r2).toFixed(1)}" stroke="${major ? "#f3ece2" : "#6b5d82"}" stroke-width="${major ? 3 : 2}" stroke-linecap="round"/>`,
    );
  }
  const lab = [
    [0, "Midnight"],
    [6, "6 AM"],
    [12, "Noon"],
    [18, "6 PM"],
  ];
  lab.forEach(([h, t]) => {
    const a = (h / 24) * Math.PI * 2,
      r = 140,
      x = Math.sin(a) * r,
      y = -Math.cos(a) * r;
    ticks.push(
      `<text x="${x.toFixed(1)}" y="${(y + 6).toFixed(1)}" text-anchor="middle" font-family="Karla,sans-serif" font-weight="700" font-size="17" fill="#f3ece2" paint-order="stroke" stroke="#120d1c" stroke-width="4" stroke-opacity=".55">${t}</text>`,
    );
  });
  $("ticks").innerHTML = ticks.join("");

  /* fixed starfield */
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const st = [];
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2,
      r = Math.sqrt(rnd()) * 150;
    st.push(
      `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${(rnd() * 1.3 + 0.4).toFixed(2)}" fill="#fff"/>`,
    );
  }
  $("stars").innerHTML = st.join("");

  /* sky colours by hour */
  const SKY = [
    [0, "#0b0a1f", "#1d1840"],
    [4.5, "#1c1840", "#3b2a5c"],
    [6, "#3d3a78", "#f0a08a"],
    [7.5, "#6fa3d8", "#f8d3a6"],
    [12, "#3f8ad6", "#bfe3f7"],
    [16, "#4f7cc0", "#f1cfa0"],
    [18.5, "#4a3b78", "#f08a62"],
    [20, "#241c4a", "#7a4a78"],
    [21.5, "#120f2c", "#2c2150"],
    [24, "#0b0a1f", "#1d1840"],
  ];
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) =>
    "#" +
    hex(a)
      .map((v, i) => pad(Math.round(v + (hex(b)[i] - v) * t).toString(16)))
      .join("");
  function sky(h) {
    for (let i = 0; i < SKY.length - 1; i++) {
      const [a, t1, b1] = SKY[i],
        [b, t2, b2] = SKY[i + 1];
      if (h >= a && h <= b) {
        const t = (h - a) / (b - a);
        return [mix(t1, t2, t), mix(b1, b2, t)];
      }
    }
    return [SKY[0][1], SKY[0][2]];
  }

  function phrase(h) {
    if (h < 4.5) return "The small hours. Still dreaming.";
    if (h < 6) return "Before dawn. The sky is just starting to change.";
    if (h < 7.5) return "Sunrise. Your day is just getting going.";
    if (h < 10) return "Early morning. Plenty of day ahead.";
    if (h < 11.5) return "Late morning. Coffee is still warm.";
    if (h < 13) return "Around noon. The sun is at its highest.";
    if (h < 16) return "Afternoon. Long, bright and unhurried.";
    if (h < 18.5) return "Golden hour. The best light of the day.";
    if (h < 20.5) return "Evening. The sky is putting on a show.";
    return "Late night. The quiet, starry part.";
  }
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

  let last = "";
  let turns = 0,
    prevDeg = 0;
  function render() {
    const sex = form.sex.value,
      le = LE[sex];
    const v = bd.value;
    $("scale").innerHTML =
      `At ${le} years, <b>each minute on the clock is about ${((le * 365.2425) / 1440).toFixed(1)} real days</b>, and each hour is about ${((le / 24) * 12).toFixed(1)} months.`;
    $("sample").style.display = v === SAMPLE && !stored ? "block" : "none";
    $("msg").textContent = "";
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
    $("phrase").textContent = over
      ? `Bonus time: you’re ${dur(hRaw - 24)} into tomorrow. Enjoy every minute.`
      : phrase(h);
    $("bar").style.width = Math.min(100, frac * 100).toFixed(2) + "%";
    $("fAge").textContent = age.toFixed(1);
    $("fPct").textContent = (frac * 100).toFixed(1) + "%";
    $("fLeft").textContent = over ? "Bonus" : dur(24 - h);
    const deg = ((hRaw % 24) / 24) * 360 + (over ? 360 : 0);
    /* keep the hand sweeping clockwise */
    let target = deg;
    while (target < prevDeg - 180) target += 360;
    prevDeg = target;
    $("hand").style.transform = `rotate(${target}deg)`;
    $("orb").style.transform = `rotate(${target}deg)`;
    const hh = hRaw % 24,
      [top, bot] = sky(over ? hh : h);
    $("s1").setAttribute("stop-color", top);
    $("s2").setAttribute("stop-color", bot);
    const day = hh >= 6 && hh < 19.5;
    $("orbglow").setAttribute("fill", day ? "url(#glow)" : "url(#moonglow)");
    $("orbcore").setAttribute("fill", day ? "#fff6d8" : "#f3ece2");
    $("stars").style.opacity =
      hh < 5.5 || hh > 20
        ? 1
        : hh < 7
          ? (7 - hh) / 1.5
          : hh > 18.5
            ? (hh - 18.5) / 1.5
            : 0;
    last = over
      ? `My life clock has passed midnight: ${dur(hRaw - 24)} of bonus time.`
      : `If my life were one 24-hour day, it would be ${txt} ${ap}. ${phrase(h)}`;
    try {
      localStorage.setItem("tng", JSON.stringify({ bd: v, sex }));
    } catch (e) {}
  }
  function showErr(t) {
    $("when").textContent = t;
    $("time").innerHTML = "--:--";
    $("phrase").textContent = "";
    $("bar").style.width = "0";
    ["fAge", "fPct", "fLeft"].forEach((i) => ($(i).textContent = "–"));
    last = "";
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
  $("copy").addEventListener("click", async () => {
    if (!last) {
      $("msg").textContent = "Nothing to copy yet.";
      return;
    }
    try {
      await navigator.clipboard.writeText(last);
      $("msg").textContent = "Copied.";
    } catch (e) {
      $("msg").textContent = last;
    }
  });
  requestAnimationFrame(render);
}
