/**
 * Camada isolada de persistência local do MVP Mercadinho Bom Preço.
 * Protege contra JSON corrompido, registros inválidos e restrições de armazenamento.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.MercadinhoStorage = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const STORAGE_KEY = "mercadinho_bom_preco_mvp_v1";

  function isValidStoredProduct(item) {
    return (
      Boolean(item) &&
      typeof item === "object" &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      item.name.trim().length > 0 &&
      typeof item.salePrice === "number" &&
      Number.isFinite(item.salePrice) &&
      typeof item.quantity === "number" &&
      Number.isFinite(item.quantity)
    );
  }

  function loadProducts(fallbackProducts, storageEngine) {
    const engine = storageEngine || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!engine) return structuredClone(fallbackProducts);

    try {
      const raw = engine.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(fallbackProducts);
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return structuredClone(fallbackProducts);
      const validItems = parsed.filter(isValidStoredProduct);
      return validItems.length ? validItems : structuredClone(fallbackProducts);
    } catch {
      return structuredClone(fallbackProducts);
    }
  }

  function saveProducts(products, storageEngine) {
    const engine = storageEngine || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!engine || !Array.isArray(products)) return false;

    try {
      engine.setItem(STORAGE_KEY, JSON.stringify(products));
      return true;
    } catch {
      return false;
    }
  }

  return {
    STORAGE_KEY,
    isValidStoredProduct,
    loadProducts,
    saveProducts
  };
});
