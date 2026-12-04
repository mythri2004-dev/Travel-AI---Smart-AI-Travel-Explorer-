import os
from pathlib import Path
import requests

import mysql.connector
from dotenv import load_dotenv
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash

# Load environment variables from backend/.env
load_dotenv(Path(__file__).with_name(".env"))

app = Flask(__name__)
CORS(app)


# -------------------------------
# MySQL Database Connection
# -------------------------------

def get_db_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME")
    )


# -------------------------------
# Home Route
# -------------------------------

@app.route("/")
def home():
    return jsonify({
        "message": "TravelAI Backend is running!"
    })


# -------------------------------
# Health Check
# -------------------------------

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "Backend is working"
    })
    # --------------------------------
# Wikimedia Image Search API
# --------------------------------

@app.route("/api/search-images", methods=["GET"])
def search_images():
    destination = request.args.get("destination", "").strip()
    category = request.args.get("category", "").strip()

    if not destination or not category:
        return jsonify({"error": "Destination and category are required"}), 400

    search_query = f"{destination} {category}"

    try:
        url = "https://commons.wikimedia.org/w/api.php"
    

        params = {
           "action": "query",
           "format": "json",
           "generator": "search",
           "gsrsearch": search_query,
           "gsrnamespace": 6,
           "gsrlimit": 8,
           "prop": "imageinfo",
           "iiprop": "url",
           "iiurlwidth": 600
       }
        response = requests.get(
            url,
            params=params,
            headers={"User-Agent": "TravelAI/1.0"},
            timeout=15
        )

        response.raise_for_status()
        data = response.json()

        pages = data.get("query", {}).get("pages", {})
        images = [
            page["imageinfo"][0]["thumburl"]
            for page in pages.values()
            if page.get("imageinfo") and page["imageinfo"][0].get("thumburl")
        ]

        return jsonify({"images": images})

    except requests.RequestException:
        return jsonify({"images": [], "error": "Image search unavailable"}), 502


# -------------------------------
# MySQL Connection Test
# -------------------------------

@app.route("/api/db-test", methods=["GET"])
def db_test():
    connection = None

    try:
        connection = get_db_connection()

        return jsonify({
            "message": "MySQL connected successfully!"
        })

    except mysql.connector.Error:
        app.logger.exception("Database connection failed")
        return jsonify({
            "error": "Could not connect to MySQL. Check your .env settings."
        }), 500

    finally:
        if connection and connection.is_connected():
            connection.close()


# -------------------------------
# User Registration
# -------------------------------

@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({
            "error": "Please provide name, email and password"
        }), 400

    if len(password) < 8:
        return jsonify({
            "error": "Password must contain at least 8 characters"
        }), 400

    hashed_password = generate_password_hash(password)
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            """
            INSERT INTO users (name, email, password)
            VALUES (%s, %s, %s)
            """,
            (name, email, hashed_password)
        )

        connection.commit()

        return jsonify({
            "message": "Registration successful!"
        }), 201

    except mysql.connector.IntegrityError:
        return jsonify({
            "error": "This email is already registered"
        }), 409

    except mysql.connector.Error:
        app.logger.exception("Registration failed")
        return jsonify({
            "error": "Registration failed due to a database error"
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()


# -------------------------------
# User Login
# -------------------------------

@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "error": "Please enter email and password"
        }), 400

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT id, name, email, password FROM users WHERE email = %s",
            (email,)
        )

        user = cursor.fetchone()

        if user and check_password_hash(user["password"], password):
            return jsonify({
                "message": "Login successful!",
                "user": {
                    "id": user["id"],
                    "name": user["name"],
                    "email": user["email"]
                }
            })

        return jsonify({
            "error": "Invalid email or password"
        }), 401

    except mysql.connector.Error:
        app.logger.exception("Login failed")
        return jsonify({
            "error": "Login failed due to a database error"
        }), 500

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()


# -------------------------------
# Travel Planner API
# -------------------------------

@app.route("/api/plan", methods=["POST"])
def create_plan():
    data = request.get_json(silent=True) or {}

    destination = data.get("destination", "").strip()
    days = data.get("days", 3)
    budget = data.get("budget", "")

    if not destination:
        return jsonify({"error": "Please enter a destination"}), 400

    try:
        days = int(days)
        if days < 1 or days > 30:
            raise ValueError
    except (ValueError, TypeError):
        return jsonify({"error": "Days must be between 1 and 30"}), 400

    # Sample recommendations based on destination
    places = {
    "goa": {
        "attractions": [
            {
                "name": "Baga Beach",
                "description": "Enjoy beach activities and sunsets.",
                "image_url": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=600"
            },
            {
                "name": "Fort Aguada",
                "description": "Explore this historic Portuguese fort.",
                "image_url": "https://images.unsplash.com/photo-1582972236019-ea4af5ffe587?w=600"
            },
            {
                "name": "Dudhsagar Falls",
                "description": "Visit the beautiful waterfall.",
                "image_url": "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?w=600"
            }
        ],
        "popular": [
            {
                "name": "Calangute Beach",
                "description": "A popular beach for visitors.",
                "image_url": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600"
            },
            {
                "name": "Anjuna Flea Market",
                "description": "Explore local shopping.",
                "image_url": "https://images.unsplash.com/photo-1531058020387-3be344556be6?w=600"
            }
        ],
        "hotels": [
            {
                "name": "Taj Fort Aguada Resort",
                "description": "Resort near Sinquerim Beach.",
                "image_url": "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600"
            },
            {
                "name": "Hotel Calangute Towers",
                "description": "Hotel in the Calangute area.",
                "image_url": "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=600"
            }
        ],
        "foods": [
            {
                "name": "Goan Fish Curry",
                "description": "A traditional Goan dish.",
                "image_url": "https://images.unsplash.com/photo-1547592180-85f173990554?w=600"
            },
            {
                "name": "Bebinca",
                "description": "A famous Goan dessert.",
                "image_url": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600"
            }
        ]
    }
}

    result = places.get(destination.lower(), {
        "attractions": [
            {"name": f"Famous attractions in {destination}", "description": f"Explore sightseeing places in {destination}."}
        ],
        "popular": [
            {"name": f"Popular places in {destination}", "description": "Explore local markets and famous locations."}
        ],
        "hotels": [
            {"name": f"Hotels in {destination}", "description": "Search for accommodation in this destination."}
        ],
        "foods": [
            {"name": f"Local food in {destination}", "description": "Discover traditional local dishes."}
        ]
    })

    itinerary = []
    for day in range(1, days + 1):
        itinerary.append({
            "day": day,
            "title": f"Day {day} - Explore {destination}",
            "activities": [
                f"Explore popular places in {destination}",
                "Enjoy local food",
                "Visit nearby attractions"
            ]
        })

    return jsonify({
        "destination": destination,
        "days": days,
        "budget": budget,
        "itinerary": itinerary,
        "nearby_attractions": result["attractions"],
        "popular_places": result["popular"],
        "hotels": result["hotels"],
        "foods": result["foods"],
        "map_url": f"https://www.google.com/maps/search/?api=1&query={destination}"
    })

# -------------------------------
# 404 Error Handler
# -------------------------------

@app.errorhandler(404)
def not_found(error):
    return jsonify({
        "error": "API endpoint not found"
    }), 404


# -------------------------------
# Run Flask Server
# -------------------------------

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )