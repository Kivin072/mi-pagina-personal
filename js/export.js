"use strict";

// Exportador de la copia pública: crea un único archivo HTML autocontenido
// con el contenido actual de la página, sin editor ni controles de personalización.
(() => {
  const exportButton = document.getElementById("export-public");
  if (!exportButton) return;

  const toast = document.getElementById("toast");
  let toastTimer;

  function showToast(message, duration = 6000) {
    if (!toast) return;
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add("visible");
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), duration);
  }

  function toBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    const chunkSize = 0x8000;
    for (let index = 0; index < bytes.length; index += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunkSize));
    }
    return btoa(binary);
  }

  async function readText(url) {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error(`No se pudo leer ${url}`);
    return response.text();
  }

  function formatBirthday(value) {
    if (!value) return "Sin fecha";
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return "Sin fecha";
    return new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric" }).format(date);
  }

  async function buildPublicDocument() {
    const [cssText, jsText] = await Promise.all([
      readText("css/styles.css"),
      readText("js/script.js")
    ]);

    const clone = document.documentElement.cloneNode(true);
    clone.querySelector("body").setAttribute("data-mode", "public");

    // Se retiran los controles de personalización: la copia es de solo lectura.
    clone.querySelectorAll(
      "#edit-dock, #customize-button, .image-upload, .gallery-upload, .url-fields, .social-url, .edit-control"
    ).forEach((node) => node.remove());

    // La fecha de cumpleaños pasa a texto fijo.
    const birthday = clone.querySelector("#birthday");
    if (birthday) {
      const label = document.createElement("span");
      label.className = "birthday-static";
      label.textContent = formatBirthday(birthday.value);
      birthday.replaceWith(label);
    }

    clone.querySelectorAll("[contenteditable]").forEach((node) => {
      node.removeAttribute("contenteditable");
      node.removeAttribute("aria-label");
      node.removeAttribute("spellcheck");
    });

    // Las ilustraciones locales se incrustan para que el archivo baste por sí solo.
    const embedded = new Map();
    for (const image of clone.querySelectorAll("img[src]")) {
      const source = image.getAttribute("src");
      if (!source || source.startsWith("data:")) continue;
      if (!embedded.has(source)) {
        const svg = await readText(source);
        embedded.set(source, `data:image/svg+xml;base64,${toBase64(svg)}`);
      }
      image.setAttribute("src", embedded.get(source));
    }

    const cssLink = clone.querySelector('link[href="css/styles.css"]');
    if (cssLink) {
      const style = document.createElement("style");
      style.textContent = cssText;
      cssLink.replaceWith(style);
    }

    clone.querySelectorAll('script[src="js/export.js"]').forEach((node) => node.remove());
    const scriptTag = clone.querySelector('script[src="js/script.js"]');
    if (scriptTag) {
      const inline = document.createElement("script");
      inline.textContent = `document.addEventListener("DOMContentLoaded", function () {\n${jsText}\n});`;
      scriptTag.replaceWith(inline);
    }

    return `<!DOCTYPE html>\n<!-- Copia pública de solo lectura generada el ${new Date().toLocaleString("es")} -->\n${clone.outerHTML}\n`;
  }

  function downloadFile(content) {
    const blob = new Blob([content], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "index-publico.html";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  exportButton.addEventListener("click", async () => {
    exportButton.disabled = true;
    try {
      // Se guardan los cambios pendientes para que la copia incluya lo último escrito.
      const saveButton = document.getElementById("save-edit");
      if (saveButton) {
        saveButton.click();
        if (document.body.classList.contains("is-editing")) {
          showToast("Corrige los enlaces señalados antes de exportar la copia.");
          return;
        }
      }

      const content = await buildPublicDocument();
      downloadFile(content);
      showToast("Copia pública descargada: index-publico.html");
    } catch (error) {
      console.error("No se pudo exportar la copia pública.", error);
      showToast("Para exportar, abre la página con http://localhost:8000 (ver LEEME.md) y vuelve a intentarlo.");
    } finally {
      exportButton.disabled = false;
    }
  });
})();
