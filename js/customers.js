let customers = [];
let currentCustomerId = null;

document.addEventListener('DOMContentLoaded', () => {
    loadCustomers();
    
    // Search functionality
    document.getElementById('searchCustomer')?.addEventListener('input', filterCustomers);
});

async function loadCustomers() {
    try {
        customers = await api.get('/customers');
        displayCustomers(customers);
    } catch (error) {
        console.error('Error loading customers:', error);
        showError('Failed to load customers');
    }
}

function displayCustomers(customersToShow) {
    const tbody = document.querySelector('#customersTable tbody');
    
    if (customersToShow.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No customers found</td></tr>';
        return;
    }
    
    tbody.innerHTML = customersToShow.map(customer => `
        <tr>
            <td><strong>${customer.name}</strong></td>
            <td>${customer.phone || '-'}</td>
            <td>${customer.email || '-'}</td>
            <td>${customer.address || '-'}</td>
            <td><span class="badge badge-primary">${customer.loyalty_points || 0} pts</span></td>
            <td>${formatDate(customer.created_at)}</td>
            <td>
                <div class="flex gap-2">
                    <button class="btn btn-primary btn-small" onclick="editCustomer(${customer.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-info btn-small" onclick="viewPurchases(${customer.id})" title="View Purchases">
                        <i class="fas fa-history"></i>
                    </button>
                    <button class="btn btn-danger btn-small" onclick="deleteCustomer(${customer.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function filterCustomers() {
    const searchTerm = document.getElementById('searchCustomer').value.toLowerCase();
    
    const filtered = customers.filter(c => 
        c.name.toLowerCase().includes(searchTerm) || 
        (c.phone && c.phone.includes(searchTerm)) ||
        (c.email && c.email.toLowerCase().includes(searchTerm))
    );
    
    displayCustomers(filtered);
}

// Customer form submission
document.getElementById('customerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const customerId = document.getElementById('customerId').value;
    const customerData = {
        name: document.getElementById('name').value,
        phone: document.getElementById('phone').value,
        email: document.getElementById('email').value || null,
        address: document.getElementById('address').value || null
    };
    
    try {
        if (customerId) {
            await api.put(`/customers/${customerId}`, customerData);
            showSuccess('Customer updated successfully');
        } else {
            await api.post('/customers', customerData);
            showSuccess('Customer added successfully');
        }
        
        closeModal('customerModal');
        await loadCustomers();
        resetCustomerForm();
    } catch (error) {
        showError('Error saving customer: ' + error.message);
    }
});

function editCustomer(id) {
    const customer = customers.find(c => c.id === id);
    if (!customer) return;
    
    document.getElementById('customerId').value = customer.id;
    document.getElementById('name').value = customer.name;
    document.getElementById('phone').value = customer.phone || '';
    document.getElementById('email').value = customer.email || '';
    document.getElementById('address').value = customer.address || '';
    
    document.getElementById('modalTitle').textContent = 'Edit Customer';
    openModal('customerModal');
}

async function deleteCustomer(id) {
    if (!confirm('Are you sure you want to delete this customer?')) return;
    
    try {
        // Note: You might want to implement a soft delete or check for existing sales
        await api.delete(`/customers/${id}`);
        showSuccess('Customer deleted successfully');
        await loadCustomers();
    } catch (error) {
        showError('Error deleting customer: ' + error.message);
    }
}

async function viewPurchases(id) {
    const customer = customers.find(c => c.id === id);
    if (!customer) return;
    
    currentCustomerId = id;
    document.getElementById('customerName').textContent = customer.name;
    
    try {
        // Get all sales and filter by customer
        const sales = await api.get('/sales');
        const customerSales = sales.filter(sale => sale.customer_id === id);
        
        displayPurchaseHistory(customerSales);
        document.getElementById('purchaseHistory').style.display = 'block';
    } catch (error) {
        showError('Error loading purchase history: ' + error.message);
    }
}

function displayPurchaseHistory(sales) {
    const tbody = document.querySelector('#purchasesTable tbody');
    
    if (sales.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No purchase history</td></tr>';
        return;
    }
    
    tbody.innerHTML = sales.map(sale => `
        <tr>
            <td><strong>${sale.invoice_number}</strong></td>
            <td>${formatDate(sale.created_at)}</td>
            <td>${sale.items ? sale.items.length : 0} items</td>
            <td>${formatCurrency(sale.total)}</td>
            <td><span class="badge">${sale.payment_method}</span></td>
            <td>
                <button class="btn btn-primary btn-small" onclick="viewSaleDetails(${sale.id})">
                    <i class="fas fa-eye"></i> View
                </button>
            </td>
        </tr>
    `).join('');
}

async function viewSaleDetails(saleId) {
    try {
        const sale = await api.get(`/sales/${saleId}`);
        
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
        
        // You can reuse the sale modal from sales.js or create a new one
        // For now, let's use a custom alert
        showSaleDetailsModal(details);
    } catch (error) {
        showError('Error loading sale details: ' + error.message);
    }
}

function showSaleDetailsModal(content) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('saleDetailsModal');
    
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'saleDetailsModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Sale Details</h3>
                    <span class="close" onclick="closeModal('saleDetailsModal')">&times;</span>
                </div>
                <div id="saleDetailsContent"></div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    
    document.getElementById('saleDetailsContent').innerHTML = content;
    openModal('saleDetailsModal');
}

function hidePurchaseHistory() {
    document.getElementById('purchaseHistory').style.display = 'none';
    currentCustomerId = null;
}

function resetCustomerForm() {
    document.getElementById('customerForm').reset();
    document.getElementById('customerId').value = '';
    document.getElementById('modalTitle').textContent = 'Add Customer';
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
    .badge {
        display: inline-block;
        padding: 0.25rem 0.5rem;
        border-radius: 0.25rem;
        font-size: 0.875rem;
        font-weight: 500;
    }
    
    .badge-primary {
        background-color: var(--primary-color);
        color: white;
    }
    
    .btn-small {
        padding: 0.25rem 0.5rem;
        font-size: 0.875rem;
    }
    
    .btn-info {
        background-color: #3b82f6;
        color: white;
    }
    
    .btn-info:hover {
        background-color: #2563eb;
    }
    
    .flex {
        display: flex;
    }
    
    .gap-2 {
        gap: 0.5rem;
    }
`;
document.head.appendChild(style);