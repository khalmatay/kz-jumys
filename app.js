const REPO_ISSUES = "https://github.com/khalmatay/kz-intern/issues/new?title=" +
  encodeURIComponent("Новая компания / Жаңа компания");

const TEXT = {
  ru: {
    title: "Найди стажировку в казахстанской компании",
    lead: "Собрали в одном месте компании Казахстана, которые берут студентов и выпускников без опыта.",
    count: (n) => `${n} ${plural(n, "компания", "компании", "компаний")} в каталоге`,
    search: "Поиск по названию или описанию…",
    empty: "Ничего не нашлось. Попробуйте другой запрос или отрасль.",
    apply: "Перейти к вакансиям",
    viaHH: "вакансии без опыта на hh.kz",
    viaSite: "страница карьеры компании",
    suggestTitle: "Не нашли компанию?",
    suggestText: "Если знаете казахстанскую компанию, которая берёт стажёров, предложите её, и мы добавим в каталог.",
    suggestBtn: "Предложить компанию",
    footer: "KZ Intern: каталог ссылок на карьерные страницы компаний. Набор и условия стажировок определяют сами компании.",
    industries: { all: "Все", it: "IT", bank: "Банки и финансы", telecom: "Телеком", energy: "Энергетика и недра", consulting: "Консалтинг", transport: "Транспорт", retail: "Ритейл" },
  },
  kk: {
    title: "Қазақстандық компаниядан тағылымдама тап",
    lead: "Тәжірибесі жоқ студенттер мен түлектерді қабылдайтын Қазақстан компанияларын бір жерге жинадық.",
    count: (n) => `Каталогта ${n} компания`,
    search: "Атауы немесе сипаттамасы бойынша іздеу…",
    empty: "Ештеңе табылмады. Басқа сұрау немесе сала таңдап көріңіз.",
    apply: "Бос орындарға өту",
    viaHH: "hh.kz-тегі тәжірибесіз бос орындар",
    viaSite: "компанияның мансап беті",
    suggestTitle: "Компанияны таппадыңыз ба?",
    suggestText: "Тағылымдамашы қабылдайтын қазақстандық компанияны білсеңіз, ұсыныңыз, біз оны каталогқа қосамыз.",
    suggestBtn: "Компания ұсыну",
    footer: "KZ Intern: компаниялардың мансап беттеріне сілтемелер каталогы. Тағылымдамаға қабылдау мен шарттарын компаниялардың өздері анықтайды.",
    industries: { all: "Барлығы", it: "IT", bank: "Банктер мен қаржы", telecom: "Телеком", energy: "Энергетика және жер қойнауы", consulting: "Консалтинг", transport: "Көлік", retail: "Ритейл" },
  },
};

const COLORS = { it: "#00a3c4", bank: "#1f7a4d", telecom: "#7b4bd1", energy: "#d9822b", consulting: "#2f5fb3", transport: "#c2414b", retail: "#b8860b" };

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

const state = {
  lang: localStorage.getItem("lang") || "ru",
  industry: "all",
  query: "",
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
  document.querySelectorAll(".lang button").forEach((b) =>
    b.classList.toggle("active", b.dataset.lang === state.lang));

  const chips = $("chips");
  chips.replaceChildren();
  const used = new Set(window.COMPANIES.map((c) => c.industry));
  for (const key of Object.keys(t.industries)) {
    if (key !== "all" && !used.has(key)) continue;
    const b = el("button", { type: "button", class: "chip" + (state.industry === key ? " active" : "") }, t.industries[key]);
    b.addEventListener("click", () => { state.industry = key; renderStatic(); renderGrid(); });
    chips.append(b);
  }
}

function renderGrid() {
  const t = TEXT[state.lang];
  const q = state.query.trim().toLowerCase();
  const list = window.COMPANIES.filter((c) =>
    (state.industry === "all" || c.industry === state.industry) &&
    (!q || [c.name, c.ru, c.kk].some((s) => s.toLowerCase().includes(q))));

  const grid = $("grid");
  grid.replaceChildren();
  for (const c of list) {
    const card = el("article", { class: "card" });
    const head = el("div", { class: "card-head" });
    const av = el("div", { class: "avatar", "aria-hidden": "true" }, c.name[0]);
    av.style.background = COLORS[c.industry] || "#555";
    const box = el("div");
    box.append(el("h3", {}, c.name), el("div", { class: "tag" }, t.industries[c.industry]));
    head.append(av, box);
    const isHH = c.link.includes("hh.kz/search");
    card.append(
      head,
      el("p", {}, c[state.lang]),
      el("a", { class: "apply", href: c.link, target: "_blank", rel: "noopener" }, t.apply + " →"),
      el("span", { class: "src" }, isHH ? t.viaHH : t.viaSite),
    );
    grid.append(card);
  }
  $("empty").hidden = list.length > 0;
}

document.querySelectorAll(".lang button").forEach((b) =>
  b.addEventListener("click", () => {
    state.lang = b.dataset.lang;
    localStorage.setItem("lang", state.lang);
    renderStatic();
    renderGrid();
  }));

$("search").addEventListener("input", (e) => { state.query = e.target.value; renderGrid(); });

renderStatic();
renderGrid();
