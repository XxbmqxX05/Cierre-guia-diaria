// ==========================================
// POPEYES - CONTROL DE CIERRE
// Almacenamiento independiente por navegador
// ==========================================

const STORAGE_KEY = "popeyes_control_cierre_mobile_v1";

const PRODUCT_LIST = [
    "Pollo",
    "Nugget",
    "Tender",
    "Filetes",
    "Lechuga",
    "Alitas",
    "Tocino",
    "Batter"
];

const SAUCE_LIST = [
    "BBQ",
    "Vermello",
    "Mustard",
    "Ají",
    "Golf",
    "Franch"
];

const STORAGE_CATEGORIES = [
    { id: "secos", name: "Secos", products: PRODUCT_LIST, expiry: true },
    { id: "salsas", name: "Salsas", products: SAUCE_LIST, expiry: true },
    { id: "refrigeracion", name: "Refrigeración", products: PRODUCT_LIST, expiry: true },
    { id: "congelacion", name: "Congelación", products: PRODUCT_LIST, expiry: false }
];

const KITCHEN_TASKS = [
    { id: "behindTubs", label: "Detrás de cubas" },
    { id: "utensils", label: "Utensilios" },
    { id: "drain", label: "Sumidero" },
    { id: "walls", label: "Paredes" }
];

const SERVICE_SAUCE_TASKS = [
    { id: "stocked", label: "¿Las salsas están correctamente abastecidas?" },
    { id: "expiryLabel", label: "¿Tienen su fecha de vencimiento?" },
    { id: "cards", label: "¿Están rotuladas en sus cartillas?" },
    { id: "expired", label: "¿Hay algún producto vencido?" }
];

const SALON_TASKS = [
    { id: "bathrooms", label: "Baños", description: "Verificar que todo esté en orden." },
    { id: "tables", label: "Mesas", description: "Verificar limpieza y orden." },
    { id: "floors", label: "Pisos", description: "Verificar limpieza y estado." }
];

function createInitialState() {
    const storage = {};

    STORAGE_CATEGORIES.forEach(category => {
        storage[category.id] = {
            items: [],
            clean: false
        };
    });

    const kitchen = {};
    KITCHEN_TASKS.forEach(task => kitchen[task.id] = false);

    const serviceSauces = {};
    SERVICE_SAUCE_TASKS.forEach(task => serviceSauces[task.id] = null);

    const salon = {};
    SALON_TASKS.forEach(task => salon[task.id] = false);

    return {
        cashDone: false,
        inventoryDone: false,
        depositAmount: "",
        storage,
        kitchen,
        kitchenReady: false,
        serviceSauces,
        salon,
        novelties: []
    };
}

function loadState() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (!saved) {
            return createInitialState();
        }

        const parsed = JSON.parse(saved);
        const initial = createInitialState();

        return {
            ...initial,
            ...parsed,
            storage: {
                ...initial.storage,
                ...(parsed.storage || {})
            },
            kitchen: {
                ...initial.kitchen,
                ...(parsed.kitchen || {})
            },
            serviceSauces: {
                ...initial.serviceSauces,
                ...(parsed.serviceSauces || {})
            },
            salon: {
                ...initial.salon,
                ...(parsed.salon || {})
            },
            novelties: Array.isArray(parsed.novelties)
                ? parsed.novelties
                : []
        };
    } catch (error) {
        console.error("Error al cargar los datos:", error);
        return createInitialState();
    }
}

let state = loadState();

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    updateProgress();
}

function createId() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 8);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2200);
}

// ==========================================
// BOTONES DE ESTADO
// ==========================================

function statusButton(done, attributes = "") {
    return `
        <button class="complete-button ${done ? "is-done" : ""}"
            ${attributes}>
            ${done ? "✓ Completado" : "Por hacer"}
        </button>
    `;
}

function renderSimpleTasks(containerId, tasks, group) {
    const container = document.getElementById(containerId);

    container.innerHTML = tasks.map(task => {
        const done = Boolean(state[group][task.id]);

        return `
            <div class="task-row">
                <div class="task-info">
                    <strong>${escapeHTML(task.label)}</strong>
                    ${task.description
                        ? `<small>${escapeHTML(task.description)}</small>`
                        : ""}
                </div>

                ${statusButton(
                    done,
                    `data-group="${group}" data-key="${task.id}"`
                )}
            </div>
        `;
    }).join("");
}

// ==========================================
// CIERRE ADMINISTRATIVO
// ==========================================

function renderAdministrative() {
    document.querySelectorAll("[data-task]").forEach(button => {
        const key = button.dataset.task;
        const done = Boolean(state[key]);

        button.classList.toggle("is-done", done);
        button.textContent = done ? "✓ Completado" : "Por hacer";
    });

    const amountInput = document.getElementById("depositAmount");
    const depositStatus = document.getElementById("depositStatus");

    amountInput.value = state.depositAmount;

    const amountValid =
        state.depositAmount !== "" &&
        Number.isFinite(Number(state.depositAmount)) &&
        Number(state.depositAmount) >= 0;

    depositStatus.textContent = amountValid
        ? "✓ Monto registrado."
        : "Ingresa el monto para completar este control.";

    depositStatus.style.color = amountValid
        ? "var(--green)"
        : "var(--muted)";
}

// ==========================================
// ALMACENAMIENTO
// ==========================================

function renderStorage() {
    const container = document.getElementById("storageContainer");

    container.innerHTML = STORAGE_CATEGORIES.map(category => {
        const data = state.storage[category.id];

        const products = category.products.map(product => `
            <option value="${escapeHTML(product)}">${escapeHTML(product)}</option>
        `).join("");

        const itemHTML = data.items.map(item => {
            let detailHTML = "";

            if (category.expiry) {
                detailHTML = `
                    <label>¿Tiene fecha de vencimiento?</label>
                    <select data-item-field="expiry"
                        data-category="${category.id}"
                        data-id="${item.id}">
                        <option value="">Seleccionar Sí o No</option>
                        <option value="si" ${item.expiry === "si" ? "selected" : ""}>Sí</option>
                        <option value="no" ${item.expiry === "no" ? "selected" : ""}>No</option>
                    </select>

                    <label>Observación</label>
                    <textarea rows="2"
                        data-item-field="observation"
                        data-category="${category.id}"
                        data-id="${item.id}"
                        placeholder="Escribe una observación...">${escapeHTML(item.observation || "")}</textarea>
                `;
            } else {
                detailHTML = `
                    <p class="helper-text">Control de rotación. No se solicita fecha de vencimiento.</p>
                `;
            }

            return `
                <article class="product-review">
                    <div class="product-review-top">
                        <strong>${escapeHTML(item.product)}</strong>
                        <button class="remove-button"
                            data-remove-product="${item.id}"
                            data-category="${category.id}">
                            Eliminar
                        </button>
                    </div>

                    ${detailHTML}

                    <div class="product-status">
                        <span>${category.expiry
                            ? "Revisión del producto"
                            : "Rotación revisada"}</span>

                        ${statusButton(
                            item.done,
                            `data-product-status="${item.id}" data-category="${category.id}"`
                        )}
                    </div>
                </article>
            `;
        }).join("");

        return `
            <article class="storage-card">
                <div class="storage-header">
                    <h3>${escapeHTML(category.name)}</h3>
                    <span class="status-badge ${data.clean ? "done" : "pending"}">
                        ${data.clean ? "Área lista" : "Pendiente"}
                    </span>
                </div>

                <div class="storage-content">
                    <label>Seleccionar producto</label>

                    <div class="add-product-row">
                        <select id="productSelect-${category.id}">
                            ${products}
                        </select>

                        <button class="small-add-button"
                            data-add-product="${category.id}">
                            + Agregar
                        </button>
                    </div>

                    ${itemHTML || `
                        <div class="empty-message">
                            Todavía no has agregado productos a esta área.
                        </div>
                    `}

                    <div class="cleanliness-check">
                        <div>
                            <strong>¿El área está limpia y ordenada?</strong>
                        </div>

                        ${statusButton(
                            data.clean,
                            `data-clean="${category.id}"`
                        )}
                    </div>
                </div>
            </article>
        `;
    }).join("");
}

// ==========================================
// COCINA
// ==========================================

function renderKitchen() {
    renderSimpleTasks("kitchenTasks", KITCHEN_TASKS, "kitchen");

    const button = document.querySelector('[data-task="kitchenReady"]');
    const done = Boolean(state.kitchenReady);

    button.classList.toggle("is-done", done);
    button.textContent = done ? "✓ Completado" : "Por hacer";
}

// ==========================================
// SALSAS DE SERVICIO
// ==========================================

function renderServiceSauces() {
    const container = document.getElementById("serviceSauceTasks");

    container.innerHTML = SERVICE_SAUCE_TASKS.map(task => {
        const answer = state.serviceSauces[task.id];

        return `
            <div class="answer-row">
                <strong>${escapeHTML(task.label)}</strong>

                <div class="yes-no">
                    <button class="answer-button ${answer === "si" ? "selected-yes" : ""}"
                        data-answer="si"
                        data-key="${task.id}">
                        Sí
                    </button>

                    <button class="answer-button ${answer === "no" ? "selected-no" : ""}"
                        data-answer="no"
                        data-key="${task.id}">
                        No
                    </button>
                </div>
            </div>
        `;
    }).join("");
}

// ==========================================
// BAÑOS Y SALÓN
// ==========================================

function renderSalon() {
    renderSimpleTasks("salonTasks", SALON_TASKS, "salon");
}

// ==========================================
// NOVEDADES
// ==========================================

function updateNoveltyProductOptions() {
    const category = document.getElementById("noveltyCategory").value;
    const productSelect = document.getElementById("noveltyProduct");

    let options = [];

    if (category === "Salsas") {
        options = SAUCE_LIST;
    } else if (
        category === "Secos" ||
        category === "Refrigeración" ||
        category === "Congelación"
    ) {
        options = PRODUCT_LIST;
    } else if (category === "Cocina") {
        options = ["Detrás de cubas", "Utensilios", "Sumidero", "Paredes"];
    } else if (category === "Salsas de servicio") {
        options = ["Abastecimiento", "Fecha de vencimiento", "Cartillas", "Producto vencido"];
    } else if (category === "Baños y salón") {
        options = ["Baños", "Mesas", "Pisos"];
    } else if (category === "Cierre administrativo") {
        options = ["Cierre de cajas", "Inventario", "Monto a depositar"];
    } else {
        options = ["Otro"];
    }

    productSelect.innerHTML = options.map(option => `
        <option value="${escapeHTML(option)}">${escapeHTML(option)}</option>
    `).join("");
}

function renderNovelties() {
    const container = document.getElementById("noveltyList");
    const count = document.getElementById("noveltyCount");

    count.textContent = `${state.novelties.length} registros`;

    if (state.novelties.length === 0) {
        container.innerHTML = `
            <div class="empty-message">
                No hay novedades registradas.
            </div>
        `;
        return;
    }

    container.innerHTML = state.novelties.map(item => `
        <article class="novelty-card">
            <div class="novelty-card-top">
                <span class="novelty-category">${escapeHTML(item.category)}</span>
                ${statusButton(
                    item.done,
                    `data-novelty-status="${item.id}"`
                )}
            </div>

            <p class="novelty-product">${escapeHTML(item.product)}</p>
            <p class="novelty-description">${escapeHTML(item.description)}</p>

            <div class="novelty-actions">
                <span class="helper-text">
                    ${item.done ? "Novedad atendida" : "Pendiente de completar"}
                </span>
                <button class="remove-button" data-delete-novelty="${item.id}">
                    Eliminar
                </button>
            </div>
        </article>
    `).join("");
}

function addNovelty() {
    const category = document.getElementById("noveltyCategory").value;
    const product = document.getElementById("noveltyProduct").value;
    const description = document.getElementById("noveltyDescription").value.trim();

    if (!description) {
        showToast("Escribe una descripción para la novedad.");
        return;
    }

    state.novelties.unshift({
        id: createId(),
        category,
        product,
        description,
        done: false
    });

    document.getElementById("noveltyDescription").value = "";

    saveState();
    renderNovelties();
    showToast("Novedad agregada correctamente.");
}

// ==========================================
// PROGRESO GENERAL
// ==========================================

function getProgressData() {
    const controls = [];

    controls.push(Boolean(state.cashDone));
    controls.push(Boolean(state.inventoryDone));

    const amountValid =
        state.depositAmount !== "" &&
        Number.isFinite(Number(state.depositAmount)) &&
        Number(state.depositAmount) >= 0;

    controls.push(amountValid);

    STORAGE_CATEGORIES.forEach(category => {
        const data = state.storage[category.id];

        data.items.forEach(item => {
            if (category.expiry) {
                controls.push(item.expiry === "si" || item.expiry === "no");
            }

            controls.push(Boolean(item.done));
        });

        controls.push(Boolean(data.clean));
    });

    KITCHEN_TASKS.forEach(task => {
        controls.push(Boolean(state.kitchen[task.id]));
    });

    controls.push(Boolean(state.kitchenReady));

    SERVICE_SAUCE_TASKS.forEach(task => {
        controls.push(
            state.serviceSauces[task.id] === "si" ||
            state.serviceSauces[task.id] === "no"
        );
    });

    SALON_TASKS.forEach(task => {
        controls.push(Boolean(state.salon[task.id]));
    });

    state.novelties.forEach(item => {
        controls.push(Boolean(item.done));
    });

    const total = controls.length;
    const completed = controls.filter(Boolean).length;
    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    return {
        total,
        completed,
        remaining: total - completed,
        percentage
    };
}

function updateProgress() {
    const data = getProgressData();

    document.getElementById("progressPercent").textContent =
        `${data.percentage}%`;

    document.getElementById("progressBar").style.width =
        `${data.percentage}%`;

    document.getElementById("progressCount").textContent =
        `${data.completed} de ${data.total} controles completados`;

    document.getElementById("progressRemaining").textContent =
        `Pendientes: ${data.remaining}`;

    const badge = document.getElementById("progressBadge");
    const completionCard = document.getElementById("completionCard");

    if (data.percentage === 100) {
        badge.textContent = "Completado";
        badge.className = "status-badge done";
        completionCard.classList.remove("hidden");
    } else {
        badge.textContent = "En progreso";
        badge.className = "status-badge pending";
        completionCard.classList.add("hidden");
    }
}

// ==========================================
// EVENTOS GENERALES
// ==========================================

document.addEventListener("click", event => {
    const target = event.target;

    // Cierre administrativo
    const adminButton = target.closest("[data-task]");

    if (adminButton) {
        const key = adminButton.dataset.task;
        state[key] = !state[key];

        saveState();
        renderAdministrative();

        if (key === "kitchenReady") {
            renderKitchen();
        }

        return;
    }

    // Tareas simples: cocina y salón
    const simpleButton = target.closest("[data-group]");

    if (simpleButton) {
        const group = simpleButton.dataset.group;
        const key = simpleButton.dataset.key;

        state[group][key] = !state[group][key];

        saveState();

        if (group === "kitchen") renderKitchen();
        if (group === "salon") renderSalon();

        return;
    }

    // Agregar producto a una categoría
    const addProductButton = target.closest("[data-add-product]");

    if (addProductButton) {
        const categoryId = addProductButton.dataset.addProduct;
        const select = document.getElementById(`productSelect-${categoryId}`);
        const product = select.value;

        const categoryData = state.storage[categoryId];

        const exists = categoryData.items.some(item =>
            item.product === product
        );

        if (exists) {
            showToast("Ese producto ya está agregado en esta área.");
            return;
        }

        categoryData.items.push({
            id: createId(),
            product,
            expiry: "",
            observation: "",
            done: false
        });

        saveState();
        renderStorage();
        showToast("Producto agregado.");
        return;
    }

    // Estado de revisión del producto
    const productStatus = target.closest("[data-product-status]");

    if (productStatus) {
        const categoryId = productStatus.dataset.category;
        const itemId = productStatus.dataset.productStatus;

        const item = state.storage[categoryId].items.find(
            product => product.id === itemId
        );

        if (item) {
            item.done = !item.done;
            saveState();
            renderStorage();
        }

        return;
    }

    // Eliminar producto
    const removeProduct = target.closest("[data-remove-product]");

    if (removeProduct) {
        const categoryId = removeProduct.dataset.category;
        const itemId = removeProduct.dataset.removeProduct;

        state.storage[categoryId].items =
            state.storage[categoryId].items.filter(
                item => item.id !== itemId
            );

        saveState();
        renderStorage();
        showToast("Producto eliminado.");
        return;
    }

    // Limpieza y orden de área
    const cleanButton = target.closest("[data-clean]");

    if (cleanButton) {
        const categoryId = cleanButton.dataset.clean;

        state.storage[categoryId].clean =
            !state.storage[categoryId].clean;

        saveState();
        renderStorage();
        return;
    }

    // Respuestas Sí / No de salsas de servicio
    const answerButton = target.closest("[data-answer]");

    if (answerButton) {
        const key = answerButton.dataset.key;
        const answer = answerButton.dataset.answer;

        state.serviceSauces[key] =
            state.serviceSauces[key] === answer ? null : answer;

        saveState();
        renderServiceSauces();
        return;
    }

    // Estado de novedad
    const noveltyStatus = target.closest("[data-novelty-status]");

    if (noveltyStatus) {
        const item = state.novelties.find(
            novelty => novelty.id === noveltyStatus.dataset.noveltyStatus
        );

        if (item) {
            item.done = !item.done;
            saveState();
            renderNovelties();
        }

        return;
    }

    // Eliminar novedad
    const deleteNovelty = target.closest("[data-delete-novelty]");

    if (deleteNovelty) {
        state.novelties = state.novelties.filter(
            item => item.id !== deleteNovelty.dataset.deleteNovelty
        );

        saveState();
        renderNovelties();
        showToast("Novedad eliminada.");
        return;
    }
});

// ==========================================
// EVENTOS DE CAMPOS
// ==========================================

document.getElementById("depositAmount").addEventListener("input", event => {
    state.depositAmount = event.target.value;
    saveState();
    renderAdministrative();
});

document.addEventListener("change", event => {
    const target = event.target;

    // Vencimiento de productos
    if (target.dataset.itemField === "expiry") {
        const categoryId = target.dataset.category;
        const itemId = target.dataset.id;

        const item = state.storage[categoryId].items.find(
            product => product.id === itemId
        );

        if (item) {
            item.expiry = target.value;
            saveState();
        }
    }

    // Observaciones de productos
    if (target.dataset.itemField === "observation") {
        const categoryId = target.dataset.category;
        const itemId = target.dataset.id;

        const item = state.storage[categoryId].items.find(
            product => product.id === itemId
        );

        if (item) {
            item.observation = target.value;
            saveState();
        }
    }

    // Selector de categoría de novedades
    if (target.id === "noveltyCategory") {
        updateNoveltyProductOptions();
    }
});

// ==========================================
// AGREGAR NOVEDADES
// ==========================================

document.getElementById("addNovelty").addEventListener("click", addNovelty);

// ==========================================
// REINICIAR CIERRE
// ==========================================

document.getElementById("resetButton").addEventListener("click", () => {
    const confirmReset = confirm(
        "¿Seguro que deseas reiniciar el cierre? Se borrarán los controles y novedades guardados en este dispositivo."
    );

    if (!confirmReset) return;

    state = createInitialState();

    saveState();
    renderAll();

    showToast("El cierre se ha reiniciado.");
});

// ==========================================
// RENDERIZADO INICIAL
// ==========================================

function renderAll() {
    renderAdministrative();
    renderStorage();
    renderKitchen();
    renderServiceSauces();
    renderSalon();
    renderNovelties();
    updateNoveltyProductOptions();
    updateProgress();
}

renderAll();