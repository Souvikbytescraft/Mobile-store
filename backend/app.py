# app.py - Flask Backend for MobileHub Store
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import os
from datetime import datetime

# --- Correct Path Setup ---
# Project structure assumed:
# Mobile store/
# ├── backend/
# │   └── app.py
# └── frontend/
#     ├── index.html
#     ├── cart.html
#     ├── about.html
#     ├── checkout.html
#     ├── product.html
#     ├── css/
#     ├── js/
#     └── assets/

FRONTEND_FOLDER = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'frontend'))

app = Flask(__name__, static_folder=FRONTEND_FOLDER, static_url_path='')
CORS(app)

# In-memory data
products = [
    {
        "id": 1,
        "name": "iPhone 15 Pro Max",
        "brand": "Apple",
        "price": 1199.99,
        "image": "https://images.unsplash.com/photo-1696446702800-023891c56f92?w=400",
        "specs": {"ram": "8GB", "storage": "256GB", "battery": "4422mAh"},
        "rating": 4.8,
        "stock": 25
    },
    {
        "id": 2,
        "name": "Samsung Galaxy S24 Ultra",
        "brand": "Samsung",
        "price": 1299.99,
        "image": "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=400",
        "specs": {"ram": "12GB", "storage": "512GB", "battery": "5000mAh"},
        "rating": 4.7,
        "stock": 30
    },
    {
        "id": 3,
        "name": "Google Pixel 9 Pro",
        "brand": "Google",
        "price": 999.99,
        "image": "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400",
        "specs": {"ram": "12GB", "storage": "256GB", "battery": "5050mAh"},
        "rating": 4.6,
        "stock": 20
    },
    {
        "id": 4,
        "name": "OnePlus 12",
        "brand": "OnePlus",
        "price": 799.99,
        "image": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400",
        "specs": {"ram": "16GB", "storage": "512GB", "battery": "5400mAh"},
        "rating": 4.5,
        "stock": 15
    },
    {
        "id": 5,
        "name": "Xiaomi 14 Pro",
        "brand": "Xiaomi",
        "price": 899.99,
        "image": "https://images.unsplash.com/photo-1592286927505-2fd0fcf8e702?w=400",
        "specs": {"ram": "12GB", "storage": "256GB", "battery": "4880mAh"},
        "rating": 4.4,
        "stock": 18
    },
    {
        "id": 6,
        "name": "Sony Xperia 1 VI",
        "brand": "Sony",
        "price": 1099.99,
        "image": "https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400",
        "specs": {"ram": "12GB", "storage": "512GB", "battery": "5000mAh"},
        "rating": 4.3,
        "stock": 12
    }
]

cart = []
orders = []

# --- Serve Static Files & HTML Pages ---
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    # If the path is empty (root), serve index.html
    if path == '' or path.endswith('/'):
        return send_from_directory(FRONTEND_FOLDER, 'index.html')

    # List of known HTML pages
    html_pages = ['index.html', 'about.html', 'cart.html', 'checkout.html', 'product.html', 'contact.html']

    # If requested file is an HTML page → serve it directly
    if path in html_pages or path.endswith('.html'):
        file_path = path if path.endswith('.html') else path + '.html'
        full_path = os.path.join(FRONTEND_FOLDER, file_path)
        if os.path.exists(full_path):
            return send_from_directory(FRONTEND_FOLDER, file_path)

    # For any other path (css, js, images, assets), serve normally
    try:
        return send_from_directory(FRONTEND_FOLDER, path)
    except:
        # If file not found (e.g. /about without .html), fallback to index.html for SPA behavior
        return send_from_directory(FRONTEND_FOLDER, 'index.html')

# --- API Endpoints ---

@app.route('/api/products', methods=['GET'])
def get_products():
    brand = request.args.get('brand')
    search = request.args.get('search')
    sort = request.args.get('sort')

    filtered = products.copy()

    if brand:
        filtered = [p for p in filtered if p['brand'].lower() == brand.lower()]

    if search:
        filtered = [p for p in filtered if search.lower() in p['name'].lower()]

    if sort == 'price_asc':
        filtered.sort(key=lambda x: x['price'])
    elif sort == 'price_desc':
        filtered.sort(key=lambda x: x['price'], reverse=True)
    elif sort == 'rating':
        filtered.sort(key=lambda x: x['rating'], reverse=True)

    return jsonify(filtered)


@app.route('/api/products/<int:product_id>', methods=['GET'])
def get_product(product_id):
    product = next((p for p in products if p['id'] == product_id), None)
    if product:
        return jsonify(product)
    return jsonify({"error": "Product not found"}), 404


@app.route('/api/cart', methods=['GET'])
def get_cart():
    return jsonify(cart)


@app.route('/api/cart', methods=['POST'])
def add_to_cart():
    data = request.json
    product_id = data.get('product_id')
    quantity = data.get('quantity', 1)

    product = next((p for p in products if p['id'] == product_id), None)
    if not product:
        return jsonify({"error": "Product not found"}), 404

    existing = next((item for item in cart if item['product_id'] == product_id), None)
    if existing:
        existing['quantity'] += quantity
    else:
        cart.append({
            "product_id": product_id,
            "name": product['name'],
            "price": product['price'],
            "image": product['image'],
            "quantity": quantity
        })

    return jsonify({"message": "Added to cart", "cart": cart})


@app.route('/api/cart/<int:product_id>', methods=['DELETE'])
def remove_from_cart(product_id):
    global cart
    cart = [item for item in cart if item['product_id'] != product_id]
    return jsonify({"message": "Removed from cart", "cart": cart})


@app.route('/api/cart/update', methods=['PUT'])
def update_cart():
    data = request.json
    product_id = data.get('product_id')
    quantity = data.get('quantity')

    item = next((i for i in cart if i['product_id'] == product_id), None)
    if item:
        if quantity <= 0:
            cart.remove(item)
        else:
            item['quantity'] = quantity
        return jsonify({"message": "Cart updated", "cart": cart})
    return jsonify({"error": "Item not found"}), 404


@app.route('/api/checkout', methods=['POST'])
def checkout():
    data = request.json

    if not cart:
        return jsonify({"error": "Cart is empty"}), 400

    order = {
        "id": len(orders) + 1,
        "items": cart.copy(),
        "total": sum(item['price'] * item['quantity'] for item in cart),
        "customer": data.get('customer', {}),
        "status": "pending",
        "created_at": datetime.now().isoformat()
    }

    orders.append(order)
    cart.clear()

    return jsonify({"message": "Order placed successfully", "order": order})


@app.route('/api/orders', methods=['GET'])
def get_orders():
    return jsonify(orders)


if __name__ == '__main__':
    print(f"Serving frontend from: {FRONTEND_FOLDER}")
    app.run(host='0.0.0.0', port=5000, debug=True)