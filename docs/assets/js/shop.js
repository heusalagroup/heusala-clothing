import { CATALOG, colorLabel, formatEur, getProductById, getSizeOptions } from "./catalog.js";
import { addToCart, isWishlisted, toggleWishlist, toast } from "./shell.js";
import { getWishlist } from "./storage.js";

function qs(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el;
}

function parseParams() {
  const p = new URLSearchParams(location.search);
  return {
    gender: (p.get("gender") || "").toLowerCase(),
    category: p.get("category") || "",
    view: (p.get("view") || "").toLowerCase(),
    size: p.get("size") || "",
    fabric: p.get("fabric") || "",
    function: p.get("function") || "",
  };
}

function uniq(arr) {
  return Array.from(new Set(arr)).filter(Boolean);
}

function setOptions(select, values) {
  values.forEach((v) => {
    const o = document.createElement("option");
    o.value = v;
    o.textContent = v;
    select.appendChild(o);
  });
}

function productHref(p) {
  return `./product.html?id=${encodeURIComponent(p.id)}`;
}

function heartIcon(filled) {
  const fill = filled ? "currentColor" : "none";
  return `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="${fill}" aria-hidden="true">
      <path d="M12 21s-7-4.6-9.5-9A5.5 5.5 0 0 1 12 5.1 5.5 5.5 0 0 1 21.5 12c-2.5 4.4-9.5 9-9.5 9Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    </svg>
  `;
}

function card(p) {
  const wished = isWishlisted(p.id);
  const flag = p.flag ? `<span class="flag">${p.flag}</span>` : "";
  const heart = heartIcon(wished);
  const card1x = p.images?.card1x || "./assets/img/gen/product/capsule_flatlay-900x1125.webp";
  const card2x = p.images?.card2x || "./assets/img/gen/product/capsule_flatlay-1400x1750.webp";
  const alt = p.images?.alt || `${p.name}`;
  const attributes = [];
  if (p.fabric) attributes.push(p.fabric);
  if (p.season) attributes.push(p.season);
  if (p.functionFeatures && p.functionFeatures.length > 0) {
    attributes.push(p.functionFeatures[0]);
  }
  const attrText = attributes.length > 0 ? attributes.join(" · ") : "";
  return `
    <article class="product-card" data-id="${p.id}">
      <a class="img" href="${productHref(p)}" aria-label="${p.name}">
        ${flag}
        <img
          class="card-photo"
          src="${card1x}"
          srcset="${card1x} 900w, ${card2x} 1400w"
          sizes="(max-width: 560px) 92vw, (max-width: 1100px) 44vw, 30vw"
          alt="${alt}"
          loading="lazy"
          decoding="async"
        />
      </a>
      <div class="body">
        <div class="title">
          <div>
            <h3><a href="${productHref(p)}">${p.name}</a></h3>
            <div class="meta">${p.subtitle}</div>
            ${attrText ? `<div class="meta subtle" style="font-size:13px; margin-top:4px;">${attrText}</div>` : ""}
          </div>
          <div class="price">${formatEur(p.priceEur)}</div>
        </div>
        <div class="row">
          <button class="btn small primary" type="button" data-add>Add to cart</button>
          <button class="btn small wish" type="button" data-wish aria-label="Toggle wishlist">${heart}</button>
        </div>
      </div>
    </article>
  `;
}

function applyFilters({ items, q, gender, category, color, fabric, function: func, size, min, max, view }) {
  let list = [...items];

  if (view === "wishlist") {
    const w = getWishlist();
    list = list.filter((p) => w.includes(p.id));
  }
  if (gender) list = list.filter((p) => p.gender === gender);
  if (category) list = list.filter((p) => p.category === category);
  if (color) list = list.filter((p) => p.color === color);
  if (fabric) list = list.filter((p) => p.fabric && p.fabric.toLowerCase().includes(fabric.toLowerCase()));
  if (func) list = list.filter((p) => p.functionFeatures && p.functionFeatures.some(f => f.toLowerCase().includes(func.toLowerCase())));
  if (size) list = list.filter((p) => getSizeOptions(p).includes(size));
  if (Number.isFinite(min)) list = list.filter((p) => p.priceEur >= min);
  if (Number.isFinite(max)) list = list.filter((p) => p.priceEur <= max);

  const needle = String(q || "").trim().toLowerCase();
  if (needle) {
    list = list.filter((p) => {
      const hay = [p.name, p.subtitle, p.category, p.gender, p.color, p.fabric, ...(p.materials || []), ...(p.features || []), ...(p.functionFeatures || [])]
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });
  }

  return list;
}

function applySort(items, sort) {
  const list = [...items];
  if (sort === "price_asc") return list.sort((a, b) => a.priceEur - b.priceEur);
  if (sort === "price_desc") return list.sort((a, b) => b.priceEur - a.priceEur);
  if (sort === "name_asc") return list.sort((a, b) => a.name.localeCompare(b.name));
  // "featured": keep catalog order
  return list;
}

function setCopy({ gender, view }) {
  const title = qs("shopTitle");
  const desc = qs("shopDesc");
  if (view === "wishlist") {
    title.textContent = "Wishlist";
    desc.textContent = "Saved pieces—compare fabrics, fits, and finishing details.";
    return;
  }
  if (gender === "men") {
    title.textContent = "Shop Men";
    desc.textContent = "British‑inspired structure, Nordic restraint, and everyday comfort.";
    return;
  }
  if (gender === "women") {
    title.textContent = "Shop Women";
    desc.textContent = "Power tailoring designed for movement, confidence, and conscience.";
    return;
  }
  title.textContent = "Shop";
  desc.textContent = "Modern business wear with classic restraint.";
}

export function initShop() {
  const q = qs("q");
  const gender = qs("gender");
  const category = qs("category");
  const color = qs("color");
  const fabric = qs("fabric");
  const func = qs("function");
  const size = qs("size");
  const min = qs("min");
  const max = qs("max");
  const sort = qs("sort");
  const grid = qs("grid");
  const empty = qs("empty");
  const count = qs("count");
  const reset = qs("reset");

  // Populate selects
  setOptions(category, uniq(CATALOG.map((p) => p.category)).sort());
  setOptions(color, uniq(CATALOG.map((p) => colorLabel(p.color))).sort()); // labels
  setOptions(fabric, uniq(CATALOG.map((p) => p.fabric).filter(Boolean)).sort());
  
  // Function features: collect all unique function features
  const allFunctions = uniq(CATALOG.flatMap((p) => p.functionFeatures || []).filter(Boolean)).sort();
  setOptions(func, allFunctions);

  // Keep color values as raw keys but show pretty labels.
  // (We recreate options to keep value = raw)
  color.innerHTML = `<option value="">All</option>`;
  uniq(CATALOG.map((p) => p.color))
    .sort()
    .forEach((c) => {
      const o = document.createElement("option");
      o.value = c;
      o.textContent = colorLabel(c);
      color.appendChild(o);
    });

  // Size options (union across catalog): EU numeric + One size
  size.innerHTML = `<option value="">All</option>`;
  uniq(CATALOG.flatMap((p) => getSizeOptions(p)))
    .sort((a, b) => {
      if (a === "One size") return 1;
      if (b === "One size") return -1;
      return Number(a) - Number(b);
    })
    .forEach((s) => {
      const o = document.createElement("option");
      o.value = s;
      o.textContent = s === "One size" ? "One size" : `EU ${s}`;
      size.appendChild(o);
    });

  const params = parseParams();
  if (params.gender) gender.value = params.gender;
  if (params.category) category.value = params.category;
  if (params.size) size.value = params.size;
  if (params.fabric) fabric.value = params.fabric;
  if (params.function) func.value = params.function;
  setCopy(params);

  function render() {
    const view = parseParams().view || params.view;
    const filtered = applyFilters({
      items: CATALOG,
      q: q.value,
      gender: gender.value,
      category: category.value,
      color: color.value,
      fabric: fabric.value,
      function: func.value,
      size: size.value,
      min: min.value === "" ? Number.NaN : Number(min.value),
      max: max.value === "" ? Number.NaN : Number(max.value),
      view,
    });
    const sorted = applySort(filtered, sort.value);
    grid.innerHTML = sorted.map(card).join("");
    count.textContent = String(sorted.length);
    empty.hidden = sorted.length !== 0;
  }

  function syncUrl() {
    const p = new URLSearchParams();
    if (gender.value) p.set("gender", gender.value);
    if (category.value) p.set("category", category.value);
    if (color.value) p.set("color", color.value);
    if (fabric.value) p.set("fabric", fabric.value);
    if (func.value) p.set("function", func.value);
    if (size.value) p.set("size", size.value);
    if (q.value.trim()) p.set("q", q.value.trim());
    if (min.value) p.set("min", min.value);
    if (max.value) p.set("max", max.value);
    history.replaceState(null, "", `./shop.html?${p.toString()}`);
  }

  function applyUrlIntoControls() {
    const p = new URLSearchParams(location.search);
    if (p.has("q")) q.value = p.get("q") || "";
    if (p.has("gender")) gender.value = p.get("gender") || "";
    if (p.has("category")) category.value = p.get("category") || "";
    if (p.has("color")) color.value = p.get("color") || "";
    if (p.has("fabric")) fabric.value = p.get("fabric") || "";
    if (p.has("function")) func.value = p.get("function") || "";
    if (p.has("size")) size.value = p.get("size") || "";
    if (p.has("min")) min.value = p.get("min") || "";
    if (p.has("max")) max.value = p.get("max") || "";
    setCopy({ gender: gender.value, view: (p.get("view") || params.view || "").toLowerCase() });
  }

  applyUrlIntoControls();
  render();

  [q, gender, category, color, fabric, func, size, min, max, sort].forEach((el) => {
    el.addEventListener("input", () => {
      if (el !== sort) syncUrl();
      setCopy({ gender: gender.value, view: parseParams().view });
      render();
    });
    el.addEventListener("change", () => {
      if (el !== sort) syncUrl();
      setCopy({ gender: gender.value, view: parseParams().view });
      render();
    });
  });

  reset.addEventListener("click", () => {
    q.value = "";
    gender.value = params.gender || "";
    category.value = params.category || "";
    color.value = "";
    fabric.value = "";
    func.value = "";
    size.value = "";
    min.value = "";
    max.value = "";
    sort.value = "featured";
    syncUrl();
    setCopy({ gender: gender.value, view: params.view });
    render();
    toast("Filters reset.");
  });

  grid.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    const cardEl = t.closest("[data-id]");
    if (!cardEl) return;
    const id = cardEl.getAttribute("data-id");
    if (!id) return;

    if (t.closest("[data-add]")) {
      const p = getProductById(id);
      const size = getSizeOptions(p)[0] || "One size";
      addToCart({ id, size, qty: 1 });
      return;
    }
    if (t.closest("[data-wish]")) {
      toggleWishlist(id);
      // update the heart without full rerender
      const btn = cardEl.querySelector("[data-wish]");
      if (btn) btn.innerHTML = heartIcon(isWishlisted(id));
    }
  });

  document.addEventListener("heusala:state", () => {
    // update wishlist view reactively
    render();
  });
}

