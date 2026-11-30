// =========================================================
// EXCLUSIVA - By Hellem Costa | Lógica da Loja e Painel Admin
// =========================================================

const STORAGE_KEYS = {
  PRODUCTS: 'exclusiva_hc_products_v1',
  CART: 'exclusiva_hc_cart_v1',
  SETTINGS: 'exclusiva_hc_settings_v1',
  ADMIN_AUTH: 'exclusiva_hc_admin_logged_v1'
};

// Estado da Aplicação
let products = [];
let cart = [];
let settings = {
  whatsapp: '5538999999999',
  adminPassword: 'admin123'
};

// Controle de UI
const cardPhotoIndexes = {}; // { [productId]: currentPhotoIndex }
const cardSelectedSizes = {}; // { [productId]: selectedSize }
let activeSizeFilter = '';
let draftPhotos = []; // Fotos temporárias no formulário Admin
let galleryState = { product: null, index: 0 };

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  populateBrandFilter();
  renderProducts();
  renderCart();
  bindEvents();
});

function loadState() {
  try {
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
    console.error('Erro ao carregar dados locais:', err);
    products = [...INITIAL_PRODUCTS];
  }
}

function saveProducts() {
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
}

function saveCart() {
  localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
}

function saveSettings() {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

// Formatação de Moeda
function formatBRL(value) {
  return Number(value).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

// Toast Notification
let toastTimer;
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 3000);
}

// Popular Select de Marcas dinamicamente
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

// Filtragem e Renderização da Vitrine
function getFilteredProducts() {
  const query = document.getElementById('filterSearch').value.trim().toLowerCase();
  const category = document.getElementById('filterCategory').value;
  const brand = document.getElementById('filterBrand').value;
  const sort = document.getElementById('filterSort').value;

  let filtered = products.filter(prod => {
    const matchQuery =
      !query ||
      prod.name.toLowerCase().includes(query) ||
      prod.brand.toLowerCase().includes(query) ||
      (prod.description && prod.description.toLowerCase().includes(query));

    const matchCategory = !category || prod.category === category;
    const matchBrand = !brand || prod.brand === brand;
    const matchSize = !activeSizeFilter || prod.sizes.includes(activeSizeFilter);

    return matchQuery && matchCategory && matchBrand && matchSize;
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
  grid.innerHTML = list.map(prod => {
    const photos = prod.images && prod.images.length ? prod.images : ['https://via.placeholder.com/600x650?text=EXCLUSIVA'];
    const currentIdx = cardPhotoIndexes[prod.id] || 0;
    const safeIdx = currentIdx >= photos.length ? 0 : currentIdx;
    const selectedSize = cardSelectedSizes[prod.id] || '';
    const hasMultiple = photos.length > 1;

    return `
      <article class="product-card" data-id="${prod.id}">
        <div class="card-media">
          <img src="${photos[safeIdx]}" alt="${escapeHtml(prod.name)}" data-action="open-gallery" />
          <span class="card-badge-cat">${escapeHtml(prod.category)}</span>
          ${hasMultiple ? `<span class="card-photo-count">${safeIdx + 1}/${photos.length} fotos</span>` : ''}
          ${hasMultiple ? `
            <button type="button" class="card-arrow prev" data-action="prev-photo" aria-label="Foto anterior">&#8249;</button>
            <button type="button" class="card-arrow next" data-action="next-photo" aria-label="Próxima foto">&#8250;</button>
            <div class="card-dots">
              ${photos.map((_, idx) => `
                <button type="button" class="card-dot ${idx === safeIdx ? 'active' : ''}" data-action="dot-photo" data-idx="${idx}" aria-label="Foto ${idx + 1}"></button>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="card-body">
          <span class="product-brand">${escapeHtml(prod.brand)}</span>
          <h3 class="product-title">${escapeHtml(prod.name)}</h3>
          <p class="product-price">${formatBRL(prod.price)}</p>

          <span class="card-sizes-label">Escolha a numeração:</span>
          <div class="card-sizes">
            ${prod.sizes.map(size => `
              <button type="button" class="card-size-btn ${selectedSize === size ? 'selected' : ''}" data-action="select-size" data-size="${size}">
                ${size}
              </button>
            `).join('')}
          </div>

          <button type="button" class="card-add-btn" data-action="add-to-cart">
            Adicionar à Sacola
          </button>
        </div>
      </article>
    `;
  }).join('');
}

// =========================================================
// Sacola de Compras & WhatsApp
// =========================================================

function addToCart(productId) {
  const prod = products.find(p => p.id === productId);
  if (!prod) return;

  const chosenSize = cardSelectedSizes[productId];
  if (!chosenSize) {
    showToast('Selecione uma numeração antes de adicionar à sacola.');
    return;
  }

  const existing = cart.find(item => item.productId === productId && item.size === chosenSize);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      productId: prod.id,
      name: prod.name,
      brand: prod.brand,
      price: prod.price,
      size: chosenSize,
      image: prod.images[0] || '',
      qty: 1
    });
  }

  saveCart();
  renderCart();
  openCartDrawer();
  showToast(`${prod.name} (Tam. ${chosenSize}) adicionado!`);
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
        <div class="cart-item-meta">${escapeHtml(item.brand)} &bull; Tam. <strong>${item.size}</strong></div>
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

function checkoutWhatsApp() {
  if (cart.length === 0) {
    showToast('Adicione pelo menos um calçado na sacola.');
    return;
  }

  const lines = [
    'Olá! Gostaria de fazer um pedido na *EXCLUSIVA - By Hellem Costa*:',
    ''
  ];

  cart.forEach(item => {
    lines.push(`• *${item.name}* (${item.brand}) — Tam: *${item.size}* | Qtd: ${item.qty} — ${formatBRL(item.price * item.qty)}`);
  });

  const total = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
  lines.push('');
  lines.push(`*Total estimado:* ${formatBRL(total)}`);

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
// Galeria Ampliada (Modal Lightbox)
// =========================================================

function openGalleryModal(productId) {
  const prod = products.find(p => p.id === productId);
  if (!prod) return;

  galleryState = {
    product: prod,
    index: cardPhotoIndexes[productId] || 0
  };
  updateGalleryModalUI();
  document.getElementById('galleryModal').classList.remove('hidden');
}

function updateGalleryModalUI() {
  const { product, index } = galleryState;
  if (!product) return;

  const photos = product.images;
  document.getElementById('galleryMainImg').src = photos[index];
  document.getElementById('galleryBrand').textContent = product.brand;
  document.getElementById('galleryTitle').textContent = product.name;
  document.getElementById('galleryPrice').textContent = formatBRL(product.price);
  document.getElementById('galleryDesc').textContent = product.description || 'Modelo exclusivo selecionado pela curadoria Hellem Costa.';

  const thumbsEl = document.getElementById('galleryThumbs');
  thumbsEl.innerHTML = photos.map((src, i) => `
    <img src="${src}" class="gallery-thumb ${i === index ? 'active' : ''}" data-gallery-idx="${i}" alt="Miniatura ${i + 1}" />
  `).join('');
}

// =========================================================
// Painel Administrativo (CRUD + Multi-Fotos)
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
  resetProductForm();
  renderAdminProductsList();
  document.getElementById('adminPanelModal').classList.remove('hidden');
}

function resetProductForm() {
  document.getElementById('productForm').reset();
  document.getElementById('prodId').value = '';
  document.getElementById('formModeTitle').textContent = 'Cadastrar Novo Calçado';
  document.getElementById('btnSubmitProduct').textContent = 'Publicar na Vitrine';
  document.getElementById('btnCancelEdit').classList.add('hidden');
  draftPhotos = [];
  renderDraftPhotosPreview();

  // Marca numerações padrão 35-38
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

// Compressão leve de imagem local para caber com folga no localStorage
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
  const category = document.getElementById('prodCategory').value;
  const price = parseFloat(document.getElementById('prodPrice').value);
  const description = document.getElementById('prodDesc').value.trim();

  const sizes = Array.from(document.querySelectorAll('#adminSizeCheckboxes input:checked')).map(cb => cb.value);

  if (sizes.length === 0) {
    showToast('Selecione pelo menos uma numeração disponível.');
    return;
  }

  if (draftPhotos.length === 0) {
    showToast('Adicione pelo menos uma foto para o calçado.');
    return;
  }

  const productData = {
    id: id || `prod-${Date.now()}`,
    name,
    brand,
    category,
    price,
    sizes,
    description,
    images: [...draftPhotos]
  };

  if (id) {
    const index = products.findIndex(p => p.id === id);
    if (index !== -1) products[index] = productData;
    showToast('Calçado atualizado com sucesso!');
  } else {
    products.unshift(productData);
    showToast('Novo calçado publicado na vitrine!');
  }

  saveProducts();
  populateBrandFilter();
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
  document.getElementById('prodCategory').value = prod.category;
  document.getElementById('prodPrice').value = prod.price;
  document.getElementById('prodDesc').value = prod.description || '';

  document.querySelectorAll('#adminSizeCheckboxes input').forEach(cb => {
    cb.checked = prod.sizes.includes(cb.value);
  });

  draftPhotos = [...prod.images];
  renderDraftPhotosPreview();

  document.getElementById('formModeTitle').textContent = 'Editando Calçado';
  document.getElementById('btnSubmitProduct').textContent = 'Salvar Alterações';
  document.getElementById('btnCancelEdit').classList.remove('hidden');
}

function deleteProductInAdmin(productId) {
  if (!confirm('Deseja realmente excluir este calçado da vitrine?')) return;
  products = products.filter(p => p.id !== productId);
  saveProducts();
  populateBrandFilter();
  renderProducts();
  renderAdminProductsList();
  showToast('Calçado removido.');
}

function renderAdminProductsList() {
  const listEl = document.getElementById('adminProductsList');
  document.getElementById('adminTotalCount').textContent = products.length;

  if (products.length === 0) {
    listEl.innerHTML = '<p style="color:var(--text-muted); font-size:0.86rem;">Nenhum calçado cadastrado.</p>';
    return;
  }

  listEl.innerHTML = products.map(prod => `
    <div class="admin-item">
      <img src="${prod.images[0] || ''}" alt="${escapeHtml(prod.name)}" />
      <div class="admin-item-info">
        <h4>${escapeHtml(prod.name)}</h4>
        <p>${escapeHtml(prod.brand)} &bull; ${formatBRL(prod.price)}</p>
        <p>Tam: ${prod.sizes.join(', ')} &bull; <strong>${prod.images.length} foto(s)</strong></p>
      </div>
      <div class="admin-item-actions">
        <button type="button" class="btn-secondary btn-sm" data-admin-action="edit" data-id="${prod.id}">Editar</button>
        <button type="button" class="btn-secondary btn-sm" style="color:#b71c1c; border-color:#e5b5b5;" data-admin-action="delete" data-id="${prod.id}">Excluir</button>
      </div>
    </div>
  `).join('');
}

// Escape básico contra XSS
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
  // Filtros
  document.getElementById('filterSearch').addEventListener('input', renderProducts);
  document.getElementById('filterCategory').addEventListener('change', renderProducts);
  document.getElementById('filterBrand').addEventListener('change', renderProducts);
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
    document.getElementById('filterSearch').value = '';
    document.getElementById('filterCategory').value = '';
    document.getElementById('filterBrand').value = '';
    document.getElementById('filterSort').value = 'recent';
    activeSizeFilter = '';
    document.querySelectorAll('.size-chip').forEach(c => c.classList.toggle('active', c.dataset.size === ''));
    renderProducts();
  });

  // Interações nos Cards de Produto
  document.getElementById('productsGrid').addEventListener('click', e => {
    const card = e.target.closest('.product-card');
    if (!card) return;
    const productId = card.dataset.id;
    const prod = products.find(p => p.id === productId);
    if (!prod) return;

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === 'prev-photo') {
      const cur = cardPhotoIndexes[productId] || 0;
      cardPhotoIndexes[productId] = (cur - 1 + prod.images.length) % prod.images.length;
      renderProducts();
    } else if (action === 'next-photo') {
      const cur = cardPhotoIndexes[productId] || 0;
      cardPhotoIndexes[productId] = (cur + 1) % prod.images.length;
      renderProducts();
    } else if (action === 'dot-photo') {
      cardPhotoIndexes[productId] = Number(actionEl.dataset.idx);
      renderProducts();
    } else if (action === 'select-size') {
      cardSelectedSizes[productId] = actionEl.dataset.size;
      renderProducts();
    } else if (action === 'add-to-cart') {
      addToCart(productId);
    } else if (action === 'open-gallery') {
      openGalleryModal(productId);
    }
  });

  // Sacola
  document.getElementById('btnOpenCart').addEventListener('click', openCartDrawer);
  document.getElementById('btnCloseCart').addEventListener('click', closeCartDrawer);
  document.getElementById('cartOverlay').addEventListener('click', closeCartDrawer);
  document.getElementById('btnCheckoutWhatsApp').addEventListener('click', checkoutWhatsApp);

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

  // Galeria Modal
  document.getElementById('galleryPrev').addEventListener('click', () => {
    const len = galleryState.product.images.length;
    galleryState.index = (galleryState.index - 1 + len) % len;
    updateGalleryModalUI();
  });

  document.getElementById('galleryNext').addEventListener('click', () => {
    const len = galleryState.product.images.length;
    galleryState.index = (galleryState.index + 1) % len;
    updateGalleryModalUI();
  });

  document.getElementById('galleryThumbs').addEventListener('click', e => {
    const thumb = e.target.closest('[data-gallery-idx]');
    if (!thumb) return;
    galleryState.index = Number(thumb.dataset.galleryIdx);
    updateGalleryModalUI();
  });

  // Fechar Modais
  document.querySelectorAll('[data-close]').forEach(el => {
    el.addEventListener('click', () => {
      document.getElementById(el.dataset.close).classList.add('hidden');
    });
  });

  // Admin Login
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

  // Configurações Admin
  document.getElementById('btnToggleSettings').addEventListener('click', () => {
    document.getElementById('adminSettingsBox').classList.toggle('hidden');
  });

  document.getElementById('btnSaveSettings').addEventListener('click', () => {
    const newWhats = document.getElementById('settingWhatsapp').value.trim();
    const newPass = document.getElementById('settingNewPassword').value.trim();
    if (newWhats) settings.whatsapp = newWhats;
    if (newPass) settings.adminPassword = newPass;
    saveSettings();
    document.getElementById('settingNewPassword').value = '';
    showToast('Configurações salvas!');
  });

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
    if (btn.dataset.adminAction === 'edit') {
      editProductInAdmin(id);
    } else if (btn.dataset.adminAction === 'delete') {
      deleteProductInAdmin(id);
    }
  });
}
