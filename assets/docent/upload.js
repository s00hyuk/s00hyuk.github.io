// Sends a picture to the Hugging Face app, which holds the OpenAI key, and returns a finished script.
const Upload = (() => {
  const APP = document.body.dataset.app;
  const OTHER = "기타 (직접 입력)"; // must match the choice in the Hugging Face app
  const ARTISTS = {
    "Vincent van Gogh": "빈센트 반 고흐", "Claude Monet": "클로드 모네", "Leonardo da Vinci": "레오나르도 다 빈치",
    "Gustav Klimt": "구스타프 클림트", "Pierre-Auguste Renoir": "피에르오귀스트 르누아르", "Paul Cézanne": "폴 세잔",
    "Pablo Picasso": "파블로 피카소", "Henri Matisse": "앙리 마티스", "Edvard Munch": "에드바르 뭉크",
    "Kim Hong-do / Shin Yun-bok": "김홍도, 신윤복"
  };
  const SENSES = {
    spatial: "공간감", vibration: "진동", humidity: "습도", materiality: "재질감", softness: "부드러움",
    weight: "무게", pressure: "압력", rhythm: "리듬", movement: "움직임", psychological_pressure: "심리적 압박"
  };
  const $ = id => document.getElementById(id);
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const status = text => { $("status").textContent = text; };
  const problem = text => { $("problem").textContent = text; };
  class Notice extends Error {}

  let picture = null, busy = false, waking = null, latest = null;

  const saved = () => {
    if (latest) return latest;
    try { latest = JSON.parse(sessionStorage.getItem("docent-mine")); } catch {}
    return latest;
  };

  // The app sleeps when nobody uses it. Asking for its settings wakes it up.
  const wake = () => waking ||= (async () => {
    const end = Date.now() + 180000;
    while (Date.now() < end) {
      try { if ((await fetch(APP + "/config", { signal: AbortSignal.timeout(20000) })).ok) return; } catch {}
      if (busy) status("해설 앱을 깨우고 있습니다. 몇 분 걸릴 수 있습니다.");
      await wait(5000);
    }
    throw new Notice("해설 앱이 응답하지 않습니다. 잠시 뒤에 다시 시도해 주세요.");
  })().finally(() => { waking = null; });

  // Redrawing the picture shrinks it, fixes its rotation and drops location data
  const shrink = async file => {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const g = canvas.getContext("2d");
      g.fillStyle = "#fff";
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(done => canvas.toBlob(done, "image/jpeg", 0.86));
      if (!blob) throw new Error("no blob");
      return { blob, image: canvas.toDataURL("image/jpeg", 0.8), w: canvas.width, h: canvas.height };
    } finally { URL.revokeObjectURL(url); }
  };

  const generate = async (blob, artist, name, sense) => {
    const form = new FormData();
    form.append("files", blob, "picture.jpg");
    const sent = await fetch(APP + "/upload", { method: "POST", body: form });
    if (!sent.ok) throw new Notice("그림을 보내지 못했습니다. 다시 시도해 주세요.");
    const [path] = await sent.json();

    const file = { path, meta: { _type: "gradio.FileData" }, orig_name: "picture.jpg", mime_type: "image/jpeg" };
    const call = await fetch(APP + "/call/on_upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: [file, artist, name, sense] })
    });
    if (!call.ok) throw new Notice("해설을 요청하지 못했습니다. 다시 시도해 주세요.");
    const { event_id } = await call.json();
    const stream = await fetch(`${APP}/call/on_upload/${event_id}`, { signal: AbortSignal.timeout(180000) });
    const events = (await stream.text()).split(/\r?\n\r?\n/);
    const done = events.find(e => /^event: ?complete/m.test(e));
    const data = done && done.match(/^data: ?(.*)$/m);
    if (!data) throw new Notice("해설을 만들지 못했습니다. 잠시 뒤에 다시 시도해 주세요.");
    return JSON.parse(data[1]);
  };

  const text = v => typeof v === "string" ? v : v && typeof v.value === "string" ? v.value : "";

  const toWork = (out, sent, artistName) => {
    const [title, style, genre, sense, feel, space, body, script, note] = out.map(text);
    if (!space || !body) {
      if (/한도/.test(note)) throw new Notice("오늘 만들 수 있는 10건을 모두 썼습니다. 한국 시간으로 오전 9시에 다시 열립니다.");
      console.error(note);
      throw new Notice("해설을 만들지 못했습니다. 다른 그림으로 해보거나 잠시 뒤에 다시 시도해 주세요.");
    }
    const at = script.indexOf(space.slice(0, 12));
    return {
      id: "mine", title: title || "내 그림", year: "연도 미상", style, genre, feel,
      artistName, senseName: SENSES[sense] || "감각", image: sent.image, w: sent.w, h: sent.h,
      intro: at > 0 ? script.slice(0, at).trim() : "", space, sense: body
    };
  };

  for (const [value, label] of Object.entries(ARTISTS)) $("artist").add(new Option(label, value));
  for (const [value, label] of Object.entries(SENSES)) $("sense").add(new Option(label, value));
  $("artist").addEventListener("change", () => { $("custom").hidden = !!$("artist").value; });

  $("file").addEventListener("change", async () => {
    const file = $("file").files[0];
    if (!file) return;
    problem("");
    picture = null;
    $("preview").hidden = true;
    $("file-label").textContent = "그림 고르기 또는 사진 찍기";
    try {
      picture = await shrink(file);
      $("preview").src = picture.image;
      $("preview").hidden = false;
      $("file-label").textContent = "다른 그림 고르기";
      status("그림을 골랐습니다.");
    } catch {
      $("file").value = "";
      status("");
      problem("이 파일은 열 수 없습니다. JPG나 PNG 그림을 골라 주세요.");
    }
  });

  $("upload").addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || !picture) return;
    busy = true;
    problem("");
    $("make").disabled = true;
    $("make").textContent = "만드는 중";
    const sent = picture;
    const known = $("artist").value;
    const name = $("artist-name").value.trim() || "작가 미상";
    const sense = $("sense").value;
    try {
      status("해설 앱에 연결하고 있습니다.");
      await wake();
      status("그림을 살펴보고 해설을 쓰고 있습니다. 1분쯤 걸릴 수 있습니다.");
      const out = await generate(sent.blob, known || OTHER, known ? "" : name, sense);
      latest = toWork(out, sent, known ? ARTISTS[known] : name);
      try { sessionStorage.setItem("docent-mine", JSON.stringify(latest)); } catch {}
      status("");
      if (location.hash === "#/new") location.hash = "#/mine";
    } catch (e) {
      status("");
      problem(e instanceof Notice ? e.message : "연결이 끊겼습니다. 인터넷을 확인하고 다시 시도해 주세요.");
    } finally {
      busy = false;
      $("make").disabled = false;
      $("make").textContent = "해설 만들기";
    }
  });

  return { saved, wake };
})();
