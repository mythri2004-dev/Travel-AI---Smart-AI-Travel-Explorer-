import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import "./planner.css";

function Planner() {
  const [searchParams] = useSearchParams();

  const [destination, setDestination] = useState(
    searchParams.get("destination") || ""
  );

  const [days, setDays] = useState("");
  const [budget, setBudget] = useState("");

  const [itinerary, setItinerary] = useState([]);
  const [selectedAttractions, setSelectedAttractions] = useState([]);
  const [selectedPlaces, setSelectedPlaces] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [foods, setFoods] = useState([]);

  const [imageOverrides, setImageOverrides] = useState({});

  const [tripGenerated, setTripGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Get recommendation title
  const getTitle = (item, fallback = "Recommendation") => {
    if (typeof item === "string") return item;

    return (
      item?.name ||
      item?.title ||
      item?.hotel_name ||
      item?.food_name ||
      fallback
    );
  };

  // Get recommendation description
  const getDescription = (item) => {
    if (typeof item === "string") return "";

    return (
      item?.description ||
      item?.details ||
      item?.activities ||
      item?.address ||
      ""
    );
  };

  // Get recommendation price
  const getPrice = (item) => {
    if (typeof item === "string") return "";

    return (
      item?.price ||
      item?.cost ||
      item?.starting_price ||
      ""
    );
  };

  // Check whether an image already exists
  const getExistingImage = (item) => {
    if (typeof item !== "object" || !item) return "";

    return (
      item.image_url ||
      item.image ||
      item.photo ||
      item.thumbnail ||
      ""
    );
  };

  // Get image for each recommendation
  const getImage = (item, category, index) => {
    const existingImage = getExistingImage(item);

    if (existingImage) {
      return existingImage;
    }

    return (
      imageOverrides[`${category}-${index}`] ||
      "https://placehold.co/600x400?text=Loading+Image"
    );
  };

  // Fetch destination-specific images from Flask
  const fetchDestinationImages = async (items, category, destinationName) => {
    const results = await Promise.all(
      items.map(async (item, index) => {
        // Keep existing images, especially Goa images
        if (getExistingImage(item)) {
          return null;
        }

        try {
          const title = getTitle(item);

          const response = await fetch(
            `http://127.0.0.1:5000/api/search-images?destination=${encodeURIComponent(
              destinationName
            )}&category=${encodeURIComponent(title)}`
          );

          if (!response.ok) {
            return null;
          }

          const data = await response.json();

          if (data.images && data.images.length > 0) {
            return {
              key: `${category}-${index}`,
              image: data.images[0],
            };
          }

          return null;
        } catch (error) {
          console.error("Image loading error:", error);
          return null;
        }
      })
    );

    return results.filter(Boolean);
  };

  // Generate destination images
  const loadAllImages = async (data, destinationName) => {
    const categories = [
      {
        items: data.nearby_attractions || [],
        category: "attractions",
      },
      {
        items: data.popular_places || [],
        category: "popular",
      },
      {
        items: data.hotels || [],
        category: "hotels",
      },
      {
        items: data.foods || [],
        category: "foods",
      },
    ];

    const allResults = await Promise.all(
      categories.map(({ items, category }) =>
        fetchDestinationImages(items, category, destinationName)
      )
    );

    const newImages = {};

    allResults.flat().forEach((result) => {
      newImages[result.key] = result.image;
    });

    setImageOverrides(newImages);
  };

  // Generate trip
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!destination.trim() || !days || !budget) {
      setError(
        "Please enter destination, number of days and budget."
      );
      return;
    }

    if (
      Number(days) < 1 ||
      Number(days) > 30 ||
      Number(budget) < 1
    ) {
      setError("Please enter valid days and budget.");
      return;
    }

    setLoading(true);
    setError("");
    setTripGenerated(false);

    setItinerary([]);
    setSelectedAttractions([]);
    setSelectedPlaces([]);
    setHotels([]);
    setFoods([]);
    setImageOverrides({});

    try {
      const response = await fetch(
        "http://127.0.0.1:5000/api/plan",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            destination: destination.trim(),
            days: Number(days),
            budget: Number(budget),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to generate your trip."
        );
      }

      // Save itinerary
      setItinerary(
        Array.isArray(data.itinerary)
          ? data.itinerary
          : typeof data.itinerary === "string"
          ? [{ title: "Your Itinerary", activities: data.itinerary }]
          : []
      );

      // Save attractions
      const attractions = Array.isArray(data.nearby_attractions)
        ? data.nearby_attractions
        : [];

      setSelectedAttractions(attractions);

      // Save popular places
      const popularPlaces = Array.isArray(data.popular_places)
        ? data.popular_places
        : [];

      setSelectedPlaces(popularPlaces);

      // Save hotels
      const hotelList = Array.isArray(data.hotels)
        ? data.hotels
        : [];

      setHotels(hotelList);

      // Save food
      const foodList = Array.isArray(data.foods)
        ? data.foods
        : [];

      setFoods(foodList);

      // Fetch different images for each destination
      await loadAllImages(data, destination.trim());

      setTripGenerated(true);

    } catch (err) {
      console.error("Trip planner error:", err);

      setError(
        err.message ||
        "Could not connect to TravelAI backend. Make sure Flask is running."
      );

    } finally {
      setLoading(false);
    }
  };

  // Handle image errors
  const handleImageError = (e) => {
    e.target.onerror = null;

    e.target.src =
      "https://placehold.co/600x400?text=Image+Not+Available";
  };

  // Display recommendation cards
  const renderRecommendationCards = (
    items,
    emptyMessage,
    category
  ) => {
    if (!items.length) {
      return <p>{emptyMessage}</p>;
    }

    return (
      <div className="recommendation-grid">
        {items.map((item, index) => {
          const title = getTitle(
            item,
            `Recommendation ${index + 1}`
          );

          const description = getDescription(item);
          const image = getImage(item, category, index);
          const price = getPrice(item);

          return (
            <div
              className="recommendation-card"
              key={`${title}-${index}`}
            >
              <img
                src={image}
                alt={title}
                onError={handleImageError}
              />

              <h3>{title}</h3>

              {description && <p>{description}</p>}

              {price && <h4>{price}</h4>}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="planner">

      <h1>AI Trip Planner ✈️</h1>

      <p>Plan your perfect journey with Travel AI</p>

      {/* Trip Form */}

      <form onSubmit={handleSubmit}>

        <input
          type="text"
          placeholder="Enter destination"
          value={destination}
          onChange={(e) => {
            setDestination(e.target.value);
            setTripGenerated(false);
          }}
          required
        />

        <input
          type="number"
          placeholder="Number of days"
          min="1"
          max="30"
          value={days}
          onChange={(e) => {
            setDays(e.target.value);
            setTripGenerated(false);
          }}
          required
        />

        <input
          type="number"
          placeholder="Your budget (₹)"
          min="1"
          value={budget}
          onChange={(e) => {
            setBudget(e.target.value);
            setTripGenerated(false);
          }}
          required
        />

        <button type="submit" disabled={loading}>
          {loading
            ? "Generating Your Trip..."
            : "Generate My Trip"}
        </button>

      </form>

      {/* Error Message */}

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {/* Generated Trip */}

      {tripGenerated && (
        <>

          {/* Itinerary */}

          <div className="itinerary">

            <h2>Your {destination} Travel Plan 🌍</h2>

            <p>Duration: {days} Days</p>

            <p>Budget: ₹{budget}</p>

            {itinerary.length > 0 ? (

              itinerary.map((item, index) => (

                <div
                  className="day-card"
                  key={item.day || index}
                >

                  <h3>
                    {item.title ||
                      `Day ${item.day || index + 1}`}
                  </h3>

                  {Array.isArray(item.activities) ? (
                    <ul>
                      {item.activities.map((activity, i) => (
                        <li key={i}>{activity}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>
                      {item.activities ||
                        item.description ||
                        item}
                    </p>
                  )}

                </div>

              ))

            ) : (
              <p>No itinerary details were returned by the server.</p>
            )}

          </div>

          {/* Google Map */}

          <section className="map-section">

            <h2>🗺️ Explore Your Destination</h2>

            <iframe
              title="Destination Map"
              width="100%"
              height="350"
              style={{
                border: 0,
                borderRadius: "15px",
              }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(
                destination
              )}&output=embed`}
            />

          </section>

          {/* Nearby Attractions */}

          <section className="recommendations">

            <h2>📍 Nearby Attractions</h2>

            {renderRecommendationCards(
              selectedAttractions,
              "No nearby attractions were returned.",
              "attractions"
            )}

          </section>

          {/* Popular Places */}

          <section className="recommendations">

            <h2>📍 Popular Places to Visit</h2>

            {renderRecommendationCards(
              selectedPlaces,
              "No popular places were returned.",
              "popular"
            )}

          </section>

          {/* Hotels */}

          <section className="recommendations">

            <h2>🏨 Hotel Recommendations</h2>

            {renderRecommendationCards(
              hotels,
              "No hotel recommendations were returned.",
              "hotels"
            )}

          </section>

          {/* Food */}

          <section className="recommendations">

            <h2>🍽️ Food Recommendations</h2>

            {renderRecommendationCards(
              foods,
              "No food recommendations were returned.",
              "foods"
            )}

          </section>

        </>
      )}

    </div>
  );
}

export default Planner;