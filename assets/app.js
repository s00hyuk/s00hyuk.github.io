{
  const root = document.documentElement;
  document.getElementById("theme").addEventListener("click", () => {
    const dark = root.classList.toggle("dark");
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
  });

  const list = document.getElementById("list");
  if (list) {
    const buttons = [...document.querySelectorAll("[data-filter]")];
    const search = document.getElementById("search");
    const empty = document.getElementById("empty");
    let topic = "";
    const update = () => {
      const query = search ? search.value.trim().toLowerCase() : "";
      let shown = 0;
      for (const item of list.children) {
        const ok = (!topic || item.dataset.topic === topic) && (!query || item.dataset.text.includes(query));
        item.hidden = !ok;
        if (ok) shown++;
      }
      list.hidden = !shown;
      if (empty) empty.hidden = shown > 0;
    };
    buttons.forEach(button => button.addEventListener("click", () => {
      topic = button.dataset.filter;
      document.getElementById("about-topic").textContent = button.dataset.about || "";
      buttons.forEach(b => b.setAttribute("aria-pressed", String(b === button)));
      update();
    }));
    if (search) search.addEventListener("input", update);
    update();
  }
}
