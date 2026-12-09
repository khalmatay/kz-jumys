const REPO_ISSUES = "https://github.com/khalmatay/kz-jumys/issues/new?title=" +
  encodeURIComponent("Новая компания / Жаңа компания");

const STATUS_KEYS = ["not", "applied", "interview", "offer", "rejected", "none"];

const TEXT = {
  ru: {
    title: "Твоя следующая работа — здесь",
    count: (n) => `Среди ${n} ${plural(n, "компании", "компаний", "компаний")}*`,
    remote: "* Во всех компаниях из списка можно работать в Казахстане: в офисе или удалённо из КЗ.",
    viewList: "Список",
    viewCards: "Карточки",
    notAppliedFirst: "Сначала не поданные",
    search: "Поиск компании…",
    empty: "Ничего не нашлось. Попробуйте другой запрос или отрасль.",
    apply: "Подать →",
    more: (n) => `${n} ${plural(n, "компания", "компании", "компаний")} ▾`,
    status: { not: "Не подавал", applied: "Подал", interview: "Интервью", offer: "Оффер", rejected: "Отказ", none: "Нет вакансий" },
    suggestTitle: "Не нашли компанию?",
    suggestText: "Знаете казахстанскую компанию, которая ищет людей?",
    suggestBtn: "Предложите её",
    addCompany: "Добавить компанию",
    footer: "Статусы заявок хранятся только в вашем браузере. Вакансии и условия работы определяют сами компании; если у компании нет страницы карьеры, ссылка ведёт на её вакансии на hh.kz.",
    industries: { all: "Все", it: "IT", bank: "Банки и финансы", telecom: "Телеком", energy: "Энергетика", consulting: "Консалтинг", transport: "Транспорт", retail: "Ритейл", industry: "Промышленность" },
  },
  kk: {
    title: "Келесі жұмысың — осы жерде",
    count: (n) => `${n} компанияның арасынан*`,
    remote: "* Тізімдегі барлық компанияларда Қазақстанда жұмыс істеуге болады: кеңседе немесе ҚЗ-дан қашықтан.",
    viewList: "Тізім",
    viewCards: "Карточкалар",
    notAppliedFirst: "Алдымен өтінім берілмегендер",
    search: "Компанияны іздеу…",
    empty: "Ештеңе табылмады. Басқа сұрау немесе сала таңдап көріңіз.",
    apply: "Өтінім →",
    more: (n) => `${n} компания ▾`,
    status: { not: "Берілмеді", applied: "Берілді", interview: "Сұхбат", offer: "Оффер", rejected: "Бас тарту", none: "Бос орын жоқ" },
    suggestTitle: "Компанияны таппадыңыз ба?",
    suggestText: "Қызметкер іздеп жүрген қазақстандық компанияны білесіз бе?",
    suggestBtn: "Ұсыныңыз",
    addCompany: "Компания қосу",
    footer: "Өтінім мәртебелері тек сіздің браузеріңізде сақталады. Бос орындар мен жұмыс шарттарын компаниялардың өздері анықтайды; компанияның мансап беті болмаса, сілтеме оның hh.kz-тегі бос орындарына апарады.",
    industries: { all: "Барлығы", it: "IT", bank: "Банктер мен қаржы", telecom: "Телеком", energy: "Энергетика", consulting: "Консалтинг", transport: "Көлік", retail: "Ритейл", industry: "Өнеркәсіп" },
  },
};

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}

const state = {
  lang: localStorage.getItem("lang") || "ru",
  view: localStorage.getItem("view") || "list",
  industry: "all",
  query: "",
  notAppliedFirst: load("notAppliedFirst", false),
  statuses: load("statuses", {}),
  open: new Set(),
};

const $ = (id) => document.getElementById(id);

function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderStatic() {
  const t = TEXT[state.lang];
  document.documentElement.lang = state.lang === "kk" ? "kk" : "ru";
  document.querySelectorAll("[data-i18n]").forEach((n) => {
    const v = t[n.dataset.i18n];
    if (typeof v === "string") n.textContent = v;
  });
  $("search").placeholder = t.search;
  $("count").textContent = t.count(window.COMPANIES.length);
  $("suggestLink").href = REPO_ISSUES;
  $("addLink").href = REPO_ISSUES;
  $("notApplied").checked = state.notAppliedFirst;
  document.querySelectorAll(".seg button").forEach((b) =>
    b.classList.toggle("active", b.dataset.lang === state.lang));
  document.querySelectorAll(".views button").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === state.view);
    b.setAttribute("aria-selected", b.dataset.view === state.view);
  });

  const chips = $("chips");
  chips.replaceChildren();
  const used = new Set(window.COMPANIES.map((c) => c.industry));
  for (const key of Object.keys(t.industries)) {
    if (key !== "all" && !used.has(key)) continue;
    const b = el("button", { type: "button", class: state.industry === key ? "active" : "" }, t.industries[key]);
    b.addEventListener("click", () => { state.industry = key; renderStatic(); renderList(); });
    chips.append(b);
  }
}

function statusSelect(name, t) {
  const current = state.statuses[name] || "not";
  const sel = el("select", { class: "status", "data-s": current, "aria-label": name });
  for (const k of STATUS_KEYS) {
    const o = el("option", { value: k }, t.status[k]);
    if (k === current) o.selected = true;
    sel.append(o);
  }
  sel.addEventListener("change", () => {
    if (sel.value === "not") delete state.statuses[name];
    else state.statuses[name] = sel.value;
    localStorage.setItem("statuses", JSON.stringify(state.statuses));
    sel.dataset.s = sel.value;
    if (state.notAppliedFirst) renderList();
  });
  return sel;
}

function applyLink(c, t) {
  return el("a", { class: "apply", href: c.link, target: "_blank", rel: "noopener", title: c[state.lang] }, t.apply);
}

const matches = (c, q) => [c.name, c.ru, c.kk].some((s) => s.toLowerCase().includes(q));

function renderList() {
  const t = TEXT[state.lang];
  const q = state.query.trim().toLowerCase();
  let list = window.COMPANIES.filter((c) =>
    (state.industry === "all" || c.industry === state.industry) &&
    (!q || matches(c, q) || (c.children || []).some((k) => matches(k, q))));

  if (state.notAppliedFirst) {
    const notApplied = (c) => (state.statuses[c.name] || "not") === "not";
    list = [...list.filter(notApplied), ...list.filter((c) => !notApplied(c))];
  }

  const ol = $("list");
  ol.className = "list" + (state.view === "cards" ? " cards" : "");
  ol.replaceChildren();
  list.forEach((c, i) => {
    const li = el("li", { class: "row" });
    const kids = c.children || [];
    // при поиске по дочерней компании группа раскрывается сама
    const open = state.open.has(c.name) || (!!q && kids.some((k) => matches(k, q)));

    const main = el("div", { class: "main" });
    main.append(
      el("span", { class: "name" }, c.name),
      el("span", { class: "pill mono" }, t.industries[c.industry]),
    );
    if (kids.length) {
      const btn = el("button", { type: "button", class: "more mono", "aria-expanded": String(open), "aria-controls": "sub-" + i }, t.more(kids.length));
      btn.addEventListener("click", () => {
        if (state.open.has(c.name)) state.open.delete(c.name);
        else state.open.add(c.name);
        renderList();
      });
      main.append(btn);
    }
    main.append(el("span", { class: "desc" }, c[state.lang]));

    li.append(el("span", { class: "num mono" }, `${i + 1}.`), main, statusSelect(c.name, t), applyLink(c, t));

    if (kids.length && open) {
      const ul = el("ul", { class: "subs", id: "sub-" + i });
      for (const k of kids) {
        const sub = el("li", { class: "sub" });
        const m = el("div", { class: "main" });
        m.append(el("span", { class: "name" }, k.name), el("span", { class: "sub-desc" }, k[state.lang]));
        sub.append(m, statusSelect(k.name, t), applyLink(k, t));
        ul.append(sub);
      }
      li.append(ul);
    }
    ol.append(li);
  });
  $("empty").hidden = list.length > 0;
}

document.querySelectorAll(".seg button").forEach((b) =>
  b.addEventListener("click", () => {
    state.lang = b.dataset.lang;
    localStorage.setItem("lang", state.lang);
    renderStatic();
    renderList();
  }));

document.querySelectorAll(".views button").forEach((b) =>
  b.addEventListener("click", () => {
    state.view = b.dataset.view;
    localStorage.setItem("view", state.view);
    renderStatic();
    renderList();
  }));

$("notApplied").addEventListener("change", (e) => {
  state.notAppliedFirst = e.target.checked;
  localStorage.setItem("notAppliedFirst", JSON.stringify(state.notAppliedFirst));
  renderList();
});

$("theme").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
});

$("search").addEventListener("input", (e) => { state.query = e.target.value; renderList(); });

const toTop = $("toTop");
addEventListener("scroll", () => { toTop.hidden = scrollY < 600; }, { passive: true });
toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));

renderStatic();
renderList();
