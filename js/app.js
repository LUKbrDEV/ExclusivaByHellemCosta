// =========================================================
// EXCLUSIVA - By Hellem Costa | Vitrine, Detalhes, Checkout & Admin
// =========================================================

const STORAGE_KEYS = {
  PRODUCTS: 'exclusiva_hc_products_v2',
  DEPARTMENTS: 'exclusiva_hc_departments_v2',
  CART: 'exclusiva_hc_cart_v2',
  SETTINGS: 'exclusiva_hc_settings_v2',
  ADMIN_AUTH: 'exclusiva_hc_admin_logged_v2'
};

// Estado Principal
let products = [];
let departments = [];
let cart = [];
let settings = {
  whatsapp: '5538999999999',
  checkoutUrl: '',
  adminPassword: 'admin123',
  freeShippingMin: 350,
  shippingLocal: 10,
  shippingState: 19.9,
  shippingSoutheast: 24.9,
  shippingOther: 34.9
};

// Estado de UI
const cardPhotoIndexes = {};
let activeDepartmentFilter = '';
let activeSizeFilter = '';
let draftPhotos = [];

// Estado do Modal de Detalhes do Produto
let detailState = {
  product: null,
  photoIndex: 0,
  selectedSize: '',
  qty: 1
};

// Itens que vão para o Checkout Direto (pode ser 1 item direto ou toda a sacola)
let checkoutItems = [];

// Estado do Frete Calculado no Checkout
let currentShipping = {
  calculated: false,
  cost: 0,
  label: 'Informe o CEP para calcular',
  estimate: ''
};

// Controle de busca de CEP
let lastSearchedCep = '';
let cepDebounceTimer = null;

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  renderDepartmentsUI();
  populateBrandFilter();
  renderFeaturedProducts();
  renderProducts();
  renderCart();
  bindEvents();
  handleMercadoPagoReturn();
});

function handleMercadoPagoReturn() {
  const params = new URLSearchParams(window.location.search);
  const mpStatus = params.get('mp_status');
  if (!mpStatus) return;

  if (mpStatus === 'approved') {
    showToast('Pagamento aprovado! Seu pedido foi recebido.');
  } else if (mpStatus === 'pending') {
    showToast('Pagamento pendente de confirmação.');
  } else if (mpStatus === 'failure') {
    showToast('Pagamento não concluído. Você pode tentar novamente.');
  }

  params.delete('mp_status');
  const cleanQuery = params.toString();
  const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`;
  window.history.replaceState({}, '', cleanUrl);
}

function loadState() {
  try {
    const savedDepts = localStorage.getItem(STORAGE_KEYS.DEPARTMENTS);
    departments = savedDepts ? JSON.parse(savedDepts) : [...INITIAL_DEPARTMENTS];
    if (!savedDepts) saveDepartments();

    const savedProducts = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    products = savedProducts ? JSON.parse(savedProducts) : [...INITIAL_PRODUCTS];
    if (!savedProducts) saveProducts();

    const savedCart = localStorage.getItem(STORAGE_KEYS.CART);
    cart = savedCart ? JSON.parse(savedCart) : [];

    const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (savedSettings) {
      settings = { ...settings, ...JSON.parse(savedSettings) };
    }
  } catch (err) {
    console.error('Erro ao carregar dados:', err);
    departments = [...INITIAL_DEPARTMENTS];
    products = [...INITIAL_PRODUCTS];
  }
}

function saveProducts() {
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
}

function saveDepartments() {
  localStorage.setItem(STORAGE_KEYS.DEPARTMENTS, JSON.stringify(departments));
}

function saveCart() {
  localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
}

function saveSettings() {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

function formatBRL(value) {
  return Number(value).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

let toastTimer;
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 3200);
}

// =========================================================
// Departamentos & Filtros
// =========================================================

function renderDepartmentsUI() {
  // 1. Barra superior de abas rápidas
  const tabsEl = document.getElementById('departmentTabs');
  tabsEl.innerHTML = `
    <button type="button" class="dept-tab ${activeDepartmentFilter === '' ? 'active' : ''}" data-dept="">Todos</button>
    ${departments.map(dept => `
      <button type="button" class="dept-tab ${activeDepartmentFilter === dept ? 'active' : ''}" data-dept="${escapeHtml(dept)}">
        ${escapeHtml(dept)}
      </button>
    `).join('')}
  `;

  // 2. Select de filtro na vitrine
  const filterSelect = document.getElementById('filterDepartment');
  filterSelect.innerHTML = '<option value="">Todos os Departamentos</option>' +
    departments.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
  filterSelect.value = activeDepartmentFilter;

  // 3. Select no formulário Admin
  const adminSelect = document.getElementById('prodDepartment');
  const currentAdminVal = adminSelect.value;
  adminSelect.innerHTML = departments.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
  if (departments.includes(currentAdminVal)) adminSelect.value = currentAdminVal;

  // 4. Tags no gerenciador de departamentos do Admin
  const adminTagsEl = document.getElementById('adminDepartmentsList');
  adminTagsEl.innerHTML = departments.map((dept, idx) => `
    <span class="dept-admin-tag">
      ${escapeHtml(dept)}
      <button type="button" data-remove-dept="${idx}" title="Remover departamento">&times;</button>
    </span>
  `).join('');

  // Atualiza título da seção
  const heading = document.getElementById('currentDeptHeading');
  heading.textContent = activeDepartmentFilter || 'Todos os Departamentos';
}

function populateBrandFilter() {
  const select = document.getElementById('filterBrand');
  const currentVal = select.value;
  const brands = [...new Set(products.map(p => p.brand.trim()).filter(Boolean))].sort();

  select.innerHTML = '<option value="">Todas as Marcas</option>';
  brands.forEach(brand => {
    const opt = document.createElement('option');
    opt.value = brand;
    opt.textContent = brand;
    select.appendChild(opt);
  });
  select.value = brands.includes(currentVal) ? currentVal : '';
}

function getPromoBadgeClass(tag) {
  if (!tag) return '';
  if (tag === 'Promoção Relâmpago') return 'promo-flash';
  if (tag === 'Queima de Estoque') return 'promo-clearance';
  if (tag === 'Lançamento' || tag === 'Exclusivo') return 'promo-launch';
  return 'promo-default';
}

function createProductCardHTML(prod) {
  const photos = prod.images && prod.images.length ? prod.images : ['https://via.placeholder.com/600x650?text=EXCLUSIVA'];
  const currentIdx = cardPhotoIndexes[prod.id] || 0;
  const safeIdx = currentIdx >= photos.length ? 0 : currentIdx;
  const hasMultiple = photos.length > 1;

  const stockBadge = prod.inStock
    ? `<span class="stock-pill in-stock">Em estoque (${prod.stockQty} un.)</span>`
    : `<span class="stock-pill on-order">Por pedido</span>`;

  return `
    <article class="product-card" data-id="${prod.id}">
      <div class="card-media">
        <img src="${photos[safeIdx]}" alt="${escapeHtml(prod.name)}" />
        ${prod.promoTag ? `<span class="promo-tag ${getPromoBadgeClass(prod.promoTag)}">${escapeHtml(prod.promoTag)}</span>` : ''}
        ${hasMultiple ? `<span class="card-photo-count">${safeIdx + 1}/${photos.length}</span>` : ''}
        ${hasMultiple ? `
          <button type="button" class="card-arrow prev" data-card-nav="prev" aria-label="Foto anterior">&#8249;</button>
          <button type="button" class="card-arrow next" data-card-nav="next" aria-label="Próxima foto">&#8250;</button>
          <div class="card-dots">
            ${photos.map((_, idx) => `
              <button type="button" class="card-dot ${idx === safeIdx ? 'active' : ''}" data-card-dot="${idx}"></button>
            `).join('')}
          </div>
        ` : ''}
      </div>

      <div class="card-body">
        <div class="card-meta-top">
          <span class="product-brand">${escapeHtml(prod.brand)}</span>
          <span class="card-dept-label">${escapeHtml(prod.department || 'Geral')}</span>
        </div>

        <h3 class="product-title">${escapeHtml(prod.name)}</h3>

        <div class="card-status-row">
          ${stockBadge}
          <span class="delivery-pill">&bull; ${escapeHtml(prod.deliveryTime || 'Consultar prazo')}</span>
        </div>

        <div class="price-row">
          ${prod.oldPrice && Number(prod.oldPrice) > Number(prod.price) ? `<span class="old-price">${formatBRL(prod.oldPrice)}</span>` : ''}
          <span class="product-price">${formatBRL(prod.price)}</span>
        </div>

        <div class="card-sizes-preview">
          ${prod.sizes.map(s => `<span class="mini-size-tag">${s}</span>`).join('')}
        </div>

        <button type="button" class="card-open-btn">Ver Oferta &amp; Comprar</button>
      </div>
    </article>
  `;
}

// Renderiza Seção de Destaques da Tela Inicial
function renderFeaturedProducts() {
  const section = document.getElementById('destaques');
  const grid = document.getElementById('featuredGrid');
  const featuredList = products.filter(p => p.featured);

  if (featuredList.length === 0) {
    section.classList.add('hidden');
    return;
  }

  section.classList.remove('hidden');
  grid.innerHTML = featuredList.map(createProductCardHTML).join('');
}

// Filtragem da Vitrine Geral
function getFilteredProducts() {
  const query = document.getElementById('filterSearch').value.trim().toLowerCase();
  const brand = document.getElementById('filterBrand').value;
  const stockFilter = document.getElementById('filterStockStatus').value;
  const sort = document.getElementById('filterSort').value;

  let filtered = products.filter(prod => {
    const matchQuery =
      !query ||
      prod.name.toLowerCase().includes(query) ||
      prod.brand.toLowerCase().includes(query) ||
      (prod.department && prod.department.toLowerCase().includes(query)) ||
      (prod.description && prod.description.toLowerCase().includes(query));

    const matchDept = !activeDepartmentFilter || prod.department === activeDepartmentFilter;
    const matchBrand = !brand || prod.brand === brand;
    const matchSize = !activeSizeFilter || prod.sizes.includes(activeSizeFilter);
    const matchStock =
      !stockFilter ||
      (stockFilter === 'in-stock' && prod.inStock) ||
      (stockFilter === 'on-order' && !prod.inStock);

    return matchQuery && matchDept && matchBrand && matchSize && matchStock;
  });

  if (sort === 'price-asc') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sort === 'price-desc') {
    filtered.sort((a, b) => b.price - a.price);
  }

  return filtered;
}

function renderProducts() {
  const grid = document.getElementById('productsGrid');
  const emptyState = document.getElementById('emptyState');
  const resultsCount = document.getElementById('resultsCount');
  const list = getFilteredProducts();

  resultsCount.textContent = `${list.length} ${list.length === 1 ? 'modelo' : 'modelos'}`;

  if (list.length === 0) {
    grid.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  grid.innerHTML = list.map(createProductCardHTML).join('');
}

// =========================================================
// Modal de Detalhes do Produto & Ações de Venda
// =========================================================

function openProductDetail(productId) {
  const prod = products.find(p => p.id === productId);
  if (!prod) return;

  detailState = {
    product: prod,
    photoIndex: cardPhotoIndexes[productId] || 0,
    selectedSize: prod.sizes.length === 1 ? prod.sizes[0] : '',
    qty: 1
  };

  updateProductDetailUI();
  document.getElementById('productDetailModal').classList.remove('hidden');
}

function updateProductDetailUI() {
  const { product, photoIndex, selectedSize, qty } = detailState;
  if (!product) return;

  const photos = product.images && product.images.length ? product.images : ['https://via.placeholder.com/600x650?text=EXCLUSIVA'];
  const safeIdx = photoIndex >= photos.length ? 0 : photoIndex;

  document.getElementById('detailMainImg').src = photos[safeIdx];

  const promoBadge = document.getElementById('detailPromoBadge');
  if (product.promoTag) {
    promoBadge.textContent = product.promoTag;
    promoBadge.classList.remove('hidden');
  } else {
    promoBadge.classList.add('hidden');
  }

  document.getElementById('detailThumbs').innerHTML = photos.map((src, idx) => `
    <img src="${src}" class="gallery-thumb ${idx === safeIdx ? 'active' : ''}" data-detail-thumb="${idx}" alt="Foto ${idx + 1}" />
  `).join('');

  document.getElementById('detailDepartment').textContent = product.department || 'Calçados';
  document.getElementById('detailBrand').textContent = product.brand;
  document.getElementById('detailTitle').textContent = product.name;

  const oldPriceEl = document.getElementById('detailOldPrice');
  if (product.oldPrice && Number(product.oldPrice) > Number(product.price)) {
    oldPriceEl.textContent = formatBRL(product.oldPrice);
    oldPriceEl.classList.remove('hidden');
  } else {
    oldPriceEl.classList.add('hidden');
  }
  document.getElementById('detailPrice').textContent = formatBRL(product.price);

  // Estoque e Prazo
  const stockRow = document.getElementById('detailStockRow');
  if (product.inStock) {
    stockRow.innerHTML = `<span class="stock-pill in-stock">Em estoque</span> <span><strong>${product.stockQty} ${product.stockQty === 1 ? 'unidade disponível' : 'unidades disponíveis'}</strong></span>`;
  } else {
    stockRow.innerHTML = `<span class="stock-pill on-order">Por pedido</span> <span>Produção / Encomenda exclusiva sob demanda</span>`;
  }

  document.getElementById('detailDeliveryRow').innerHTML = `
    <strong>Prazo de entrega:</strong> <span>${escapeHtml(product.deliveryTime || 'A combinar')}</span>
  `;

  document.getElementById('detailDesc').textContent = product.description || 'Modelo exclusivo selecionado pela curadoria Hellem Costa.';

  // Tamanhos
  document.getElementById('detailSizesGrid').innerHTML = product.sizes.map(size => `
    <button type="button" class="detail-size-btn ${selectedSize === size ? 'selected' : ''}" data-detail-size="${size}">
      ${size}
    </button>
  `).join('');

  // Quantidade
  document.getElementById('detailQtyVal').textContent = qty;
  const hintEl = document.getElementById('detailMaxStockHint');
  hintEl.textContent = product.inStock ? `(Máx. ${product.stockQty} em estoque)` : '(Sob encomenda)';
}

function validateDetailSelection() {
  if (!detailState.selectedSize) {
    showToast('Por favor, selecione uma numeração primeiro.');
    return false;
  }
  return true;
}

// =========================================================
// Sacola de Compras, Cálculo de Frete & Checkout Direto
// =========================================================

function addItemToCart(product, size, qty = 1) {
  const existing = cart.find(item => item.productId === product.id && item.size === size);
  const maxAllowed = product.inStock ? Number(product.stockQty) : 99;

  if (existing) {
    existing.qty = Math.min(maxAllowed, existing.qty + qty);
  } else {
    cart.push({
      productId: product.id,
      name: product.name,
      brand: product.brand,
      price: product.price,
      size,
      inStock: product.inStock,
      deliveryTime: product.deliveryTime,
      image: product.images[0] || '',
      qty: Math.min(maxAllowed, qty)
    });
  }

  saveCart();
  renderCart();
}

function renderCart() {
  const container = document.getElementById('cartItems');
  const badge = document.getElementById('cartBadge');
  const subtotalEl = document.getElementById('cartSubtotal');

  const totalItems = cart.reduce((acc, item) => acc + item.qty, 0);
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);

  badge.textContent = totalItems;
  subtotalEl.textContent = formatBRL(subtotal);

  if (cart.length === 0) {
    container.innerHTML = '<p style="color: var(--text-muted); text-align:center; margin-top:40px;">Sua sacola está vazia.</p>';
    return;
  }

  container.innerHTML = cart.map((item, idx) => `
    <div class="cart-item">
      <img src="${item.image}" alt="${escapeHtml(item.name)}" />
      <div class="cart-item-info">
        <div class="cart-item-title">${escapeHtml(item.name)}</div>
        <div class="cart-item-meta">
          ${escapeHtml(item.brand)} &bull; Tam. <strong>${item.size}</strong><br/>
          <span>${item.inStock ? 'Pronta entrega' : 'Por pedido'} &bull; ${escapeHtml(item.deliveryTime || '')}</span>
        </div>
        <div class="cart-item-actions">
          <div class="qty-control">
            <button type="button" data-cart-action="dec" data-idx="${idx}">-</button>
            <span>${item.qty}</span>
            <button type="button" data-cart-action="inc" data-idx="${idx}">+</button>
          </div>
          <strong>${formatBRL(item.price * item.qty)}</strong>
        </div>
      </div>
    </div>
  `).join('');
}

function setCepStatus(message, type = '') {
  const el = document.getElementById('chkCepStatus');
  if (!el) return;
  if (!message) {
    el.textContent = '';
    el.className = 'cep-status-msg hidden';
    return;
  }
  el.textContent = message;
  el.className = `cep-status-msg ${type}`;
}

function formatCepInput(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function normalizeCityName(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function calculateShippingForDestination({ cepDigits = '', city = '', state = '' } = {}) {
  const subtotal = checkoutItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalPairs = Math.max(1, checkoutItems.reduce((sum, item) => sum + (Number(item.qty) || 1), 0));
  const cleanCep = String(cepDigits || '').replace(/\D/g, '');
  const uf = String(state || '').trim().toUpperCase();
  const normalizedCity = normalizeCityName(city);

  if (cleanCep.length !== 8 && uf.length !== 2) {
    currentShipping = {
      calculated: false,
      cost: 0,
      label: 'Informe o CEP para calcular',
      estimate: ''
    };
    renderCheckoutSummary();
    return currentShipping;
  }

  const freeMin = Number(settings.freeShippingMin) || 0;
  if (freeMin > 0 && subtotal >= freeMin) {
    currentShipping = {
      calculated: true,
      cost: 0,
      label: 'Frete Grátis',
      estimate: uf === 'MG' ? '1 a 4 dias úteis' : '3 a 8 dias úteis'
    };
    renderCheckoutSummary();
    return currentShipping;
  }

  // Adicional discreto por par extra acima de 1 par (R$ 4,00 por par adicional)
  const extraPairsCost = totalPairs > 1 ? (totalPairs - 1) * 4 : 0;

  let baseCost = Number(settings.shippingOther ?? 34.9);
  let label = 'Entrega Nacional';
  let estimate = '5 a 10 dias úteis';

  const isLocalParacatu =
    normalizedCity === 'paracatu' ||
    cleanCep.startsWith('3860');

  if (isLocalParacatu) {
    baseCost = Number(settings.shippingLocal ?? 10);
    label = 'Entrega Local (Paracatu)';
    estimate = 'Até 1 dia útil';
  } else if (uf === 'MG') {
    baseCost = Number(settings.shippingState ?? 19.9);
    label = 'Entrega Minas Gerais (MG)';
    estimate = '2 a 5 dias úteis';
  } else if (['SP', 'RJ', 'ES', 'DF', 'GO'].includes(uf)) {
    baseCost = Number(settings.shippingSoutheast ?? 24.9);
    label = `Entrega Regional (${uf})`;
    estimate = '3 a 6 dias úteis';
  } else if (uf) {
    label = `Entrega Nacional (${uf})`;
  }

  const finalCost = Number((baseCost + (isLocalParacatu ? 0 : extraPairsCost)).toFixed(2));

  currentShipping = {
    calculated: true,
    cost: finalCost,
    label,
    estimate
  };

  renderCheckoutSummary();
  return currentShipping;
}

function renderCheckoutSummary() {
  const summaryBox = document.getElementById('checkoutSummaryBox');
  if (!summaryBox) return;

  const subtotal = checkoutItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shippingCost = currentShipping.calculated ? currentShipping.cost : 0;
  const grandTotal = subtotal + shippingCost;

  let shippingValueHTML = '<span style="color: var(--text-muted); font-size: 0.84rem;">Informe o CEP</span>';
  if (currentShipping.calculated) {
    shippingValueHTML = currentShipping.cost === 0
      ? '<strong style="color: var(--green-stock);">GRÁTIS</strong>'
      : `<strong>${formatBRL(currentShipping.cost)}</strong>`;
  }

  const shippingSubLabel = currentShipping.calculated && currentShipping.estimate
    ? ` (${escapeHtml(currentShipping.label)} &bull; ${escapeHtml(currentShipping.estimate)})`
    : '';

  summaryBox.innerHTML = `
    ${checkoutItems.map(item => `
      <div class="checkout-summary-line">
        <span>${item.qty}x ${escapeHtml(item.name)} (Tam. ${item.size}) — <em>${item.inStock ? 'Estoque' : 'Por pedido'}</em></span>
        <strong>${formatBRL(item.price * item.qty)}</strong>
      </div>
    `).join('')}
    <div class="checkout-summary-line" style="border-top: 1px dashed var(--border); padding-top: 8px; margin-top: 6px;">
      <span>Subtotal</span>
      <strong>${formatBRL(subtotal)}</strong>
    </div>
    <div class="checkout-summary-line">
      <span>Frete${shippingSubLabel}</span>
      ${shippingValueHTML}
    </div>
    <div class="checkout-summary-total">
      <span>Total com Frete</span>
      <span>${formatBRL(grandTotal)}</span>
    </div>
  `;
}

async function lookupCepAddress(rawCep, { force = false } = {}) {
  const cepDigits = String(rawCep || '').replace(/\D/g, '');
  if (cepDigits.length !== 8) {
    if (cepDigits.length === 0) {
      setCepStatus('');
      lastSearchedCep = '';
      calculateShippingForDestination({});
    }
    return;
  }

  if (!force && cepDigits === lastSearchedCep) {
    calculateShippingForDestination({
      cepDigits,
      city: document.getElementById('chkCity')?.value || '',
      state: document.getElementById('chkState')?.value || ''
    });
    return;
  }

  lastSearchedCep = cepDigits;

  const streetInput = document.getElementById('chkStreet');
  const neighborhoodInput = document.getElementById('chkNeighborhood');
  const cityInput = document.getElementById('chkCity');
  const stateInput = document.getElementById('chkState');
  const numberInput = document.getElementById('chkNumber');

  setCepStatus('Buscando endereço e calculando frete...');

  try {
    const res = await fetch(`https://viacep.com.br/ws/${cepDigits}/json/`);
    if (!res.ok) throw new Error('Falha na consulta do CEP');
    const data = await res.json();

    if (data.erro) {
      setCepStatus('CEP não encontrado. Preencha os campos e a UF para calcular o frete.', 'error');
      calculateShippingForDestination({
        cepDigits,
        city: cityInput?.value || '',
        state: stateInput?.value || ''
      });
      return;
    }

    if (streetInput && data.logradouro) streetInput.value = data.logradouro;
    if (neighborhoodInput && data.bairro) neighborhoodInput.value = data.bairro;
    if (cityInput && data.localidade) cityInput.value = data.localidade;
    if (stateInput && data.uf) stateInput.value = data.uf.toUpperCase();

    const shipping = calculateShippingForDestination({
      cepDigits,
      city: data.localidade || cityInput?.value || '',
      state: data.uf || stateInput?.value || ''
    });

    const freteTexto = shipping.cost === 0 ? 'Frete Grátis' : `Frete: ${formatBRL(shipping.cost)}`;
    setCepStatus(`Endereço localizado (${freteTexto}). Informe o número.`, 'success');

    if (numberInput && !numberInput.value.trim()) {
      numberInput.focus();
    }
  } catch (err) {
    console.error('Erro ao buscar CEP:', err);
    setCepStatus('Não foi possível consultar o CEP agora. Preencha manualmente.', 'error');
    calculateShippingForDestination({
      cepDigits,
      city: cityInput?.value || '',
      state: stateInput?.value || ''
    });
  }
}

function getCheckoutCustomerData() {
  const street = document.getElementById('chkStreet')?.value.trim() || '';
  const number = document.getElementById('chkNumber')?.value.trim() || '';
  const complement = document.getElementById('chkComplement')?.value.trim() || '';
  const neighborhood = document.getElementById('chkNeighborhood')?.value.trim() || '';
  const city = document.getElementById('chkCity')?.value.trim() || '';
  const state = (document.getElementById('chkState')?.value.trim() || '').toUpperCase();

  const streetAndNumber = [street, number ? `nº ${number}` : ''].filter(Boolean).join(', ');
  const fullAddress = [
    streetAndNumber,
    complement,
    neighborhood,
    city && state ? `${city}/${state}` : (city || state)
  ].filter(Boolean).join(' - ');

  return {
    name: document.getElementById('chkName').value.trim(),
    phone: document.getElementById('chkPhone').value.trim(),
    cep: document.getElementById('chkCep').value.trim(),
    street,
    number,
    complement,
    neighborhood,
    city,
    state,
    payment: document.getElementById('chkPayment').value,
    address: fullAddress
  };
}

function openSiteCheckout(itemsList) {
  if (!itemsList || itemsList.length === 0) {
    showToast('Sua sacola está vazia.');
    return;
  }

  checkoutItems = itemsList;
  currentShipping = {
    calculated: false,
    cost: 0,
    label: 'Informe o CEP para calcular',
    estimate: ''
  };

  renderCheckoutSummary();

  const noticeEl = document.getElementById('externalCheckoutNotice');
  if (settings.checkoutUrl) {
    noticeEl.textContent = 'Ao confirmar, você será redirecionada para o ambiente seguro de pagamento.';
    noticeEl.classList.remove('hidden');
  } else {
    noticeEl.textContent = 'Ao confirmar, você será redirecionada para o checkout do Mercado Pago com os itens e o frete inclusos.';
    noticeEl.classList.remove('hidden');
  }

  setCepStatus('');
  document.getElementById('productDetailModal').classList.add('hidden');
  closeCartDrawer();
  document.getElementById('siteCheckoutModal').classList.remove('hidden');

  const currentCep = document.getElementById('chkCep')?.value || '';
  if (currentCep.replace(/\D/g, '').length === 8) {
    lookupCepAddress(currentCep, { force: true });
  }
}

function sendOrderToWhatsApp(itemsList, customerData = null, shippingData = null) {
  const lines = [
    'Olá! Gostaria de fazer um pedido na *EXCLUSIVA - By Hellem Costa*:',
    ''
  ];

  itemsList.forEach(item => {
    const statusText = item.inStock ? 'Pronta Entrega' : 'Por Pedido';
    lines.push(`• *${item.name}* (${item.brand})`);
    lines.push(`  Tam: *${item.size}* | Qtd: ${item.qty} | ${statusText} | Prazo: ${item.deliveryTime || 'A combinar'} — *${formatBRL(item.price * item.qty)}*`);
  });

  const subtotal = itemsList.reduce((acc, item) => acc + item.price * item.qty, 0);
  const shippingCost = shippingData && shippingData.calculated ? Number(shippingData.cost) : 0;
  const total = subtotal + shippingCost;

  lines.push('');
  lines.push(`*Subtotal:* ${formatBRL(subtotal)}`);
  if (shippingData && shippingData.calculated) {
    const freteStr = shippingCost === 0 ? 'Grátis' : formatBRL(shippingCost);
    lines.push(`*Frete (${shippingData.label}):* ${freteStr}`);
  }
  lines.push(`*Total estimado:* ${formatBRL(total)}`);

  if (customerData) {
    lines.push('');
    lines.push('*Dados para Entrega:*');
    lines.push(`Nome: ${customerData.name}`);
    lines.push(`Telefone: ${customerData.phone}`);
    lines.push(`CEP: ${customerData.cep}`);
    lines.push(`Endereço: ${customerData.address}`);
    lines.push(`Pagamento: ${customerData.payment}`);
  }

  const phone = (settings.whatsapp || '').replace(/\D/g, '');
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
  window.open(url, '_blank');
}

function openCartDrawer() {
  document.getElementById('cartOverlay').classList.remove('hidden');
  document.getElementById('cartDrawer').classList.add('open');
}

function closeCartDrawer() {
  document.getElementById('cartOverlay').classList.add('hidden');
  document.getElementById('cartDrawer').classList.remove('open');
}

// =========================================================
// Painel Administrativo
// =========================================================

function openAdminAccess() {
  const isAuth = sessionStorage.getItem(STORAGE_KEYS.ADMIN_AUTH) === 'true';
  if (isAuth) {
    openAdminPanel();
  } else {
    document.getElementById('adminPasswordInput').value = '';
    document.getElementById('loginErrorMsg').classList.add('hidden');
    document.getElementById('adminLoginModal').classList.remove('hidden');
  }
}

function openAdminPanel() {
  document.getElementById('adminLoginModal').classList.add('hidden');
  document.getElementById('settingWhatsapp').value = settings.whatsapp || '';
  document.getElementById('settingCheckoutUrl').value = settings.checkoutUrl || '';

  const freeMinEl = document.getElementById('settingFreeShippingMin');
  if (freeMinEl) freeMinEl.value = settings.freeShippingMin ?? 350;

  const localEl = document.getElementById('settingShippingLocal');
  if (localEl) localEl.value = settings.shippingLocal ?? 10;

  const stateEl = document.getElementById('settingShippingState');
  if (stateEl) stateEl.value = settings.shippingState ?? 19.9;

  const southeastEl = document.getElementById('settingShippingSoutheast');
  if (southeastEl) southeastEl.value = settings.shippingSoutheast ?? 24.9;

  const otherEl = document.getElementById('settingShippingOther');
  if (otherEl) otherEl.value = settings.shippingOther ?? 34.9;

  resetProductForm();
  renderAdminProductsList();
  document.getElementById('adminPanelModal').classList.remove('hidden');
}

function toggleStockQtyField() {
  const inStock = document.getElementById('prodInStock').value === 'true';
  const qtyGroup = document.getElementById('stockQtyGroup');
  const qtyInput = document.getElementById('prodStockQty');

  if (inStock) {
    qtyGroup.classList.remove('hidden');
    qtyInput.required = true;
    if (!qtyInput.value || Number(qtyInput.value) < 1) qtyInput.value = 1;
  } else {
    qtyGroup.classList.add('hidden');
    qtyInput.required = false;
  }
}

function resetProductForm() {
  document.getElementById('productForm').reset();
  document.getElementById('prodId').value = '';
  document.getElementById('prodInStock').value = 'true';
  document.getElementById('prodStockQty').value = '5';
  toggleStockQtyField();

  document.getElementById('formModeTitle').textContent = 'Cadastrar Nova Oferta';
  document.getElementById('btnSubmitProduct').textContent = 'Publicar na Vitrine';
  document.getElementById('btnCancelEdit').classList.add('hidden');
  draftPhotos = [];
  renderDraftPhotosPreview();

  document.querySelectorAll('#adminSizeCheckboxes input').forEach(cb => {
    cb.checked = ['35', '36', '37', '38'].includes(cb.value);
  });
}

function renderDraftPhotosPreview() {
  const container = document.getElementById('adminPhotosPreview');
  if (draftPhotos.length === 0) {
    container.innerHTML = '<small style="color:var(--text-muted);">Nenhuma foto adicionada ainda.</small>';
    return;
  }

  container.innerHTML = draftPhotos.map((src, idx) => `
    <div class="preview-thumb-card ${idx === 0 ? 'is-cover' : ''}">
      <img src="${src}" alt="Foto ${idx + 1}" />
      <button type="button" class="preview-remove-btn" data-photo-action="remove" data-idx="${idx}" title="Remover foto">&times;</button>
      <div class="preview-cover-tag" data-photo-action="cover" data-idx="${idx}">
        ${idx === 0 ? 'CAPA' : 'Tornar Capa'}
      </div>
    </div>
  `).join('');
}

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 900;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function handleProductSubmit(e) {
  e.preventDefault();

  const id = document.getElementById('prodId').value;
  const name = document.getElementById('prodName').value.trim();
  const brand = document.getElementById('prodBrand').value.trim();
  const department = document.getElementById('prodDepartment').value;
  const deliveryTime = document.getElementById('prodDeliveryTime').value.trim();
  const price = parseFloat(document.getElementById('prodPrice').value);
  const oldPriceVal = parseFloat(document.getElementById('prodOldPrice').value);
  const oldPrice = !isNaN(oldPriceVal) && oldPriceVal > price ? oldPriceVal : null;

  const inStock = document.getElementById('prodInStock').value === 'true';
  const stockQty = inStock ? Math.max(1, parseInt(document.getElementById('prodStockQty').value, 10) || 1) : 0;

  const promoTag = document.getElementById('prodPromoTag').value;
  const featured = document.getElementById('prodFeatured').checked;
  const description = document.getElementById('prodDesc').value.trim();

  const sizes = Array.from(document.querySelectorAll('#adminSizeCheckboxes input:checked')).map(cb => cb.value);

  if (sizes.length === 0) {
    showToast('Selecione pelo menos uma numeração disponível.');
    return;
  }

  if (draftPhotos.length === 0) {
    showToast('Adicione pelo menos uma foto para o anúncio.');
    return;
  }

  const productData = {
    id: id || `prod-${Date.now()}`,
    name,
    brand,
    department,
    deliveryTime,
    price,
    oldPrice,
    inStock,
    stockQty,
    promoTag,
    featured,
    sizes,
    description,
    images: [...draftPhotos]
  };

  if (id) {
    const index = products.findIndex(p => p.id === id);
    if (index !== -1) products[index] = productData;
    showToast('Oferta atualizada com sucesso!');
  } else {
    products.unshift(productData);
    showToast('Nova oferta publicada na vitrine!');
  }

  saveProducts();
  populateBrandFilter();
  renderFeaturedProducts();
  renderProducts();
  renderAdminProductsList();
  resetProductForm();
}

function editProductInAdmin(productId) {
  const prod = products.find(p => p.id === productId);
  if (!prod) return;

  document.getElementById('prodId').value = prod.id;
  document.getElementById('prodName').value = prod.name;
  document.getElementById('prodBrand').value = prod.brand;
  document.getElementById('prodDepartment').value = prod.department || departments[0];
  document.getElementById('prodDeliveryTime').value = prod.deliveryTime || '';
  document.getElementById('prodPrice').value = prod.price;
  document.getElementById('prodOldPrice').value = prod.oldPrice || '';

  document.getElementById('prodInStock').value = prod.inStock ? 'true' : 'false';
  document.getElementById('prodStockQty').value = prod.stockQty || 1;
  toggleStockQtyField();

  document.getElementById('prodPromoTag').value = prod.promoTag || '';
  document.getElementById('prodFeatured').checked = Boolean(prod.featured);
  document.getElementById('prodDesc').value = prod.description || '';

  document.querySelectorAll('#adminSizeCheckboxes input').forEach(cb => {
    cb.checked = prod.sizes.includes(cb.value);
  });

  draftPhotos = [...prod.images];
  renderDraftPhotosPreview();

  document.getElementById('formModeTitle').textContent = 'Editando Oferta';
  document.getElementById('btnSubmitProduct').textContent = 'Salvar Alterações';
  document.getElementById('btnCancelEdit').classList.remove('hidden');
}

function toggleFeaturedProduct(productId) {
  const prod = products.find(p => p.id === productId);
  if (!prod) return;
  prod.featured = !prod.featured;
  saveProducts();
  renderFeaturedProducts();
  renderAdminProductsList();
  showToast(prod.featured ? 'Adicionado aos destaques da tela inicial!' : 'Removido dos destaques.');
}

function deleteProductInAdmin(productId) {
  if (!confirm('Deseja realmente excluir esta oferta da vitrine?')) return;
  products = products.filter(p => p.id !== productId);
  saveProducts();
  populateBrandFilter();
  renderFeaturedProducts();
  renderProducts();
  renderAdminProductsList();
  showToast('Oferta removida.');
}

function renderAdminProductsList() {
  const listEl = document.getElementById('adminProductsList');
  document.getElementById('adminTotalCount').textContent = products.length;

  if (products.length === 0) {
    listEl.innerHTML = '<p style="color:var(--text-muted); font-size:0.86rem;">Nenhuma oferta cadastrada.</p>';
    return;
  }

  listEl.innerHTML = products.map(prod => `
    <div class="admin-item">
      <img src="${prod.images[0] || ''}" alt="${escapeHtml(prod.name)}" />
      <div class="admin-item-info">
        <h4>${escapeHtml(prod.name)}</h4>
        <p>${escapeHtml(prod.department || '')} &bull; ${escapeHtml(prod.brand)} &bull; <strong>${formatBRL(prod.price)}</strong></p>
        <p>${prod.inStock ? `Em estoque (${prod.stockQty} un.)` : 'Por pedido'} &bull; ${escapeHtml(prod.deliveryTime || '')}</p>
        <div class="admin-badges-inline">
          ${prod.promoTag ? `<span class="admin-mini-badge">${escapeHtml(prod.promoTag)}</span>` : ''}
          <span class="admin-mini-badge">${prod.images.length} foto(s)</span>
        </div>
      </div>
      <div class="admin-item-actions">
        <button type="button" class="btn-star ${prod.featured ? 'active' : ''}" data-admin-action="star" data-id="${prod.id}">
          ${prod.featured ? '★ Destaque' : '☆ Destacar'}
        </button>
        <button type="button" class="btn-secondary btn-sm" data-admin-action="edit" data-id="${prod.id}">Editar</button>
        <button type="button" class="btn-secondary btn-sm" style="color:#b71c1c; border-color:#e5b5b5;" data-admin-action="delete" data-id="${prod.id}">Excluir</button>
      </div>
    </div>
  `).join('');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// =========================================================
// Listeners de Eventos
// =========================================================

function bindEvents() {
  // Departamentos na Barra Superior
  document.getElementById('departmentTabs').addEventListener('click', e => {
    const tab = e.target.closest('.dept-tab');
    if (!tab) return;
    activeDepartmentFilter = tab.dataset.dept;
    renderDepartmentsUI();
    renderProducts();
    document.getElementById('vitrine').scrollIntoView({ behavior: 'smooth' });
  });

  // Filtros da Vitrine
  document.getElementById('filterDepartment').addEventListener('change', e => {
    activeDepartmentFilter = e.target.value;
    renderDepartmentsUI();
    renderProducts();
  });

  document.getElementById('filterSearch').addEventListener('input', renderProducts);
  document.getElementById('filterBrand').addEventListener('change', renderProducts);
  document.getElementById('filterStockStatus').addEventListener('change', renderProducts);
  document.getElementById('filterSort').addEventListener('change', renderProducts);

  document.getElementById('sizeFilterChips').addEventListener('click', e => {
    const btn = e.target.closest('.size-chip');
    if (!btn) return;
    document.querySelectorAll('.size-chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    activeSizeFilter = btn.dataset.size;
    renderProducts();
  });

  document.getElementById('btnResetFilters').addEventListener('click', () => {
    activeDepartmentFilter = '';
    activeSizeFilter = '';
    document.getElementById('filterSearch').value = '';
    document.getElementById('filterBrand').value = '';
    document.getElementById('filterStockStatus').value = '';
    document.getElementById('filterSort').value = 'recent';
    document.querySelectorAll('.size-chip').forEach(c => c.classList.toggle('active', c.dataset.size === ''));
    renderDepartmentsUI();
    renderProducts();
  });

  // Clique nos Cards (tanto na seção Destaques quanto na Vitrine Geral)
  ['featuredGrid', 'productsGrid'].forEach(gridId => {
    document.getElementById(gridId).addEventListener('click', e => {
      const card = e.target.closest('.product-card');
      if (!card) return;
      const productId = card.dataset.id;
      const prod = products.find(p => p.id === productId);
      if (!prod) return;

      const navBtn = e.target.closest('[data-card-nav]');
      if (navBtn) {
        e.stopPropagation();
        const cur = cardPhotoIndexes[productId] || 0;
        cardPhotoIndexes[productId] = navBtn.dataset.cardNav === 'prev'
          ? (cur - 1 + prod.images.length) % prod.images.length
          : (cur + 1) % prod.images.length;
        renderFeaturedProducts();
        renderProducts();
        return;
      }

      const dotBtn = e.target.closest('[data-card-dot]');
      if (dotBtn) {
        e.stopPropagation();
        cardPhotoIndexes[productId] = Number(dotBtn.dataset.cardDot);
        renderFeaturedProducts();
        renderProducts();
        return;
      }

      openProductDetail(productId);
    });
  });

  // Interações dentro do Modal de Detalhes do Produto
  document.getElementById('detailPrev').addEventListener('click', () => {
    const len = detailState.product.images.length;
    detailState.photoIndex = (detailState.photoIndex - 1 + len) % len;
    updateProductDetailUI();
  });

  document.getElementById('detailNext').addEventListener('click', () => {
    const len = detailState.product.images.length;
    detailState.photoIndex = (detailState.photoIndex + 1) % len;
    updateProductDetailUI();
  });

  document.getElementById('detailThumbs').addEventListener('click', e => {
    const thumb = e.target.closest('[data-detail-thumb]');
    if (!thumb) return;
    detailState.photoIndex = Number(thumb.dataset.detailThumb);
    updateProductDetailUI();
  });

  document.getElementById('detailSizesGrid').addEventListener('click', e => {
    const btn = e.target.closest('[data-detail-size]');
    if (!btn) return;
    detailState.selectedSize = btn.dataset.detailSize;
    updateProductDetailUI();
  });

  document.getElementById('detailQtyDec').addEventListener('click', () => {
    if (detailState.qty > 1) {
      detailState.qty -= 1;
      updateProductDetailUI();
    }
  });

  document.getElementById('detailQtyInc').addEventListener('click', () => {
    const max = detailState.product.inStock ? Number(detailState.product.stockQty) : 99;
    if (detailState.qty < max) {
      detailState.qty += 1;
      updateProductDetailUI();
    } else {
      showToast(`Limite máximo de ${max} unidade(s) em estoque.`);
    }
  });

  // Comprar Agora no Site (abre Checkout Direto)
  document.getElementById('btnDetailBuyNow').addEventListener('click', () => {
    if (!validateDetailSelection()) return;
    const p = detailState.product;
    openSiteCheckout([{
      productId: p.id,
      name: p.name,
      brand: p.brand,
      price: p.price,
      size: detailState.selectedSize,
      inStock: p.inStock,
      deliveryTime: p.deliveryTime,
      qty: detailState.qty
    }]);
  });

  // Adicionar à Sacola a partir dos Detalhes
  document.getElementById('btnDetailAddCart').addEventListener('click', () => {
    if (!validateDetailSelection()) return;
    addItemToCart(detailState.product, detailState.selectedSize, detailState.qty);
    document.getElementById('productDetailModal').classList.add('hidden');
    openCartDrawer();
    showToast('Calçado adicionado à sua sacola!');
  });

  // Comprar via WhatsApp direto do Produto
  document.getElementById('btnDetailWhatsApp').addEventListener('click', () => {
    if (!validateDetailSelection()) return;
    const p = detailState.product;
    sendOrderToWhatsApp([{
      name: p.name,
      brand: p.brand,
      price: p.price,
      size: detailState.selectedSize,
      inStock: p.inStock,
      deliveryTime: p.deliveryTime,
      qty: detailState.qty
    }]);
  });

  // Sacola
  document.getElementById('btnOpenCart').addEventListener('click', openCartDrawer);
  document.getElementById('btnCloseCart').addEventListener('click', closeCartDrawer);
  document.getElementById('cartOverlay').addEventListener('click', closeCartDrawer);
  document.getElementById('btnOpenDirectCheckoutFromCart').addEventListener('click', () => openSiteCheckout([...cart]));
  document.getElementById('btnCheckoutWhatsApp').addEventListener('click', () => {
    if (cart.length === 0) return showToast('Sua sacola está vazia.');
    sendOrderToWhatsApp(cart);
  });

  document.getElementById('cartItems').addEventListener('click', e => {
    const btn = e.target.closest('[data-cart-action]');
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    if (btn.dataset.cartAction === 'inc') {
      cart[idx].qty += 1;
    } else if (btn.dataset.cartAction === 'dec') {
      cart[idx].qty -= 1;
      if (cart[idx].qty <= 0) cart.splice(idx, 1);
    }
    saveCart();
    renderCart();
  });

  // Busca automática de endereço pelo CEP e cálculo de frete no checkout
  const cepInput = document.getElementById('chkCep');
  if (cepInput) {
    cepInput.addEventListener('input', e => {
      const formatted = formatCepInput(e.target.value);
      e.target.value = formatted;

      clearTimeout(cepDebounceTimer);
      const digits = formatted.replace(/\D/g, '');
      if (digits.length === 8) {
        cepDebounceTimer = setTimeout(() => lookupCepAddress(formatted), 250);
      } else {
        setCepStatus('');
        calculateShippingForDestination({});
      }
    });

    cepInput.addEventListener('blur', e => {
      lookupCepAddress(e.target.value);
    });
  }

  const cityInput = document.getElementById('chkCity');
  if (cityInput) {
    cityInput.addEventListener('blur', () => {
      calculateShippingForDestination({
        cepDigits: document.getElementById('chkCep')?.value || '',
        city: cityInput.value,
        state: document.getElementById('chkState')?.value || ''
      });
    });
  }

  const stateInput = document.getElementById('chkState');
  if (stateInput) {
    stateInput.addEventListener('input', e => {
      e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
      if (e.target.value.length === 2) {
        calculateShippingForDestination({
          cepDigits: document.getElementById('chkCep')?.value || '',
          city: document.getElementById('chkCity')?.value || '',
          state: e.target.value
        });
      }
    });
  }

  // Confirmação do Checkout Direto no Site (Mercado Pago via /api/create-preference)
  document.getElementById('siteCheckoutForm').addEventListener('submit', async e => {
    e.preventDefault();

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.textContent : '';

    const customer = getCheckoutCustomerData();

    // Garante que o frete esteja calculado antes de enviar
    if (!currentShipping.calculated) {
      calculateShippingForDestination({
        cepDigits: customer.cep,
        city: customer.city,
        state: customer.state
      });
    }

    if (settings.checkoutUrl) {
      showToast('Redirecionando para o checkout configurado...');
      window.open(settings.checkoutUrl, '_blank');
      document.getElementById('siteCheckoutModal').classList.add('hidden');
      return;
    }

    if (!checkoutItems || checkoutItems.length === 0) {
      showToast('Nenhum item selecionado para pagamento.');
      return;
    }

    try {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Gerando pagamento...';
      }

      const res = await fetch('/api/create-preference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: checkoutItems,
          customer,
          shipping: currentShipping
        })
      });

      const data = await res.json();
      if (!res.ok || !data.init_point) {
        throw new Error(data.error || 'Não foi possível iniciar o checkout do Mercado Pago.');
      }

      // Remove os itens comprados da sacola se vieram dela
      const purchasedIds = new Set(
        checkoutItems.map(i => `${i.productId || i.id || i.name}__${i.size}`)
      );
      cart = cart.filter(
        item => !purchasedIds.has(`${item.productId || item.id || item.name}__${item.size}`)
      );
      saveCart();
      renderCart();

      document.getElementById('siteCheckoutModal').classList.add('hidden');
      window.location.href = data.init_point;
    } catch (err) {
      console.error('Erro ao iniciar checkout:', err);
      showToast(err.message || 'Erro ao abrir checkout do Mercado Pago.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText || 'Confirmar Pedido Agora';
      }
    }
  });

  // Fechar Modais
  document.querySelectorAll('[data-close]').forEach(el => {
    el.addEventListener('click', () => {
      document.getElementById(el.dataset.close).classList.add('hidden');
    });
  });

  // Admin Login & Logout
  document.getElementById('btnOpenAdmin').addEventListener('click', openAdminAccess);

  document.getElementById('adminLoginForm').addEventListener('submit', e => {
    e.preventDefault();
    const typed = document.getElementById('adminPasswordInput').value;
    if (typed === settings.adminPassword) {
      sessionStorage.setItem(STORAGE_KEYS.ADMIN_AUTH, 'true');
      openAdminPanel();
    } else {
      document.getElementById('loginErrorMsg').classList.remove('hidden');
    }
  });

  document.getElementById('btnQuickDemoLogin').addEventListener('click', () => {
    document.getElementById('adminPasswordInput').value = settings.adminPassword;
  });

  document.getElementById('btnLogoutAdmin').addEventListener('click', () => {
    sessionStorage.removeItem(STORAGE_KEYS.ADMIN_AUTH);
    document.getElementById('adminPanelModal').classList.add('hidden');
    showToast('Sessão administrativa encerrada.');
  });

  // Abas de Configurações e Departamentos no Admin
  document.getElementById('btnToggleSettings').addEventListener('click', () => {
    document.getElementById('adminSettingsBox').classList.toggle('hidden');
  });

  document.getElementById('btnToggleDepartmentsAdmin').addEventListener('click', () => {
    document.getElementById('adminDepartmentsBox').classList.toggle('hidden');
  });

  document.getElementById('btnAddDepartment').addEventListener('click', () => {
    const input = document.getElementById('newDepartmentInput');
    const name = input.value.trim();
    if (!name) return;
    if (departments.some(d => d.toLowerCase() === name.toLowerCase())) {
      showToast('Este departamento já existe.');
      return;
    }
    departments.push(name);
    saveDepartments();
    renderDepartmentsUI();
    input.value = '';
    showToast(`Departamento "${name}" adicionado!`);
  });

  document.getElementById('adminDepartmentsList').addEventListener('click', e => {
    const btn = e.target.closest('[data-remove-dept]');
    if (!btn) return;
    if (departments.length <= 1) {
      showToast('Mantenha pelo menos um departamento ativo.');
      return;
    }
    const idx = Number(btn.dataset.removeDept);
    departments.splice(idx, 1);
    saveDepartments();
    renderDepartmentsUI();
    showToast('Departamento removido.');
  });

  document.getElementById('btnSaveSettings').addEventListener('click', () => {
    const newWhats = document.getElementById('settingWhatsapp').value.trim();
    const newCheckout = document.getElementById('settingCheckoutUrl').value.trim();
    const newPass = document.getElementById('settingNewPassword').value.trim();

    if (newWhats) settings.whatsapp = newWhats;
    settings.checkoutUrl = newCheckout;
    if (newPass) settings.adminPassword = newPass;

    const freeMinVal = parseFloat(document.getElementById('settingFreeShippingMin')?.value);
    if (!isNaN(freeMinVal) && freeMinVal >= 0) settings.freeShippingMin = freeMinVal;

    const localVal = parseFloat(document.getElementById('settingShippingLocal')?.value);
    if (!isNaN(localVal) && localVal >= 0) settings.shippingLocal = localVal;

    const stateVal = parseFloat(document.getElementById('settingShippingState')?.value);
    if (!isNaN(stateVal) && stateVal >= 0) settings.shippingState = stateVal;

    const southeastVal = parseFloat(document.getElementById('settingShippingSoutheast')?.value);
    if (!isNaN(southeastVal) && southeastVal >= 0) settings.shippingSoutheast = southeastVal;

    const otherVal = parseFloat(document.getElementById('settingShippingOther')?.value);
    if (!isNaN(otherVal) && otherVal >= 0) settings.shippingOther = otherVal;

    saveSettings();
    document.getElementById('settingNewPassword').value = '';
    showToast('Configurações de venda e frete salvas!');
  });

  // Alternância Em Estoque / Por Pedido no Form Admin
  document.getElementById('prodInStock').addEventListener('change', toggleStockQtyField);

  // Upload e URL de Múltiplas Fotos
  document.getElementById('prodFileUpload').addEventListener('change', async e => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      try {
        const compressed = await compressImageFile(file);
        draftPhotos.push(compressed);
      } catch (err) {
        console.error('Erro ao processar imagem:', err);
      }
    }
    e.target.value = '';
    renderDraftPhotosPreview();
  });

  document.getElementById('btnAddPhotoUrl').addEventListener('click', () => {
    const input = document.getElementById('prodPhotoUrlInput');
    const url = input.value.trim();
    if (!url) return;
    draftPhotos.push(url);
    input.value = '';
    renderDraftPhotosPreview();
  });

  document.getElementById('adminPhotosPreview').addEventListener('click', e => {
    const btn = e.target.closest('[data-photo-action]');
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    if (btn.dataset.photoAction === 'remove') {
      draftPhotos.splice(idx, 1);
    } else if (btn.dataset.photoAction === 'cover' && idx > 0) {
      const [chosen] = draftPhotos.splice(idx, 1);
      draftPhotos.unshift(chosen);
    }
    renderDraftPhotosPreview();
  });

  // Form Submit & Lista Admin
  document.getElementById('productForm').addEventListener('submit', handleProductSubmit);
  document.getElementById('btnCancelEdit').addEventListener('click', resetProductForm);

  document.getElementById('adminProductsList').addEventListener('click', e => {
    const btn = e.target.closest('[data-admin-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.adminAction === 'star') {
      toggleFeaturedProduct(id);
    } else if (btn.dataset.adminAction === 'edit') {
      editProductInAdmin(id);
    } else if (btn.dataset.adminAction === 'delete') {
      deleteProductInAdmin(id);
    }
  });
}