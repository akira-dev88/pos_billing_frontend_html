let categories = [];

document.addEventListener('DOMContentLoaded', async () => {
    await loadProducts();
    await loadCategories();
    
    // Search functionality
    document.getElementById('searchProduct')?.addEventListener('input', filterProducts);
});

async function loadProducts() {
    try {
        const products = await api.get('/products');
        displayProducts(products);
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

async function loadCategories() {
    try {
        // Since we don't have a categories endpoint yet, we'll use a static list
        categories = [
            { id: 1, name: 'Electronics' },
            { id: 2, name: 'Groceries' },
            { id: 3, name: 'Clothing' },
            { id: 4, name: 'Beverages' },
            { id: 5, name: 'Stationery' }
        ];
        
        const select = document.getElementById('category_id');
        if (select) {
            select.innerHTML = '<option value="">Select Category</option>' +
                categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        }
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

function displayProducts(products) {
    const tbody = document.querySelector('#productsTable tbody');
    
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No products found</td></tr>';
        return;
    }
    
    tbody.innerHTML = products.map(product => {
        const category = categories.find(c => c.id === product.category_id);
        return `
            <tr>
                <td>${product.barcode || '-'}</td>
                <td>${product.name}</td>
                <td>${formatCurrency(product.price)}</td>
                <td>
                    ${product.quantity}
                    ${product.quantity <= product.min_stock ? 
                        '<span class="alert alert-warning">Low Stock</span>' : ''}
                </td>
                <td>${category ? category.name : '-'}</td>
                <td>
                    <button class="btn btn-primary btn-small" onclick="editProduct(${product.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-danger btn-small" onclick="deleteProduct(${product.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function filterProducts() {
    const searchTerm = document.getElementById('searchProduct').value.toLowerCase();
    
    api.get('/products').then(products => {
        const filtered = products.filter(p => 
            p.name.toLowerCase().includes(searchTerm) || 
            (p.barcode && p.barcode.toLowerCase().includes(searchTerm))
        );
        displayProducts(filtered);
    });
}

// Product form submission
document.getElementById('productForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const productId = document.getElementById('productId').value;
    const productData = {
        barcode: document.getElementById('barcode').value,
        name: document.getElementById('name').value,
        description: document.getElementById('description').value,
        price: parseFloat(document.getElementById('price').value),
        cost_price: parseFloat(document.getElementById('cost_price').value) || null,
        category_id: parseInt(document.getElementById('category_id').value),
        quantity: parseInt(document.getElementById('quantity').value),
        min_stock: parseInt(document.getElementById('min_stock').value),
        unit: document.getElementById('unit').value
    };
    
    try {
        if (productId) {
            await api.put(`/products/${productId}`, productData);
        } else {
            await api.post('/products', productData);
        }
        
        closeModal('productModal');
        await loadProducts();
        resetProductForm();
    } catch (error) {
        alert('Error saving product: ' + error.message);
    }
});

async function editProduct(id) {
    try {
        const product = await api.get(`/products/${id}`);
        
        document.getElementById('productId').value = product.id;
        document.getElementById('barcode').value = product.barcode || '';
        document.getElementById('name').value = product.name;
        document.getElementById('description').value = product.description || '';
        document.getElementById('price').value = product.price;
        document.getElementById('cost_price').value = product.cost_price || '';
        document.getElementById('category_id').value = product.category_id || '';
        document.getElementById('quantity').value = product.quantity;
        document.getElementById('min_stock').value = product.min_stock;
        document.getElementById('unit').value = product.unit;
        
        document.getElementById('modalTitle').textContent = 'Edit Product';
        openModal('productModal');
    } catch (error) {
        alert('Error loading product: ' + error.message);
    }
}

async function deleteProduct(id) {
    if (confirm('Are you sure you want to delete this product?')) {
        try {
            await api.delete(`/products/${id}`);
            await loadProducts();
        } catch (error) {
            alert('Error deleting product: ' + error.message);
        }
    }
}

function resetProductForm() {
    document.getElementById('productForm').reset();
    document.getElementById('productId').value = '';
    document.getElementById('modalTitle').textContent = 'Add Product';
}