{
  const WORKS = window.WORKS;
  const ARTISTS = {
    gogh: { name: "빈센트 반 고흐", sense: "진동", text: "붓질의 떨림과 박동으로 듣는 그림" },
    monet: { name: "클로드 모네", sense: "습도", text: "피부에 닿는 물기와 공기로 듣는 그림" },
    davinci: { name: "레오나르도 다 빈치", sense: "공간감", text: "깊이와 실재감으로 듣는 그림" }
  };
  const PARTS = [["intro", "작품 소개"], ["space", "화면의 배치"], ["sense", "몸으로 느끼기"]];
  const PLAY = "M7 4v16l13-8z", PAUSE = "M6 4h4v16H6zM14 4h4v16h-4z";
  const images = document.body.dataset.images;
  const $ = id => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const store = {
    get(key, fallback) { try { return localStorage.getItem(key) || fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch {} }
  };

  // Gallery
  $("rooms").replaceChildren(...Object.entries(ARTISTS).map(([key, a]) => {
    const list = el("ul", { className: "works" }, ...WORKS.filter(w => w.artist === key).map(w =>
      el("li", {}, el("a", { href: "#/" + w.id, id: "card-" + w.id },
        el("img", { src: images + w.id + "-s.jpg", alt: "", loading: "lazy" }), w.title))));
    const room = el("section", { className: "room" }, el("h2", { textContent: a.name }), el("p", { textContent: a.sense + ". " + a.text }), list);
    room.style.setProperty("--room", `var(--${key})`);
    return room;
  }));

  // Speech: one utterance per sentence, so pausing and changing speed work on every device
  const synth = window.speechSynthesis;
  let work = null, lines = [], at = 0, playing = false, run = 0, timer = 0, utterance = null;
  let rate = Number(store.get("docent-rate", "1"));

  const koreanVoice = () => synth.getVoices().find(v => /^ko([-_]|$)/i.test(v.lang));
  const noVoice = "이 기기에는 한국어 음성이 없어 소리로 들려드릴 수 없습니다. 아래 해설을 글로 읽거나 화면낭독기로 들어 주세요.";
  const say = text => { $("message").textContent = text; };

  const paint = () => {
    lines.forEach((l, i) => l.span.classList.toggle("now", i === at && (playing || at > 0)));
    $("progress").value = at;
    $("progress").max = Math.max(1, lines.length - 1);
    $("play-icon").setAttribute("d", playing ? PAUSE : PLAY);
    $("play-text").textContent = playing ? "일시정지" : at > 0 ? "이어 듣기" : "해설 듣기";
    $("rewind").disabled = at === 0;
    $("forward").disabled = at >= lines.length - 1;
  };
  const stop = () => {
    run++;
    clearTimeout(timer);
    playing = false;
    if (synth) synth.cancel();
  };
  const fail = text => { stop(); say(text); paint(); };

  const speak = () => {
    const mine = ++run;
    clearTimeout(timer);
    synth.cancel();
    const voice = koreanVoice();
    if (!voice && synth.getVoices().length) return fail(noVoice);
    playing = true;
    paint();
    const { span, part } = lines[at];
    const box = span.getBoundingClientRect();
    if (box.top < 70 || box.bottom > innerHeight - 130)
      span.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

    utterance = new SpeechSynthesisUtterance(span.textContent);
    utterance.lang = "ko-KR";
    if (voice) utterance.voice = voice;
    utterance.rate = rate;
    utterance.onstart = () => { if (mine === run) clearTimeout(timer); };
    utterance.onend = () => {
      if (mine !== run) return;
      clearTimeout(timer);
      if (at >= lines.length - 1) { stop(); at = 0; paint(); return; }
      at++;
      timer = setTimeout(() => { if (mine === run) speak(); }, lines[at].part === part ? 120 : 1200);
    };
    utterance.onerror = e => {
      if (mine !== run) return;
      fail(/language|voice/.test(e.error) ? noVoice : "음성을 재생하지 못했습니다. 다시 눌러 주세요.");
    };
    timer = setTimeout(() => { if (mine === run) fail("음성이 시작되지 않았습니다. 기기의 음성 설정을 확인하고 다시 눌러 주세요."); }, 8000);
    synth.speak(utterance);
  };
  const jump = i => {
    at = Math.min(lines.length - 1, Math.max(0, i));
    if (playing) speak(); else paint();
  };
  const playFrom = i => { if (!synth) return say(noVoice); say(""); at = i; speak(); };

  $("play").addEventListener("click", () => {
    if (playing) { stop(); paint(); } else playFrom(at);
  });
  $("rewind").addEventListener("click", () => jump(at - 1));
  $("forward").addEventListener("click", () => jump(at + 1));

  // Viewer
  const show = w => {
    stop();
    work = w;
    const mine = w.id === "mine";
    const a = mine ? { name: w.artistName, sense: w.senseName } : ARTISTS[w.artist];
    $("viewer").style.setProperty("--room", `var(--${mine ? "mine" : w.artist})`);
    $("art").src = mine ? w.image : images + w.id + ".jpg";

    $("others").hidden = mine;
    $("again").hidden = !mine;
    $("art").width = w.w;
    $("art").height = w.h;
    $("art").alt = `${a.name}의 ‘${w.title}’. 자세한 묘사는 해설에 있습니다.`;
    $("title").textContent = w.title;
    $("facts").textContent = [a.name, w.year === "연도 미상" ? "" : w.year, w.style, w.genre].filter(Boolean).join(", ");
    $("feel").textContent = mine ? `감각: ${a.sense}. 보이는 것: ${w.feel}` : `${a.sense}: ${w.feel}`;
    $("caution").textContent = mine
      ? "AI가 방금 쓴 해설입니다. 제목과 연도도 AI의 추측이라 실제와 다를 수 있습니다."
      : "AI가 쓴 초안 해설입니다. 실제 그림과 다른 내용이 있을 수 있습니다.";
    say("");
    lines = [];
    at = 0;
    $("script").replaceChildren(...PARTS.filter(([key]) => w[key]).map(([key, name]) => {
      const first = lines.length;
      const p = el("p");
      for (const s of w[key].match(/[^.!?]+(?:[.!?]+|$)\s*/g) || []) {
        const i = lines.length;
        const span = el("span", { textContent: s.trim() });
        span.addEventListener("click", () => playFrom(i));
        lines.push({ span, part: key });
        p.append(span, " ");
      }
      const listen = el("button", { type: "button", textContent: "여기부터 듣기" });
      listen.setAttribute("aria-label", name + "부터 듣기");
      listen.addEventListener("click", () => playFrom(first));
      return el("section", { className: "part" }, el("header", {}, el("h2", { textContent: name }), listen), p);
    }));
    const i = WORKS.indexOf(w), n = WORKS.length;
    if (!mine) for (const [id, other, label] of [["prev", WORKS[(i + n - 1) % n], "이전 작품: "], ["next", WORKS[(i + 1) % n], "다음 작품: "]]) {
      $(id).href = "#/" + other.id;
      $(id).textContent = label + other.title;
    }
    paint();
  };

  const route = first => {
    const making = location.hash === "#/new";
    const w = location.hash === "#/mine" ? Upload.saved() : WORKS.find(x => "#/" + x.id === location.hash);
    if (location.hash === "#/mine" && !w) return location.replace("#/new");
    const last = work;
    $("gallery").hidden = !!w || making;
    $("new").hidden = !making;
    $("viewer").hidden = !w;
    document.title = w ? `${w.title} | SenseDocent` : making ? "내 그림으로 해보기 | SenseDocent" : "SenseDocent";
    const recent = Upload.saved();
    $("recent").hidden = !recent;
    if (recent) $("recent").textContent = `최근에 만든 해설: ${recent.title}`;
    if (w) {
      show(w);
      scrollTo(0, 0);
      if (first !== true) $("title").focus({ preventScroll: true });
    } else if (making) {
      stop();
      work = null;
      scrollTo(0, 0);
      Upload.wake().catch(() => {});
      if (first !== true) $("new-title").focus({ preventScroll: true });
    } else {
      stop();
      work = null;
      const card = last && (last.id === "mine" ? $("recent") : $("card-" + last.id));
      if (card) { card.focus({ preventScroll: true }); card.scrollIntoView({ block: "center" }); }
    }
  };
  addEventListener("hashchange", route);
  addEventListener("pagehide", stop);

  // Settings
  const setSize = v => document.documentElement.style.setProperty("--size", v);
  const pick = (name, value, change) => document.querySelectorAll(`[name=${name}]`).forEach(input => {
    input.checked = input.value === value;
    input.addEventListener("change", () => { store.set("docent-" + name, input.value); change(input.value); });
  });
  pick("rate", String(rate), v => { rate = Number(v); if (playing) speak(); });
  const size = store.get("docent-size", "1");
  setSize(size);
  pick("size", size, setSize);
  $("open-settings").addEventListener("click", () => $("settings").showModal());

  route(true);
}
