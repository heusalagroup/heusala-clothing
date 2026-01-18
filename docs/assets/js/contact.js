import { toast } from "./shell.js";

export function initContact() {
  const form = document.getElementById("form");
  if (!(form instanceof HTMLFormElement)) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = String(fd.get("name") || "").trim() || "there";
    toast(`Thanks, ${name}. Message sending isn’t enabled yet.`);
    form.reset();
  });
}

