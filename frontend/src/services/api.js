const API_BASE =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";

// =========================================================
// GET SUPABASE ACCESS TOKEN
// =========================================================

async function getAuthHeaders() {
  try {
    const storageKey = Object.keys(
      localStorage
    ).find(
      (key) =>
        key.startsWith("sb-") &&
        key.endsWith("-auth-token")
    );

    if (!storageKey) {
      return {};
    }

    const storedSession =
      localStorage.getItem(storageKey);

    if (!storedSession) {
      return {};
    }

    const sessionData =
      JSON.parse(storedSession);

    if (!sessionData?.access_token) {
      return {};
    }

    return {
      Authorization:
        `Bearer ${sessionData.access_token}`,
    };
  } catch (error) {
    console.warn(
      "Could not read authentication session:",
      error
    );

    return {};
  }
}

// =========================================================
// API REQUEST
// =========================================================

async function request(
  path,
  options = {}
) {
  try {
    const authHeaders =
      await getAuthHeaders();

    const response = await fetch(
      `${API_BASE}${path}`,
      {
        ...options,

        headers: {
          "Content-Type":
            "application/json",

          ...authHeaders,

          ...(options.headers || {}),
        },
      }
    );

    if (!response.ok) {
      const error =
        await response
          .json()
          .catch(() => ({}));

      const detail =
        error.detail;

      const message =
        Array.isArray(detail)
          ? detail
              .map(
                (item) =>
                  item.msg ||
                  item.detail ||
                  JSON.stringify(item)
              )
              .join(" ")
          : detail ||
            "Server error occurred.";

      throw new Error(message);
    }

    return response.json();

  } catch (err) {
    if (
      err.message ===
        "Failed to fetch" ||
      err.name === "TypeError"
    ) {
      throw new Error(
        `Could not connect to the RentSmart API (${API_BASE}). Please make sure the backend server is running.`
      );
    }

    throw err;
  }
}

// =========================================================
// PREDICT RENT
// =========================================================

export function predictRent(
  payload
) {
  return request(
    "/api/predict",
    {
      method: "POST",
      body: JSON.stringify(
        payload
      ),
    }
  );
}

// =========================================================
// LISTINGS
// =========================================================

export function fetchListings(
  city,
  limit = 40
) {
  const params =
    new URLSearchParams();

  if (city) {
    params.set(
      "city",
      city
    );
  }

  params.set(
    "limit",
    String(limit)
  );

  return request(
    `/api/listings?${params.toString()}`
  );
}

// =========================================================
// COMPARE
// =========================================================

export function compareListings(
  ids
) {
  return request(
    "/api/compare",
    {
      method: "POST",
      body: JSON.stringify({
        ids,
      }),
    }
  );
}

// =========================================================
// RECOMMENDATIONS
// =========================================================

export function recommendListings(
  payload
) {
  return request(
    "/api/recommend",
    {
      method: "POST",
      body: JSON.stringify(
        payload
      ),
    }
  );
}

// =========================================================
// MARKET
// =========================================================

export function fetchMarket(
  city = "Raipur"
) {
  return request(
    `/api/market?city=${encodeURIComponent(
      city
    )}`
  );
}

// =========================================================
// SAVED PROPERTIES
// =========================================================

export function saveProperty(
  propertyId
) {
  return request(
    `/api/saved-properties/${propertyId}`,
    {
      method: "POST",
    }
  );
}

export function unsaveProperty(
  propertyId
) {
  return request(
    `/api/saved-properties/${propertyId}`,
    {
      method: "DELETE",
    }
  );
}

export function fetchSavedProperties() {
  return request(
    "/api/saved-properties"
  );
}