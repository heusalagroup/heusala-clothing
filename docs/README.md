# Heusala Clothing — Demo Website

Static demo website for **Heusala**, a British‑inspired, Nordic‑minimal sustainable business wear brand.

## Run locally

Because this site uses ES modules, run it via a local web server (not `file://`).

### Option A: Python

```bash
cd /Users/jhh/git/heusalagroup/heusala-clothing
python3 -m http.server 5173
```

Open `http://localhost:5173`.

### Option B: Node (if you already have a server installed)

- Any static server works (e.g. `serve`).

## What’s included

- **Homepage** with hero, brand story, sustainability highlights, and category entry points
- **Shop** (Men/Women) with filters, sorting, and product grid
- **Product details** with size guide and sustainability/spec highlights
- **Cart drawer** + **wishlist** (stored in `localStorage`)
- **About**, **Sustainability**, **Services**, **Contact**

## Project structure

```
.
├─ index.html
├─ shop.html
├─ product.html
├─ about.html
├─ sustainability.html
├─ services.html
├─ contact.html
└─ assets/
   ├─ css/styles.css
   ├─ img/...
   └─ js/...
```

