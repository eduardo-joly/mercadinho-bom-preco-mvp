const test = require("node:test");
const assert = require("node:assert/strict");

const {
  sanitizeText,
  parseLocaleNumber,
  calculateMarginPercent,
  evaluateProductStatus,
  validateProductInput
} = require("../src/domain.js");
const { loadProducts, saveProducts } = require("../src/storage.js");

test("parseLocaleNumber converte formato brasileiro e rejeita texto invalido", () => {
  assert.equal(parseLocaleNumber("27,90"), 27.9);
  assert.equal(parseLocaleNumber(" 15.5 "), 15.5);
  assert.ok(Number.isNaN(parseLocaleNumber("abc")));
  assert.ok(Number.isNaN(parseLocaleNumber("")));
});

test("calculateMarginPercent calcula margem sobre custo corretamente", () => {
  assert.equal(calculateMarginPercent(20, 26), 30);
  assert.equal(calculateMarginPercent(0, 10), null);
  assert.equal(calculateMarginPercent(10, 0), null);
});

test("evaluateProductStatus classifica Critico, Atencao, Disponivel e Validade", () => {
  const ref = new Date("2026-12-05T00:00:00");

  assert.equal(
    evaluateProductStatus({ quantity: 2, minStock: 8, expiryDate: "2027-10-15" }, ref).label,
    "Crítico"
  );
  assert.equal(
    evaluateProductStatus({ quantity: 6, minStock: 6, expiryDate: "2027-10-15" }, ref).label,
    "Atenção"
  );
  assert.equal(
    evaluateProductStatus({ quantity: 24, minStock: 5, expiryDate: "2027-10-15" }, ref).label,
    "Disponível"
  );
  assert.equal(
    evaluateProductStatus({ quantity: 10, minStock: 5, expiryDate: "2026-12-08" }, ref).label,
    "Vence em 3 dias"
  );
  assert.equal(
    evaluateProductStatus({ quantity: 10, minStock: 5, expiryDate: "2026-12-01" }, ref).label,
    "Vencido"
  );
});

test("validateProductInput exige campos obrigatorios, impede duplicidade e restringe decimais", () => {
  const existing = [{ id: "p1", barcode: "7890000100011", name: "Feijao Ficticio" }];

  const emptyResult = validateProductInput({}, existing);
  assert.equal(emptyResult.valid, false);
  assert.ok(emptyResult.errors.name);
  assert.ok(emptyResult.errors.category);
  assert.ok(emptyResult.errors.unit);
  assert.ok(emptyResult.errors.price);
  assert.ok(emptyResult.errors.qty);

  const dupResult = validateProductInput(
    {
      barcode: "7890000100011",
      name: "Outro Item",
      category: "Mercearia",
      unit: "pct",
      saleRaw: "10,00",
      qtyRaw: "5"
    },
    existing
  );
  assert.equal(dupResult.valid, false);
  assert.ok(dupResult.errors.barcode);

  const nonIntUnitResult = validateProductInput(
    {
      name: "Pacote Teste",
      category: "Mercearia",
      unit: "pct",
      saleRaw: "10,00",
      qtyRaw: "2,5"
    },
    existing
  );
  assert.equal(nonIntUnitResult.valid, false);
  assert.ok(nonIntUnitResult.errors.qty);

  const validKgResult = validateProductInput(
    {
      name: "Tomate Ficticio",
      category: "Hortifrúti",
      unit: "kg",
      costRaw: "4,00",
      saleRaw: "6,50",
      qtyRaw: "12,5",
      minRaw: "3"
    },
    existing
  );
  assert.equal(validKgResult.valid, true);
  assert.ok(validKgResult.payload.barcode.startsWith("INT"));
  assert.equal(validKgResult.payload.quantity, 12.5);
});

test("sanitizeText remove tags HTML e caracteres de controle", () => {
  const cleaned = sanitizeText("  <script>Arroz</script>\u0007 Tipo 1  ", 40);
  assert.equal(cleaned, "scriptArroz/script Tipo 1");
});

test("MercadinhoStorage recupera fallback diante de JSON corrompido e persiste dados validos", () => {
  const fallback = [{ id: "f1", name: "Item Base", salePrice: 10, quantity: 5 }];
  const fakeBrokenStorage = {
    getItem: () => "{json-invalido"
  };
  assert.deepEqual(loadProducts(fallback, fakeBrokenStorage), fallback);

  const memory = new Map();
  const fakeStorage = {
    getItem: (k) => memory.get(k) ?? null,
    setItem: (k, v) => memory.set(k, v)
  };
  assert.equal(saveProducts(fallback, fakeStorage), true);
  assert.deepEqual(loadProducts([], fakeStorage), fallback);
});
