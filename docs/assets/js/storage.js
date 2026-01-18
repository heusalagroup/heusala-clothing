const CART_KEY = "heusala_cart_v1";
const WISHLIST_KEY = "heusala_wishlist_v1";

function safeJsonParse(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function readArray(key) {
  const raw = localStorage.getItem(key);
  const arr = safeJsonParse(raw ?? "[]", []);
  return Array.isArray(arr) ? arr : [];
}

function writeArray(key, arr) {
  localStorage.setItem(key, JSON.stringify(arr));
}

export function getCart() {
  return readArray(CART_KEY);
}

export function setCart(items) {
  writeArray(CART_KEY, items);
  document.dispatchEvent(new CustomEvent("heusala:state"));
}

export function getWishlist() {
  return readArray(WISHLIST_KEY);
}

export function setWishlist(ids) {
  writeArray(WISHLIST_KEY, ids);
  document.dispatchEvent(new CustomEvent("heusala:state"));
}

