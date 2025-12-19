# backend/routes/products.py
from flask import Blueprint, jsonify, request

# Create Blueprint
bp = Blueprint('products', __name__)


# Sample in-memory product data (replace with database later)
PRODUCTS = [
    {"id": 1, "name": "iPhone 15 Pro",     "price": 115000, "category": "Smartphone", "stock": 25},
    {"id": 2, "name": "Samsung Galaxy S24 Ultra", "price": 125000, "category": "Smartphone", "stock": 18},
    {"id": 3, "name": "MacBook Air M2",    "price": 135000, "category": "Laptop",     "stock": 10},
    {"id": 4, "name": "Dell XPS 13",       "price": 145000, "category": "Laptop",     "stock": 8},
    {"id": 5, "name": "Sony WH-1000XM5",   "price": 35000,  "category": "Headphone",  "stock": 50},
    {"id": 6, "name": "AirPods Pro 2",     "price": 25000,  "category": "Earbuds",    "stock": 100},
]


@bp.route('/products', methods=['GET'])
def get_all_products():
    """Get all products with optional search & category filter"""
    query = request.args.get('q', '').lower()
    category = request.args.get('category', '').lower()

    filtered = PRODUCTS

    if query:
        filtered = [p for p in filtered if query in p["name"].lower()]
    
    if category:
        filtered = [p for p in filtered if category in p["category"].lower()]

    return jsonify({
        "success": True,
        "count": len(filtered),
        "data": filtered
    }), 200


@bp.route('/products/<int:product_id>', methods=['GET'])
def get_product_by_id(product_id):
    """Get single product by ID"""
    product = next((p for p in PRODUCTS if p["id"] == product_id), None)

    if not product:
        return jsonify({
            "success": False,
            "message": f"Product with ID {product_id} not found"
        }), 404

    return jsonify({
        "success": True,
        "data": product
    }), 200


@bp.route('/categories', methods=['GET'])
def get_categories():
    """Get all unique categories"""
    categories = sorted(set(p["category"] for p in PRODUCTS))
    return jsonify({
        "success": True,
        "data": categories
    }), 200