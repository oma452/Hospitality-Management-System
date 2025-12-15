from pydantic import BaseModel
from typing import Optional, List
from datetime import date

class Guest(BaseModel):
    full_name: str
    email: str
    phone: Optional[str] = None

class Preference(BaseModel):
    room_type: str = None
    bed_type: str = None
    likes_spa: bool = False
    likes_dining: bool = False
    notes: str = None

class Stay(BaseModel):
    guest_id: int
    room_type: str
    nights: int
    total_spent: float
    check_in: date

class Offer(BaseModel):
    guest_id: int
    offer_text: str
    discount: float
