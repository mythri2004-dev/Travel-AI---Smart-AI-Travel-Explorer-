import React from "react";
import { Link } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  return (
    <nav className="travel-navbar">
      <div className="nav-container">

        <Link to="/" className="travel-logo">
          <span className="logo-icon">✈</span>
          <span>Travel<span className="logo-ai">AI</span></span>
        </Link>

        <div className="nav-links">
          <Link to="/" className="nav-link">
            Home
          </Link>
          <Link to="/planner" className="nav-link">
           AI Planner
          </Link>

          <Link to="/login" className="nav-link">
            Login
          </Link>

          <Link to="/register" className="register-btn">
            Register
          </Link>
        </div>

      </div>
    </nav>
  );
}

export default Navbar;