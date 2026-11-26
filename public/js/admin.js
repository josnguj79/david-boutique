let adminPin = sessionStorage.getItem('david_admin_pin') || '';
let allOrders = [];

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2600);
}

function showDashboard() {
  document.getElementById('login-section').classList.add('hidden');
  document.getElementById('dashboard-section').classList.remove('hidden');
  document.getElementById('logout-btn').classList.remove('hidden');
  fetchOrders();
}

function lockDashboard() {
  sessionStorage.removeItem('david_admin_pin');
  adminPin = '';
  document.getElementById('dashboard-section').classList.add('hidden');
  document.getElementById('logout-btn').classList.add('hidden');
  document.getElementById('login-section').classList.remove('hidden');
}

async function fetchOrders() {
  try {
    const res = await fetch('/api/orders', {
      headers: { 'x-admin-pin': adminPin }
    });

    if (res.status === 401) {
      lockDashboard();
      return showToast('Session expired. Please enter PIN.');
    }

    const data = await res.json();
    if (data.success) {
      allOrders = data.orders;
      updateKPIs();
      renderOrders();
    }
  } catch (err) {
    showToast('Error connecting to Turso backend.');
  }
}

function updateKPIs() {
  const validOrders = allOrders.filter((o) => o.status !== 'CANCELLED');
  const totalRevenue = validOrders.reduce((sum, o) => sum + Number(o.total_kes || 0), 0);
  const pendingCount = allOrders.filter((o) => ['RECEIVED', 'PROCESSING'].includes(o.status)).length;
  const deliveredCount = allOrders.filter((o) => o.status === 'DELIVERED').length;

  document.getElementById('kpi-total-orders').textContent = allOrders.length;
  document.getElementById('kpi-revenue').textContent = `KES ${totalRevenue.toLocaleString()}`;
  document.getElementById('kpi-pending').textContent = pendingCount;
  document.getElementById('kpi-delivered').textContent = deliveredCount;
}

function renderOrders() {
    const tbody = document.getElementById('orders-tbody');
    const search = document.getElementById('order-search').value.toLowerCase();
    const statusFilter = document.getElementById('status-filter').value;
  
    const filtered = allOrders.filter((order) => {
      const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter;
      const matchesQuery =
        order.order_ref.toLowerCase().includes(search) ||
        order.customer_name.toLowerCase().includes(search) ||
        order.customer_phone.toLowerCase().includes(search);
      return matchesStatus && matchesQuery;
    });
  
    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" data-label="Orders" style="text-align:center; color:var(--muted); padding:36px;">
            No orders match your current filter.
          </td>
        </tr>
      `;
      return;
    }
  
    tbody.innerHTML = filtered
      .map((order) => {
        const itemsHtml = order.items.length
          ? order.items
              .map(
                (it) =>
                  `<span class="item-pill">${it.qty}x ${it.product_name} (${it.size})</span>`
              )
              .join('')
          : '<span style="color:var(--muted); font-size:0.8rem;">No line items</span>';
  
        return `
          <tr>
            <td data-label="Order Ref & Date">
              <strong>${order.order_ref}</strong>
              <div style="font-size:0.78rem; color:var(--muted); margin-top:4px;">${order.created_at}</div>
            </td>
            <td data-label="Client & Delivery">
              <strong>${order.customer_name}</strong>
              <div style="font-size:0.82rem; color:var(--muted);">${order.customer_phone}</div>
              <div style="font-size:0.82rem; margin-top:2px;">${order.delivery_address}</div>
            </td>
            <td data-label="Pieces Ordered">${itemsHtml}</td>
            <td data-label="Payment & Total">
              <strong>KES ${Number(order.total_kes).toLocaleString()}</strong>
              <div style="font-size:0.75rem; text-transform:uppercase; color:var(--muted); margin-top:3px;">
                ${order.payment_method} (${order.currency})
              </div>
            </td>
            <td data-label="Fulfillment Status">
              <select
                class="status-select status-${order.status}"
                onchange="updateOrderStatus('${order.order_ref}', this.value)"
              >
                ${['RECEIVED', 'PROCESSING', 'DISPATCHED', 'DELIVERED', 'CANCELLED']
                  .map(
                    (st) =>
                      `<option value="${st}" ${order.status === st ? 'selected' : ''}>${st}</option>`
                  )
                  .join('')}
              </select>
            </td>
          </tr>
        `;
      })
      .join('');
  }
  
window.updateOrderStatus = async function (orderRef, newStatus) {
  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderRef)}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin
      },
      body: JSON.stringify({ status: newStatus })
    });
    const data = await res.json();
    if (data.success) {
      const target = allOrders.find((o) => o.order_ref === orderRef);
      if (target) target.status = newStatus;
      updateKPIs();
      renderOrders();
      showToast(`Order ${orderRef} updated to ${newStatus}`);
    }
  } catch (err) {
    showToast('Failed to update order status.');
  }
};

// Event Listeners
document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pinInput = document.getElementById('admin-pin-input').value.trim();

  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: pinInput })
    });
    const data = await res.json();
    if (data.success) {
      adminPin = pinInput;
      sessionStorage.setItem('david_admin_pin', adminPin);
      showDashboard();
    } else {
      showToast('Invalid Admin PIN');
    }
  } catch (err) {
    showToast('Server error during login');
  }
});

document.getElementById('logout-btn').addEventListener('click', lockDashboard);
document.getElementById('refresh-orders-btn').addEventListener('click', () => {
  fetchOrders();
  showToast('Orders refreshed');
});
document.getElementById('order-search').addEventListener('input', renderOrders);
document.getElementById('status-filter').addEventListener('change', renderOrders);

// Auto-unlock if already authenticated in this session
if (adminPin) {
  showDashboard();
}