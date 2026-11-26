const PRODUCTS = [
    {
      id: 1,
      name: "Milan Double-Breasted Blazer",
      category: "tailoring",
      priceKES: 18500,
      badge: "Bestseller",
      sizes: ["S", "M", "L", "XL"],
      image: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=600&q=80"
    },
    {
      id: 2,
      name: "Amalfi Silk Wrap Dress",
      category: "womens",
      priceKES: 14200,
      badge: "New Arrival",
      sizes: ["XS", "S", "M", "L"],
      image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=600&q=80"
    },
    {
      id: 3,
      name: "Verona Suede Penny Loafers",
      category: "footwear",
      priceKES: 12800,
      badge: "Handcrafted",
      sizes: ["40", "41", "42", "43", "44"],
      image: "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=600&q=80"
    },
    {
      id: 4,
      name: "Aurelia Structured Leather Tote",
      category: "accessories",
      priceKES: 16000,
      badge: "Limited",
      sizes: ["One Size"],
      image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=600&q=80"
    },
    {
      id: 5,
      name: "Savile Pleated Linen Trousers",
      category: "tailoring",
      priceKES: 9500,
      badge: "",
      sizes: ["30", "32", "34", "36"],
      image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=600&q=80"
    },
    {
      id: 6,
      name: "Sienna Cashmere Knit Trench",
      category: "womens",
      priceKES: 21000,
      badge: "Editor's Pick",
      sizes: ["S", "M", "L"],
      image: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=600&q=80"
    }
  ];
  
  const EXCHANGE_RATE = 130; // 1 USD = 130 KES
  const FREE_SHIPPING_KES = 15000;
  
  let state = {
    currency: "KES",
    category: "all",
    search: "",
    sort: "featured",
    selectedSizes: {},
    cart: JSON.parse(localStorage.getItem("david_boutique_cart") || "[]")
  };
  
  function formatPrice(amountKES) {
    if (state.currency === "USD") {
      return `$${(amountKES / EXCHANGE_RATE).toFixed(2)}`;
    }
    return `KES ${amountKES.toLocaleString()}`;
  }
  
  function saveCart() {
    localStorage.setItem("david_boutique_cart", JSON.stringify(state.cart));
    renderCart();
  }
  
  function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2600);
  }
  
  function renderProducts() {
    const grid = document.getElementById("product-grid");
    let filtered = PRODUCTS.filter(p => {
      const matchCat = state.category === "all" || p.category === state.category;
      const matchSearch = p.name.toLowerCase().includes(state.search.toLowerCase());
      return matchCat && matchSearch;
    });
  
    if (state.sort === "price-asc") filtered.sort((a, b) => a.priceKES - b.priceKES);
    if (state.sort === "price-desc") filtered.sort((a, b) => b.priceKES - a.priceKES);
  
    grid.innerHTML = filtered.map(product => {
      const activeSize = state.selectedSizes[product.id] || product.sizes[0];
      return `
        <article class="product-card">
          <div class="product-img-wrap">
            ${product.badge ? `<span class="badge">${product.badge}</span>` : ""}
            <img src="${product.image}" alt="${product.name}" loading="lazy" />
          </div>
          <div class="product-info">
            <span class="product-cat">${product.category}</span>
            <h3 class="product-title">${product.name}</h3>
            <div class="product-price">${formatPrice(product.priceKES)}</div>
            <div class="size-row">
              ${product.sizes.map(size => `
                <button type="button"
                  class="size-pill ${size === activeSize ? "selected" : ""}"
                  onclick="selectSize(${product.id}, '${size}')">
                  ${size}
                </button>
              `).join("")}
            </div>
            <button type="button" class="add-btn" onclick="addToCart(${product.id})">
              Add to Bag
            </button>
          </div>
        </article>
      `;
    }).join("");
  }
  
  window.selectSize = function(productId, size) {
    state.selectedSizes[productId] = size;
    renderProducts();
  };
  
  window.addToCart = function(productId) {
    const product = PRODUCTS.find(p => p.id === productId);
    const size = state.selectedSizes[productId] || product.sizes[0];
    const existing = state.cart.find(item => item.id === productId && item.size === size);
  
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({
        id: product.id,
        name: product.name,
        priceKES: product.priceKES,
        image: product.image,
        size,
        qty: 1
      });
    }
  
    saveCart();
    showToast(`Added ${product.name} (${size}) to bag`);
  };
  
  window.updateQty = function(index, delta) {
    state.cart[index].qty += delta;
    if (state.cart[index].qty <= 0) {
      state.cart.splice(index, 1);
    }
    saveCart();
  };
  
  function renderCart() {
    const container = document.getElementById("cart-items");
    const countEl = document.getElementById("cart-count");
    const subtotalEl = document.getElementById("cart-subtotal");
    const shippingText = document.getElementById("shipping-text");
    const shippingBar = document.getElementById("shipping-bar");
  
    const totalItems = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotalKES = state.cart.reduce((sum, item) => sum + item.priceKES * item.qty, 0);
  
    countEl.textContent = totalItems;
    subtotalEl.textContent = formatPrice(subtotalKES);
  
    // Shipping progress bar
    const pct = Math.min(100, (subtotalKES / FREE_SHIPPING_KES) * 100);
    shippingBar.style.width = `${pct}%`;
    if (subtotalKES >= FREE_SHIPPING_KES) {
      shippingText.textContent = "You have unlocked complimentary express delivery!";
    } else {
      const remaining = FREE_SHIPPING_KES - subtotalKES;
      shippingText.textContent = `Add ${formatPrice(remaining)} more for free express delivery`;
    }
  
    if (state.cart.length === 0) {
      container.innerHTML = `<p style="color: var(--muted); text-align:center; margin-top:40px;">Your shopping bag is currently empty.</p>`;
      return;
    }
  
    container.innerHTML = state.cart.map((item, idx) => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" />
        <div class="cart-item-details">
          <strong>${item.name}</strong>
          <div style="font-size:0.8rem; color:var(--muted);">Size: ${item.size}</div>
          <div style="font-weight:600; margin-top:4px;">${formatPrice(item.priceKES * item.qty)}</div>
          <div class="qty-controls">
            <button type="button" onclick="updateQty(${idx}, -1)">-</button>
            <span>${item.qty}</span>
            <button type="button" onclick="updateQty(${idx}, 1)">+</button>
          </div>
        </div>
      </div>
    `).join("");
  }
  
  function toggleCart(open) {
    const drawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("cart-backdrop");
    drawer.classList.toggle("open", open);
    backdrop.classList.toggle("hidden", !open);
  }
  
  // Event Listeners
  document.getElementById("open-cart-btn").addEventListener("click", () => toggleCart(true));
  document.getElementById("close-cart-btn").addEventListener("click", () => toggleCart(false));
  document.getElementById("cart-backdrop").addEventListener("click", () => toggleCart(false));
  
  document.getElementById("currency-toggle").addEventListener("click", (e) => {
    state.currency = state.currency === "KES" ? "USD" : "KES";
    e.target.textContent = state.currency;
    renderProducts();
    renderCart();
  });
  
  document.getElementById("category-nav").addEventListener("click", (e) => {
    if (!e.target.matches(".nav-btn")) return;
    document.querySelectorAll(".nav-btn").forEach(btn => btn.classList.remove("active"));
    e.target.classList.add("active");
    state.category = e.target.dataset.category;
    document.getElementById("catalog-title").textContent = e.target.textContent;
    renderProducts();
  });
  
  document.getElementById("search-input").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderProducts();
  });
  
  document.getElementById("sort-select").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderProducts();
  });
  
  // Checkout Modal & Node API Submission
  document.getElementById("checkout-btn").addEventListener("click", () => {
    if (state.cart.length === 0) return showToast("Your bag is empty");
    toggleCart(false);
    const subtotalKES = state.cart.reduce((sum, item) => sum + item.priceKES * item.qty, 0);
    document.getElementById("modal-total").textContent = formatPrice(subtotalKES);
    document.getElementById("checkout-form").classList.remove("hidden");
    document.getElementById("order-confirmation").classList.add("hidden");
    document.getElementById("checkout-modal").classList.remove("hidden");
  });
  
  document.getElementById("close-modal-btn").addEventListener("click", () => {
    document.getElementById("checkout-modal").classList.add("hidden");
  });
  
  document.getElementById("checkout-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const subtotalKES = state.cart.reduce((sum, item) => sum + item.priceKES * item.qty, 0);
  
    const payload = {
      customer: {
        name: document.getElementById("cust-name").value,
        phone: document.getElementById("cust-phone").value,
        address: document.getElementById("cust-address").value,
        paymentMethod: document.getElementById("payment-method").value
      },
      items: state.cart,
      total: subtotalKES,
      currency: state.currency
    };
  
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
  
      if (data.success) {
        state.cart = [];
        saveCart();
        document.getElementById("checkout-form").classList.add("hidden");
        const conf = document.getElementById("order-confirmation");
        conf.innerHTML = `
          <h4 style="font-family:var(--font-serif); font-size:1.6rem; margin-bottom:8px;">Order Confirmed</h4>
          <p>Reference: <strong>${data.orderId}</strong></p>
          <p style="color:var(--muted); margin-top:8px;">Thank you, ${payload.customer.name}. We are preparing your David Boutique order.</p>
        `;
        conf.classList.remove("hidden");
      }
    } catch (err) {
      showToast("Error connecting to server.");
    }
  });
  const menuToggleBtn = document.getElementById('menu-toggle-btn');
const categoryNav = document.getElementById('category-nav');

if (menuToggleBtn && categoryNav) {
  menuToggleBtn.addEventListener('click', () => {
    const isOpen = categoryNav.classList.toggle('open');
    menuToggleBtn.setAttribute('aria-expanded', String(isOpen));
  });

  categoryNav.addEventListener('click', (e) => {
    if (e.target.closest('.nav-btn') && window.innerWidth <= 820) {
      categoryNav.classList.remove('open');
      menuToggleBtn.setAttribute('aria-expanded', 'false');
    }
  });
}
  // Initialize
  renderProducts();
  renderCart();