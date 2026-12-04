import React from "react";
import { Link } from "react-router-dom";
import "../PageNotFound.css";

function PageNotFound() {
  return (
    <div className="notfound-container">
      <h1>404</h1>
      <h2>Oops! Destination Not Found</h2>
      <p>
        The page you are looking for is not available.
      </p>

      <Link to="/" className="home-btn">
        Back to Home
      </Link>
    </div>
  );
}

export default PageNotFound;