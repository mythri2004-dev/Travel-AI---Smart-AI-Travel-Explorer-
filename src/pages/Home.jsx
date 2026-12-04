import { Link } from "react-router-dom";
import React from "react";
import "./Home.css";

function Home() {
  return (
    <div className="home">

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">

          <h1>
            Explore The World
            <br />
            With Travel AI
          </h1>

          <p>
            Discover beautiful destinations and
            plan your perfect journey with AI.
          </p>

          <div className="search-box">
            <input
              type="text"
              placeholder="Where do you want to go?"
            />
            <button>Explore Now</button>
          </div>

        </div>
      </section>

      {/* Popular Destinations Section */}
      <section className="destinations">

        <h2>Popular Destinations</h2>

        <p>
          Find your next favourite travel destination.
        </p>

        <div className="destination-grid">

          {/* Mountains */}
          <Link
              to="/planner?destination=Mountains"
             className="destination-card"
            >

            <img
              src="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=600"
              alt="Mountain destination"
            />

            <h3>Mountains</h3>

            <p>
              Enjoy beautiful mountains, fresh air
              and peaceful nature.
            </p>

          </Link>

          {/* Beaches */}
          <Link
              to="/planner?destination=Beaches"
             className="destination-card"
             >


            <img
              src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600"
              alt="Beach destination"
            />

            <h3>Beaches</h3>

            <p>
              Relax on beautiful beaches and enjoy
              the ocean views.
            </p>

          </Link>

          {/* City Tours */}
          <Link
              to="/planner?destination=City Tours"
             className="destination-card"
            >

            <img
              src="https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=600"
              alt="City destination"
            />

            <h3>City Tours</h3>

            <p>
              Discover famous cities, cultures
              and amazing places.
            </p>

          </Link>

        </div>
      </section>

    </div>
  );
}

export default Home;
