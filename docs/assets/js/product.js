import { CATALOG, colorLabel, formatEur, getProductById, getSizeOptions } from "./catalog.js";
import { addToCart, isWishlisted, toggleWishlist, toast } from "./shell.js";

function qs(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el;
}

function params() {
  return new URLSearchParams(location.search);
}

function sizeGuideData(product) {
  if (!product || product.category === "Accessories") {
    return {
      subtitle: "One size",
      head: ["Size", "Length", "Width"],
      rows: [["One size", "30", "30"]],
    };
  }
  if (product.gender === "women") {
    return {
      subtitle: "Women · cm",
      head: ["EU", "Bust", "Waist", "Hip"],
      rows: [
        ["34", "82", "66", "90"],
        ["36", "86", "70", "94"],
        ["38", "90", "74", "98"],
        ["40", "94", "78", "102"],
        ["42", "98", "82", "106"],
      ],
    };
  }
  return {
    subtitle: "Men · cm",
    head: ["EU", "Chest", "Waist", "Hip"],
    rows: [
      ["46", "92", "80", "94"],
      ["48", "96", "84", "98"],
      ["50", "100", "88", "102"],
      ["52", "104", "92", "106"],
      ["54", "108", "96", "110"],
    ],
  };
}

function renderTable(table, { head, rows }) {
  table.innerHTML = `
    <thead>
      <tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>
    </thead>
    <tbody>
      ${rows
        .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
        .join("")}
    </tbody>
  `;
}

export function initProduct() {
  const id = params().get("id");
  const p = id ? getProductById(id) : null;

  if (!p) {
    qs("title").textContent = "Product not found";
    qs("subtitle").textContent = "Return to the shop to browse the collection.";
    qs("price").textContent = "";
    qs("chipCat").textContent = "";
    qs("chipColor").textContent = "";
    qs("add").setAttribute("disabled", "");
    qs("wish").setAttribute("disabled", "");
    qs("bullets").innerHTML = `<li><a href="./shop.html">Go to shop</a></li>`;
    qs("sustain").innerHTML = `<p>We couldn’t find that product. Please return to the shop and try again.</p>`;
    return;
  }

  document.title = `${p.name} — Heusala`;
  qs("title").textContent = p.name;
  qs("subtitle").textContent = p.subtitle;
  if (p.description) {
    qs("intro").innerHTML = `<p class="lead">${p.description}</p>`;
  }
  qs("price").textContent = formatEur(p.priceEur);
  qs("chipCat").textContent = p.category;
  qs("chipColor").textContent = colorLabel(p.color);
  qs("crumbShop").setAttribute("href", `./shop.html?gender=${encodeURIComponent(p.gender)}`);
  qs("crumbProduct").textContent = p.name;

  // Gallery imagery (generated assets → web-optimized WebP in docs/assets/img/gen/…)
  const mainPhoto = document.getElementById("mainPhoto");
  if (mainPhoto instanceof HTMLImageElement) {
    mainPhoto.src = p.images?.main2x || p.images?.main1x || "";
    mainPhoto.alt = p.images?.alt || "";
  }
  const g = p.images?.gallery || [];
  const t1 = document.getElementById("t1");
  const t2 = document.getElementById("t2");
  const t3 = document.getElementById("t3");
  if (t1 instanceof HTMLImageElement) {
    t1.src = g[0] || p.images?.main1x || "";
    t1.alt = "";
  }
  if (t2 instanceof HTMLImageElement) {
    t2.src = g[1] || g[0] || p.images?.main1x || "";
    t2.alt = "";
  }
  if (t3 instanceof HTMLImageElement) {
    t3.src = g[2] || g[1] || g[0] || p.images?.main1x || "";
    t3.alt = "";
  }

  // Structured spec section
  const specItems = [];
  if (p.materials && p.materials.length > 0) {
    specItems.push(`<div class="spec-item"><strong>Composition</strong><span>${p.materials.join(", ")}</span></div>`);
  }
  if (p.fabric) {
    specItems.push(`<div class="spec-item"><strong>Fabric</strong><span>${p.fabric}</span></div>`);
  }
  if (p.structure) {
    specItems.push(`<div class="spec-item"><strong>Structure</strong><span>${p.structure}</span></div>`);
  }
  if (p.functionFeatures && p.functionFeatures.length > 0) {
    specItems.push(`<div class="spec-item"><strong>Function</strong><span>${p.functionFeatures.join(", ")}</span></div>`);
  }
  if (p.care) {
    specItems.push(`<div class="spec-item"><strong>Care</strong><span>${p.care}</span></div>`);
  }
  if (p.origin) {
    specItems.push(`<div class="spec-item"><strong>Origin</strong><span>${p.origin}</span></div>`);
  }
  if (p.traceability) {
    specItems.push(`<div class="spec-item"><strong>Traceability</strong><span>Verified</span></div>`);
  }
  qs("spec").innerHTML = specItems.length > 0 ? `<div class="spec-grid">${specItems.join("")}</div>` : "";

  qs("sustain").innerHTML = `
    <p><strong>Materials</strong>: ${p.materials.join(", ")}.</p>
    <p><strong>Responsible design</strong>: ${p.sustainability.join(", ")}.</p>
  `;

  // Capsule pairing
  if (p.capsule) {
    const related = CATALOG.filter(prod => 
      prod.id !== p.id && 
      prod.capsule === p.capsule && 
      (prod.gender === p.gender || prod.gender === "unisex" || p.gender === "unisex")
    ).slice(0, 3);
    if (related.length > 0) {
      const pairingHtml = related.map(prod => 
        `<p><a href="./product.html?id=${encodeURIComponent(prod.id)}">${prod.name}</a> — ${prod.subtitle}</p>`
      ).join("");
      qs("pairing").innerHTML = pairingHtml;
      qs("pairingSection").style.display = "block";
    }
  }

  const size = qs("size");
  size.innerHTML = getSizeOptions(p)
    .map((s) => `<option value="${s}">${s === "One size" ? "One size" : `EU ${s}`}</option>`)
    .join("");

  const wishBtn = qs("wish");
  function syncWish() {
    wishBtn.textContent = isWishlisted(p.id) ? "Saved to wishlist" : "Save to wishlist";
  }
  syncWish();

  wishBtn.addEventListener("click", () => {
    toggleWishlist(p.id);
    syncWish();
  });

  const err = qs("err");
  qs("add").addEventListener("click", () => {
    err.hidden = true;
    const chosenSize = String(size.value || "");
    if (!chosenSize) {
      err.hidden = false;
      err.textContent = "Please select a size.";
      return;
    }
    const qty = Number(qs("qty").value || "1");
    addToCart({ id: p.id, size: chosenSize, qty });
  });

  const dialog = qs("sizeGuide");
  const sgTable = qs("sgTable");
  const sgSub = qs("sgSub");
  const sgClose = qs("sgClose");
  const sg = sizeGuideData(p);
  sgSub.textContent = sg.subtitle;
  renderTable(sgTable, sg);

  qs("openSizeGuide").addEventListener("click", () => dialog.showModal());
  sgClose.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    const r = dialog.getBoundingClientRect();
    const inside = r.top <= e.clientY && e.clientY <= r.bottom && r.left <= e.clientX && e.clientX <= r.right;
    if (!inside) dialog.close();
  });

  // If user lands here from wishlist view, keep it smooth.
  if (params().get("from") === "wishlist") toast("Tip: compare fit details with the size guide.");
}

