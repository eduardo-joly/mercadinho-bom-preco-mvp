/**
 * Mercadinho Bom Preço — Lógica do MVP (Telas 1, 2 e 3)
 * Todos os dados pré-carregados são exclusivamente fictícios.
 */

(function () {
  "use strict";

  const STORAGE_KEY = "mercadinho_bom_preco_mvp_v1";
  const FRACTIONAL_UNITS = new Set(["kg", "L"]);

  function addDaysIso(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  const DEFAULT_PRODUCTS = [
    {
      id: "p1",
      barcode: "7890000100011",
      name: "Feijão Carioca Modelo 1kg",
      category: "Mercearia",
      unit: "pct",
      costPrice: 6.2,
      salePrice: 8.9,
      quantity: 2,
      minStock: 8,
      expiryDate: addDaysIso(180),
      notes: "Distribuidora Modelo Ltda"
    },
    {
      id: "p2",
      barcode: "7890000100028",
      name: "Leite Integral Exemplo 1L",
      category: "Frios",
      unit: "un",
      costPrice: 3.9,
      salePrice: 5.4,
      quantity: 5,
      minStock: 6,
      expiryDate: addDaysIso(3),
      notes: "Laticínio Fictício S.A."
    },
    {
      id: "p3",
      barcode: "7890000100035",
      name: "Café Torrado Fictício 500g",
      category: "Mercearia",
      unit: "un",
      costPrice: 12.0,
      salePrice: 16.5,
      quantity: 6,
      minStock: 6,
      expiryDate: addDaysIso(240),
      notes: "Torrefação Exemplo"
    },
    {
      id: "p4",
      barcode: "7890000100042",
      name: "Detergente Neutro Teste 500ml",
      category: "Limpeza",
      unit: "un",
      costPrice: 1.8,
      salePrice: 2.9,
      quantity: 18,
      minStock: 6,
      expiryDate: addDaysIso(420),
      notes: "Fornecedor Limpa Bem"
    }
  ];

  const state = {
    authenticatedUser: null,
    currentScreen: "screen-1",
    products: loadProducts(),
    activeFilter: "all",
    searchTerm: "",
    formDirty: false,
    fontStep: 0, // 0 = padrão, 1 = grande, 2 = extra grande
    highContrast: false,
    lastFocusedElement: null
  };

  function loadProducts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_PRODUCTS);
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : structuredClone(DEFAULT_PRODUCTS);
    } catch {
      return structuredClone(DEFAULT_PRODUCTS);
    }
  }

  function saveProducts() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.products));
    } catch {
      // Ignora falhas de armazenamento local em modo restrito
    }
  }

  // Referências DOM
  const screens = {
    "screen-1": document.getElementById("screen-1"),
    "screen-2": document.getElementById("screen-2"),
    "screen-3": document.getElementById("screen-3")
  };

  const loginForm = document.getElementById("login-form");
  const loginUserInput = document.getElementById("login-user");
  const loginPassInput = document.getElementById("login-pass");
  const loginFeedback = document.getElementById("login-feedback");
  const sessionPill = document.getElementById("session-pill");
  const sessionUserLabel = document.getElementById("session-user-label");
  const menuLockHint = document.getElementById("menu-lock-hint");

  const productForm = document.getElementById("product-form");
  const editingIdInput = document.getElementById("editing-product-id");
  const barcodeInput = document.getElementById("prod-barcode");
  const nameInput = document.getElementById("prod-name");
  const categoryInput = document.getElementById("prod-category");
  const unitInput = document.getElementById("prod-unit");
  const costInput = document.getElementById("prod-cost");
  const priceInput = document.getElementById("prod-price");
  const qtyInput = document.getElementById("prod-qty");
  const minInput = document.getElementById("prod-min");
  const expiryInput = document.getElementById("prod-expiry");
  const notesInput = document.getElementById("prod-notes");

  const confirmationBanner = document.getElementById("stock-confirmation-banner");
  const confirmationText = document.getElementById("stock-confirmation-text");
  const stockSearchInput = document.getElementById("stock-search");
  const stockTableBody = document.getElementById("stock-table-body");

  const modalBackdrop = document.getElementById("app-modal");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");

  // Utilitários de formatação e análise
  function parseLocaleNumber(raw) {
    if (typeof raw !== "string") return NaN;
    const cleaned = raw.trim().replace(/\s+/g, "").replace(",", ".");
    if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return NaN;
    return Number(cleaned);
  }

  function formatMoney(value) {
    return "R$ " + Number(value || 0).toFixed(2).replace(".", ",");
  }

  function daysUntil(isoDate) {
    if (!isoDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(isoDate + "T00:00:00");
    return Math.round((target - today) / (1000 * 60 * 60 * 24));
  }

  function evaluateProductStatus(product) {
    const days = daysUntil(product.expiryDate);
    if (days !== null && days < 0) {
      return {
        level: "critical",
        label: "Vencido",
        icon: "⚠",
        actionLabel: "Verificar"
      };
    }
    if (days !== null && days <= 7) {
      return {
        level: "critical",
        label: days === 0 ? "Vence hoje" : `Vence em ${days} dia${days > 1 ? "s" : ""}`,
        icon: "⏱",
        actionLabel: "Verificar"
      };
    }
    if (product.minStock > 0 && product.quantity < product.minStock) {
      return {
        level: "critical",
        label: "Crítico",
        icon: "!",
        actionLabel: "Repor"
      };
    }
    if (product.minStock > 0 && product.quantity <= product.minStock) {
      return {
        level: "attention",
        label: "Atenção",
        icon: "▲",
        actionLabel: "Repor"
      };
    }
    return {
      level: "available",
      label: "Disponível",
      icon: "✓",
      actionLabel: "Editar"
    };
  }

  // Navegação controlada por sessão
  function showScreen(targetId, options = {}) {
    if (targetId !== "screen-1" && !state.authenticatedUser) {
      loginFeedback.textContent = "Autentique-se na Tela 1 antes de acessar o Menu Principal.";
      loginUserInput.focus();
      return;
    }

    Object.entries(screens).forEach(([id, el]) => {
      const isTarget = id === targetId;
      el.classList.toggle("hidden", !isTarget);
      el.classList.toggle("active", isTarget);
    });
    state.currentScreen = targetId;

    if (targetId === "screen-2" && !options.keepForm) {
      resetProductForm();
      nameInput.focus();
    } else if (targetId === "screen-3") {
      if (options.confirmationMessage) {
        confirmationText.textContent = options.confirmationMessage;
        confirmationBanner.classList.remove("hidden");
      } else {
        confirmationBanner.classList.add("hidden");
      }
      renderStockScreen();
    }
  }

  // ==================== TELA 1: LOGIN E MENU ====================
  document.getElementById("btn-toggle-pass").addEventListener("click", (e) => {
    const isPassword = loginPassInput.type === "password";
    loginPassInput.type = isPassword ? "text" : "password";
    e.currentTarget.setAttribute("aria-pressed", String(isPassword));
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const user = loginUserInput.value.trim();
    const pass = loginPassInput.value;

    if (!user || !pass) {
      loginFeedback.textContent = "Informe o Usuário e a Senha para entrar no sistema.";
      (!user ? loginUserInput : loginPassInput).focus();
      return;
    }

    const validDemo = user === "operador.teste" && (pass === "Teste@123" || pass === "123");
    if (!validDemo) {
      loginFeedback.textContent = "Credenciais inválidas. Use a conta fictícia: operador.teste / Teste@123.";
      loginPassInput.focus();
      return;
    }

    loginFeedback.textContent = "";
    state.authenticatedUser = user;
    sessionUserLabel.textContent = `Operador: ${user}`;
    sessionPill.classList.remove("hidden");
    menuLockHint.textContent = "Sessão ativa! Escolha uma rotina abaixo para continuar:";
    document.getElementById("nav-to-register").focus();
  });

  document.getElementById("btn-logout").addEventListener("click", () => {
    state.authenticatedUser = null;
    sessionPill.classList.add("hidden");
    loginForm.reset();
    loginFeedback.textContent = "";
    menuLockHint.textContent = "Autentique-se ao lado para liberar as rotinas comerciais.";
    showScreen("screen-1");
    loginUserInput.focus();
  });

  document.getElementById("nav-to-register").addEventListener("click", () => showScreen("screen-2"));
  document.getElementById("nav-to-stock").addEventListener("click", () => showScreen("screen-3"));
  document.getElementById("nav-to-sale").addEventListener("click", openQuickSaleModal);

  // ==================== TELA 2: CADASTRO DE PRODUTOS ====================
  function clearFieldErrors() {
    productForm.querySelectorAll(".field-error").forEach((el) => {
      el.textContent = "";
    });
    productForm.querySelectorAll(".invalid").forEach((el) => {
      el.classList.remove("invalid");
      el.removeAttribute("aria-invalid");
    });
    document.getElementById("form-global-error").textContent = "";
  }

  function setFieldError(inputEl, errId, message) {
    inputEl.classList.add("invalid");
    inputEl.setAttribute("aria-invalid", "true");
    document.getElementById(errId).textContent = message;
  }

  function resetProductForm() {
    productForm.reset();
    editingIdInput.value = "";
    document.getElementById("warn-margin").textContent = "";
    document.getElementById("warn-expiry").textContent = "";
    clearFieldErrors();
    state.formDirty = false;
  }

  productForm.addEventListener("input", () => {
    state.formDirty = true;
    updateLiveWarnings();
  });

  function updateLiveWarnings() {
    const cost = parseLocaleNumber(costInput.value);
    const sale = parseLocaleNumber(priceInput.value);
    const warnMargin = document.getElementById("warn-margin");
    if (!Number.isNaN(cost) && !Number.isNaN(sale) && sale > 0 && cost >= sale) {
      warnMargin.textContent = "Atenção: o preço de venda está menor ou igual ao preço de custo.";
    } else {
      warnMargin.textContent = "";
    }

    const warnExpiry = document.getElementById("warn-expiry");
    const days = daysUntil(expiryInput.value);
    if (days !== null && days < 0) {
      warnExpiry.textContent = "Atenção: a data informada já está vencida.";
    } else {
      warnExpiry.textContent = "";
    }
  }

  productForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearFieldErrors();

    let firstInvalid = null;
    const markInvalid = (inputEl, errId, msg) => {
      setFieldError(inputEl, errId, msg);
      if (!firstInvalid) firstInvalid = inputEl;
    };

    const editingId = editingIdInput.value;
    let barcode = barcodeInput.value.trim();
    const name = nameInput.value.trim();
    const category = categoryInput.value;
    const unit = unitInput.value;
    const costRaw = costInput.value.trim();
    const saleRaw = priceInput.value.trim();
    const qtyRaw = qtyInput.value.trim();
    const minRaw = minInput.value.trim();
    const expiry = expiryInput.value;
    const notes = notesInput.value.trim();

    if (barcode) {
      if (!/^\d{4,14}$/.test(barcode)) {
        markInvalid(barcodeInput, "err-barcode", "Informe apenas números (4 a 14 dígitos) ou deixe vazio.");
      } else {
        const duplicate = state.products.find((p) => p.barcode === barcode && p.id !== editingId);
        if (duplicate) {
          markInvalid(barcodeInput, "err-barcode", `Código já cadastrado para "${duplicate.name}".`);
        }
      }
    } else {
      barcode = "INT" + String(Date.now()).slice(-7);
    }

    if (name.length < 2) {
      markInvalid(nameInput, "err-name", "Informe o Nome do Produto (mínimo 2 caracteres).");
    }

    if (!category) {
      markInvalid(categoryInput, "err-category", "Selecione uma categoria para o produto.");
    }

    if (!unit) {
      markInvalid(unitInput, "err-unit", "Selecione a unidade de medida.");
    }

    let costPrice = 0;
    if (costRaw) {
      costPrice = parseLocaleNumber(costRaw);
      if (Number.isNaN(costPrice) || costPrice < 0) {
        markInvalid(costInput, "err-cost", "Informe um preço de custo válido (0,00 ou maior).");
      }
    }

    const salePrice = parseLocaleNumber(saleRaw);
    if (Number.isNaN(salePrice) || salePrice <= 0) {
      markInvalid(priceInput, "err-price", "Informe um Preço de Venda maior que R$ 0,00.");
    }

    const quantity = parseLocaleNumber(qtyRaw);
    if (Number.isNaN(quantity) || quantity < 0) {
      markInvalid(qtyInput, "err-qty", "Informe uma quantidade inicial válida (0 ou maior).");
    } else if (unit && !FRACTIONAL_UNITS.has(unit) && !Number.isInteger(quantity)) {
      markInvalid(qtyInput, "err-qty", "Para esta unidade, informe apenas números inteiros.");
    }

    let minStock = 0;
    if (minRaw) {
      minStock = parseLocaleNumber(minRaw);
      if (Number.isNaN(minStock) || minStock < 0) {
        markInvalid(minInput, "err-min", "Estoque mínimo não pode ser negativo.");
      }
    }

    if (firstInvalid) {
      document.getElementById("form-global-error").textContent =
        "Revise os campos destacados antes de salvar o produto.";
      firstInvalid.focus();
      return;
    }

    const payload = {
      id: editingId || "p" + Date.now(),
      barcode,
      name,
      category,
      unit,
      costPrice,
      salePrice,
      quantity,
      minStock,
      expiryDate: expiry,
      notes
    };

    if (editingId) {
      const idx = state.products.findIndex((p) => p.id === editingId);
      if (idx >= 0) state.products[idx] = payload;
    } else {
      state.products.unshift(payload);
    }

    saveProducts();
    state.formDirty = false;
    state.activeFilter = "all";
    showScreen("screen-3", {
      confirmationMessage: `Confirmação: Produto '${payload.name}' ${editingId ? "atualizado" : "cadastrado e incluído"} no estoque com sucesso.`
    });
  });

  document.getElementById("btn-clear-product").addEventListener("click", () => {
    resetProductForm();
    nameInput.focus();
  });

  function requestLeaveScreen2() {
    if (!state.formDirty) {
      showScreen("screen-1");
      return;
    }
    openModal("Descartar alterações?", (body) => {
      const p = document.createElement("p");
      p.textContent = "Existem dados digitados e não salvos. Deseja descartar e voltar ao Menu Principal?";
      const actions = document.createElement("div");
      actions.className = "form-actions";

      const confirmBtn = document.createElement("button");
      confirmBtn.type = "button";
      confirmBtn.className = "btn btn-outline-orange";
      confirmBtn.textContent = "Descartar e Voltar";
      confirmBtn.addEventListener("click", () => {
        closeModal();
        resetProductForm();
        showScreen("screen-1");
      });

      const keepBtn = document.createElement("button");
      keepBtn.type = "button";
      keepBtn.className = "btn btn-green";
      keepBtn.textContent = "Continuar Editando";
      keepBtn.addEventListener("click", closeModal);

      actions.append(confirmBtn, keepBtn);
      body.append(p, actions);
    });
  }

  document.getElementById("btn-cancel-product").addEventListener("click", requestLeaveScreen2);

  document.querySelectorAll('[data-action="back-to-menu"]').forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.currentScreen === "screen-2") {
        requestLeaveScreen2();
      } else {
        showScreen("screen-1");
      }
    });
  });

  // ==================== TELA 3: CONSULTAR ESTOQUE E ALERTAS ====================
  function renderStockScreen() {
    const counts = { critical: 0, attention: 0, available: 0 };
    const enriched = state.products.map((product) => {
      const status = evaluateProductStatus(product);
      counts[status.level] += 1;
      return { product, status };
    });

    document.getElementById("count-critical").textContent =
      `${counts.critical} Crítico${counts.critical === 1 ? "" : "s"}`;
    document.getElementById("count-attention").textContent = `${counts.attention} Em Atenção`;
    document.getElementById("count-available").textContent =
      `${counts.available} Disponíve${counts.available === 1 ? "l" : "is"}`;

    document.querySelectorAll(".pill-btn").forEach((pill) => {
      pill.classList.toggle("active", pill.dataset.filter === state.activeFilter);
    });

    const term = state.searchTerm.toLowerCase();
    const filtered = enriched.filter(({ product, status }) => {
      const matchesFilter = state.activeFilter === "all" || status.level === state.activeFilter;
      const matchesTerm =
        !term ||
        product.name.toLowerCase().includes(term) ||
        product.barcode.toLowerCase().includes(term) ||
        product.category.toLowerCase().includes(term);
      return matchesFilter && matchesTerm;
    });

    stockTableBody.replaceChildren();

    if (!filtered.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 6;
      td.textContent = "Nenhum produto encontrado para o filtro selecionado.";
      tr.appendChild(td);
      stockTableBody.appendChild(tr);
      return;
    }

    filtered.forEach(({ product, status }) => {
      const tr = document.createElement("tr");

      const tdName = document.createElement("td");
      const strongName = document.createElement("strong");
      strongName.textContent = product.name;
      const codeSub = document.createElement("div");
      codeSub.className = "field-hint";
      codeSub.textContent = `Cód.: ${product.barcode}`;
      tdName.append(strongName, codeSub);

      const tdCat = document.createElement("td");
      tdCat.textContent = product.category;

      const tdQty = document.createElement("td");
      tdQty.textContent = `${product.quantity} / ${product.minStock} ${product.unit}`;

      const tdPrice = document.createElement("td");
      tdPrice.textContent = formatMoney(product.salePrice);

      const tdStatus = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = `status-badge ${
        status.level === "critical"
          ? "badge-critical"
          : status.level === "attention"
          ? "badge-attention"
          : "badge-ok"
      }`;
      const sym = document.createElement("span");
      sym.setAttribute("aria-hidden", "true");
      sym.textContent = status.icon;
      const txt = document.createElement("span");
      txt.textContent = status.label;
      badge.append(sym, txt);
      tdStatus.appendChild(badge);

      const tdAction = document.createElement("td");
      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = "btn-table";
      actionBtn.textContent = status.actionLabel;
      actionBtn.setAttribute("aria-label", `${status.actionLabel} ${product.name}`);
      actionBtn.addEventListener("click", () => handleRowAction(product, status.actionLabel));
      tdAction.appendChild(actionBtn);

      tr.append(tdName, tdCat, tdQty, tdPrice, tdStatus, tdAction);
      stockTableBody.appendChild(tr);
    });
  }

  function handleRowAction(product, actionLabel) {
    if (actionLabel === "Editar") {
      loadProductIntoForm(product);
      return;
    }
    if (actionLabel === "Repor") {
      openRestockModal(product);
      return;
    }
    openVerifyModal(product);
  }

  function loadProductIntoForm(product) {
    showScreen("screen-2", { keepForm: true });
    resetProductForm();
    editingIdInput.value = product.id;
    barcodeInput.value = product.barcode;
    nameInput.value = product.name;
    categoryInput.value = product.category;
    unitInput.value = product.unit;
    costInput.value = product.costPrice ? String(product.costPrice).replace(".", ",") : "";
    priceInput.value = String(product.salePrice).replace(".", ",");
    qtyInput.value = String(product.quantity).replace(".", ",");
    minInput.value = product.minStock ? String(product.minStock).replace(".", ",") : "";
    expiryInput.value = product.expiryDate || "";
    notesInput.value = product.notes || "";
    state.formDirty = false;
    nameInput.focus();
  }

  function openRestockModal(product) {
    openModal(`Repor Estoque — ${product.name}`, (body) => {
      const info = document.createElement("p");
      info.textContent = `Estoque atual: ${product.quantity} ${product.unit} (mínimo recomendado: ${product.minStock} ${product.unit}).`;

      const group = document.createElement("div");
      group.className = "field-group";
      const label = document.createElement("label");
      label.setAttribute("for", "restock-qty");
      label.textContent = `Quantidade a adicionar (${product.unit})`;
      const input = document.createElement("input");
      input.type = "number";
      input.id = "restock-qty";
      input.min = "1";
      input.step = FRACTIONAL_UNITS.has(product.unit) ? "0.5" : "1";
      input.value = String(Math.max(1, product.minStock - product.quantity + 5));
      group.append(label, input);

      const err = document.createElement("small");
      err.className = "field-error";

      const actions = document.createElement("div");
      actions.className = "form-actions";
      const confirmBtn = document.createElement("button");
      confirmBtn.type = "button";
      confirmBtn.className = "btn btn-green";
      confirmBtn.textContent = "Confirmar Reposição";
      confirmBtn.addEventListener("click", () => {
        const addVal = Number(input.value);
        if (!Number.isFinite(addVal) || addVal <= 0) {
          err.textContent = "Informe uma quantidade positiva para repor.";
          input.focus();
          return;
        }
        product.quantity = Number((product.quantity + addVal).toFixed(2));
        saveProducts();
        closeModal();
        showScreen("screen-3", {
          confirmationMessage: `Confirmação: Estoque de '${product.name}' atualizado para ${product.quantity} ${product.unit}.`
        });
      });

      actions.appendChild(confirmBtn);
      body.append(info, group, err, actions);
    });
  }

  function openVerifyModal(product) {
    openModal(`Verificar Lote — ${product.name}`, (body) => {
      const p1 = document.createElement("p");
      p1.textContent = `Validade registrada: ${product.expiryDate || "Não informada"} | Quantidade: ${product.quantity} ${product.unit}.`;
      const p2 = document.createElement("p");
      p2.textContent = "Decisão sugerida: priorizar exposição na frente da prateleira ou editar os dados do lote.";

      const actions = document.createElement("div");
      actions.className = "form-actions";
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-primary-navy";
      editBtn.textContent = "Editar Lote na Tela 2";
      editBtn.addEventListener("click", () => {
        closeModal();
        loadProductIntoForm(product);
      });
      actions.appendChild(editBtn);
      body.append(p1, p2, actions);
    });
  }

  function openQuickSaleModal() {
    if (!state.authenticatedUser) {
      loginFeedback.textContent = "Autentique-se na Tela 1 antes de registrar uma venda.";
      loginUserInput.focus();
      return;
    }

    openModal("Registrar Venda Rápida (Simulação)", (body) => {
      const available = state.products.filter((p) => p.quantity > 0);
      if (!available.length) {
        const p = document.createElement("p");
        p.textContent = "Não há itens com saldo disponível em estoque no momento.";
        body.appendChild(p);
        return;
      }

      const g1 = document.createElement("div");
      g1.className = "field-group";
      const l1 = document.createElement("label");
      l1.setAttribute("for", "sale-prod");
      l1.textContent = "Produto";
      const select = document.createElement("select");
      select.id = "sale-prod";
      available.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = `${p.name} (${p.quantity} ${p.unit} — ${formatMoney(p.salePrice)})`;
        select.appendChild(opt);
      });
      g1.append(l1, select);

      const g2 = document.createElement("div");
      g2.className = "field-group";
      const l2 = document.createElement("label");
      l2.setAttribute("for", "sale-qty");
      l2.textContent = "Quantidade vendida";
      const qty = document.createElement("input");
      qty.type = "number";
      qty.id = "sale-qty";
      qty.min = "1";
      qty.value = "1";
      g2.append(l2, qty);

      const err = document.createElement("small");
      err.className = "field-error";

      const actions = document.createElement("div");
      actions.className = "form-actions";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-orange";
      btn.textContent = "Confirmar Saída";
      btn.addEventListener("click", () => {
        const prod = state.products.find((p) => p.id === select.value);
        const amount = Number(qty.value);
        if (!prod || !Number.isFinite(amount) || amount <= 0 || amount > prod.quantity) {
          err.textContent = `Informe uma quantidade válida até o saldo disponível (${prod ? prod.quantity : 0}).`;
          qty.focus();
          return;
        }
        prod.quantity = Number((prod.quantity - amount).toFixed(2));
        saveProducts();
        closeModal();
        showScreen("screen-3", {
          confirmationMessage: `Venda simulada registrada: -${amount} ${prod.unit} de '${prod.name}'. Saldo atual: ${prod.quantity} ${prod.unit}.`
        });
      });

      actions.appendChild(btn);
      body.append(g1, g2, err, actions);
    });
  }

  stockSearchInput.addEventListener("input", (e) => {
    state.searchTerm = e.target.value;
    renderStockScreen();
  });

  document.querySelectorAll(".pill-btn, [data-filter-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeFilter = btn.dataset.filter || btn.dataset.filterBtn || "all";
      renderStockScreen();
    });
  });

  document.getElementById("btn-t3-new").addEventListener("click", () => showScreen("screen-2"));
  document.getElementById("btn-t3-sale").addEventListener("click", openQuickSaleModal);
  document.getElementById("btn-t3-refresh").addEventListener("click", renderStockScreen);

  // ==================== MODAL E ACESSIBILIDADE ====================
  function openModal(title, renderBody) {
    state.lastFocusedElement = document.activeElement;
    modalTitle.textContent = title;
    modalBody.replaceChildren();
    renderBody(modalBody);
    modalBackdrop.classList.remove("hidden");
    const firstFocusable = modalBackdrop.querySelector("input, select, button");
    if (firstFocusable) firstFocusable.focus();
  }

  function closeModal() {
    modalBackdrop.classList.add("hidden");
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  document.getElementById("modal-close").addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modalBackdrop.classList.contains("hidden")) {
      closeModal();
    }
  });

  document.getElementById("btn-a11y-font").addEventListener("click", (e) => {
    state.fontStep = (state.fontStep + 1) % 3;
    document.body.classList.toggle("font-large", state.fontStep === 1);
    document.body.classList.toggle("font-xlarge", state.fontStep === 2);
    e.currentTarget.setAttribute("aria-pressed", String(state.fontStep > 0));
  });

  document.getElementById("btn-a11y-contrast").addEventListener("click", (e) => {
    state.highContrast = !state.highContrast;
    document.body.classList.toggle("high-contrast", state.highContrast);
    e.currentTarget.setAttribute("aria-pressed", String(state.highContrast));
  });

  document.getElementById("btn-a11y-keyboard").addEventListener("click", () => {
    openModal("Atalhos e Navegação por Teclado", (body) => {
      const list = document.createElement("ul");
      const items = [
        "Tab: avança para o próximo campo, botão ou filtro.",
        "Shift + Tab: retorna ao controle anterior.",
        "Enter: confirma formulários ou aciona o botão em foco.",
        "Espaço: seleciona listas ou alterna controles.",
        "Esc: fecha janelas modais abertas."
      ];
      items.forEach((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        list.appendChild(li);
      });
      body.appendChild(list);
    });
  });
})();
