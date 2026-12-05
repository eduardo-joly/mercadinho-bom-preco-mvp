/**
 * Regras de domínio, validação e classificação de alertas do MVP Mercadinho Bom Preço.
 * Compatível com navegador (window.MercadinhoDomain) e Node.js (module.exports).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.MercadinhoDomain = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const FRACTIONAL_UNITS = new Set(["kg", "L"]);

  function sanitizeText(raw, maxLength = 100) {
    return String(raw || "")
      .replace(/[\u0000-\u001F\u007F<>]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, maxLength);
  }

  function parseLocaleNumber(raw) {
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : NaN;
    if (typeof raw !== "string") return NaN;
    const cleaned = raw.trim().replace(/\s+/g, "").replace(",", ".");
    if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return NaN;
    return Number(cleaned);
  }

  function formatMoney(value) {
    return "R$ " + Number(value || 0).toFixed(2).replace(".", ",");
  }

  function daysUntil(isoDate, referenceDate) {
    if (!isoDate) return null;
    const today = referenceDate ? new Date(referenceDate) : new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(isoDate + "T00:00:00");
    if (Number.isNaN(target.getTime())) return null;
    return Math.round((target - today) / (1000 * 60 * 60 * 24));
  }

  function calculateMarginPercent(costPrice, salePrice) {
    if (!Number.isFinite(costPrice) || !Number.isFinite(salePrice) || costPrice <= 0 || salePrice <= 0) {
      return null;
    }
    return Number((((salePrice - costPrice) / costPrice) * 100).toFixed(1));
  }

  function evaluateProductStatus(product, referenceDate) {
    const days = daysUntil(product.expiryDate, referenceDate);
    if (days !== null && days < 0) {
      return { level: "critical", label: "Vencido", icon: "⚠", actionLabel: "Verificar" };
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
      return { level: "critical", label: "Crítico", icon: "!", actionLabel: "Repor" };
    }
    if (product.minStock > 0 && product.quantity <= product.minStock) {
      return { level: "attention", label: "Atenção", icon: "▲", actionLabel: "Repor" };
    }
    return { level: "available", label: "Disponível", icon: "✓", actionLabel: "Editar" };
  }

  function validateProductInput(input, existingProducts = [], editingId = "") {
    const errors = {};
    let barcode = sanitizeText(input.barcode, 14);
    const name = sanitizeText(input.name, 80);
    const category = sanitizeText(input.category, 40);
    const unit = sanitizeText(input.unit, 10);
    const costRaw = String(input.costRaw || "").trim();
    const saleRaw = String(input.saleRaw || "").trim();
    const qtyRaw = String(input.qtyRaw || "").trim();
    const minRaw = String(input.minRaw || "").trim();
    const rawExpiry = String(input.expiryDate || "").trim();
    const expiryDate = /^\d{4}-\d{2}-\d{2}$/.test(rawExpiry) ? rawExpiry : "";

    if (barcode) {
      if (!/^\d{4,14}$/.test(barcode)) {
        errors.barcode = "Informe apenas números (4 a 14 dígitos) ou deixe vazio.";
      } else {
        const duplicate = existingProducts.find((p) => p.barcode === barcode && p.id !== editingId);
        if (duplicate) {
          errors.barcode = `Código já cadastrado para "${duplicate.name}".`;
        }
      }
    } else {
      barcode = "INT" + String(Date.now()).slice(-7);
    }

    if (name.length < 2) {
      errors.name = "Informe o Nome do Produto (mínimo 2 caracteres).";
    }
    if (!category) {
      errors.category = "Selecione uma categoria para o produto.";
    }
    if (!unit) {
      errors.unit = "Selecione a unidade de medida.";
    }

    let costPrice = 0;
    if (costRaw) {
      costPrice = parseLocaleNumber(costRaw);
      if (Number.isNaN(costPrice) || costPrice < 0) {
        errors.cost = "Informe um preço de custo válido (0,00 ou maior).";
      }
    }

    const salePrice = parseLocaleNumber(saleRaw);
    if (Number.isNaN(salePrice) || salePrice <= 0) {
      errors.price = "Informe um Preço de Venda maior que R$ 0,00.";
    }

    const quantity = parseLocaleNumber(qtyRaw);
    if (Number.isNaN(quantity) || quantity < 0) {
      errors.qty = "Informe uma quantidade inicial válida (0 ou maior).";
    } else if (unit && !FRACTIONAL_UNITS.has(unit) && !Number.isInteger(quantity)) {
      errors.qty = "Para esta unidade, informe apenas números inteiros.";
    }

    let minStock = 0;
    if (minRaw) {
      minStock = parseLocaleNumber(minRaw);
      if (Number.isNaN(minStock) || minStock < 0) {
        errors.min = "Estoque mínimo não pode ser negativo.";
      }
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      payload: {
        id: editingId || "p" + Date.now(),
        barcode,
        name,
        category,
        unit,
        costPrice: Number.isNaN(costPrice) ? 0 : costPrice,
        salePrice: Number.isNaN(salePrice) ? 0 : salePrice,
        quantity: Number.isNaN(quantity) ? 0 : quantity,
        minStock: Number.isNaN(minStock) ? 0 : minStock,
        expiryDate,
        notes: sanitizeText(input.notes, 100)
      }
    };
  }

  return {
    FRACTIONAL_UNITS,
    sanitizeText,
    parseLocaleNumber,
    formatMoney,
    daysUntil,
    calculateMarginPercent,
    evaluateProductStatus,
    validateProductInput
  };
});
