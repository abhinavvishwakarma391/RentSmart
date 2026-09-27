import sys
import os
import json

from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

from dotenv import load_dotenv

from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
)

from fastapi.middleware.cors import CORSMiddleware

from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials,
)

from sqlalchemy.orm import Session


# ============================================================
# BACKEND PATH
# ============================================================

BACKEND_DIR = Path(__file__).resolve().parents[1]

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


# ============================================================
# ENVIRONMENT
# ============================================================

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_PUBLISHABLE_KEY = os.getenv(
    "SUPABASE_PUBLISHABLE_KEY"
)


# ============================================================
# APPLICATION IMPORTS
# ============================================================

from app import models, schemas, database

from ml.listings import (
    compare_properties,
    list_properties,
    recommend_properties,
    catalog,
    listing_to_dict,
)

from ml.market import market_stats
from ml.predict import predict_rent


# ============================================================
# DATABASE
# ============================================================

models.Base.metadata.create_all(
    bind=database.engine
)


# ============================================================
# FASTAPI APP
# ============================================================

app = FastAPI(
    title="RentSmart API",
    description=(
        "AI-powered Rental Price Intelligence "
        "& Market Analytics Platform"
    ),
    version="1.0.0",
)


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# AUTHENTICATION
# ============================================================

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(
        security
    ),
):
    """
    Validate the Supabase access token and return
    the authenticated Supabase user.
    """

    if (
        not SUPABASE_URL
        or not SUPABASE_PUBLISHABLE_KEY
    ):
        raise HTTPException(
            status_code=500,
            detail=(
                "Supabase authentication "
                "is not configured."
            ),
        )

    access_token = credentials.credentials

    url = (
        f"{SUPABASE_URL}/auth/v1/user"
    )

    request = Request(
        url,
        headers={
            "apikey": SUPABASE_PUBLISHABLE_KEY,
            "Authorization": (
                f"Bearer {access_token}"
            ),
        },
        method="GET",
    )

    try:

        with urlopen(
            request,
            timeout=10,
        ) as response:

            data = (
                response
                .read()
                .decode("utf-8")
            )

            user = json.loads(data)

            if (
                not user
                or not user.get("id")
            ):
                raise HTTPException(
                    status_code=401,
                    detail=(
                        "Invalid authentication "
                        "token."
                    ),
                )

            return user

    except HTTPError as exc:

        if exc.code in (401, 403):

            raise HTTPException(
                status_code=401,
                detail=(
                    "Invalid or expired "
                    "authentication token."
                ),
            )

        raise HTTPException(
            status_code=503,
            detail=(
                "Supabase authentication "
                "service is unavailable."
            ),
        )

    except URLError:

        raise HTTPException(
            status_code=503,
            detail=(
                "Could not connect to "
                "Supabase authentication service."
            ),
        )


# ============================================================
# ROOT
# ============================================================

@app.get("/")
def read_root():

    return {
        "name": "RentSmart API",
        "status": "online",
        "message": (
            "RentSmart Rental Price Intelligence "
            "Backend is running."
        ),
        "version": "1.0.0",
    }


# ============================================================
# AUTHENTICATED USER
# ============================================================

@app.get("/api/me")
def get_me(
    current_user: dict = Depends(
        get_current_user
    ),
):
    """
    Return information about the currently
    authenticated Supabase user.
    """

    metadata = (
        current_user.get(
            "user_metadata"
        )
        or {}
    )

    name = (
        metadata.get("full_name")
        or metadata.get("name")
        or current_user.get("email")
    )

    return {
        "authenticated": True,
        "id": current_user.get("id"),
        "email": current_user.get("email"),
        "name": name,
    }


# ============================================================
# USER REGISTRATION
# ============================================================

@app.post(
    "/api/register",
    response_model=schemas.UserResponse,
)
def register_user(
    user: schemas.UserCreate,
    db: Session = Depends(
        database.get_db
    ),
):
    """
    Create a new legacy RentSmart user account.
    """

    clean_user_id = (
        user.user_id.strip()
    )

    if len(clean_user_id) < 3:

        raise HTTPException(
            status_code=400,
            detail=(
                "User ID must contain "
                "at least 3 characters."
            ),
        )

    if len(user.password) < 4:

        raise HTTPException(
            status_code=400,
            detail=(
                "Password must contain "
                "at least 4 characters."
            ),
        )

    existing_user = (
        db.query(models.User)
        .filter(
            models.User.user_id
            == clean_user_id
        )
        .first()
    )

    if existing_user:

        raise HTTPException(
            status_code=400,
            detail=(
                "User ID already exists."
            ),
        )

    new_user = models.User(
        user_id=clean_user_id,
        password=user.password,
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


# ============================================================
# USER LOGIN
# ============================================================

@app.post(
    "/api/login",
    response_model=schemas.UserResponse,
)
def login_user(
    user: schemas.UserLogin,
    db: Session = Depends(
        database.get_db
    ),
):
    """
    Authenticate an existing legacy
    RentSmart user.
    """

    clean_user_id = (
        user.user_id.strip()
    )

    existing_user = (
        db.query(models.User)
        .filter(
            models.User.user_id
            == clean_user_id
        )
        .first()
    )

    if not existing_user:

        raise HTTPException(
            status_code=401,
            detail=(
                "Invalid User ID "
                "or Password."
            ),
        )

    if (
        existing_user.password
        != user.password
    ):

        raise HTTPException(
            status_code=401,
            detail=(
                "Invalid User ID "
                "or Password."
            ),
        )

    return existing_user


# ============================================================
# PROPERTY CREATION
# ============================================================

@app.post(
    "/properties/",
    response_model=schemas.Property,
)
def create_property(
    prop: schemas.PropertyCreate,
    db: Session = Depends(
        database.get_db
    ),
):
    """
    Create a new property listing with
    automatic AI fair-rent calculation.
    """

    prop_data = prop.model_dump()

    try:

        prediction = predict_rent(
            location=prop_data.get(
                "location",
                "",
            ),
            city=prop_data.get(
                "city",
                "Raipur",
            ),
            locality=prop_data.get(
                "locality",
                "",
            ),
            property_type=prop_data.get(
                "property_type",
                "Apartment",
            ),
            bhk=prop_data.get(
                "bhk",
                2,
            ),
            area_sqft=prop_data.get(
                "area_sqft",
                900,
            ),
            bathrooms=prop_data.get(
                "bathrooms",
                2,
            ),
            furnishing=prop_data.get(
                "furnishing",
                "Semi-Furnished",
            ),
            parking=prop_data.get(
                "parking",
                "Yes",
            ),
            listed_rent=prop_data.get(
                "rent"
            ),
        )

        prop_data["fair_rent"] = (
            prediction.get(
                "predicted_rent"
            )
        )

        prop_data["status"] = (
            prediction.get("status")
        )

        prop_data["status_label"] = (
            "Good Value"
            if prediction.get(
                "status"
            ) == "Underpriced"
            else (
                "Overpriced"
                if prediction.get(
                    "status"
                ) == "Overpriced"
                else "Fair Price"
            )
        )

        prop_data["difference"] = (
            prediction.get(
                "difference"
            )
        )

        prop_data["difference_pct"] = (
            prediction.get(
                "difference_pct"
            )
        )

    except Exception:
        pass

    db_prop = models.Property(
        **prop_data
    )

    db.add(db_prop)
    db.commit()
    db.refresh(db_prop)

    return db_prop


# ============================================================
# GET DATABASE PROPERTIES
# ============================================================

@app.get(
    "/properties/",
    response_model=list[schemas.Property],
)
def get_properties(
    db: Session = Depends(
        database.get_db
    ),
):

    return (
        db.query(models.Property)
        .order_by(
            models.Property.id.desc()
        )
        .all()
    )


# ============================================================
# PREDICT RENT
# ============================================================

@app.post(
    "/api/predict",
    response_model=schemas.RentPredictResponse,
)
def predict_fair_rent(
    payload: schemas.RentPredictRequest,
    current_user: dict = Depends(
        get_current_user
    ),
):
    """
    Predict fair rental price using
    the ML model.

    Authentication is required.
    """

    try:

        result = predict_rent(
            location=payload.location,
            city=payload.city,
            locality=payload.locality,
            property_type=payload.property_type,
            bhk=payload.bhk,
            area_sqft=payload.area_sqft,
            bathrooms=payload.bathrooms,
            furnishing=payload.furnishing,
            parking=payload.parking,
            listed_rent=payload.listed_rent,
        )

        return result

    except FileNotFoundError as exc:

        raise HTTPException(
            status_code=503,
            detail=str(exc),
        ) from exc

    except Exception as exc:

        raise HTTPException(
            status_code=500,
            detail=(
                f"Prediction failed: {str(exc)}"
            ),
        ) from exc


# ============================================================
# LISTINGS
# ============================================================

@app.get(
    "/api/listings",
    response_model=list[schemas.Listing],
)
def get_listings(
    city: str | None = None,
    limit: int = 18,
):
    """
    Retrieve catalog listings with
    live AI fair-rent evaluation.
    """

    try:

        return list_properties(
            city=city,
            limit=min(
                max(limit, 1),
                40,
            ),
        )

    except FileNotFoundError as exc:

        raise HTTPException(
            status_code=503,
            detail=str(exc),
        ) from exc


# ============================================================
# PROPERTY COMPARISON
# ============================================================

@app.post(
    "/api/compare",
    response_model=schemas.CompareResponse,
)
def compare_listings(
    payload: schemas.CompareRequest,
):
    """
    Compare selected properties side-by-side
    with AI value analysis.
    """

    try:

        return compare_properties(
            payload.ids
        )

    except FileNotFoundError as exc:

        raise HTTPException(
            status_code=503,
            detail=str(exc),
        ) from exc

    except ValueError as exc:

        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc


# ============================================================
# RECOMMENDATIONS
# ============================================================

@app.post(
    "/api/recommend",
    response_model=list[schemas.Listing],
)
def recommend_listings(
    payload: schemas.RecommendRequest,
):
    """
    Recommend properties based on
    user preferences and budget.
    """

    try:

        return recommend_properties(
            location=payload.location,
            budget=payload.budget,
            bhk=payload.bhk,
            min_area=payload.min_area,
            furnishing=payload.furnishing,
            parking=payload.parking,
        )

    except FileNotFoundError as exc:

        raise HTTPException(
            status_code=503,
            detail=str(exc),
        ) from exc

    except ValueError as exc:

        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc


# ============================================================
# MARKET ANALYSIS
# ============================================================

@app.get(
    "/api/market",
    response_model=schemas.MarketResponse,
)
def get_market(
    city: str = "Raipur",
):
    """
    Get market statistics and
    locality analysis.
    """

    try:

        return market_stats(
            city=city
        )

    except FileNotFoundError as exc:

        raise HTTPException(
            status_code=503,
            detail=str(exc),
        ) from exc


# ============================================================
# SAVE PROPERTY
# ============================================================

@app.post(
    "/api/saved-properties/{property_id}"
)
def save_property(
    property_id: int,
    current_user: dict = Depends(
        get_current_user
    ),
    db: Session = Depends(
        database.get_db
    ),
):
    """
    Save a property for the
    currently logged-in user.
    """

    user_id = current_user["id"]

    existing = (
        db.query(
            models.SavedProperty
        )
        .filter(
            models.SavedProperty.user_id
            == user_id,
            models.SavedProperty.property_id
            == property_id,
        )
        .first()
    )

    if existing:

        return {
            "saved": True,
            "property_id": property_id,
            "message": (
                "Property already saved."
            ),
        }

    saved = models.SavedProperty(
        user_id=user_id,
        property_id=property_id,
    )

    db.add(saved)
    db.commit()
    db.refresh(saved)

    return {
        "saved": True,
        "property_id": property_id,
        "message": (
            "Property saved successfully."
        ),
    }


# ============================================================
# REMOVE SAVED PROPERTY
# ============================================================

@app.delete(
    "/api/saved-properties/{property_id}"
)
def unsave_property(
    property_id: int,
    current_user: dict = Depends(
        get_current_user
    ),
    db: Session = Depends(
        database.get_db
    ),
):
    """
    Remove a property from the
    current user's saved properties.
    """

    user_id = current_user["id"]

    saved = (
        db.query(
            models.SavedProperty
        )
        .filter(
            models.SavedProperty.user_id
            == user_id,
            models.SavedProperty.property_id
            == property_id,
        )
        .first()
    )

    if not saved:

        raise HTTPException(
            status_code=404,
            detail=(
                "Property is not saved."
            ),
        )

    db.delete(saved)
    db.commit()

    return {
        "saved": False,
        "property_id": property_id,
        "message": (
            "Property removed from "
            "saved properties."
        ),
    }


# ============================================================
# GET SAVED PROPERTIES
# ============================================================

@app.get(
    "/api/saved-properties"
)
def get_saved_properties(
    current_user: dict = Depends(
        get_current_user
    ),
    db: Session = Depends(
        database.get_db
    ),
):
    """
    Get complete property details for
    all properties saved by the
    currently logged-in user.
    """

    user_id = current_user["id"]

    saved = (
        db.query(
            models.SavedProperty
        )
        .filter(
            models.SavedProperty.user_id
            == user_id
        )
        .order_by(
            models.SavedProperty.created_at.desc()
        )
        .all()
    )

    # --------------------------------------------------------
    # GET SAVED IDS
    # --------------------------------------------------------

    saved_ids = [
        int(item.property_id)
        for item in saved
    ]

    # --------------------------------------------------------
    # NOTHING SAVED
    # --------------------------------------------------------

    if not saved_ids:

        return {
            "property_ids": [],
            "properties": [],
        }

    # --------------------------------------------------------
    # LOAD COMPLETE CATALOG
    # --------------------------------------------------------

    try:

        df = catalog()

        properties = []

        # ----------------------------------------------------
        # MATCH EVERY SAVED PROPERTY DIRECTLY
        # ----------------------------------------------------

        for property_id in saved_ids:

            matching_rows = df[
                df["id"] == property_id
            ]

            if matching_rows.empty:
                continue

            row = matching_rows.iloc[0]

            properties.append(
                listing_to_dict(row)
            )

        # ----------------------------------------------------
        # RETURN IDS + COMPLETE PROPERTIES
        # ----------------------------------------------------

        return {
            "property_ids": saved_ids,
            "properties": properties,
        }

    except FileNotFoundError as exc:

        raise HTTPException(
            status_code=503,
            detail=str(exc),
        ) from exc

    except Exception as exc:

        raise HTTPException(
            status_code=500,
            detail=(
                "Could not load saved properties: "
                f"{str(exc)}"
            ),
        ) from exc