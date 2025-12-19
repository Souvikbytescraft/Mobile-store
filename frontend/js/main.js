/**
 * MobileHub - Main JavaScript
 * Complete frontend logic for the mobile store
 */

// ==================== CONFIGURATION ====================
const API_URL = 'http://localhost:5000/api';

// ==================== STATE ====================
let products = [];
let cart = [];
let brands = [];

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 MobileHub Frontend Initialized');

  // Load initial data
  loadBrands();
  loadProducts();
  loadCart();

  // Setup event listeners
  setupEventListeners();
});

// ==================== EVENT LISTENERS ====================
function setupEventListeners() {
  // Search input with debounce
  const searchBox = document.getElementById('searchBox');
  if (searchBox) {
    let debounceTimer;
    searchBox.addEventListener('input', (e) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        applyFilters();
      }, 500);
    });
  }

  // Filter changes
  const brandFilter = document.getElementById('brandFilter');
  const sortFilter = document.getElementById('sortFilter');

  if (brandFilter) {
    brandFilter.addEventListener('change', applyFilters);
  }
  if (sortFilter) {
    sortFilter.addEventListener('change', applyFilters);
  }

  // Close modal on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllModals();
    }
  });
}

// ==================== API CALLS ====================

// Load brands
async function loadBrands() {
  try {
    const response = await fetch(`${API_URL}/brands`);
    const data = await response.json();

    if (data.success) {
      brands = data.brands;
      populateBrandFilter();
    }
  } catch (error) {
    console.error('Error loading brands:', error);
  }
}

// Load products
async function loadProducts(filters = {}) {
  try {
    showLoading();

    const params = new URLSearchParams();
    if (filters.brand) params.append('brand', filters.brand);
    if (filters.search) params.append('search', filters.search);
    if (filters.sort) params.append('sort', filters.sort);
    if (filters.min_price) params.append('min_price', filters.min_price);
    if (filters.max_price) params.append('max_price', filters.max_price);

    const response = await fetch(`${API_URL}/products?${params}`);
    const data = await response.json();

    if (data.success) {
      products = data.products;
      displayProducts();
      updateProductsCount(data.count);
    }
  } catch (error) {
    console.error('Error loading products:', error);
    showToast('Failed to load products', 'error');
  }
}

// Load cart
async function loadCart() {
  try {
    const response = await fetch(`${API_URL}/cart`);
    const data = await response.json();

    if (data.success) {
      cart = data.cart;
      updateCartUI();
    }
  } catch (error) {
    console.error('Error loading cart:', error);
  }
}

// Add to cart
async function addToCart(productId) {
  try {
    const response = await fetch(`${API_URL}/cart`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        product_id: productId,
        quantity: 1
      })
    });

    const data = await response.json();

    if (data.success) {
      cart = data.cart;
      updateCartUI();
      showToast('Added to cart!');
    } else {
      showToast(data.error, 'error');
    }
  } catch (error) {
    console.error('Error adding to cart:', error);
    showToast('Failed to add to cart', 'error');
  }
}

// Update cart item quantity
async function updateCartQuantity(productId, quantity) {
  try {
    const response = await fetch(`${API_URL}/cart/${productId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ quantity })
    });

    const data = await response.json();

    if (data.success) {
      cart = data.cart;
      displayCart();
      updateCartCount();
    } else {
      showToast(data.error, 'error');
    }
  } catch (error) {
    console.error('Error updating cart:', error);
    showToast('Failed to update cart', 'error');
  }
}

// Remove from cart
async function removeFromCart(productId) {
  try {
    const response = await fetch(`${API_URL}/cart/${productId}`, {
      method: 'DELETE'
    });

    const data = await response.json();

    if (data.success) {
      cart = data.cart;
      displayCart();
      updateCartCount();
      showToast('Item removed');
    }
  } catch (error) {
    console.error('Error removing from cart:', error);
    showToast('Failed to remove item', 'error');
  }
}

// Checkout
async function checkout() {
  try {
    const response = await fetch(`${API_URL}/checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        customer: {
          name: 'Guest User'
        }
      })
    });

    const data = await response.json();

    if (data.success) {
      cart = [];
      updateCartUI();
      toggleCart();
      showToast('Order placed successfully! 🎉');
    } else {
      showToast(data.error, 'error');
    }
  } catch (error) {
    console.error('Error during checkout:', error);
    showToast('Checkout failed', 'error');
  }
}

// ==================== UI FUNCTIONS ====================

// Display products
function displayProducts() {
  const grid = document.getElementById('productsGrid');

  if (!products || products.length === 0) {
    grid.innerHTML = `
            <div class="loading">
                <p style="font-size: 1.5rem; color: var(--gray);">
                    No products found 😕
                </p>
            </div>
        `;
    return;
  }

  grid.innerHTML = products.map(product => `
        <div class="product-card" onclick="showProductDetail(${product.id})">
            <div class="product-image-container">
                <img src="${product.image}" alt="${product.name}" class="product-image">
                ${product.stock < 10 ? `<span class="product-badge">Low Stock</span>` : ''}
            </div>
            <div class="product-info">
                <div class="product-brand">${product.brand}</div>
                <h3 class="product-name">${product.name}</h3>
                <div class="product-specs">
                    <span class="spec-tag">${product.specs.ram}</span>
                    <span class="spec-tag">${product.specs.storage}</span>
                    <span class="spec-tag">${product.specs.battery}</span>
                </div>
                <div class="product-footer">
                    <div class="product-price">$${product.price.toFixed(2)}</div>
                    <div class="product-rating">
                        <span>⭐</span>
                        <span>${product.rating}</span>
                    </div>
                </div>
                <button class="add-to-cart-btn" onclick="event.stopPropagation(); addToCart(${product.id})">
                    Add to Cart
                </button>
            </div>
        </div>
    `).join('');
}

// Show product detail
function showProductDetail(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;

  const modal = document.getElementById('productModal');
  const details = document.getElementById('productDetails');

  details.innerHTML = `
        <div style="display: grid; gap: 2rem;">
            <img src="${product.image}" alt="${product.name}" 
                 style="width: 100%; height: 400px; object-fit: cover; border-radius: 12px;">
            
            <div>
                <div style="color: var(--gray); font-size: 0.875rem; text-transform: uppercase; margin-bottom: 0.5rem;">
                    ${product.brand}
                </div>
                <h2 style="font-size: 2rem; font-weight: 700; margin-bottom: 1rem;">
                    ${product.name}
                </h2>
                <p style="color: var(--gray); margin-bottom: 1.5rem; line-height: 1.6;">
                    ${product.description || 'Premium smartphone with cutting-edge features.'}
                </p>
                
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin-bottom: 1.5rem;">
                    <div style="background: var(--light-gray); padding: 1rem; border-radius: 8px;">
                        <div style="font-size: 0.875rem; color: var(--gray); margin-bottom: 0.25rem;">RAM</div>
                        <div style="font-weight: 600;">${product.specs.ram}</div>
                    </div>
                    <div style="background: var(--light-gray); padding: 1rem; border-radius: 8px;">
                        <div style="font-size: 0.875rem; color: var(--gray); margin-bottom: 0.25rem;">Storage</div>
                        <div style="font-weight: 600;">${product.specs.storage}</div>
                    </div>
                    <div style="background: var(--light-gray); padding: 1rem; border-radius: 8px;">
                        <div style="font-size: 0.875rem; color: var(--gray); margin-bottom: 0.25rem;">Battery</div>
                        <div style="font-weight: 600;">${product.specs.battery}</div>
                    </div>
                    <div style="background: var(--light-gray); padding: 1rem; border-radius: 8px;">
                        <div style="font-size: 0.875rem; color: var(--gray); margin-bottom: 0.25rem;">Screen</div>
                        <div style="font-weight: 600;">${product.specs.screen}</div>
                    </div>
                </div>
                
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                    <div style="font-size: 2.5rem; font-weight: 700; color: var(--primary);">
                        $${product.price.toFixed(2)}
                    </div>
                    <div style="display: flex; align-items: center; gap: 0.5rem; color: #f59e0b;">
                        <span style="font-size: 1.5rem;">⭐</span>
                        <span style="font-size: 1.25rem; font-weight: 600;">${product.rating}</span>
                    </div>
                </div>
                
                <div style="display: flex; gap: 1rem;">
                    <button class="btn-primary" style="flex: 1;" onclick="addToCart(${product.id}); closeProductModal();">
                        Add to Cart
                    </button>
                    <button class="btn-secondary" onclick="closeProductModal();">
                        Close
                    </button>
                </div>
                
                <div style="margin-top: 1rem; padding: 1rem; background: var(--light-gray); border-radius: 8px;">
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <span style="font-size: 1.25rem;">📦</span>
                        <span style="color: var(--gray); font-size: 0.875rem;">
                            ${product.stock} units in stock
                        </span>
                    </div>
                </div>
            </div>
        </div>
    `;

  modal.classList.add('active');
}

// Close product modal
function closeProductModal() {
  const modal = document.getElementById('productModal');
  modal.classList.remove('active');
}

// Display cart
function displayCart() {
  const container = document.getElementById('cartItems');

  if (!cart || cart.length === 0) {
    container.innerHTML = `
            <div class="cart-empty">
                <div style="font-size: 4rem; margin-bottom: 1rem;">🛒</div>
                <h3>Your cart is empty</h3>
                <p style="margin-top: 0.5rem; color: var(--gray);">
                    Add some awesome products!
                </p>
            </div>
        `;

    document.querySelector('.modal-footer').style.display = 'none';
    return;
  }

  document.querySelector('.modal-footer').style.display = 'block';

  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  container.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${item.image}" alt="${item.name}" class="cart-item-image">
            <div class="cart-item-details">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-brand">${item.brand}</div>
                <div class="cart-item-price">$${item.price.toFixed(2)}</div>
                <div class="quantity-controls">
                    <button class="qty-btn" onclick="updateCartQuantity(${item.product_id}, ${item.quantity - 1})">
                        −
                    </button>
                    <span class="qty-display">${item.quantity}</span>
                    <button class="qty-btn" onclick="updateCartQuantity(${item.product_id}, ${item.quantity + 1})">
                        +
                    </button>
                </div>
            </div>
            <div class="cart-item-actions">
                <div style="font-weight: 700; font-size: 1.125rem; color: var(--primary); margin-bottom: auto;">
                    $${(item.price * item.quantity).toFixed(2)}
                </div>
                <button class="remove-btn" onclick="removeFromCart(${item.product_id})">
                    Remove
                </button>
            </div>
        </div>
    `).join('');

  document.getElementById('cartTotal').textContent = `$${total.toFixed(2)}`;
}

// Update cart UI
function updateCartUI() {
  updateCartCount();
  displayCart();
}

// Update cart count
function updateCartCount() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.getElementById('cartCount').textContent = count;
}

// Populate brand filter
function populateBrandFilter() {
  const select = document.getElementById('brandFilter');
  if (!select) return;

  brands.forEach(brand => {
    const option = document.createElement('option');
    option.value = brand;
    option.textContent = brand;
    select.appendChild(option);
  });
}

// Update products count
function updateProductsCount(count) {
  const countEl = document.getElementById('productsCount');
  if (countEl) {
    countEl.textContent = `Showing ${count} product${count !== 1 ? 's' : ''}`;
  }
}

// Show loading
function showLoading() {
  const grid = document.getElementById('productsGrid');
  grid.innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
            <p>Loading awesome products...</p>
        </div>
    `;
}

// ==================== FILTER FUNCTIONS ====================

// Apply filters
function applyFilters() {
  const filters = {
    brand: document.getElementById('brandFilter')?.value || '',
    search: document.getElementById('searchBox')?.value || '',
    sort: document.getElementById('sortFilter')?.value || '',
    min_price: document.getElementById('minPrice')?.value || '',
    max_price: document.getElementById('maxPrice')?.value || ''
  };

  loadProducts(filters);
}

// Reset filters
function resetFilters() {
  document.getElementById('searchBox').value = '';
  document.getElementById('brandFilter').value = '';
  document.getElementById('sortFilter').value = '';
  document.getElementById('minPrice').value = '';
  document.getElementById('maxPrice').value = '';

  loadProducts();
}

// ==================== MODAL FUNCTIONS ====================

// Toggle cart modal
function toggleCart() {
  const modal = document.getElementById('cartModal');
  modal.classList.toggle('active');

  if (modal.classList.contains('active')) {
    displayCart();
  }
}

// Toggle search overlay
function toggleSearch() {
  const overlay = document.getElementById('searchOverlay');
  overlay.classList.toggle('active');

  if (overlay.classList.contains('active')) {
    document.getElementById('mainSearch').focus();
  }
}

// Handle search
function handleSearch(event) {
  if (event.key === 'Enter') {
    const search = event.target.value;
    document.getElementById('searchBox').value = search;
    toggleSearch();
    applyFilters();
  }
}

// Close all modals
function closeAllModals() {
  document.querySelectorAll('.modal').forEach(modal => {
    modal.classList.remove('active');
  });
  document.getElementById('searchOverlay').classList.remove('active');
}

// Toggle mobile menu
function toggleMobileMenu() {
  const menu = document.querySelector('.nav-menu');
  if (menu) {
    menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
  }
}

// ==================== UTILITY FUNCTIONS ====================

// Show toast notification
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const messageEl = document.getElementById('toastMessage');

  messageEl.textContent = message;

  if (type === 'error') {
    toast.style.background = 'var(--danger)';
  } else {
    toast.style.background = 'var(--success)';
  }

  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// Scroll to products
function scrollToProducts() {
  document.getElementById('products').scrollIntoView({
    behavior: 'smooth'
  });
}

// Proceed to checkout
function proceedToCheckout() {
  if (cart.length === 0) {
    showToast('Cart is empty', 'error');
    return;
  }

  if (confirm('Proceed with checkout?')) {
    checkout();
  }
}




// ==================== CONSOLE INFO ====================
console.log(`
╔═══════════════════════════════════════╗
║       🚀 MobileHub v1.0              ║
║       Premium Mobile Store            ║
║                                       ║
║   API: ${API_URL}     ║
║   Status: Ready                       ║
╚═══════════════════════════════════════╝
`);