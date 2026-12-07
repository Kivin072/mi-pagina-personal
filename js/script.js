"use strict";

// La clase permite que las animaciones solo oculten contenido cuando JavaScript funciona.
document.documentElement.classList.add("js");

(() => {
  const STORAGE_KEY = "kivin-pagina-personal-v2";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const body = document.body;
  const isPublic = body?.dataset.mode === "public";
  const birthdayInput = document.getElementById("birthday");
  const customizeButton = document.getElementById("customize-button");
  const customizeLabel = customizeButton ? customizeButton.querySelector("span") : null;
  const editDock = document.getElementById("edit-dock");
  const toast = document.getElementById("toast");
  const tasteLabels = {
    juegos: { label: "Videojuego", icon: "#icon-game" },
    actividades: { label: "Actividad", icon: "#icon-activity" },
    hobbies: { label: "Hobby", icon: "#icon-hobby" },
    disfruto: { label: "Cosa que disfruto", icon: "#icon-heart" }
  };
  const defaultImages = Object.fromEntries(
    [...document.querySelectorAll("[data-image]")].map((image) => [image.dataset.image, image.getAttribute("src")])
  );
  let editing = false;
  let editSnapshot = null;
  let toastTimer;

  function getEditElements() {
    return [...document.querySelectorAll("[data-edit]")];
  }

  function getLinkInputs() {
    return [...document.querySelectorAll("[data-link-input]")];
  }

  function readEditable(element) {
    return element.innerText.replace(/ /g, " ").trim();
  }

  function collectCustomTastes() {
    return [...document.querySelectorAll("[data-taste-id]")].map((card) => ({
      id: card.dataset.tasteId,
      category: card.dataset.category
    }));
  }

  function collectCustomShows() {
    return [...document.querySelectorAll("[data-show-id]")].map((card) => ({ id: card.dataset.showId }));
  }

  function collectState() {
    return {
      texts: Object.fromEntries(getEditElements().map((element) => [
        element.dataset.edit,
        readEditable(element)
      ])),
      birthday: birthdayInput ? birthdayInput.value : "",
      links: Object.fromEntries(getLinkInputs().map((input) => [
        input.dataset.linkInput,
        input.value.trim()
      ])),
      images: Object.fromEntries([...document.querySelectorAll("[data-image]")].map((image) => [
        image.dataset.image,
        image.getAttribute("src")
      ])),
      customTastes: collectCustomTastes(),
      customShows: collectCustomShows()
    };
  }

  function buildTasteCard(item) {
    const meta = tasteLabels[item.category] || tasteLabels.juegos;
    const card = document.createElement("article");
    card.className = "taste-card taste-card-custom";
    card.dataset.category = item.category;
    card.dataset.tasteId = item.id;
    card.dataset.custom = "true";

    const icon = document.createElement("div");
    icon.className = "taste-icon";
    icon.innerHTML = `<svg class="icon" aria-hidden="true"><use href="${meta.icon}"></use></svg>`;

    const type = document.createElement("p");
    type.className = "taste-type";
    type.textContent = meta.label;

    const title = document.createElement("h3");
    title.dataset.edit = `taste-${item.id}-title`;
    title.setAttribute("data-single-line", "");
    title.textContent = item.title || "Nombre del elemento";

    const description = document.createElement("p");
    description.dataset.edit = `taste-${item.id}-descripcion`;
    description.textContent = item.description || "Escribe aquí por qué te gusta.";

    const remove = document.createElement("button");
    remove.className = "custom-remove edit-control";
    remove.type = "button";
    remove.dataset.removeTaste = item.id;
    remove.setAttribute("aria-label", "Eliminar este elemento de mis gustos");
    remove.textContent = "×";

    card.append(icon, type, title, description, remove);
    return card;
  }

  function buildShowCard(item) {
    const card = document.createElement("article");
    card.className = "anime-card anime-card-custom";
    card.dataset.showId = item.id;

    const wrap = document.createElement("div");
    wrap.className = "anime-image-wrap";

    const image = document.createElement("img");
    image.className = "anime-image";
    image.dataset.image = `show-${item.id}`;
    image.alt = "Ilustración de ejemplo para tu título favorito";
    image.src = defaultImages[`show-${item.id}`] || "assets/img/entertainment-placeholder.svg";
    defaultImages[`show-${item.id}`] = image.src;

    const badge = document.createElement("span");
    badge.className = "anime-badge";
    badge.dataset.edit = `show-${item.id}-tipo`;
    badge.setAttribute("data-single-line", "");
    badge.textContent = item.type || "Anime";

    const upload = document.createElement("label");
    upload.className = "gallery-upload edit-control";
    upload.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#icon-camera"></use></svg> Cambiar imagen`;
    const uploadInput = document.createElement("input");
    uploadInput.type = "file";
    uploadInput.accept = "image/*";
    uploadInput.dataset.imageInput = `show-${item.id}`;
    uploadInput.hidden = true;
    upload.appendChild(uploadInput);

    const remove = document.createElement("button");
    remove.className = "custom-remove edit-control";
    remove.type = "button";
    remove.dataset.removeShow = item.id;
    remove.setAttribute("aria-label", "Eliminar este título de entretenimiento");
    remove.textContent = "×";

    const copy = document.createElement("div");
    copy.className = "anime-copy";

    const title = document.createElement("h3");
    title.dataset.edit = `show-${item.id}-titulo`;
    title.setAttribute("data-single-line", "");
    title.textContent = item.title || "Nombre del título";

    const character = document.createElement("p");
    character.className = "anime-character";
    character.append("Personaje favorito: ");
    const characterName = document.createElement("strong");
    characterName.dataset.edit = `show-${item.id}-personaje`;
    characterName.setAttribute("data-single-line", "");
    characterName.textContent = item.character || "escribe su nombre";
    character.appendChild(characterName);

    const description = document.createElement("p");
    description.dataset.edit = `show-${item.id}-descripcion`;
    description.textContent = item.description || "Describe de qué trata y qué te gustó.";

    copy.append(title, character, description);
    wrap.append(image, badge, upload, remove);
    card.append(wrap, copy);
    return card;
  }

  function renderCustomTastes(items) {
    const grid = document.getElementById("taste-grid");
    if (!grid) return;
    grid.querySelectorAll("[data-taste-id]").forEach((node) => node.remove());
    if (!Array.isArray(items)) return;
    items.forEach((item) => {
      if (!item || typeof item.id !== "string") return;
      const category = tasteLabels[item.category] ? item.category : "juegos";
      grid.appendChild(buildTasteCard({ id: item.id, category }));
    });
    setEditable(editing);
  }

  function renderCustomShows(items) {
    const track = document.getElementById("entertainment-track");
    if (!track) return;
    track.querySelectorAll("[data-show-id]").forEach((node) => node.remove());
    if (!Array.isArray(items)) return;
    items.forEach((item) => {
      if (!item || typeof item.id !== "string") return;
      track.appendChild(buildShowCard({ id: item.id }));
    });
    setEditable(editing);
  }

  function applyState(state) {
    if (!state || typeof state !== "object") return;

    renderCustomTastes(state.customTastes || []);
    renderCustomShows(state.customShows || []);

    getEditElements().forEach((element) => {
      const value = state.texts?.[element.dataset.edit];
      if (typeof value === "string") element.textContent = value;
    });

    if (typeof state.birthday === "string" && birthdayInput) birthdayInput.value = state.birthday;

    getLinkInputs().forEach((input) => {
      const value = state.links?.[input.dataset.linkInput];
      input.value = typeof value === "string" ? value : "";
    });

    [...document.querySelectorAll("[data-image]")].forEach((image) => {
      const key = image.dataset.image;
      const value = state.images?.[key];
      if (typeof value === "string" && (value.startsWith("data:image/") || value.startsWith("assets/img/"))) {
        image.src = value;
      } else if (defaultImages[key]) {
        image.src = defaultImages[key];
      }
    });

    updateName();
    updateBirthdayMessage();
    updateAllLinks(false);
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (error) {
      console.warn("No se pudo leer la personalización guardada.", error);
      return null;
    }
  }

  function showToast(message, duration = 3600) {
    if (!toast) return;
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add("visible");
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), duration);
  }

  function updateName() {
    const nameElement = document.querySelector('[data-edit="nombre"]');
    const name = nameElement?.textContent.trim() || "Mi página";
    const brandName = name.split(/\s+/)[0];
    document.querySelectorAll("[data-brand-name]").forEach((element) => {
      element.textContent = brandName;
    });
    document.querySelectorAll(".brand-mark").forEach((element) => {
      element.textContent = brandName.charAt(0).toUpperCase();
    });
    document.querySelector(".hero-name")?.classList.toggle("hero-name-long", name.length > 7);
    document.title = `${name} — Mi universo personal`;
  }

  function normalizeLink(key, rawValue) {
    const value = rawValue.trim();
    if (!value) return "";

    if (key === "email") {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(value)) throw new Error("Escribe una dirección de correo válida.");
      return `mailto:${value}`;
    }

    const withProtocol = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(value) ? value : `https://${value}`;
    let url;
    try {
      url = new URL(withProtocol);
    } catch {
      throw new Error(`El enlace de ${key} no tiene un formato válido.`);
    }

    if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".")) {
      throw new Error(`El enlace de ${key} debe comenzar con http:// o https://`);
    }
    return url.href;
  }

  function updateLink(input, validate = true) {
    const key = input.dataset.linkInput;
    const anchor = document.querySelector(`[data-link="${key}"]`);
    if (!anchor) return true;
    const rawValue = input.value.trim();
    let href = "";

    try {
      href = normalizeLink(key, rawValue);
    } catch (error) {
      if (validate) {
        input.focus();
        showToast(error.message, 5000);
        return false;
      }
    }

    if (validate && rawValue && key !== "email") input.value = href;

    if (href) {
      anchor.href = href;
      anchor.classList.remove("link-empty");
      anchor.setAttribute("aria-disabled", "false");
    } else {
      anchor.removeAttribute("href");
      anchor.classList.add("link-empty");
      anchor.setAttribute("aria-disabled", "true");
    }

    const label = anchor.querySelector("span");
    if (label) {
      if (key === "spotify") label.textContent = href ? "Escuchar en Spotify" : "Añade tu enlace de Spotify";
      if (key === "youtube") label.textContent = href ? "Ver en YouTube" : "Añade tu enlace de YouTube";
      if (key.startsWith("playlist")) label.textContent = href ? "Abrir en Spotify" : "Añade tu enlace";
    }

    const playlistCard = anchor.closest(".playlist-card");
    if (playlistCard) playlistCard.classList.toggle("is-empty", !href);

    const socialDescription = anchor.querySelector("small");
    if (socialDescription) {
      if (!socialDescription.dataset.defaultText) socialDescription.dataset.defaultText = socialDescription.textContent;
      socialDescription.textContent = href ? (key === "email" ? "Enviar un correo" : "Abrir enlace") : socialDescription.dataset.defaultText;
    }
    return true;
  }

  function updateAllLinks(validate = true) {
    return getLinkInputs().every((input) => updateLink(input, validate));
  }

  function updateBirthdayMessage() {
    const message = document.getElementById("birthday-message");
    if (!birthdayInput || !message) return;
    if (!birthdayInput.value) {
      message.textContent = "Aquí aparecerá la cuenta regresiva para tu próximo cumpleaños.";
      return;
    }

    const [year, month, day] = birthdayInput.value.split("-").map(Number);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let nextBirthday = new Date(today.getFullYear(), month - 1, day);

    if (nextBirthday < today) nextBirthday = new Date(today.getFullYear() + 1, month - 1, day);
    const daysLeft = Math.round((nextBirthday - today) / 86400000);
    const formattedDate = new Intl.DateTimeFormat("es", { day: "numeric", month: "long" }).format(nextBirthday);

    if (!year || !month || !day || Number.isNaN(nextBirthday.getTime())) {
      message.textContent = "Selecciona una fecha válida.";
    } else if (daysLeft === 0) {
      message.textContent = "¡Hoy es tu cumpleaños! Que tengas un día increíble.";
    } else if (daysLeft === 1) {
      message.textContent = `Falta 1 día para tu cumpleaños, el ${formattedDate}.`;
    } else {
      message.textContent = `Faltan ${daysLeft} días para tu próximo cumpleaños, el ${formattedDate}.`;
    }
  }

  function setEditable(enabled) {
    if (isPublic) return;
    getEditElements().forEach((element) => {
      if (enabled) {
        try {
          element.contentEditable = "plaintext-only";
        } catch {
          element.contentEditable = "true";
        }
        element.setAttribute("aria-label", `Editar ${element.dataset.edit.replaceAll("-", " ")}`);
      } else {
        element.contentEditable = "false";
        element.removeAttribute("role");
        element.removeAttribute("aria-label");
        element.removeAttribute("spellcheck");
      }
    });
    if (birthdayInput) birthdayInput.disabled = !enabled;
  }

  function enterEditMode() {
    if (isPublic || editing) return;
    closeMenu();
    editSnapshot = collectState();
    editing = true;
    body.classList.add("is-editing");
    if (editDock) editDock.hidden = false;
    customizeButton?.setAttribute("aria-pressed", "true");
    customizeButton?.setAttribute("aria-label", "Guardar cambios");
    if (customizeLabel) customizeLabel.textContent = "Guardar";
    setEditable(true);
    showToast("Modo edición activado. Haz clic en cualquier texto marcado.");
  }

  function exitEditMode() {
    editing = false;
    body.classList.remove("is-editing");
    if (editDock) editDock.hidden = true;
    customizeButton?.setAttribute("aria-pressed", "false");
    customizeButton?.setAttribute("aria-label", "Personalizar página");
    if (customizeLabel) customizeLabel.textContent = "Personalizar";
    setEditable(false);
  }

  function saveChanges() {
    if (isPublic) return;
    const nameElement = document.querySelector('[data-edit="nombre"]');
    if (!readEditable(nameElement)) {
      nameElement.focus();
      showToast("Escribe tu nombre antes de guardar.");
      return;
    }
    if (!updateAllLinks(true)) return;

    const state = collectState();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("No se pudieron guardar los cambios.", error);
      showToast("No se pudieron guardar los cambios. Prueba con imágenes más pequeñas o revisa el almacenamiento del navegador.", 6000);
      return;
    }

    updateName();
    updateBirthdayMessage();
    editSnapshot = null;
    exitEditMode();
    showToast("Cambios guardados en este navegador.");
  }

  function cancelChanges() {
    if (isPublic) return;
    if (editSnapshot) applyState(editSnapshot);
    editSnapshot = null;
    exitEditMode();
    showToast("Cambios descartados.");
  }

  function resetPage() {
    if (isPublic) return;
    const confirmed = window.confirm("¿Quieres restablecer todos los textos, enlaces e imágenes? Esta acción elimina la personalización guardada en este navegador.");
    if (!confirmed) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn("No se pudo limpiar el almacenamiento local.", error);
    }
    applyState(defaultState);
    editSnapshot = null;
    exitEditMode();
    showToast("La página volvió a su contenido inicial.");
  }

  function closeMenu() {
    const nav = document.getElementById("main-nav");
    const toggle = document.getElementById("menu-toggle");
    nav?.classList.remove("nav-open");
    toggle?.setAttribute("aria-expanded", "false");
    toggle?.setAttribute("aria-label", "Abrir menú");
    body.classList.remove("menu-open");
  }

  function setupMenu() {
    const nav = document.getElementById("main-nav");
    const toggle = document.getElementById("menu-toggle");
    if (!nav || !toggle) return;

    toggle.addEventListener("click", () => {
      const willOpen = !nav.classList.contains("nav-open");
      nav.classList.toggle("nav-open", willOpen);
      toggle.setAttribute("aria-expanded", String(willOpen));
      toggle.setAttribute("aria-label", willOpen ? "Cerrar menú" : "Abrir menú");
      body.classList.toggle("menu-open", willOpen);
    });

    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("click", (event) => {
      if (!event.target.closest(".site-header")) closeMenu();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
  }

  function setupContentEditing() {
    document.addEventListener("keydown", (event) => {
      const element = event.target.closest?.("[data-edit]");
      if (!element) return;
      if (editing && element.hasAttribute("data-single-line") && event.key === "Enter") {
        event.preventDefault();
        element.blur();
      }
    });

    document.addEventListener("paste", (event) => {
      const element = event.target.closest?.("[data-edit]");
      if (!editing || !element) return;
      event.preventDefault();
      let text = event.clipboardData.getData("text/plain");
      if (element.hasAttribute("data-single-line")) text = text.replace(/\s+/g, " ");
      insertPlainText(text);
    });

    document.addEventListener("drop", (event) => {
      const element = event.target.closest?.("[data-edit]");
      if (!editing || !element) return;
      event.preventDefault();
      insertPlainText(event.dataTransfer.getData("text/plain"));
    });

    document.addEventListener("input", (event) => {
      const element = event.target.closest?.("[data-edit]");
      if (element?.dataset.edit === "nombre") updateName();
    });

    document.addEventListener("click", (event) => {
      const removeTaste = event.target.closest?.("[data-remove-taste]");
      if (removeTaste) {
        removeTaste.closest("[data-taste-id]")?.remove();
        showToast("Elemento eliminado. Pulsa Guardar cambios para confirmarlo.");
        return;
      }

      const removeShow = event.target.closest?.("[data-remove-show]");
      if (removeShow) {
        removeShow.closest("[data-show-id]")?.remove();
        showToast("Título eliminado. Pulsa Guardar cambios para confirmarlo.");
        return;
      }

      const anchor = event.target.closest?.("[data-link]");
      if (!anchor || isPublic) return;
      if (anchor.getAttribute("aria-disabled") === "true") {
        event.preventDefault();
        showToast("Añade este enlace desde Personalizar.");
      }
    });
  }

  function insertPlainText(text) {
    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    const range = selection.getRangeAt(0);
    range.deleteContents();
    const node = document.createTextNode(text);
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function setupFilters() {
    const buttons = [...document.querySelectorAll("[data-filter]")];
    const emptyMessage = document.getElementById("filter-empty");
    let filterVersion = 0;

    function applyFilter(filter) {
      const version = ++filterVersion;
      const cards = [...document.querySelectorAll("[data-category]")];
      buttons.forEach((item) => {
        const selected = item.dataset.filter === filter;
        item.classList.toggle("active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });

      let visibleCount = 0;
      cards.forEach((card) => {
        const isCustom = card.dataset.custom === "true";
        const shouldShow = isCustom
          ? filter === card.dataset.category
          : filter === "todos" || card.dataset.category === filter;
        if (shouldShow) {
          visibleCount += 1;
          card.hidden = false;
          requestAnimationFrame(() => card.classList.remove("is-filtering-out"));
        } else {
          card.classList.add("is-filtering-out");
          window.setTimeout(() => {
            if (version === filterVersion) card.hidden = true;
          }, reduceMotion.matches ? 0 : 180);
        }
      });
      if (emptyMessage) emptyMessage.hidden = visibleCount > 0;
    }

    buttons.forEach((button) => {
      button.addEventListener("click", () => applyFilter(button.dataset.filter));
    });

    window.kivinApplyFilter = applyFilter;
  }

  function setupTasteAdder() {
    const form = document.getElementById("taste-form");
    const categoryLabel = document.getElementById("taste-form-category");
    const titleInput = document.getElementById("taste-form-title");
    const descriptionInput = document.getElementById("taste-form-description");
    const cancelButton = document.getElementById("taste-form-cancel");
    if (!form || !titleInput || !descriptionInput) return;

    let targetCategory = "juegos";

    document.querySelectorAll("[data-add-taste]").forEach((button) => {
      button.addEventListener("click", () => {
        targetCategory = tasteLabels[button.dataset.addTaste] ? button.dataset.addTaste : "juegos";
        if (categoryLabel) categoryLabel.textContent = tasteLabels[targetCategory].label + "s";
        form.hidden = false;
        titleInput.value = "";
        descriptionInput.value = "";
        titleInput.focus();
      });
    });

    cancelButton?.addEventListener("click", () => {
      form.hidden = true;
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const title = titleInput.value.trim();
      if (!title) {
        titleInput.focus();
        return;
      }
      const id = `t${Date.now().toString(36)}`;
      const grid = document.getElementById("taste-grid");
      const card = buildTasteCard({
        id,
        category: targetCategory,
        title,
        description: descriptionInput.value.trim()
      });
      grid?.appendChild(card);
      setEditable(editing);
      form.hidden = true;
      window.kivinApplyFilter?.(targetCategory);
      showToast("Agregado. Aparece al pulsar su categoría.");
    });
  }

  function setupShowAdder() {
    const addButton = document.querySelector("[data-add-show]");
    const track = document.getElementById("entertainment-track");
    if (!addButton || !track) return;

    addButton.addEventListener("click", () => {
      const id = `s${Date.now().toString(36)}`;
      const card = buildShowCard({ id });
      track.appendChild(card);
      setEditable(editing);
      track.scrollTo({ left: track.scrollWidth, behavior: reduceMotion.matches ? "auto" : "smooth" });
      showToast("Título agregado. Escríbelo y cambia su imagen.");
    });
  }

  function setupAnimeCarousel() {
    const track = document.getElementById("entertainment-track");
    const previous = document.getElementById("entertainment-prev");
    const next = document.getElementById("entertainment-next");
    if (!track || !previous || !next) return;

    function step() {
      const card = track.querySelector(".anime-card");
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return (card?.getBoundingClientRect().width || track.clientWidth) + gap;
    }

    function updateControls() {
      const maxScroll = track.scrollWidth - track.clientWidth;
      previous.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft >= maxScroll - 4 || maxScroll <= 4;
    }

    previous.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: reduceMotion.matches ? "auto" : "smooth" }));
    next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: reduceMotion.matches ? "auto" : "smooth" }));
    track.addEventListener("scroll", () => requestAnimationFrame(updateControls), { passive: true });
    track.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") next.click();
      if (event.key === "ArrowLeft") previous.click();
    });
    window.addEventListener("resize", updateControls);
    updateControls();
  }

  function setupLightbox() {
    const dialog = document.getElementById("lightbox");
    const dialogImage = document.getElementById("lightbox-image");
    const dialogCaption = document.getElementById("lightbox-caption");
    const closeButton = document.getElementById("lightbox-close");
    if (!dialog || !dialogImage || !dialogCaption || !closeButton) return;

    document.querySelectorAll("[data-gallery]").forEach((button) => {
      button.addEventListener("click", () => {
        if (editing) return;
        const item = button.closest(".gallery-item");
        const image = button.querySelector("img");
        const caption = item.querySelector("figcaption").textContent.trim();
        dialogImage.src = image.src;
        dialogImage.alt = caption || image.alt;
        dialogCaption.textContent = caption;
        dialog.showModal();
        body.classList.add("lightbox-open");
      });
    });

    closeButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => body.classList.remove("lightbox-open"));
    dialog.addEventListener("click", (event) => {
      const bounds = dialog.getBoundingClientRect();
      const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
      if (outside) dialog.close();
    });
  }

  function resizeImage(file, maxDimension = 1200) {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error("Canvas no disponible"));
          return;
        }
        context.fillStyle = "#151c32";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(objectUrl);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Formato de imagen no compatible"));
      };
      image.src = objectUrl;
    });
  }

  function setupImageUploads() {
    document.addEventListener("change", async (event) => {
      const input = event.target.closest?.("[data-image-input]");
      if (!input) return;
      const file = input.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        showToast("Selecciona un archivo de imagen.");
        input.value = "";
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        showToast("La imagen supera 10 MB. Elige una versión más pequeña.");
        input.value = "";
        return;
      }

      showToast("Preparando tu imagen…", 1800);
      try {
        const key = input.dataset.imageInput;
        const dataUrl = await resizeImage(file, key === "portada" ? 1200 : 1000);
        const image = document.querySelector(`[data-image="${key}"]`);
        if (!image) return;
        image.src = dataUrl;
        image.alt = key === "portada"
          ? "Tu imagen de portada personalizada"
          : "Tu imagen personalizada";
        showToast("Imagen actualizada. Pulsa Guardar cambios para conservarla.");
      } catch (error) {
        console.error("No se pudo procesar la imagen.", error);
        showToast("No se pudo abrir esa imagen. Prueba con un archivo JPG, PNG o WebP.");
      } finally {
        input.value = "";
      }
    });
  }

  function setupScrollEffects() {
    const header = document.getElementById("site-header");
    const updateHeader = () => header?.classList.toggle("scrolled", window.scrollY > 24);
    window.addEventListener("scroll", updateHeader, { passive: true });
    updateHeader();

    const revealElements = document.querySelectorAll(".reveal");
    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      revealElements.forEach((element) => element.classList.add("is-visible"));
    } else {
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const siblings = [...entry.target.parentElement.querySelectorAll(":scope > .reveal")];
          const index = Math.max(0, siblings.indexOf(entry.target));
          entry.target.style.transitionDelay = `${(index % 3) * 70}ms`;
          entry.target.classList.add("is-visible");
          window.setTimeout(() => { entry.target.style.transitionDelay = ""; }, 850);
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.1, rootMargin: "0px 0px -35px" });
      revealElements.forEach((element) => revealObserver.observe(element));
    }

    const navLinks = [...document.querySelectorAll(".nav-link")];
    const sections = [...document.querySelectorAll("main > section[id]")];
    if ("IntersectionObserver" in window) {
      const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            const current = link.getAttribute("href") === `#${entry.target.id}`;
            link.classList.toggle("active", current);
            if (current) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
          });
        });
      }, { rootMargin: "-35% 0px -55%", threshold: 0 });
      sections.forEach((section) => sectionObserver.observe(section));
    }
  }

  function setupHeroParallax() {
    const heroArt = document.getElementById("hero-art");
    const portrait = heroArt?.querySelector(".portrait-wrap");
    if (!portrait || reduceMotion.matches || !window.matchMedia("(pointer: fine)").matches) return;

    heroArt.addEventListener("pointermove", (event) => {
      const bounds = heroArt.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      portrait.style.transform = `rotate(2deg) rotateY(${x * 8}deg) rotateX(${y * -8}deg)`;
    });
    heroArt.addEventListener("pointerleave", () => { portrait.style.transform = ""; });
  }

  function setupStarfield() {
    const canvas = document.getElementById("starfield");
    const context = canvas?.getContext("2d");
    if (!context) return;
    let stars = [];
    let animationId = null;
    let pointerX = 0;
    let pointerY = 0;

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * ratio);
      canvas.height = Math.round(window.innerHeight * ratio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(90, Math.floor((window.innerWidth * window.innerHeight) / 16000));
      stars = Array.from({ length: count }, (_, index) => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        radius: Math.random() * 1.15 + 0.3,
        speed: Math.random() * 0.08 + 0.025,
        alpha: Math.random() * 0.55 + 0.15,
        color: index % 7 === 0 ? "#79dfc7" : index % 5 === 0 ? "#ff9ecb" : "#b9b5ff"
      }));
    }

    function draw() {
      animationId = null;
      if (reduceMotion.matches || document.hidden) {
        context.clearRect(0, 0, window.innerWidth, window.innerHeight);
        return;
      }
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      stars.forEach((star) => {
        star.y -= star.speed;
        if (star.y < -3) star.y = window.innerHeight + 3;
        context.globalAlpha = star.alpha;
        context.fillStyle = star.color;
        context.beginPath();
        context.arc(star.x + pointerX * star.radius * 3, star.y + pointerY * star.radius * 3, star.radius, 0, Math.PI * 2);
        context.fill();
      });
      context.globalAlpha = 1;
      animationId = requestAnimationFrame(draw);
    }

    function start() {
      if (!animationId && !reduceMotion.matches && !document.hidden) animationId = requestAnimationFrame(draw);
    }

    window.addEventListener("resize", () => { resize(); start(); });
    window.addEventListener("pointermove", (event) => {
      pointerX = event.clientX / window.innerWidth - 0.5;
      pointerY = event.clientY / window.innerHeight - 0.5;
    }, { passive: true });
    document.addEventListener("visibilitychange", start);
    reduceMotion.addEventListener("change", start);
    resize();
    start();
  }

  const defaultState = collectState();
  applyState(loadState() || defaultState);
  setupMenu();
  setupContentEditing();
  setupFilters();
  setupTasteAdder();
  setupShowAdder();
  setupAnimeCarousel();
  setupLightbox();
  setupImageUploads();
  setupScrollEffects();
  setupHeroParallax();
  setupStarfield();

  if (customizeButton) {
    customizeButton.setAttribute("aria-label", "Personalizar página");
    customizeButton.setAttribute("aria-pressed", "false");
    customizeButton.addEventListener("click", () => editing ? saveChanges() : enterEditMode());
  }
  document.getElementById("save-edit")?.addEventListener("click", saveChanges);
  document.getElementById("cancel-edit")?.addEventListener("click", cancelChanges);
  document.getElementById("reset-button")?.addEventListener("click", resetPage);
  birthdayInput?.addEventListener("input", updateBirthdayMessage);
  const yearElement = document.getElementById("current-year");
  if (yearElement) yearElement.textContent = new Date().getFullYear();

  document.addEventListener("keydown", (event) => {
    if (editing && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      saveChanges();
    }
  });
})();
