import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  fetchSavedProperties,
  unsaveProperty,
} from "../services/api";

function SavedProperties() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);
  const [error, setError] = useState("");

  // =========================================================
  // LOAD SAVED PROPERTIES
  // =========================================================

  useEffect(() => {
    loadSavedProperties();
  }, []);

  const loadSavedProperties = async () => {
    try {
      setLoading(true);
      setError("");

      const response =
        await fetchSavedProperties();

      console.log(
        "Saved properties response:",
        response
      );

      // Backend now returns complete property objects
      const savedProperties =
        response?.properties || [];

      setProperties(savedProperties);

    } catch (err) {
      console.error(
        "Could not load saved properties:",
        err
      );

      setError(
        err?.message ||
          "Could not load your saved properties."
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // REMOVE SAVED PROPERTY
  // =========================================================

  const handleRemove = async (propertyId) => {
    if (removingId === propertyId) {
      return;
    }

    try {
      setRemovingId(propertyId);

      await unsaveProperty(propertyId);

      setProperties((previous) =>
        previous.filter(
          (property) =>
            Number(property.id) !==
            Number(propertyId)
        )
      );

    } catch (err) {
      console.error(
        "Remove saved property error:",
        err
      );

      alert(
        err?.message ||
          "Could not remove this property."
      );

    } finally {
      setRemovingId(null);
    }
  };

  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {
    return (
      <div className="saved-page">
        <div className="saved-container">
          <div className="saved-loading">
            Loading your saved properties...
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // ERROR
  // =========================================================

  if (error) {
    return (
      <div className="saved-page">
        <div className="saved-container">

          <div className="saved-error">

            <h2>
              Could not load saved properties
            </h2>

            <p>{error}</p>

            <button
              type="button"
              onClick={loadSavedProperties}
            >
              Try Again
            </button>

          </div>

        </div>
      </div>
    );
  }

  // =========================================================
  // EMPTY
  // =========================================================

  if (properties.length === 0) {
    return (
      <div className="saved-page">

        <div className="saved-container">

          <div className="saved-header">

            <div>

              <span className="saved-eyebrow">
                YOUR COLLECTION
              </span>

              <h1>
                Saved Properties
              </h1>

              <p>
                Properties you save will appear
                here.
              </p>

            </div>

          </div>

          <div className="saved-empty">

            <div className="saved-empty-icon">
              ♡
            </div>

            <h2>
              No saved properties yet
            </h2>

            <p>
              Browse recommendations and save
              properties you want to check later.
            </p>

            <Link
              to="/recommendations"
              className="saved-primary-button"
            >
              Find Properties →
            </Link>

          </div>

        </div>

      </div>
    );
  }

  // =========================================================
  // SAVED PROPERTY LIST
  // =========================================================

  return (
    <div className="saved-page">

      <div className="saved-container">

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="saved-header">

          <div>

            <span className="saved-eyebrow">
              YOUR COLLECTION
            </span>

            <h1>
              Saved Properties
            </h1>

            <p>
              {properties.length}{" "}
              {properties.length === 1
                ? "property"
                : "properties"}{" "}
              saved
            </p>

          </div>

          <Link
            to="/recommendations"
            className="saved-secondary-button"
          >
            + Find More Properties
          </Link>

        </div>

        {/* =================================================
            PROPERTY CARDS
        ================================================= */}

        <div className="saved-list">

          {properties.map((property) => {

            const propertyId =
              Number(property.id);

            const rent =
              Number(property.rent || 0);

            const area =
              property.area ||
              property.area_sqft ||
              0;

            const location =
              property.location ||
              `${property.locality || ""}, ${
                property.city || ""
              }`;

            const propertyName =
              property.name ||
              property.title ||
              `${property.bhk || ""} BHK Apartment`;

            return (
              <div
                className="saved-property-card"
                key={propertyId}
              >

                {/* =========================================
                    IMAGE / PLACEHOLDER
                ========================================= */}

                <div className="saved-property-image">

                  <span className="saved-badge">
                    ♥ SAVED
                  </span>

                  <span className="saved-property-type">
                    {property.property_type ||
                      "Apartment"}
                  </span>

                </div>

                {/* =========================================
                    PROPERTY INFORMATION
                ========================================= */}

                <div className="saved-property-info">

                  <div className="saved-title-row">

                    <div>

                      <h2>
                        {propertyName}
                      </h2>

                      <p className="saved-location">
                        📍 {location}
                      </p>

                    </div>

                    <div className="saved-price">

                      ₹
                      {rent.toLocaleString(
                        "en-IN"
                      )}

                      <small>
                        /month
                      </small>

                    </div>

                  </div>

                  <div className="saved-divider" />

                  {/* =====================================
                      PROPERTY DETAILS
                  ===================================== */}

                  <div className="saved-details">

                    <span>
                      🛏 {property.bhk || "—"} BHK
                    </span>

                    <span>
                      📐 {area} sq.ft
                    </span>

                    {property.furnishing && (
                      <span>
                        🛋 {property.furnishing}
                      </span>
                    )}

                    <span>
                      🚗 {property.parking || "—"}
                    </span>

                  </div>

                  {/* =====================================
                      AI FAIR RENT
                  ===================================== */}

                  {property.fair_rent && (
                    <div className="saved-fair-rent">

                      <span>
                        AI Fair Rent
                      </span>

                      <strong>
                        ₹
                        {Number(
                          property.fair_rent
                        ).toLocaleString(
                          "en-IN"
                        )}
                      </strong>

                    </div>
                  )}

                  {/* =====================================
                      ACTION BUTTONS
                  ===================================== */}

                  <div className="saved-actions">

                    <Link
                      to="/analysis"
                      state={{
                        property: {
                          ...property,

                          name:
                            property.name ||
                            property.title,

                          rent,

                          area,

                          location,
                        },
                      }}
                      className="saved-analyze-button"
                    >
                      Analyze →
                    </Link>

                    <button
                      type="button"
                      className="saved-remove-button"
                      disabled={
                        removingId ===
                        propertyId
                      }
                      onClick={() =>
                        handleRemove(
                          propertyId
                        )
                      }
                    >

                      {removingId ===
                      propertyId
                        ? "Removing..."
                        : "♥ Remove"}

                    </button>

                  </div>

                </div>

              </div>
            );
          })}

        </div>

      </div>

    </div>
  );
}

export default SavedProperties;