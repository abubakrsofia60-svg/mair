// Cart functionality using localStorage
// Use the global `products` catalog generated from the image folders.
const SHOP_PRODUCT_IDS = typeof products !== 'undefined'
    ? Object.keys(products).filter(id => products[id] && products[id].shoppable !== false)
    : [];

class Cart {
    constructor() {
        this.items = this.loadCart();
        this.updateCartCount();
    }

    loadCart() {
        const cart = localStorage.getItem('mairCart');
        return cart ? JSON.parse(cart) : [];
    }

    saveCart() {
        localStorage.setItem('mairCart', JSON.stringify(this.items));
        this.updateCartCount();
    }

    addItem(product) {
        const existingItem = this.items.find(item => item.id === product.id);
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            this.items.push({ ...product, quantity: 1 });
        }
        this.saveCart();
        this.showCartNotification();
    }

    removeItem(id) {
        this.items = this.items.filter(item => item.id !== id);
        this.saveCart();
    }

    updateQuantity(id, quantity) {
        const item = this.items.find(item => item.id === id);
        if (item) {
            item.quantity = quantity;
            if (quantity <= 0) {
                this.removeItem(id);
            } else {
                this.saveCart();
            }
        }
    }

    getTotal() {
        return this.items.reduce((total, item) => {
            const price = parseFloat(item.price);
            if (Number.isNaN(price)) return total;
            return total + (price * item.quantity);
        }, 0);
    }

    getItemCount() {
        return this.items.reduce((count, item) => count + item.quantity, 0);
    }

    clearCart() {
        this.items = [];
        this.saveCart();
    }

    updateCartCount() {
        const count = this.getItemCount();
        const cartBadges = [
            document.getElementById('cart-count'),
            document.getElementById('cart-count-mobile')
        ];
        cartBadges.forEach(badge => {
            if (badge) {
                if (count > 0) {
                    badge.textContent = count;
                    badge.classList.remove('hidden');
                    badge.style.display = 'flex';
                } else {
                    badge.textContent = '';
                    badge.classList.add('hidden');
                    badge.style.display = 'none';
                }
            }
        });
    }

    showCartNotification() {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = 'fixed top-24 right-6 bg-beige text-black px-6 py-3 rounded-sm shadow-lg z-50 animate-slide-in';
        notification.textContent = 'Added to cart';
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transition = 'opacity 0.3s';
            setTimeout(() => notification.remove(), 300);
        }, 2000);
    }
}

// Initialize cart
const cart = new Cart();

// Add to cart by product id — supports both old dict and new PRODUCTS array
function addToCart(productId) {
    let product = null;
    if (typeof products !== 'undefined' && products[productId]) {
        product = products[productId];
    } else if (typeof PRODUCTS !== 'undefined') {
        product = PRODUCTS.find(p => p.id === productId) || null;
    }
    if (!product) return;
    addToCartProduct(product);
}

// Add to cart by product object — works with any schema
function addToCartProduct(product) {
    if (!product) return;
    if (product.soldOut || product.shoppable === false) {
        window.alert('This item is currently sold out.');
        return;
    }
    // Normalise: support both .name and .title
    const item = {
        id: product.id,
        name: product.title || product.name || 'Mair Piece',
        description: product.description || '',
        image: product.image || '',
        price: product.price || '',
    };
    cart.addItem(item);
}

// Update cart count on page load
document.addEventListener('DOMContentLoaded', () => {
    cart.updateCartCount();
});

// Utility to format currency consistently
function formatCurrency(amount) {
    const num = Number(amount);
    if (Number.isNaN(num)) return '';
    return `₹${num.toFixed(2)}`;
}