/**
 * ═══════════════════════════════════════════════════════════
 * MobileHub - Advanced JavaScript Framework
 * Version: 2.0.0
 * Description: High-performance mobile store frontend
 * ═══════════════════════════════════════════════════════════
 */

// ==================== CONFIGURATION ====================
const CONFIG = {
  API_BASE_URL: 'http://localhost:5000/api',
  API_VERSION: 'v1',
  DEBOUNCE_DELAY: 300,
  TOAST_DURATION: 3000,
  ITEMS_PER_PAGE: 12,
  MAX_CART_ITEMS: 50,
  CACHE_DURATION: 5 * 60 * 1000, // 5 minutes
};

const API_ENDPOINTS = {
  PRODUCTS: `${CONFIG.API_BASE_URL}/${CONFIG.API_VERSION}/products`,
  BRANDS: `${CONFIG.API_BASE_URL}/${CONFIG.API_VERSION}/brands`,
  CART: `${CONFIG.API_BASE_URL}/${CONFIG.API_VERSION}/cart`,
  CHECKOUT: `${CONFIG.API_BASE_URL}/${CONFIG.API_VERSION}/checkout`,
  WISHLIST: `${CONFIG.API_BASE_URL}/${CONFIG.API_VERSION}/wishlist`,
};

// ==================== STATE MANAGEMENT ====================
const AppState = {
  products: [],
  filteredProducts: [],
  cart: [],
  wishlist: [],
  brands: [],
  currentPage: 1,
  totalPages: 1,
  filters: {
    brand: '',
    search: '',
    sort: '',
    storage: '',
    minPrice: '',
    maxPrice: '',
  },
  view: 'grid', // 'grid' or 'list'
  isLoading: false,
  cache: new Map(),
};

// ==================== UTILITY FUNCTIONS ====================

/**
 * Debounce function to limit API calls
 */
const debounce = (func, delay = CONFIG.DEBOUNCE_DELAY) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

/**
 * Throttle function for scroll events
 */
const throttle = (func, limit = 100) => {
  let inThrottle;
  return function (...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

/**
 * Format currency with symbol
 */
const formatCurrency = (amount, currency = '৳') => {
  return `${currency}${parseFloat(amount).toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

/**
 * Sanitize HTML to prevent XSS
 */
const sanitizeHTML = (str) => {
  const temp = document.createElement('div');
  temp.textContent = str;
  return temp.innerHTML;
};

/**
 * Check if element is in viewport
 */
const isInViewport = (element) => {
  const rect = element.getBoundingClientRect();
  return (
    rect.top >= 0 &&
    rect.left >= 0 &&
    rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
    rect.right <= (window.innerWidth || document.documentElement.clientWidth)
  );
};

/**
 * Lazy load images
 */
const lazyLoadImages = () => {
  const images = document.querySelectorAll('img[data-src]');

  const imageObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        img.src = img.dataset.src;
        img.removeAttribute('data-src');
        observer.unobserve(img);
      }
    });
  });

  images.forEach(img => imageObserver.observe(img));
};

/**
 * Cache management
 */
const CacheManager = {
  set(key, value, duration = CONFIG.CACHE_DURATION) {
    AppState.cache.set(key, {
      value,
      timestamp: Date.now(),
      duration,
    });
  },

  get(key) {
    const cached = AppState.cache.get(key);
    if (!cached) return null;

    const isExpired = Date.now() - cached.timestamp > cached.duration;
    if (isExpired) {
      AppState.cache.delete(key);
      return null;
    }

    return cached.value;
  },

  clear() {
    AppState.cache.clear();
  },
};

// ==================== API SERVICE ====================

const API = {
  /**
   * Generic fetch wrapper with error handling
   */
  async request(url, options = {}) {
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    };

    try {
      const response = await fetch(url, { ...defaultOptions, ...options });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      console.error('API Request Error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Load brands with caching
   */
  async loadBrands() {
    const cacheKey = 'brands';
    const cached = CacheManager.get(cacheKey);

    if (cached) {
      return { success: true, data: { brands: cached } };
    }

    const result = await this.request(API_ENDPOINTS.BRANDS);

    if (result.success && result.data.brands) {
      CacheManager.set(cacheKey, result.data.brands);
    }

    return result;
  },

  /**
   * Load products with filters
   */
  async loadProducts(filters = {}, page = 1) {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });

    params.append('page', page);
    params.append('limit', CONFIG.ITEMS_PER_PAGE);

    const url = `${API_ENDPOINTS.PRODUCTS}?${params.toString()}`;
    return await this.request(url);
  },

  /**
   * Load cart
   */
  async loadCart() {
    return await this.request(API_ENDPOINTS.CART);
  },

  /**
   * Add item to cart
   */
  async addToCart(productId, quantity = 1) {
    return await this.request(API_ENDPOINTS.CART, {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, quantity }),
    });
  },

  /**
   * Update cart item quantity
   */
  async updateCartQuantity(productId, quantity) {
    return await this.request(`${API_ENDPOINTS.CART}/${productId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    });
  },

  /**
   * Remove item from cart
   */
  async removeFromCart(productId) {
    return await this.request(`${API_ENDPOINTS.CART}/${productId}`, {
      method: 'DELETE',
    });
  },

  /**
   * Process checkout
   */
  async checkout(customerData) {
    return await this.request(API_ENDPOINTS.CHECKOUT, {
      method: 'POST',
      body: JSON.stringify({ customer: customerData }),
    });
  },

  /**
   * Load wishlist
   */
  async loadWishlist() {
    return await this.request(API_ENDPOINTS.WISHLIST);
  },

  /**
   * Toggle wishlist item
   */
  async toggleWishlist(productId) {
    return await this.request(`${API_ENDPOINTS.WISHLIST}/${productId}`, {
      method: 'POST',
    });
  },
};

// ==================== UI COMPONENTS ====================

const UI = {
  /**
   * Show toast notification
   */
  showToast(message, type = 'success', duration = CONFIG.TOAST_DURATION) {
    const toast = document.getElementById('toast');
    const messageEl = document.getElementById('toastMessage');
    const iconEl = toast.querySelector('.toast-icon');

    if (!toast || !messageEl) return;

    // Set icon and style based on type
    const icons = {
      success: 'fa-check-circle',
      error: 'fa-exclamation-circle',
      warning: 'fa-exclamation-triangle',
      info: 'fa-info-circle',
    };

    const colors = {
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#3b82f6',
    };

    iconEl.className = `fas ${icons[type] || icons.success} toast-icon`;
    toast.style.background = colors[type] || colors.success;
    messageEl.textContent = message;

    toast.classList.add('show');

    setTimeout(() => {
      toast.classList.remove('show');
    }, duration);
  },

  /**
   * Show loading spinner
   */
  showLoading(container = 'productsGrid') {
    const grid = document.getElementById(container);
    if (!grid) return;

    grid.innerHTML = `
      <div class="loading">
        <div class="spinner"></div>
        <p>Loading amazing products...</p>
      </div>
    `;
  },

  /**
   * Display products in grid/list view
   */
  displayProducts() {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;

    const products = AppState.filteredProducts;

    if (!products || products.length === 0) {
      grid.innerHTML = `
        <div class="loading">
          <div style="font-size: 4rem; margin-bottom: 1rem;">📱</div>
          <p style="font-size: 1.5rem; color: var(--text-light);">
            No products found
          </p>
          <button class="btn-primary" onclick="UI.resetFilters()" style="margin-top: 1rem;">
            Clear Filters
          </button>
        </div>
      `;
      return;
    }

    const viewClass = AppState.view === 'list' ? 'products-list' : 'products-grid';
    grid.className = viewClass;

    grid.innerHTML = products.map(product => this.createProductCard(product)).join('');

    // Initialize lazy loading for images
    lazyLoadImages();
  },

  /**
   * Create product card HTML
   */
  createProductCard(product) {
    const isList = AppState.view === 'list';
    const isInWishlist = AppState.wishlist.some(item => item.id === product.id);

    return `
      <article class="product-card ${isList ? 'list-view' : ''}" data-product-id="${product.id}">
        <div class="product-image-container">
          <img 
            data-src="${sanitizeHTML(product.image)}" 
            alt="${sanitizeHTML(product.name)}" 
            class="product-image"
            loading="lazy"
          >
          ${product.stock < 10 ? '<span class="product-badge badge-warning">Low Stock</span>' : ''}
          ${product.is_new ? '<span class="product-badge badge-new">New</span>' : ''}
          
          <div class="product-overlay">
            <button 
              class="btn-icon overlay-btn" 
              onclick="UI.showProductDetail(${product.id})"
              aria-label="Quick view"
            >
              <i class="fas fa-eye"></i>
            </button>
            <button 
              class="btn-icon overlay-btn ${isInWishlist ? 'active' : ''}" 
              onclick="ProductActions.toggleWishlist(${product.id})"
              aria-label="Add to wishlist"
            >
              <i class="fas fa-heart"></i>
            </button>
          </div>
        </div>

        <div class="product-info">
          <div class="product-brand">${sanitizeHTML(product.brand)}</div>
          <h3 class="product-name">${sanitizeHTML(product.name)}</h3>
          
          ${product.specs ? `
            <div class="product-specs">
              ${product.specs.ram ? `<span class="spec-tag"><i class="fas fa-memory"></i> ${product.specs.ram}</span>` : ''}
              ${product.specs.storage ? `<span class="spec-tag"><i class="fas fa-hdd"></i> ${product.specs.storage}</span>` : ''}
              ${product.specs.battery ? `<span class="spec-tag"><i class="fas fa-battery-full"></i> ${product.specs.battery}</span>` : ''}
            </div>
          ` : ''}

          <div class="product-footer">
            <div class="product-price-container">
              ${product.original_price ? `
                <span class="product-price-original">${formatCurrency(product.original_price)}</span>
              ` : ''}
              <span class="product-price">${formatCurrency(product.price)}</span>
              ${product.discount_percentage ? `
                <span class="discount-badge">${product.discount_percentage}% OFF</span>
              ` : ''}
            </div>
            
            <div class="product-rating">
              <i class="fas fa-star" style="color: #f59e0b;"></i>
              <span>${product.rating || '4.5'}</span>
              ${product.reviews_count ? `<span class="reviews-count">(${product.reviews_count})</span>` : ''}
            </div>
          </div>

          <button 
            class="add-to-cart-btn" 
            onclick="ProductActions.addToCart(${product.id})"
            ${product.stock === 0 ? 'disabled' : ''}
          >
            <i class="fas fa-shopping-cart"></i>
            ${product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
      </article>
    `;
  },

  /**
   * Show product detail modal
   */
  showProductDetail(productId) {
    const product = AppState.products.find(p => p.id === productId);
    if (!product) return;

    const modal = document.getElementById('productModal');
    const details = document.getElementById('productDetails');

    if (!modal || !details) return;

    details.innerHTML = `
      <div class="product-detail-content">
        <div class="product-detail-image">
          <img src="${sanitizeHTML(product.image)}" alt="${sanitizeHTML(product.name)}" />
          ${product.images && product.images.length > 1 ? `
            <div class="product-thumbnails">
              ${product.images.map((img, i) => `
                <img 
                  src="${img}" 
                  alt="View ${i + 1}"
                  onclick="this.closest('.product-detail-image').querySelector('img').src = '${img}'"
                  class="thumbnail"
                />
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="product-detail-info">
          <div class="product-brand-large">${sanitizeHTML(product.brand)}</div>
          <h2 class="product-title">${sanitizeHTML(product.name)}</h2>
          
          <div class="product-rating-large">
            <div class="stars">
              ${this.generateStars(product.rating || 4.5)}
            </div>
            <span class="rating-number">${product.rating || '4.5'}</span>
            ${product.reviews_count ? `<span class="reviews-text">(${product.reviews_count} reviews)</span>` : ''}
          </div>

          <p class="product-description">
            ${sanitizeHTML(product.description || 'Premium smartphone with cutting-edge features and exceptional performance.')}
          </p>

          ${product.specs ? `
            <div class="specs-grid">
              ${product.specs.ram ? `
                <div class="spec-item">
                  <i class="fas fa-memory"></i>
                  <div>
                    <div class="spec-label">RAM</div>
                    <div class="spec-value">${product.specs.ram}</div>
                  </div>
                </div>
              ` : ''}
              ${product.specs.storage ? `
                <div class="spec-item">
                  <i class="fas fa-hdd"></i>
                  <div>
                    <div class="spec-label">Storage</div>
                    <div class="spec-value">${product.specs.storage}</div>
                  </div>
                </div>
              ` : ''}
              ${product.specs.battery ? `
                <div class="spec-item">
                  <i class="fas fa-battery-full"></i>
                  <div>
                    <div class="spec-label">Battery</div>
                    <div class="spec-value">${product.specs.battery}</div>
                  </div>
                </div>
              ` : ''}
              ${product.specs.screen ? `
                <div class="spec-item">
                  <i class="fas fa-mobile-alt"></i>
                  <div>
                    <div class="spec-label">Screen</div>
                    <div class="spec-value">${product.specs.screen}</div>
                  </div>
                </div>
              ` : ''}
              ${product.specs.camera ? `
                <div class="spec-item">
                  <i class="fas fa-camera"></i>
                  <div>
                    <div class="spec-label">Camera</div>
                    <div class="spec-value">${product.specs.camera}</div>
                  </div>
                </div>
              ` : ''}
              ${product.specs.processor ? `
                <div class="spec-item">
                  <i class="fas fa-microchip"></i>
                  <div>
                    <div class="spec-label">Processor</div>
                    <div class="spec-value">${product.specs.processor}</div>
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}

          <div class="product-price-section">
            ${product.original_price ? `
              <div class="price-original">${formatCurrency(product.original_price)}</div>
            ` : ''}
            <div class="price-current">${formatCurrency(product.price)}</div>
            ${product.discount_percentage ? `
              <div class="discount-badge-large">${product.discount_percentage}% OFF</div>
            ` : ''}
          </div>

          <div class="stock-info ${product.stock < 10 ? 'low-stock' : ''}">
            <i class="fas fa-box"></i>
            ${product.stock > 0 ? `
              <span>${product.stock} units available</span>
            ` : `
              <span>Out of stock</span>
            `}
          </div>

          <div class="product-actions-row">
            <button 
              class="btn-primary btn-large" 
              onclick="ProductActions.addToCart(${product.id}); UI.closeProductModal();"
              ${product.stock === 0 ? 'disabled' : ''}
            >
              <i class="fas fa-shopping-cart"></i> Add to Cart
            </button>
            <button 
              class="btn-secondary btn-large" 
              onclick="ProductActions.buyNow(${product.id})"
              ${product.stock === 0 ? 'disabled' : ''}
            >
              <i class="fas fa-bolt"></i> Buy Now
            </button>
          </div>

          <div class="product-features">
            <div class="feature-item">
              <i class="fas fa-truck"></i>
              <span>Free Delivery</span>
            </div>
            <div class="feature-item">
              <i class="fas fa-undo"></i>
              <span>7-Day Return</span>
            </div>
            <div class="feature-item">
              <i class="fas fa-shield-alt"></i>
              <span>Warranty</span>
            </div>
          </div>
        </div>
      </div>
    `;

    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  },

  /**
   * Generate star rating HTML
   */
  generateStars(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    let starsHTML = '';

    for (let i = 0; i < fullStars; i++) {
      starsHTML += '<i class="fas fa-star"></i>';
    }

    if (hasHalfStar) {
      starsHTML += '<i class="fas fa-star-half-alt"></i>';
    }

    for (let i = 0; i < emptyStars; i++) {
      starsHTML += '<i class="far fa-star"></i>';
    }

    return starsHTML;
  },

  /**
   * Close product modal
   */
  closeProductModal() {
    const modal = document.getElementById('productModal');
    if (modal) {
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }
  },

  /**
   * Display cart items
   */
  displayCart() {
    const container = document.getElementById('cartItems');
    const footer = document.querySelector('.modal-footer');
    const itemCount = document.getElementById('cartItemCount');

    if (!container) return;

    const cart = AppState.cart;

    if (!cart || cart.length === 0) {
      container.innerHTML = `
        <div class="empty-cart">
          <i class="fas fa-shopping-cart empty-icon"></i>
          <p class="empty-cart-message">Your cart is empty</p>
          <button class="btn-primary" onclick="UI.toggleCart(); UI.scrollToProducts();">
            <i class="fas fa-shopping-bag"></i> Start Shopping
          </button>
        </div>
      `;
      if (footer) footer.style.display = 'none';
      if (itemCount) itemCount.textContent = '0';
      return;
    }

    if (footer) footer.style.display = 'block';
    if (itemCount) itemCount.textContent = cart.length;

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const deliveryFee = subtotal >= 5000 ? 0 : 100;
    const total = subtotal + deliveryFee;

    container.innerHTML = cart.map(item => `
      <div class="cart-item" data-cart-item-id="${item.product_id}">
        <img src="${sanitizeHTML(item.image)}" alt="${sanitizeHTML(item.name)}" class="cart-item-image" />
        
        <div class="cart-item-details">
          <h4 class="cart-item-name">${sanitizeHTML(item.name)}</h4>
          <div class="cart-item-brand">${sanitizeHTML(item.brand)}</div>
          <div class="cart-item-price">${formatCurrency(item.price)}</div>
          
          <div class="quantity-controls">
            <button 
              class="qty-btn" 
              onclick="ProductActions.updateCartQuantity(${item.product_id}, ${Math.max(1, item.quantity - 1)})"
              aria-label="Decrease quantity"
              ${item.quantity <= 1 ? 'disabled' : ''}
            >
              <i class="fas fa-minus"></i>
            </button>
            <input 
              type="number" 
              class="qty-input" 
              value="${item.quantity}" 
              min="1" 
              max="99"
              onchange="ProductActions.updateCartQuantity(${item.product_id}, parseInt(this.value) || 1)"
              aria-label="Quantity"
            />
            <button 
              class="qty-btn" 
              onclick="ProductActions.updateCartQuantity(${item.product_id}, ${item.quantity + 1})"
              aria-label="Increase quantity"
            >
              <i class="fas fa-plus"></i>
            </button>
          </div>
        </div>

        <div class="cart-item-actions">
          <div class="cart-item-total">${formatCurrency(item.price * item.quantity)}</div>
          <button 
            class="remove-btn" 
            onclick="ProductActions.removeFromCart(${item.product_id})"
            aria-label="Remove item"
          >
            <i class="fas fa-trash-alt"></i> Remove
          </button>
        </div>
      </div>
    `).join('');

    // Update cart summary
    const subtotalEl = document.getElementById('cartSubtotal');
    const deliveryEl = document.getElementById('cartDelivery');
    const totalEl = document.getElementById('cartTotal');

    if (subtotalEl) subtotalEl.textContent = formatCurrency(subtotal);
    if (deliveryEl) deliveryEl.textContent = deliveryFee === 0 ? 'Free' : formatCurrency(deliveryFee);
    if (totalEl) totalEl.textContent = formatCurrency(total);
  },

  /**
   * Update cart count badge
   */
  updateCartCount() {
    const countEl = document.getElementById('cartCount');
    if (!countEl) return;

    const totalItems = AppState.cart.reduce((sum, item) => sum + item.quantity, 0);
    countEl.textContent = totalItems;

    // Animate badge
    countEl.classList.add('bounce');
    setTimeout(() => countEl.classList.remove('bounce'), 300);
  },

  /**
   * Update wishlist count badge
   */
  updateWishlistCount() {
    const countEl = document.getElementById('wishlistCount');
    if (!countEl) return;

    countEl.textContent = AppState.wishlist.length;
  },

  /**
   * Toggle cart modal
   */
  toggleCart() {
    const modal = document.getElementById('cartModal');
    if (!modal) return;

    const isHidden = modal.getAttribute('aria-hidden') === 'true';
    modal.setAttribute('aria-hidden', !isHidden);
    document.body.style.overflow = isHidden ? 'hidden' : '';

    if (isHidden) {
      this.displayCart();
    }
  },

  /**
   * Toggle search overlay
   */
  toggleSearch() {
    const overlay = document.getElementById('searchOverlay');
    if (!overlay) return;

    const isHidden = overlay.getAttribute('aria-hidden') === 'true';
    overlay.setAttribute('aria-hidden', !isHidden);

    if (isHidden) {
      const searchInput = document.getElementById('mainSearch');
      if (searchInput) {
        setTimeout(() => searchInput.focus(), 100);
      }
    }
  },

  /**
   * Clear search input
   */
  clearSearch() {
    const searchInput = document.getElementById('mainSearch');
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus();
    }
  },

  /**
   * Handle search input
   */
  handleSearch(event) {
    if (event.key === 'Enter') {
      const search = event.target.value.trim();
      const searchBox = document.getElementById('searchBox');

      if (searchBox) {
        searchBox.value = search;
      }

      this.toggleSearch();
      FilterManager.applyFilters();
    }
  },

  /**
   * Populate brand filter
   */
  populateBrandFilter() {
    const select = document.getElementById('brandFilter');
    if (!select || !AppState.brands.length) return;

    // Clear existing options except the first one
    while (select.options.length > 1) {
      select.remove(1);
    }

    AppState.brands.forEach(brand => {
      const option = document.createElement('option');
      option.value = brand.toLowerCase();
      option.textContent = brand;
      select.appendChild(option);
    });
  },

  /**
   * Update products count
   */
  updateProductsCount(count) {
    const countEl = document.getElementById('productsCount');
    if (!countEl) return;

    countEl.textContent = `Showing ${count} product${count !== 1 ? 's' : ''}`;
  },

  /**
   * Set view mode (grid/list)
   */
  setView(view) {
    AppState.view = view;

    const buttons = document.querySelectorAll('.view-btn');
    buttons.forEach(btn => btn.classList.remove('active'));

    const activeButton = document.querySelector(`.view-btn[onclick*="${view}"]`);
    if (activeButton) {
      activeButton.classList.add('active');
    }

    this.displayProducts();
  },

  /**
   * Scroll to products section
   */
  scrollToProducts() {
    const productsSection = document.getElementById('products');
    if (productsSection) {
      productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  },

  /**
   * Scroll to top
   */
  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  /**
   * Reset filters
   */
  resetFilters() {
    // Reset filter inputs
    const inputs = {
      searchBox: '',
      brandFilter: '',
      sortFilter: '',
      storageFilter: '',
      minPrice: '',
      maxPrice: '',
    };

    Object.entries(inputs).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) element.value = value;
    });

    // Reset state
    AppState.filters = {
      brand: '',
      search: '',
      sort: '',
      storage: '',
      minPrice: '',
      maxPrice: '',
    };

    // Reload products
    FilterManager.applyFilters();
  },
};

// ==================== FILTER MANAGER ====================

const FilterManager = {
  /**
   * Apply all filters
   */
  async applyFilters() {
    // Collect filter values
    AppState.filters = {
      brand: document.getElementById('brandFilter')?.value || '',
      search: document.getElementById('searchBox')?.value || '',
      sort: document.getElementById('addtocart')?.value || '',
    },
  }  
};