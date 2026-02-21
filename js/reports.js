function showReport(type) {
    // Hide all report sections
    document.querySelectorAll('.report-section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Show selected section
    document.getElementById(`${type}Report`).style.display = 'block';
}

async function loadSalesReport() {
    const startDate = document.getElementById('salesStartDate').value;
    const endDate = document.getElementById('salesEndDate').value;
    
    if (!startDate || !endDate) {
        alert('Please select both start and end dates');
        return;
    }
    
    try {
        const sales = await api.get(`/sales?start_date=${startDate}&end_date=${endDate}`);
        
        const totalSales = sales.length;
        const totalRevenue = sales.reduce((sum, sale) => sum + sale.total, 0);
        const averageSale = totalSales > 0 ? totalRevenue / totalSales : 0;
        
        const byPaymentMethod = sales.reduce((acc, sale) => {
            acc[sale.payment_method] = (acc[sale.payment_method] || 0) + 1;
            return acc;
        }, {});
        
        const html = `
            <div class="stats-grid">
                <div class="stat-card">
                    <h4>Total Transactions</h4>
                    <div class="value">${totalSales}</div>
                </div>
                <div class="stat-card">
                    <h4>Total Revenue</h4>
                    <div class="value">${formatCurrency(totalRevenue)}</div>
                </div>
                <div class="stat-card">
                    <h4>Average Sale</h4>
                    <div class="value">${formatCurrency(averageSale)}</div>
                </div>
            </div>
            
            <h4>Payment Methods</h4>
            <table>
                <thead>
                    <tr>
                        <th>Method</th>
                        <th>Count</th>
                    </tr>
                </thead>
                <tbody>
                    ${Object.entries(byPaymentMethod).map(([method, count]) => `
                        <tr>
                            <td>${method}</td>
                            <td>${count}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            
            <h4 class="mt-4">Recent Sales in Period</h4>
            <table>
                <thead>
                    <tr>
                        <th>Invoice</th>
                        <th>Date</th>
                        <th>Total</th>
                        <th>Payment</th>
                    </tr>
                </thead>
                <tbody>
                    ${sales.slice(0, 10).map(sale => `
                        <tr>
                            <td>${sale.invoice_number}</td>
                            <td>${formatDate(sale.created_at)}</td>
                            <td>${formatCurrency(sale.total)}</td>
                            <td>${sale.payment_method}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        
        document.getElementById('salesReportData').innerHTML = html;
    } catch (error) {
        console.error('Error generating sales report:', error);
    }
}

async function loadInventoryReport() {
    try {
        const products = await api.get('/products');
        
        const totalProducts = products.length;
        const totalValue = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
        const lowStock = products.filter(p => p.quantity <= p.min_stock);
        const outOfStock = products.filter(p => p.quantity === 0);
        
        const html = `
            <div class="stats-grid">
                <div class="stat-card">
                    <h4>Total Products</h4>
                    <div class="value">${totalProducts}</div>
                </div>
                <div class="stat-card">
                    <h4>Inventory Value</h4>
                    <div class="value">${formatCurrency(totalValue)}</div>
                </div>
                <div class="stat-card">
                    <h4>Low Stock Items</h4>
                    <div class="value">${lowStock.length}</div>
                </div>
                <div class="stat-card">
                    <h4>Out of Stock</h4>
                    <div class="value">${outOfStock.length}</div>
                </div>
            </div>
            
            <h4>Low Stock Alert</h4>
            <table>
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Current Stock</th>
                        <th>Min Stock</th>
                        <th>Value</th>
                    </tr>
                </thead>
                <tbody>
                    ${lowStock.map(p => `
                        <tr>
                            <td>${p.name}</td>
                            <td>${p.quantity}</td>
                            <td>${p.min_stock}</td>
                            <td>${formatCurrency(p.price * p.quantity)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        
        document.getElementById('inventoryReportData').innerHTML = html;
    } catch (error) {
        console.error('Error generating inventory report:', error);
    }
}

async function loadProductsReport() {
    const startDate = document.getElementById('productsStartDate').value;
    const endDate = document.getElementById('productsEndDate').value;
    
    try {
        const sales = await api.get(`/sales?start_date=${startDate}&end_date=${endDate}`);
        
        // Aggregate product sales
        const productSales = {};
        
        for (const sale of sales) {
            if (sale.items) {
                for (const item of sale.items) {
                    if (!productSales[item.product_id]) {
                        productSales[item.product_id] = {
                            name: item.product_name,
                            quantity: 0,
                            revenue: 0
                        };
                    }
                    productSales[item.product_id].quantity += item.quantity;
                    productSales[item.product_id].revenue += item.subtotal;
                }
            }
        }
        
        const sortedProducts = Object.values(productSales)
            .sort((a, b) => b.quantity - a.quantity);
        
        const html = `
            <table>
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Quantity Sold</th>
                        <th>Revenue</th>
                    </tr>
                </thead>
                <tbody>
                    ${sortedProducts.map(p => `
                        <tr>
                            <td>${p.name}</td>
                            <td>${p.quantity}</td>
                            <td>${formatCurrency(p.revenue)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        
        document.getElementById('productsReportData').innerHTML = html;
    } catch (error) {
        console.error('Error generating products report:', error);
    }
}