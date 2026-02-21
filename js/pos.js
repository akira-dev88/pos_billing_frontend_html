let cart = [];
let products = [];
let customers = [];

// Load products and customers on page load
document.addEventListener('DOMContentLoaded', async () => {
    await loadProducts();
    await loadCustomers();
});

async function loadProducts() {
    try {
        products = await api.get('/products');
        displayProducts(products);
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

async function loadCustomers() {
    try {
        customers = await api.get('/customers');
        const select = document.getElementById('customer');
        select.innerHTML = '<option value="">Walk-in Customer</option>' +
            customers.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    } catch (error) {
        console.error('Error loading customers:', error);
    }
}

function displayProducts(productsToShow) {
    const grid = document.getElementById('productGrid');
    
    if (productsToShow.length === 0) {
        grid.innerHTML = '<p class="text-center">No products found</p>';
        return;
    }
    
    grid.innerHTML = productsToShow.map(product => `
        <div class="product-card" onclick="addToCart(${product.id})">
            <h4>${product.name}</h4>
            <div class="price">${formatCurrency(product.price)}</div>
            <div class="stock">Stock: ${product.quantity}</div>
        </div>
    `).join('');
}

// Search products
document.getElementById('searchProduct')?.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    const filtered = products.filter(p => 
        p.name.toLowerCase().includes(searchTerm) || 
        (p.barcode && p.barcode.includes(searchTerm))
    );
    displayProducts(filtered);
});

function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    
    if (!product) return;
    
    if (product.quantity <= 0) {
        alert('Product out of stock!');
        return;
    }
    
    const existingItem = cart.find(item => item.product_id === productId);
    
    if (existingItem) {
        if (existingItem.quantity >= product.quantity) {
            alert('Not enough stock!');
            return;
        }
        existingItem.quantity++;
        existingItem.subtotal = existingItem.quantity * existingItem.price;
    } else {
        cart.push({
            product_id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1,
            subtotal: product.price
        });
    }
    
    displayCart();
    calculateTotals();
}

function displayCart() {
    const cartDiv = document.getElementById('cartItems');
    
    if (cart.length === 0) {
        cartDiv.innerHTML = '<p class="text-center">No items in cart</p>';
        return;
    }
    
    cartDiv.innerHTML = cart.map((item, index) => `
        <div class="cart-item">
            <div class="cart-item-info">
                <h5>${item.name}</h5>
                <div class="cart-item-price">${formatCurrency(item.price)} x ${item.quantity}</div>
            </div>
            <div class="cart-item-actions">
                <span>${formatCurrency(item.subtotal)}</span>
                <button class="btn btn-danger btn-small" onclick="removeFromCart(${index})">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function removeFromCart(index) {
    cart.splice(index, 1);
    displayCart();
    calculateTotals();
}

function calculateTotals() {
    const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
    const tax = subtotal * 0.1; // 10% tax
    const total = subtotal + tax;
    
    document.getElementById('subtotal').textContent = formatCurrency(subtotal);
    document.getElementById('tax').textContent = formatCurrency(tax);
    document.getElementById('total').textContent = formatCurrency(total);
}

function clearCart() {
    if (confirm('Clear all items from cart?')) {
        cart = [];
        displayCart();
        calculateTotals();
    }
}

async function processSale() {
    if (cart.length === 0) {
        alert('Cart is empty!');
        return;
    }
    
    const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
    const tax = subtotal * 0.1;
    const total = subtotal + tax;
    
    const saleData = {
        customer_id: document.getElementById('customer').value || null,
        subtotal,
        tax,
        discount: 0,
        total,
        payment_method: document.getElementById('paymentMethod').value,
        items: cart.map(item => ({
            product_id: item.product_id,
            quantity: item.quantity,
            price: item.price,
            subtotal: item.subtotal
        }))
    };
    
    try {
        const sale = await api.post('/sales', saleData);
        
        // Show receipt
        showReceipt(sale);
        
        // Clear cart and refresh products
        cart = [];
        displayCart();
        calculateTotals();
        await loadProducts();
        
    } catch (error) {
        alert('Error processing sale: ' + error.message);
    }
}

function showReceipt(sale) {
    const receiptContent = `
        <div style="text-align: center; margin-bottom: 1rem;">
            <h4>Sale Complete!</h4>
            <p>Invoice: ${sale.invoice_number}</p>
            <p>Date: ${formatDate(sale.created_at)}</p>
        </div>
        <table style="width: 100%; margin-bottom: 1rem;">
            <thead>
                <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Total</th>
                </tr>
            </thead>
            <tbody>
                ${sale.items.map(item => `
                    <tr>
                        <td>${item.product_name}</td>
                        <td>${item.quantity}</td>
                        <td>${formatCurrency(item.price)}</td>
                        <td>${formatCurrency(item.subtotal)}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <div style="text-align: right;">
            <p>Subtotal: ${formatCurrency(sale.subtotal)}</p>
            <p>Tax: ${formatCurrency(sale.tax)}</p>
            <p><strong>Total: ${formatCurrency(sale.total)}</strong></p>
            <p>Payment: ${sale.payment_method}</p>
        </div>
    `;
    
    document.getElementById('receiptContent').innerHTML = receiptContent;
    openModal('receiptModal');
}