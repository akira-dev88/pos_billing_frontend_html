document.addEventListener('DOMContentLoaded', () => {
    // Set default dates
    const today = new Date().toISOString().split('T')[0];
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    document.getElementById('startDate').value = thirtyDaysAgo;
    document.getElementById('endDate').value = today;
    
    loadSales();
});

async function loadSales() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    const paymentMethod = document.getElementById('paymentFilter').value;
    
    try {
        let url = `/sales?start_date=${startDate}&end_date=${endDate}`;
        if (paymentMethod) {
            url += `&payment_method=${paymentMethod}`;
        }
        
        const sales = await api.get(url);
        displaySales(sales);
    } catch (error) {
        console.error('Error loading sales:', error);
    }
}

function displaySales(sales) {
    const tbody = document.querySelector('#salesTable tbody');
    
    if (sales.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center">No sales found</td></tr>';
        return;
    }
    
    tbody.innerHTML = sales.map(sale => `
        <tr>
            <td>${sale.invoice_number}</td>
            <td>${formatDate(sale.created_at)}</td>
            <td>${sale.customer_name || 'Walk-in'}</td>
            <td>${sale.cashier_name || 'Unknown'}</td>
            <td>${sale.items ? sale.items.length : 0}</td>
            <td>${formatCurrency(sale.total)}</td>
            <td><span class="badge">${sale.payment_method}</span></td>
            <td>
                <button class="btn btn-primary btn-small" onclick="viewSale(${sale.id})">
                    <i class="fas fa-eye"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

async function viewSale(id) {
    try {
        const sale = await api.get(`/sales/${id}`);
        
        let itemsHtml = sale.items.map(item => `
            <tr>
                <td>${item.product_name}</td>
                <td>${item.quantity}</td>
                <td>${formatCurrency(item.price)}</td>
                <td>${formatCurrency(item.subtotal)}</td>
            </tr>
        `).join('');
        
        const details = `
            <div style="margin-bottom: 1rem;">
                <p><strong>Invoice:</strong> ${sale.invoice_number}</p>
                <p><strong>Date:</strong> ${formatDate(sale.created_at)}</p>
                <p><strong>Cashier:</strong> ${sale.cashier_name}</p>
                <p><strong>Customer:</strong> ${sale.customer_name || 'Walk-in'}</p>
                <p><strong>Payment Method:</strong> ${sale.payment_method}</p>
            </div>
            
            <table style="width: 100%; margin-bottom: 1rem;">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemsHtml}
                </tbody>
            </table>
            
            <div style="text-align: right;">
                <p>Subtotal: ${formatCurrency(sale.subtotal)}</p>
                <p>Tax: ${formatCurrency(sale.tax)}</p>
                <p><strong>Total: ${formatCurrency(sale.total)}</strong></p>
            </div>
        `;
        
        document.getElementById('saleDetails').innerHTML = details;
        openModal('saleModal');
    } catch (error) {
        alert('Error loading sale details: ' + error.message);
    }
}