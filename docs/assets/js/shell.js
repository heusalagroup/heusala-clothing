import { CATALOG, formatEur, getProductById } from "./catalog.js";
import { getCart, getWishlist, setCart, setWishlist } from "./storage.js";

function icon(name) {
  if (name === "bag") {
    return `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M7 8V7a5 5 0 0 1 10 0v1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <path d="M6 8h12l1 13H5L6 8Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
      </svg>`;
  }
  if (name === "heart") {
    return `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 21s-7-4.6-9.5-9A5.5 5.5 0 0 1 12 5.1 5.5 5.5 0 0 1 21.5 12c-2.5 4.4-9.5 9-9.5 9Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
      </svg>`;
  }
  if (name === "menu") {
    return `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
  }
  if (name === "x") {
    return `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
  }
  return "";
}

function pageName() {
  const last = (location.pathname.split("/").filter(Boolean).pop() ?? "index.html").toLowerCase();
  return last === "" ? "index.html" : last;
}

function navLink(href, label, isCurrent) {
  return `<a href="${href}" ${isCurrent ? `aria-current="page"` : ""}>${label}</a>`;
}

export function toast(message) {
  const old = document.getElementById("heusalaToast");
  if (old) old.remove();
  const el = document.createElement("div");
  el.id = "heusalaToast";
  el.className = "toast";
  el.innerHTML = `
    <div class="dot" aria-hidden="true"></div>
    <div class="t">${message}</div>
    <button class="btn small ghost x" type="button" aria-label="Close">${icon("x")}</button>
  `;
  el.querySelector("button")?.addEventListener("click", () => el.remove());
  document.body.appendChild(el);
  window.setTimeout(() => {
    if (document.body.contains(el)) el.remove();
  }, 3200);
}

export function cartCount() {
  return getCart().reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
}

export function wishlistCount() {
  return getWishlist().length;
}

export function isWishlisted(id) {
  return getWishlist().includes(id);
}

export function toggleWishlist(id) {
  const list = getWishlist();
  const next = list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];
  setWishlist(next);
  toast(list.includes(id) ? "Removed from wishlist." : "Saved to wishlist.");
}

export function addToCart({ id, size, qty }) {
  const product = getProductById(id);
  if (!product) return;
  const cleanQty = Math.max(1, Number(qty) || 1);
  const cleanSize = String(size || "One size");

  const cart = getCart();
  const idx = cart.findIndex((it) => it.id === id && String(it.size) === cleanSize);
  if (idx >= 0) {
    cart[idx] = { ...cart[idx], qty: (Number(cart[idx].qty) || 0) + cleanQty };
    setCart(cart);
  } else {
    setCart([{ id, size: cleanSize, qty: cleanQty }, ...cart]);
  }
  toast(`Added to cart: ${product.name} (${cleanSize}).`);
}

function setQty(id, size, qty) {
  const cart = getCart();
  const next = cart
    .map((it) => (it.id === id && String(it.size) === String(size) ? { ...it, qty } : it))
    .filter((it) => (Number(it.qty) || 0) > 0);
  setCart(next);
}

function cartTotal() {
  return getCart().reduce((sum, it) => {
    const p = getProductById(it.id);
    const qty = Number(it.qty) || 0;
    return sum + (p ? p.priceEur * qty : 0);
  }, 0);
}

function renderCart(dialog) {
  const items = getCart();
  const list = dialog.querySelector("[data-cart-list]");
  const sum = dialog.querySelector("[data-cart-sum]");
  if (!list || !sum) return;

  if (items.length === 0) {
    list.innerHTML = `<div class="subtle">Your cart is empty. Try a core navy suit or a charcoal tweed.</div>`;
  } else {
    list.innerHTML = items
      .map((it) => {
        const p = getProductById(it.id);
        if (!p) return "";
        return `
          <div class="cart-item">
            <div class="ph" aria-hidden="true"></div>
            <div>
              <strong>${p.name}</strong>
              <div class="m">${p.category} · ${it.size} · ${formatEur(p.priceEur)}</div>
            </div>
            <div class="qty" aria-label="Quantity">
              <button type="button" data-qty="dec" data-id="${p.id}" data-size="${it.size}" aria-label="Decrease quantity">−</button>
              <span aria-live="polite">${it.qty}</span>
              <button type="button" data-qty="inc" data-id="${p.id}" data-size="${it.size}" aria-label="Increase quantity">+</button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  sum.innerHTML = `<div class="cart-sum"><span>Subtotal</span><strong>${formatEur(cartTotal())}</strong></div>`;
}

function ensureCartDialog() {
  let dialog = document.getElementById("cartDialog");
  if (dialog) return dialog;
  dialog = document.createElement("dialog");
  dialog.id = "cartDialog";
  dialog.className = "cart";
  dialog.innerHTML = `
    <div class="dialog-head">
      <div>
        <h2>Cart</h2>
        <div class="subtle" style="margin-top:4px;">Checkout is coming soon.</div>
      </div>
      <button class="btn small ghost" type="button" data-close aria-label="Close">${icon("x")}</button>
    </div>
    <div class="dialog-body">
      <div class="cart-list" data-cart-list></div>
      <div class="spacer12"></div>
      <div class="cart-foot">
        <div data-cart-sum></div>
        <div class="note-inline">
          <strong>Payment options</strong>: Card · MobilePay · Apple Pay
          <span class="subtle"> · </span>
          <a href="./services.html#returns">Shipping &amp; returns</a>
        </div>
        <div class="grid" style="gap:10px;">
          <button class="btn primary block" type="button" data-checkout>Checkout</button>
          <button class="btn block" type="button" data-clear>Clear cart</button>
        </div>
        <div class="note-inline">Tip: press <span class="kbd">Esc</span> to close.</div>
      </div>
    </div>
  `;
  document.body.appendChild(dialog);

  dialog.querySelector("[data-close]")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    const r = dialog.getBoundingClientRect();
    const inside = r.top <= e.clientY && e.clientY <= r.bottom && r.left <= e.clientX && e.clientX <= r.right;
    if (!inside) dialog.close();
  });
  dialog.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    const btn = t.closest("button");
    if (!btn) return;
    if (btn.matches("[data-checkout]")) {
      toast("Checkout isn’t available yet.");
      return;
    }
    if (btn.matches("[data-clear]")) {
      setCart([]);
      toast("Cart cleared.");
      return;
    }
    if (btn.dataset.qty) {
      const id = btn.dataset.id;
      const size = btn.dataset.size;
      const item = getCart().find((it) => it.id === id && String(it.size) === String(size));
      if (!item) return;
      const cur = Number(item.qty) || 0;
      const next = btn.dataset.qty === "inc" ? cur + 1 : cur - 1;
      setQty(id, size, next);
    }
  });

  renderCart(dialog);
  return dialog;
}

function renderHeaderFooter() {
  const current = pageName();
  const search = new URLSearchParams(location.search);
  const genderParam = (search.get("gender") || "").toLowerCase();

  const header = document.getElementById("site-header");
  if (header) {
    header.innerHTML = `
      <header class="header">
        <a class="skip" href="#main">Skip to content</a>
        <div class="container">
          <div class="header-inner">
            <a class="brand" href="./index.html" aria-label="Heusala home">
              <div class="brand-mark" aria-hidden="true">
                <img src="./assets/img/gen/brand/monogram-h-72.webp" alt="" width="34" height="34" />
              </div>
              <div class="brand-name">
                <span class="sr-only">Heusala</span>
                <img class="brand-wordmark dark" src="./assets/img/gen/brand/wordmark-white-360.webp" alt="" />
                <img class="brand-wordmark light" src="./assets/img/gen/brand/wordmark-black-360.webp" alt="" />
                <span>Elegant. Ethical. Everyday.</span>
              </div>
            </a>
            <nav class="nav" aria-label="Primary">
              ${navLink("./shop.html", "Shop", current === "shop.html" && !genderParam)}
              ${navLink("./shop.html?gender=women", "Women", current === "shop.html" && genderParam === "women")}
              ${navLink("./shop.html?gender=men", "Men", current === "shop.html" && genderParam === "men")}
              ${navLink("./shop.html?category=Essentials", "Essentials", current === "shop.html" && search.get("category") === "Essentials")}
              ${navLink("./lookbook.html", "Lookbook", current === "lookbook.html")}
              ${navLink("./sustainability.html", "Sustainability", current === "sustainability.html")}
              ${navLink("./about.html", "About", current === "about.html")}
              ${navLink("./services.html", "Services", current === "services.html")}
            </nav>
            <div class="header-actions">
              <button class="icon-btn mobile-toggle" type="button" id="btnMobile" aria-label="Open menu" aria-expanded="false">
                ${icon("menu")}
              </button>
              <button class="icon-btn" type="button" id="btnWishlist" aria-label="View wishlist">
                ${icon("heart")}
                <span class="badge" id="wishlistBadge" aria-hidden="true"></span>
              </button>
              <button class="icon-btn" type="button" id="btnCart" aria-label="Open cart">
                ${icon("bag")}
                <span class="badge" id="cartBadge" aria-hidden="true"></span>
              </button>
            </div>
          </div>
          <div class="mobile-nav" id="mobileNav" hidden>
            <a href="./shop.html">Shop</a>
            <a href="./shop.html?gender=women">Women</a>
            <a href="./shop.html?gender=men">Men</a>
            <a href="./shop.html?category=Essentials">Essentials</a>
            <a href="./lookbook.html">Lookbook</a>
            <a href="./sustainability.html">Sustainability</a>
            <a href="./about.html">About</a>
            <a href="./services.html">Services</a>
            <a href="./contact.html">Contact</a>
          </div>
        </div>
      </header>
    `;
  }

  const footer = document.getElementById("site-footer");
  if (footer) {
    footer.innerHTML = `
      <footer class="footer">
        <div class="container">
          <div class="footer-inner">
            <div>
              <div class="brand" style="min-width:auto;">
                <div class="brand-mark" aria-hidden="true"></div>
                <div class="brand-name">
                  <strong>Heusala</strong>
                  <span>British-inspired tailoring, Nordic minimalism.</span>
                </div>
              </div>
              <div class="fine">
                Sustainable business wear designed for daily movement, built around traceable wool and responsible production.
              </div>
            </div>
            <div>
              <h4>Shop</h4>
              <a href="./shop.html?gender=men">Men</a>
              <a href="./shop.html?gender=women">Women</a>
              <a href="./shop.html?category=Accessories">Accessories</a>
            </div>
            <div>
              <h4>Company</h4>
              <a href="./about.html">About</a>
              <a href="./sustainability.html">Sustainability</a>
              <a href="./services.html">Services</a>
              <a href="./investor.html">Investor</a>
            </div>
            <div>
              <h4>Support</h4>
              <a href="./services.html#returns">Returns</a>
              <a href="./services.html#alterations">Alterations</a>
              <a href="./contact.html">Contact</a>
              <div class="fine">© ${new Date().getFullYear()} Heusala</div>
            </div>
          </div>
        </div>
      </footer>
    `;
  }
}

function updateBadges() {
  const cartB = document.getElementById("cartBadge");
  const wishB = document.getElementById("wishlistBadge");
  const c = cartCount();
  const w = wishlistCount();
  if (cartB) {
    cartB.textContent = c > 0 ? String(c) : "";
    cartB.style.display = c > 0 ? "inline-flex" : "none";
  }
  if (wishB) {
    wishB.textContent = w > 0 ? String(w) : "";
    wishB.style.display = w > 0 ? "inline-flex" : "none";
  }
}

export function initShell() {
  renderHeaderFooter();
  const dialog = ensureCartDialog();

  document.getElementById("btnCart")?.addEventListener("click", () => {
    renderCart(dialog);
    dialog.showModal();
  });

  document.getElementById("btnWishlist")?.addEventListener("click", () => {
    const w = getWishlist();
    if (w.length === 0) {
      toast("Wishlist is empty. Save a piece to compare later.");
      return;
    }
    location.href = "./shop.html?view=wishlist";
  });

  const mobileBtn = document.getElementById("btnMobile");
  const mobileNav = document.getElementById("mobileNav");
  if (mobileBtn && mobileNav) {
    mobileBtn.addEventListener("click", () => {
      const open = !mobileNav.hasAttribute("hidden");
      if (open) {
        mobileNav.setAttribute("hidden", "");
        mobileBtn.setAttribute("aria-expanded", "false");
      } else {
        mobileNav.removeAttribute("hidden");
        mobileBtn.setAttribute("aria-expanded", "true");
      }
    });
  }

  updateBadges();
  document.addEventListener("heusala:state", () => {
    updateBadges();
    renderCart(dialog);
  });

  // Warm up Intl + ensure catalog is loaded (helps on some older Safari setups).
  void CATALOG.length;
}

