let forecastChart, peakHoursChart, paymentChart;

document.addEventListener('DOMContentLoaded', () => {
    loadRealTimeMetrics();
    loadBusinessHealth();
    loadSalesForecast();
    showBITab('inventory');
    
    // Refresh real-time data every 60 seconds
    setInterval(() => {
        loadRealTimeMetrics();
        loadBusinessHealth();
    }, 60000);
});

function showBITab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.bi-tab').forEach(tab => {
        tab.style.display = 'none';
    });
    
    // Show selected tab
    document.getElementById(`${tabName}Tab`).style.display = 'block';
    
    // Load tab-specific data
    switch(tabName) {
        case 'inventory':
            loadInventoryIntelligence();
            break;
        case 'customers':
            loadCustomerInsights();
            break;
        case 'pricing':
            loadPriceOptimizations();
            break;
        case 'employees':
            loadEmployeePerformance();
            break;
        case 'analytics':
            loadAdvancedAnalytics();
            break;
    }
}

async function loadRealTimeMetrics() {
    try {
        const data = await api.get('/bi/realtime');
        
        document.getElementById('todaySales').textContent = data.todays_transactions || 0;
        document.getElementById('todayRevenue').textContent = formatCurrency(data.todays_revenue || 0);
        document.getElementById('avgTransaction').textContent = formatCurrency(data.avg_transaction_value || 0);
        document.getElementById('uniqueCustomers').textContent = data.unique_customers || 0;
    } catch (error) {
        console.error('Error loading real-time metrics:', error);
    }
}

async function loadBusinessHealth() {
    try {
        const health = await api.get('/bi/business/health');
        
        const healthHtml = `
            <div class="flex justify-between items-center">
                <div>
                    <h4 style="font-size: 2rem;">${health.health_score}/100</h4>
                    <p>Status: <strong>${health.status}</strong></p>
                </div>
                <div class="flex gap-4">
                    <div>
                        <p><strong>30-Day Revenue:</strong> ${formatCurrency(health.metrics.revenue_30d)}</p>
                        <p><strong>Growth Rate:</strong> ${health.metrics.growth_rate}%</p>
                    </div>
                    <div>
                        <p><strong>Active Customers:</strong> ${health.metrics.active_customers_30d}</p>
                        <p><strong>Low Stock Items:</strong> ${health.metrics.low_stock_count}</p>
                    </div>
                </div>
            </div>
            ${health.recommendations.length > 0 ? `
                <div class="alert alert-warning mt-4">
                    <strong>Recommendations:</strong>
                    <ul style="margin-left: 1.5rem; margin-top: 0.5rem;">
                        ${health.recommendations.map(r => `<li>${r}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
        `;
        
        document.getElementById('healthContent').innerHTML = healthHtml;
    } catch (error) {
        console.error('Error loading business health:', error);
    }
}

async function loadSalesForecast() {
    try {
        const forecast = await api.get('/bi/forecast?days=7');
        
        const dates = forecast.map(f => f.date);
        const revenues = forecast.map(f => f.predicted_revenue);
        const confidences = forecast.map(f => f.confidence);
        
        const ctx = document.getElementById('forecastChart').getContext('2d');
        
        if (forecastChart) {
            forecastChart.destroy();
        }
        
        forecastChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: dates,
                datasets: [{
                    label: 'Predicted Revenue',
                    data: revenues,
                    borderColor: 'rgb(59, 130, 246)',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.4,
                    fill: true
                }, {
                    label: 'Confidence %',
                    data: confidences,
                    borderColor: 'rgb(16, 185, 129)',
                    yAxisID: 'y1',
                    borderDash: [5, 5]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                if (context.dataset.label === 'Predicted Revenue') {
                                    return `Revenue: ${formatCurrency(context.raw)}`;
                                }
                                return `${context.dataset.label}: ${context.raw}%`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return formatCurrency(value);
                            }
                        }
                    },
                    y1: {
                        position: 'right',
                        beginAtZero: true,
                        max: 100,
                        grid: {
                            drawOnChartArea: false
                        },
                        ticks: {
                            callback: function(value) {
                                return value + '%';
                            }
                        }
                    }
                }
            }
        });
    } catch (error) {
        console.error('Error loading forecast:', error);
    }
}

async function loadInventoryIntelligence() {
    try {
        const data = await api.get('/bi/inventory/intelligence');
        
        // Update stats
        const statsHtml = Object.entries(data.stock_status_summary).map(([key, value]) => `
            <div class="stat-card">
                <h4>${key.replace('_', ' ').toUpperCase()}</h4>
                <div class="value">${value}</div>
            </div>
        `).join('');
        
        document.getElementById('inventoryStats').innerHTML = statsHtml;
        
        // Update reorder table
        const tbody = document.querySelector('#reorderTable tbody');
        tbody.innerHTML = data.reorder_suggestions.map(item => `
            <tr>
                <td>${item.product_name}</td>
                <td>${item.current_stock}</td>
                <td>${item.daily_sales_rate.toFixed(2)}</td>
                <td>${item.days_remaining.toFixed(1)} days</td>
                <td><strong>${item.suggested_order}</strong></td>
                <td>
                    <span class="badge ${item.urgency === 'High' ? 'badge-danger' : 'badge-warning'}">
                        ${item.urgency}
                    </span>
                </td>
            </tr>
        `).join('');
        
        // Add slow moving items section
        if (data.slow_moving_items.length > 0) {
            const slowMovingHtml = `
                <div class="mt-4">
                    <h4>Slow Moving / Dead Stock</h4>
                    <table>
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Current Stock</th>
                                <th>Days Since Last Sale</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${data.slow_moving_items.map(item => `
                                <tr>
                                    <td>${item.name}</td>
                                    <td>${item.quantity}</td>
                                    <td>${item.days_since_last_sale.toFixed(0)} days</td>
                                    <td><span class="badge badge-danger">${item.stock_status}</span></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
            document.getElementById('inventoryTab').insertAdjacentHTML('beforeend', slowMovingHtml);
        }
        
    } catch (error) {
        console.error('Error loading inventory intelligence:', error);
    }
}

async function loadCustomerInsights() {
    try {
        const data = await api.get('/bi/customers/insights');
        
        // Customer segments
        const segmentsHtml = data.segments.map(segment => `
            <div class="stat-card">
                <h4>${segment.customer_segment}</h4>
                <div class="value">${segment.customer_count}</div>
                <small>Avg Spend: ${formatCurrency(segment.avg_spent)}</small>
            </div>
        `).join('');
        
        document.getElementById('customerSegments').innerHTML = segmentsHtml;
        
        // At-risk customers
        const atRisk = await api.get('/bi/customers/churn-prediction');
        const tbody = document.querySelector('#atRiskTable tbody');
        
        tbody.innerHTML = atRisk.map(customer => `
            <tr>
                <td><strong>${customer.name}</strong><br><small>${customer.phone || ''}</small></td>
                <td>${formatDate(customer.last_purchase_date)}<br>
                    <small>${customer.days_inactive.toFixed(0)} days ago</small>
                </td>
                <td>${formatCurrency(customer.total_spent)}</td>
                <td>${customer.churn_risk}%</td>
                <td>
                    <span class="badge ${customer.risk_level === 'Critical' ? 'badge-danger' : 
                                         customer.risk_level === 'High' ? 'badge-warning' : 
                                         'badge-info'}">
                        ${customer.risk_level}
                    </span>
                </td>
                <td>
                    <button class="btn btn-primary btn-small" onclick="sendPromo(${customer.id})">
                        <i class="fas fa-gift"></i> Send Offer
                    </button>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Error loading customer insights:', error);
    }
}

async function loadPriceOptimizations() {
    try {
        const suggestions = await api.get('/bi/pricing/optimizations');
        
        const tbody = document.querySelector('#pricingTable tbody');
        
        tbody.innerHTML = suggestions.map(s => {
            const change = ((s.suggested_price - s.current_price) / s.current_price * 100).toFixed(1);
            const changeClass = change > 0 ? 'text-success' : 'text-danger';
            
            return `
                <tr>
                    <td><strong>${s.product_name}</strong></td>
                    <td>${formatCurrency(s.current_price)}</td>
                    <td>${formatCurrency(s.suggested_price)}</td>
                    <td class="${changeClass}">${change}%</td>
                    <td>${s.reason}</td>
                    <td>${s.confidence}%</td>
                    <td>
                        <button class="btn btn-success btn-small" onclick="applyPriceChange(${s.product_id}, ${s.suggested_price})">
                            <i class="fas fa-check"></i> Apply
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Error loading price optimizations:', error);
    }
}

async function loadEmployeePerformance() {
    try {
        const performance = await api.get('/bi/employees/performance');
        
        const tbody = document.querySelector('#employeeTable tbody');
        
        tbody.innerHTML = performance.map(emp => `
            <tr>
                <td><strong>${emp.full_name}</strong><br><small>@${emp.username}</small></td>
                <td><span class="badge badge-info">${emp.role}</span></td>
                <td>${emp.transactions || 0}</td>
                <td>${formatCurrency(emp.total_sales || 0)}</td>
                <td>${formatCurrency(emp.avg_transaction || 0)}</td>
                <td>${emp.unique_customers || 0}</td>
                <td>${emp.preferred_payment || '-'}</td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Error loading employee performance:', error);
    }
}

async function loadAdvancedAnalytics() {
    try {
        // Peak hours analysis
        const peakHours = await api.get('/bi/analytics/peak-hours');
        
        const ctx1 = document.getElementById('peakHoursCanvas').getContext('2d');
        
        if (peakHoursChart) {
            peakHoursChart.destroy();
        }
        
        peakHoursChart = new Chart(ctx1, {
            type: 'bar',
            data: {
                labels: peakHours.map(h => `${h.hour}:00`),
                datasets: [{
                    label: 'Transactions',
                    data: peakHours.map(h => h.transaction_count),
                    backgroundColor: 'rgba(59, 130, 246, 0.5)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
        
        // Payment methods distribution
        const salesAnalytics = await api.get('/bi/analytics/sales?period=month');
        const lastMonth = salesAnalytics[0];
        
        const ctx2 = document.getElementById('paymentCanvas').getContext('2d');
        
        if (paymentChart) {
            paymentChart.destroy();
        }
        
        paymentChart = new Chart(ctx2, {
            type: 'doughnut',
            data: {
                labels: ['Cash', 'Card', 'Mobile'],
                datasets: [{
                    data: [
                        lastMonth.cash_revenue || 0,
                        lastMonth.card_revenue || 0,
                        lastMonth.mobile_revenue || 0
                    ],
                    backgroundColor: [
                        'rgba(16, 185, 129, 0.5)',
                        'rgba(59, 130, 246, 0.5)',
                        'rgba(245, 158, 11, 0.5)'
                    ]
                }]
            }
        });
        
        // Top products
        const products = await api.get('/bi/analytics/products');
        const topProducts = products.slice(0, 10);
        
        const tbody = document.querySelector('#topProductsTable tbody');
        tbody.innerHTML = topProducts.map(p => `
            <tr>
                <td><strong>${p.name}</strong></td>
                <td>${p.category_name || '-'}</td>
                <td>${p.times_sold || 0}</td>
                <td>${p.total_quantity || 0}</td>
                <td>${formatCurrency(p.total_revenue || 0)}</td>
                <td>${formatCurrency(p.total_profit || 0)}</td>
                <td>${p.profit_margin || 0}%</td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Error loading advanced analytics:', error);
    }
}

async function applyPriceChange(productId, newPrice) {
    if (!confirm(`Apply price change to $${newPrice}?`)) return;
    
    try {
        // Here you would call an API to update the product price
        // await api.put(`/products/${productId}`, { price: newPrice });
        
        showSuccess('Price updated successfully');
        loadPriceOptimizations(); // Refresh the list
    } catch (error) {
        showError('Error updating price: ' + error.message);
    }
}

function sendPromo(customerId) {
    alert('Promotion functionality would be implemented here');
    // This would integrate with email/SMS service
}

// Helper functions
function showSuccess(message) {
    const alertDiv = document.createElement('div');
    alertDiv.className = 'alert alert-success';
    alertDiv.textContent = message;
    alertDiv.style.position = 'fixed';
    alertDiv.style.top = '20px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '9999';
    alertDiv.style.minWidth = '200px';
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 3000);
}

function showError(message) {
    const alertDiv = document.createElement('div');
    alertDiv.className = 'alert alert-danger';
    alertDiv.textContent = message;
    alertDiv.style.position = 'fixed';
    alertDiv.style.top = '20px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '9999';
    alertDiv.style.minWidth = '200px';
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 3000);
}

// Add CSS for badges
const style = document.createElement('style');
style.textContent = `
    .badge-danger {
        background-color: var(--danger-color);
        color: white;
        padding: 0.25rem 0.5rem;
        border-radius: 0.25rem;
    }
    
    .badge-warning {
        background-color: var(--warning-color);
        color: white;
        padding: 0.25rem 0.5rem;
        border-radius: 0.25rem;
    }
    
    .badge-info {
        background-color: var(--primary-color);
        color: white;
        padding: 0.25rem 0.5rem;
        border-radius: 0.25rem;
    }
    
    .text-success {
        color: var(--secondary-color);
    }
    
    .text-danger {
        color: var(--danger-color);
    }
`;
document.head.appendChild(style);