// State
const state = {
    products: [],
    customers: [],
    orders: [],
    loading: true
};

// API Endpoints
const API = {
    customers: '/api/customers',
    products: '/api/products',
    orders: '/api/orders'
};

// Formatting
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    }).format(amount);
};

const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
};

// Init
document.addEventListener('DOMContentLoaded', () => {
    fetchData();

    // Router logic
    window.addEventListener('hashchange', handleRoute);

    // Initial route
    if (!window.location.hash) {
        history.replaceState(null, null, '#dashboard');
    }
    handleRoute();

    // Search Listener
    document.getElementById('searchInput').addEventListener('input', (e) => {
        handleSearch(e.target.value);
    });

    // Sort Listener
    document.getElementById('sortSelect').addEventListener('change', (e) => {
        handleSort(e.target.value);
    });

    // Mobile Menu Toggle
    document.getElementById('menuToggle').addEventListener('click', () => {
        document.querySelector('.sidebar').classList.toggle('open');
    });
});

function handleSearch(query) {
    state.searchQuery = query.toLowerCase();
    handleRoute();
}

function handleSort(option) {
    state.sortOption = option;
    handleRoute();
}

async function fetchData() {
    try {
        const [prodRes, custRes, ordRes] = await Promise.all([
            fetch(API.products),
            fetch(API.customers),
            fetch(API.orders)
        ]);

        const products = await prodRes.json();
        const customers = await custRes.json();
        const orders = await ordRes.json();

        state.products = products.data;
        state.customers = customers.data;
        state.orders = orders.data;
        state.loading = false;
        state.searchQuery = ""; // Initialize search query
        state.sortOption = "default"; // Initialize sort option

        handleRoute(); // Re-render current view with data
    } catch (error) {
        console.error("Failed to fetch data", error);
        document.getElementById('content-area').innerHTML = `
            <div class="loading-state">
                <i class="fa-solid fa-triangle-exclamation" style="color: var(--danger)"></i>
                <p>Failed to load data. Please try again later.</p>
            </div>
        `;
    }
}

function handleRoute() {
    if (state.loading) return;

    const hash = window.location.hash.substring(1) || 'dashboard';

    // Update Sidebar
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${hash}`) {
            link.classList.add('active');
        }
    });

    // Render View
    const content = document.getElementById('content-area');
    const title = document.getElementById('page-title');

    title.textContent = hash.charAt(0).toUpperCase() + hash.slice(1);

    // Apply Filters
    let filteredProducts = state.products;
    let filteredOrders = state.orders;
    let filteredCustomers = state.customers;

    if (state.searchQuery) {
        const q = state.searchQuery;
        filteredProducts = state.products.filter(p => p.name.toLowerCase().includes(q));
        filteredOrders = state.orders.filter(o =>
            o.orderId.toString().includes(q) ||
            state.customers.find(c => c.id === o.customerId)?.name.toLowerCase().includes(q)
        );
        filteredCustomers = state.customers.filter(c => c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q));
    }

    // Apply Sorting
    const sort = state.sortOption;
    if (sort && sort !== 'default') {
        // Sort Products
        if (hash === 'products' || hash === 'dashboard') {
            filteredProducts.sort((a, b) => {
                if (sort === 'price-asc') return a.price - b.price;
                if (sort === 'price-desc') return b.price - a.price;
                return 0;
            });
        }

        // Sort Orders
        if (hash === 'orders' || hash === 'dashboard') {
            filteredOrders.sort((a, b) => {
                if (sort === 'date-newest') return new Date(b.orderDate) - new Date(a.orderDate);
                if (sort === 'date-oldest') return new Date(a.orderDate) - new Date(b.orderDate);

                // For order price sorting, we need to calculate order total
                const getOrderTotal = (order) => {
                    const p = state.products.find(p => p.id === order.productId);
                    return p ? p.price : 0;
                };

                if (sort === 'price-asc') return getOrderTotal(a) - getOrderTotal(b);
                if (sort === 'price-desc') return getOrderTotal(b) - getOrderTotal(a);

                return 0;
            });
        }
    }

    switch (hash) {
        case 'dashboard':
            renderDashboard(content, filteredOrders, filteredProducts);
            break;
        case 'products':
            renderProducts(content, filteredProducts);
            break;
        case 'orders':
            renderOrders(content, filteredOrders);
            break;
        case 'customers':
            renderCustomers(content, filteredCustomers);
            break;
        default:
            renderDashboard(content, filteredOrders, filteredProducts);
    }
}

function router(route) {
    // Helper to update hash (optional, as <a> tags do this already)
    // window.location.hash = route;
}

// Render Functions
function renderDashboard(container, orders, products) {
    // Calculations
    const totalRevenue = orders.reduce((acc, order) => {
        const product = products.find(p => p.id === order.productId);
        return acc + (product ? product.price : 0);
    }, 0);

    const totalOrders = orders.length;
    const totalProducts = products.length;
    const recentOrders = orders.slice(0, 5); // Simple recent approach

    container.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card animate-fade-in stagger-1">
                <div class="stat-icon"><i class="fa-solid fa-sack-dollar"></i></div>
                <div class="stat-info">
                    <h3>Total Revenue</h3>
                    <p>${formatCurrency(totalRevenue)}</p>
                </div>
            </div>
            <div class="stat-card animate-fade-in stagger-2">
                <div class="stat-icon"><i class="fa-solid fa-cart-shopping"></i></div>
                <div class="stat-info">
                    <h3>Total Orders</h3>
                    <p>${totalOrders}</p>
                </div>
            </div>
            <div class="stat-card animate-fade-in stagger-3">
                <div class="stat-icon"><i class="fa-solid fa-shirt"></i></div>
                <div class="stat-info">
                    <h3>Total Products</h3>
                    <p>${totalProducts}</p>
                </div>
            </div>
            <div class="stat-card animate-fade-in stagger-4">
                <div class="stat-icon"><i class="fa-solid fa-users"></i></div>
                <div class="stat-info">
                    <h3>Total Customers</h3>
                    <p>${state.customers.length}</p>
                </div>
            </div>
        </div>

        <div class="charts-grid">
            <div class="chart-card animate-fade-in stagger-5">
                <h3>Revenue by Product</h3>
                <div class="chart-container">
                    <canvas id="revenueChart"></canvas>
                </div>
            </div>
            <div class="chart-card animate-fade-in stagger-5">
                <h3>Order Status</h3>
                <div class="chart-container pie-chart-container">
                    <canvas id="statusChart"></canvas>
                </div>
            </div>
        </div>

        <div class="table-container animate-fade-in">
            <div class="table-header">
                <h3>Recent Orders</h3>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Product</th>
                        <th>Date</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${recentOrders.map(order => {
        const product = products.find(p => p.id === order.productId);
        const customer = state.customers.find(c => c.id === order.customerId);
        return `
                            <tr>
                                <td>#${order.orderId}</td>
                                <td>${customer ? customer.name : 'Unknown'}</td>
                                <td>${product ? product.name : 'Unknown'}</td>
                                <td>${formatDate(order.orderDate)}</td>
                                <td><span class="status-badge ${order.status === 'Completed' ? 'status-completed' : 'status-pending'}">${order.status}</span></td>
                            </tr>
                        `;
    }).join('')}
                </tbody>
            </table>
        </div>
    `;

    // Defer chart rendering to ensure DOM is updated
    setTimeout(() => renderCharts(orders, products), 0);
}

function renderCharts(orders, products) {
    try {
        if (typeof Chart === 'undefined') {
            console.warn('Chart.js not loaded');
            return;
        }

        const ctxRevenue = document.getElementById('revenueChart');
        const ctxStatus = document.getElementById('statusChart');

        if (!ctxRevenue || !ctxStatus) {
            console.warn('Canvas elements not found');
            return;
        }

        // Destroy existing charts if they exist
        if (state.revenueChart) state.revenueChart.destroy();
        if (state.statusChart) state.statusChart.destroy();

        // Prepare Data for Revenue Chart
        const productRevenue = {};
        orders.forEach(order => {
            const product = products.find(p => p.id === order.productId);
            if (product) {
                productRevenue[product.name] = (productRevenue[product.name] || 0) + product.price;
            }
        });

        state.revenueChart = new Chart(ctxRevenue.getContext('2d'), {
            type: 'bar',
            data: {
                labels: Object.keys(productRevenue),
                datasets: [{
                    label: 'Revenue (INR)',
                    data: Object.values(productRevenue),
                    backgroundColor: 'rgba(99, 102, 241, 0.5)',
                    borderColor: 'rgba(99, 102, 241, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true }
                }
            }
        });

        // Prepare Data for Status Chart
        const statusCounts = {};
        orders.forEach(order => {
            statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
        });

        state.statusChart = new Chart(ctxStatus, {
            type: 'pie',
            data: {
                labels: Object.keys(statusCounts),
                datasets: [{
                    data: Object.values(statusCounts),
                    backgroundColor: [
                        'rgba(16, 185, 129, 0.5)',
                        'rgba(245, 158, 11, 0.5)',
                        'rgba(239, 68, 68, 0.5)'
                    ],
                    borderColor: [
                        'rgba(16, 185, 129, 1)',
                        'rgba(245, 158, 11, 1)',
                        'rgba(239, 68, 68, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: { boxWidth: 12, font: { size: 10 } }
                    }
                }
            }
        });
    } catch (error) {
        console.error("Error rendering charts:", error);
    }
}

function renderProducts(container, products) {
    container.innerHTML = `
        <div class="products-grid">
            ${products.map((product, index) => {
        // Specific fix for Men Kurta Set if needed, or just robust fallback
        console.log(`Rendering product: ${product.name}, Image: ${product.image}`);
        return `
                <div class="product-card animate-fade-in" style="animation-delay: ${index * 0.05}s">
                    <div class="product-image">
                        <img src="${product.image}" alt="${product.name}" 
                             onerror="this.onerror=null; this.src='https://placehold.co/300x400?text=Product+Image'">
                    </div>
                    <div class="product-details">
                        <div class="product-cat">Clothing</div>
                        <h3 class="product-name">${product.name}</h3>
                        <div class="product-meta">
                            <span class="product-price">${formatCurrency(product.price)}</span>
                            <span class="product-stock">${product.stock} in stock</span>
                        </div>
                    </div>
                </div>
            `;
    }).join('')}
        </div>
    `;
}

function renderOrders(container, orders) {
    container.innerHTML = `
         <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Product</th>
                        <th>Order Date</th>
                        <th>Delivery Date</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${orders.map((order, index) => {
        const product = state.products.find(p => p.id === order.productId);
        const customer = state.customers.find(c => c.id === order.customerId);
        return `
                            <tr class="animate-fade-in" style="animation-delay: ${index * 0.05}s">
                                <td>#${order.orderId}</td>
                                <td>${customer ? customer.name : 'Unknown'}</td>
                                <td>${product ? product.name : 'Unknown'}</td>
                                <td>${formatDate(order.orderDate)}</td>
                                <td>${formatDate(order.deliveryDate)}</td>
                                <td><span class="status-badge ${order.status === 'Completed' ? 'status-completed' : 'status-pending'}">${order.status}</span></td>
                            </tr>
                        `;
    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function renderCustomers(container, customers) {
    container.innerHTML = `
        <div class="customer-list">
            ${customers.map((customer, index) => `
                <div class="customer-item animate-fade-in" style="animation-delay: ${index * 0.05}s">
                    <div class="customer-info">
                        <div class="customer-avatar">
                            ${customer.name.charAt(0)}
                        </div>
                        <div class="customer-details">
                            <h4>${customer.name}</h4>
                            <p><i class="fa-solid fa-location-dot"></i> ${customer.city}</p>
                        </div>
                    </div>
                    <div class="customer-contact">
                        <p><i class="fa-solid fa-phone"></i> ${customer.mobile}</p>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}
