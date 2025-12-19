import os
import crud
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi import FastAPI, HTTPException
from models import Guest, Preference, Stay, LoginRequest, CreateUserRequest
from personalizer import generate_offer
from datetime import datetime


app = FastAPI(title="Hospitality CRM API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Path to frontend folder
FRONTEND_PATH = os.path.join(os.path.dirname(__file__), "..", "frontend")

app.mount("/static", StaticFiles(directory=FRONTEND_PATH), name="static")

@app.get("/")
def read_index():
    return FileResponse(os.path.join(FRONTEND_PATH, "login.html"))


# ========== Login ==========

@app.post("/users")
def create_user_endpoint(user: CreateUserRequest):
    try:
        crud.create_user(
            email=user.email,
            password=user.password,
            role=user.role
        )
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail="User already exists or invalid data"
        )

    return {
        "message": "User created successfully",
        "email": user.email,
        "role": user.role
    }




@app.post("/login")
def login(request: LoginRequest):
    user = crud.authenticate_user(request.email, request.password)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    return {
        "message": "Login successful",
        "user": user
    }



# ========== GUESTS ==========
@app.post("/guests")
def create_guest(guest: Guest):
    guest_id = crud.create_guest(
        guest.full_name,
        guest.email,
        guest.phone,
        loyalty_tier=guest.loyalty_tier
    )
    return {"message": "Guest created", "guest_id": guest_id, "loyalty_tier": guest.loyalty_tier}


@app.get("/guests/{guest_id}")
def get_guest(guest_id: int):
    data = crud.get_guest_by_id(guest_id)
    if not data:
        raise HTTPException(404, "Guest not found")
    return data


@app.get("/guests/")
def get_all_guests():
    """
    Fetch all guests stored in the database
    """
    data = crud.get_all_guests()
    return data




@app.post("/guests/{guest_id}/preferences")
def add_or_update_preferences(guest_id: int, pref: Preference):
    # 1. Check if guest exists
    guest = crud.get_guest_by_id(guest_id)
    if not guest:
        raise HTTPException(status_code=404, detail="Guest not found")

    # 2. Add or update preferences
    crud.add_or_update_preferences(
        guest_id=guest_id,
        room_type=pref.room_type,
        bed_type=pref.bed_type,
        likes_spa=pref.likes_spa,
        likes_dining=pref.likes_dining,
        notes=pref.notes
    )

    return {"message": "Preferences added or updated successfully"}




# ========== STAYS ==========
@app.post("/stays")
def add_stay(stay: Stay):
    crud.record_stay(
        stay.guest_id,
        stay.room_type,
        stay.nights,
        stay.total_spent,
        stay.check_in
    )
    return {"message": "Stay recorded"}




# ========== OFFERS ==========
@app.get("/guests/{guest_id}/offers")
def get_offers(guest_id: int):
    offers = crud.get_offers_for_guest(guest_id)
    return {"guest_id": guest_id, "offers": offers}



# ================= AI PERSONALIZED OFFER =================
@app.post("/guests/{guest_id}/generate-offer")
def generate_guest_offer(guest_id: int):
    guest = crud.get_guest_by_id(guest_id)
    if not guest:
        raise HTTPException(status_code=404, detail="Guest not found")

    DEFAULT_PREFERENCES = {
        "room_type": "Standard",
        "bed_type": "Queen",
        "likes_spa": False,
        "likes_dining": False,
        "notes": ""
    }

    preferences = crud.get_preferences(guest_id)
    if not preferences:
        preferences = DEFAULT_PREFERENCES

    prefs = {
        "preferred_room_type": preferences["room_type"],
        "preferred_bed_type": preferences["bed_type"],
        "likes_spa": preferences["likes_spa"],
        "likes_dining": preferences["likes_dining"],
        "notes": preferences["notes"]
    }

    avg_spend = crud.get_guest_avg_spend(guest_id)

    guest_payload = {
        "name": guest["full_name"],
        "loyalty": guest["loyalty_tier"],
        "avg_spend": avg_spend,
        "preferences": prefs,
        "season": "Winter"
    }

    ai_offer = generate_offer(guest_payload)

    offer_text = ai_offer.get("description", "Special offer for you!")
    valid_until = ai_offer.get("valid_until")
    created_at = datetime.now()
    
    crud.save_offer(
        guest_id=guest_id,
        offer_text=offer_text,
        valid_until=valid_until,
        created_at=created_at
    )

    return {
        "guest_id": guest_id,
        "preferences_used": "default" if preferences == DEFAULT_PREFERENCES else "user_defined",
        "ai_offer": ai_offer,
        "stored": True
    }


