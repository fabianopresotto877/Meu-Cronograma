const STORAGE_KEYS = {
  materials: "valorArt.materials",
  budgets: "valorArt.budgets",
  settings: "valorArt.settings"
};

const defaultSettings = {
  defaultHourRate: 35,
  defaultProfitMargin: 30,
  currency: "R$"
};

const complexityRates = {
  simples: 0,
  media: 15,
  detalhada: 30,
  "muito-detalhada": 50,
  urgente: 20
};

const complexityLabels = {
  simples: "Simples",
  media: "Média",
  detalhada: "Detalhada",
  "muito-detalhada": "Muito detalhada",
  urgente: "Urgente"
};

let materials = readStorage(STORAGE_KEYS.materials, []);
let budgets = readStorage(STORAGE_KEYS.budgets, []);
let settings = { ...defaultSettings, ...readStorage(STORAGE_KEYS.settings, {}) };
let usedMaterials = [];
let latestCalculation = null;

const $ = (selector) => document.querySelector(selector);

const elements = {
  backButton: $("#backButton"),
  screenSubtitle: $("#screenSubtitle"),
  materialForm: $("#materialForm"),
  materialName: $("#materialName"),
  materialPrice: $("#materialPrice"),
  materialQuantity: $("#materialQuantity"),
  materialUnit: $("#materialUnit"),
  customUnitWrap: $("#customUnitWrap"),
  customUnit: $("#customUnit"),
  unitCostPreview: $("#unitCostPreview"),
  materialsList: $("#materialsList"),
  budgetForm: $("#budgetForm"),
  artName: $("#artName"),
  clientName: $("#clientName"),
  artType: $("#artType"),
  customArtTypeWrap: $("#customArtTypeWrap"),
  customArtType: $("#customArtType"),
  hoursWorked: $("#hoursWorked"),
  hourRate: $("#hourRate"),
  profitMargin: $("#profitMargin"),
  complexity: $("#complexity"),
  usedMaterialSelect: $("#usedMaterialSelect"),
  usedMaterialAmount: $("#usedMaterialAmount"),
  addUsedMaterial: $("#addUsedMaterial"),
  usedMaterialsList: $("#usedMaterialsList"),
  materialsUsedCount: $("#materialsUsedCount"),
  materialsTotal: $("#materialsTotal"),
  laborTotal: $("#laborTotal"),
  subtotal: $("#subtotal"),
  profitValue: $("#profitValue"),
  complexityValue: $("#complexityValue"),
  minimumPrice: $("#minimumPrice"),
  recommendedPrice: $("#recommendedPrice"),
  recommendedPriceTop: $("#recommendedPriceTop"),
  premiumPrice: $("#premiumPrice"),
  clientMessage: $("#clientMessage"),
  copyMessage: $("#copyMessage"),
  saveBudget: $("#saveBudget"),
  historyList: $("#historyList"),
  settingsForm: $("#settingsForm"),
  defaultHourRate: $("#defaultHourRate"),
  defaultProfitMargin: $("#defaultProfitMargin"),
  currency: $("#currency"),
  toast: $("#toast")
};

document.addEventListener("DOMContentLoaded", init);

function init() {
  bindNavigation();
  bindMaterials();
  bindBudget();
  bindSettings();
  hydrateSettings();
  renderMaterials();
  renderMaterialOptions();
  renderUsedMaterials();
  renderHistory();
  calculateBudget();
}

function bindNavigation() {
  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => showScreen(button.dataset.go));
  });

  elements.backButton.addEventListener("click", () => showScreen("homeScreen"));
}

function bindMaterials() {
  ["input", "change"].forEach((eventName) => {
    elements.materialPrice.addEventListener(eventName, updateUnitCostPreview);
    elements.materialQuantity.addEventListener(eventName, updateUnitCostPreview);
    elements.materialUnit.addEventListener(eventName, () => {
      elements.customUnitWrap.classList.toggle("hidden", elements.materialUnit.value !== "outro");
      updateUnitCostPreview();
    });
    elements.customUnit.addEventListener(eventName, updateUnitCostPreview);
  });

  elements.materialForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const price = toNumber(elements.materialPrice.value);
    const quantity = toNumber(elements.materialQuantity.value);
    if (!price || !quantity) {
      showToast("Informe preço e quantidade válidos.");
      return;
    }

    const unit = getMaterialUnit();
    const material = {
      id: createId(),
      name: elements.materialName.value.trim(),
      price,
      quantity,
      unit,
      unitCost: price / quantity,
      createdAt: new Date().toISOString()
    };

    materials.unshift(material);
    writeStorage(STORAGE_KEYS.materials, materials);
    elements.materialForm.reset();
    elements.customUnitWrap.classList.add("hidden");
    updateUnitCostPreview();
    renderMaterials();
    renderMaterialOptions();
    showToast("Material salvo.");
  });
}

function bindBudget() {
  elements.hourRate.value = settings.defaultHourRate;
  elements.profitMargin.value = settings.defaultProfitMargin;

  elements.artType.addEventListener("change", () => {
    elements.customArtTypeWrap.classList.toggle("hidden", elements.artType.value !== "outro");
    calculateBudget();
  });

  elements.budgetForm.addEventListener("input", calculateBudget);
  elements.budgetForm.addEventListener("change", calculateBudget);

  elements.addUsedMaterial.addEventListener("click", () => {
    const materialId = elements.usedMaterialSelect.value;
    const material = materials.find((item) => item.id === materialId);
    const amount = toNumber(elements.usedMaterialAmount.value);

    if (!material) {
      showToast("Cadastre um material antes de adicionar.");
      return;
    }

    if (!amount) {
      showToast("Informe quanto material foi usado.");
      return;
    }

    usedMaterials.push({
      id: createId(),
      materialId: material.id,
      name: material.name,
      unit: material.unit,
      amount,
      unitCost: material.unitCost,
      cost: amount * material.unitCost
    });

    elements.usedMaterialAmount.value = "";
    renderUsedMaterials();
    calculateBudget();
  });

  elements.copyMessage.addEventListener("click", async () => {
    const message = elements.clientMessage.value;
    if (!message.trim()) {
      showToast("Calcule um orçamento primeiro.");
      return;
    }

    try {
      await navigator.clipboard.writeText(message);
      showToast("Mensagem copiada.");
    } catch {
      elements.clientMessage.select();
      document.execCommand("copy");
      showToast("Mensagem copiada.");
    }
  });

  elements.saveBudget.addEventListener("click", () => {
    calculateBudget();

    if (!latestCalculation || !elements.artName.value.trim()) {
      showToast("Informe pelo menos o nome da arte.");
      return;
    }

    const budget = {
      id: createId(),
      createdAt: new Date().toISOString(),
      artName: elements.artName.value.trim(),
      clientName: elements.clientName.value.trim(),
      artType: getArtType(),
      hoursWorked: toNumber(elements.hoursWorked.value),
      hourRate: toNumber(elements.hourRate.value),
      profitMargin: toNumber(elements.profitMargin.value),
      complexity: elements.complexity.value,
      usedMaterials: [...usedMaterials],
      result: latestCalculation,
      message: elements.clientMessage.value
    };

    budgets.unshift(budget);
    writeStorage(STORAGE_KEYS.budgets, budgets);
    renderHistory();
    showToast("Orçamento salvo no histórico.");
  });
}

function bindSettings() {
  elements.settingsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    settings = {
      defaultHourRate: toNumber(elements.defaultHourRate.value),
      defaultProfitMargin: toNumber(elements.defaultProfitMargin.value),
      currency: elements.currency.value
    };

    writeStorage(STORAGE_KEYS.settings, settings);
    elements.hourRate.value = settings.defaultHourRate;
    elements.profitMargin.value = settings.defaultProfitMargin;
    calculateBudget();
    renderMaterials();
    renderUsedMaterials();
    renderHistory();
    showToast("Configurações salvas.");
  });
}

function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.classList.toggle("active", screen.id === screenId);
  });

  const activeScreen = $(`#${screenId}`);
  $("h1").textContent = activeScreen.dataset.title;
  elements.screenSubtitle.textContent = activeScreen.dataset.subtitle;
  elements.backButton.classList.toggle("hidden", screenId === "homeScreen");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function hydrateSettings() {
  elements.defaultHourRate.value = settings.defaultHourRate;
  elements.defaultProfitMargin.value = settings.defaultProfitMargin;
  elements.currency.value = settings.currency;
}

function updateUnitCostPreview() {
  const price = toNumber(elements.materialPrice.value);
  const quantity = toNumber(elements.materialQuantity.value);
  const unit = getMaterialUnit() || "unidade";
  const unitCost = quantity ? price / quantity : 0;
  elements.unitCostPreview.textContent = `Custo por ${unit}: ${formatMoney(unitCost)}`;
}

function getMaterialUnit() {
  if (elements.materialUnit.value === "outro") {
    return elements.customUnit.value.trim() || "outro";
  }

  return elements.materialUnit.value;
}

function getArtType() {
  if (elements.artType.value === "outro") {
    return elements.customArtType.value.trim() || "outro";
  }

  return elements.artType.value;
}

function renderMaterials() {
  if (!materials.length) {
    elements.materialsList.innerHTML = emptyState("Nenhum material cadastrado ainda. Comece com tintas, papéis, telas, vernizes ou embalagens.");
    return;
  }

  elements.materialsList.innerHTML = materials.map((material) => `
    <article class="list-item">
      <div class="list-item-head">
        <div>
          <h3>${escapeHtml(material.name)}</h3>
          <p>Preço: ${formatMoney(material.price)} • Quantidade: ${formatNumber(material.quantity)} ${escapeHtml(material.unit)}</p>
        </div>
        <span class="tag">${formatMoney(material.unitCost)} / ${escapeHtml(material.unit)}</span>
      </div>
      <button class="danger-button" type="button" data-delete-material="${material.id}">Excluir</button>
    </article>
  `).join("");

  document.querySelectorAll("[data-delete-material]").forEach((button) => {
    button.addEventListener("click", () => {
      materials = materials.filter((material) => material.id !== button.dataset.deleteMaterial);
      usedMaterials = usedMaterials.filter((item) => item.materialId !== button.dataset.deleteMaterial);
      writeStorage(STORAGE_KEYS.materials, materials);
      renderMaterials();
      renderMaterialOptions();
      renderUsedMaterials();
      calculateBudget();
      showToast("Material excluído.");
    });
  });
}

function renderMaterialOptions() {
  if (!materials.length) {
    elements.usedMaterialSelect.innerHTML = '<option value="">Cadastre um material</option>';
    return;
  }

  elements.usedMaterialSelect.innerHTML = materials.map((material) => (
    `<option value="${material.id}">${escapeHtml(material.name)} (${formatMoney(material.unitCost)}/${escapeHtml(material.unit)})</option>`
  )).join("");
}

function renderUsedMaterials() {
  elements.materialsUsedCount.textContent = `${usedMaterials.length} ${usedMaterials.length === 1 ? "item" : "itens"}`;

  if (!usedMaterials.length) {
    elements.usedMaterialsList.innerHTML = emptyState("Adicione os materiais usados nesta arte para calcular o custo proporcional.");
    return;
  }

  elements.usedMaterialsList.innerHTML = usedMaterials.map((item) => `
    <article class="list-item">
      <div class="list-item-head">
        <div>
          <h3>${escapeHtml(item.name)}</h3>
          <p>${formatNumber(item.amount)} ${escapeHtml(item.unit)} usados • ${formatMoney(item.unitCost)} por ${escapeHtml(item.unit)}</p>
        </div>
        <span class="tag">${formatMoney(item.cost)}</span>
      </div>
      <button class="danger-button" type="button" data-remove-used="${item.id}">Remover</button>
    </article>
  `).join("");

  document.querySelectorAll("[data-remove-used]").forEach((button) => {
    button.addEventListener("click", () => {
      usedMaterials = usedMaterials.filter((item) => item.id !== button.dataset.removeUsed);
      renderUsedMaterials();
      calculateBudget();
    });
  });
}

function calculateBudget() {
  const materialsTotal = usedMaterials.reduce((sum, item) => sum + item.cost, 0);
  const hoursWorked = toNumber(elements.hoursWorked.value);
  const hourRate = toNumber(elements.hourRate.value);
  const profitMargin = toNumber(elements.profitMargin.value);
  const complexityRate = complexityRates[elements.complexity.value] || 0;
  const laborTotal = hoursWorked * hourRate;
  const subtotal = materialsTotal + laborTotal;
  const profitValue = subtotal * (profitMargin / 100);
  const complexityValue = subtotal * (complexityRate / 100);
  const minimumPrice = subtotal + complexityValue;
  const recommendedPrice = subtotal + profitValue + complexityValue;
  const premiumPrice = recommendedPrice * 1.2;

  latestCalculation = {
    materialsTotal,
    laborTotal,
    subtotal,
    profitValue,
    complexityValue,
    minimumPrice,
    recommendedPrice,
    premiumPrice
  };

  elements.materialsTotal.textContent = formatMoney(materialsTotal);
  elements.laborTotal.textContent = formatMoney(laborTotal);
  elements.subtotal.textContent = formatMoney(subtotal);
  elements.profitValue.textContent = formatMoney(profitValue);
  elements.complexityValue.textContent = formatMoney(complexityValue);
  elements.minimumPrice.textContent = formatMoney(minimumPrice);
  elements.recommendedPrice.textContent = formatMoney(recommendedPrice);
  elements.recommendedPriceTop.textContent = formatMoney(recommendedPrice);
  elements.premiumPrice.textContent = formatMoney(premiumPrice);
  elements.clientMessage.value = buildClientMessage(recommendedPrice);
}

function buildClientMessage(price) {
  const artName = elements.artName.value.trim();
  const artPart = artName ? ` da arte "${artName}"` : " da arte";
  return `Oi! Fiz o cálculo${artPart} considerando material, tempo de produção, nível de detalhe e acabamento. Para esse trabalho, o valor fica em ${formatMoney(price)}.`;
}

function renderHistory() {
  if (!budgets.length) {
    elements.historyList.innerHTML = emptyState("Nenhum orçamento salvo ainda. Quando salvar um cálculo, ele aparece aqui.");
    return;
  }

  elements.historyList.innerHTML = budgets.map((budget) => `
    <article class="list-item">
      <div class="list-item-head">
        <div>
          <h3>${escapeHtml(budget.artName)}</h3>
          <p>${escapeHtml(budget.clientName || "Cliente não informado")} • ${formatDate(budget.createdAt)}</p>
          <p>Tipo: ${escapeHtml(budget.artType)} • Complexidade: ${complexityLabels[budget.complexity]}</p>
        </div>
        <span class="tag">${formatMoney(budget.result.recommendedPrice)}</span>
      </div>
      <details>
        <summary>Ver detalhes</summary>
        <dl class="history-details">
          <div><dt>Materiais</dt><dd>${formatMoney(budget.result.materialsTotal)}</dd></div>
          <div><dt>Mão de obra</dt><dd>${formatMoney(budget.result.laborTotal)}</dd></div>
          <div><dt>Preço mínimo</dt><dd>${formatMoney(budget.result.minimumPrice)}</dd></div>
          <div><dt>Preço premium</dt><dd>${formatMoney(budget.result.premiumPrice)}</dd></div>
        </dl>
        <p>${escapeHtml(budget.message)}</p>
      </details>
      <button class="danger-button" type="button" data-delete-budget="${budget.id}">Excluir orçamento</button>
    </article>
  `).join("");

  document.querySelectorAll("[data-delete-budget]").forEach((button) => {
    button.addEventListener("click", () => {
      budgets = budgets.filter((budget) => budget.id !== button.dataset.deleteBudget);
      writeStorage(STORAGE_KEYS.budgets, budgets);
      renderHistory();
      showToast("Orçamento excluído.");
    });
  });
}

function emptyState(text) {
  return `<div class="empty-state">${escapeHtml(text)}</div>`;
}

function formatMoney(value) {
  return `${settings.currency} ${Number(value || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    maximumFractionDigits: 3
  });
}

function formatDate(date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(date));
}

function toNumber(value) {
  return Number.parseFloat(String(value).replace(",", ".")) || 0;
}

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => {
    elements.toast.classList.remove("show");
  }, 2200);
}

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {
      // O app continua funcionando mesmo se o navegador bloquear o service worker.
    });
  });
}
