from db import get_connection
from datetime import timedelta, datetime
from personalizer import generate_offer
from password import hash_password, verify_password



# ========== Login ==========
def create_user(email, password, role):
    conn = get_connection()
    cursor = conn.cursor()

    # Check if email exists
    cursor.execute("SELECT 1 FROM Users WHERE Email = ?", email)
    if cursor.fetchone():
        conn.close()
        raise Exception("User already exists")

    password_hash = hash_password(password)

    cursor.execute("""
        INSERT INTO Users (Email, PasswordHash, Role)
        VALUES (?, ?, ?)
    """, (email, password_hash, role))

    conn.commit()
    conn.close()




def authenticate_user(email: str, password: str):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT UserID, Email, PasswordHash, Role
        FROM Users
        WHERE Email = ?
    """, email)

    user = cursor.fetchone()
    conn.close()

    if not user:
        return None

    user_id, email, password_hash, role = user

    if not verify_password(password, password_hash):
        return None

    return {
        "user_id": user_id,
        "email": email,
        "role": role
    }


# ========== GUEST ==========
def create_guest(full_name, email, phone, loyalty_tier):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO Guests (FullName, Email, Phone, LoyaltyTier, DateJoined)
        OUTPUT INSERTED.GuestID
        VALUES (?, ?, ?, ?, ?)
    """, (
        full_name,
        email,
        phone,
        loyalty_tier,
        datetime.now()
    ))

    guest_id = cursor.fetchone()[0]

    conn.commit()
    conn.close()

    return guest_id




def get_guest_by_id(guest_id):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT GuestID, FullName, Email, Phone, LoyaltyTier, DateJoined
        FROM Guests
        WHERE GuestID = ?
    """, guest_id)

    row = cursor.fetchone()
    conn.close()

    if not row:
        return None

    return {
        "guest_id": row[0],
        "full_name": row[1],
        "email": row[2],
        "phone": row[3],
        "loyalty_tier": row[4],
        "date_joined": row[5].strftime("%Y-%m-%d") if row[5] else None
    }




def get_all_guests():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT GuestID, FullName, Email, Phone, LoyaltyTier, DateJoined
        FROM Guests
        ORDER BY GuestID
    """)
    rows = cursor.fetchall()
    conn.close()

    return [
        {
            "guest_id": r[0],
            "full_name": r[1],
            "email": r[2],
            "phone": r[3],
            "loyalty_tier": r[4],
            "date_joined": r[5].strftime("%Y-%m-%d") if r[5] else None
        }
        for r in rows
    ]



# ========== PREFERENCES ==========
def add_or_update_preferences(guest_id, room_type, bed_type, likes_spa, likes_dining, notes):
    conn = get_connection()
    cursor = conn.cursor()

    # 1. Check if preferences already exist
    cursor.execute("""
        SELECT PreferenceID
        FROM GuestPreferences
        WHERE GuestID = ?
    """, guest_id)

    row = cursor.fetchone()

    if row:
        # 2a. Update existing preferences
        cursor.execute("""
            UPDATE GuestPreferences
            SET RoomType = ?, BedType = ?, LikesSpa = ?, LikesDining = ?, Notes = ?
            WHERE GuestID = ?
        """, (room_type, bed_type, likes_spa, likes_dining, notes, guest_id))
    else:
        # 2b. Insert new preferences
        cursor.execute("""
            INSERT INTO GuestPreferences (GuestID, RoomType, BedType, LikesSpa, LikesDining, Notes)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (guest_id, room_type, bed_type, likes_spa, likes_dining, notes))

    conn.commit()
    conn.close()




def get_preferences(guest_id):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT RoomType, BedType, LikesSpa, LikesDining, Notes
        FROM GuestPreferences
        WHERE GuestID = ?
    """, (guest_id,))

    row = cursor.fetchone()
    conn.close()

    if not row:
        return None

    return {
        "room_type": row[0],
        "bed_type": row[1],
        "likes_spa": bool(row[2]),
        "likes_dining": bool(row[3]),
        "notes": row[4]
    }


# ========== STAYS ==========
def record_stay(guest_id, room_type, nights, total_spent, check_in):
    conn = get_connection()
    cursor = conn.cursor()

    #  Calculate check-out date
    check_out = check_in + timedelta(days=int(nights))

    #  Insert stay
    cursor.execute("""
        INSERT INTO PastStays (GuestID, RoomType, CheckIn, CheckOut, TotalSpent)
        VALUES (?, ?, ?, ?, ?)
    """, (guest_id, room_type, check_in, check_out, total_spent))

    #  Calculate lifetime spend
    cursor.execute("""
        SELECT SUM(TotalSpent)
        FROM PastStays
        WHERE GuestID = ?
    """, (guest_id,))

    total_lifetime_spent = cursor.fetchone()[0] or 0

    #  Determine loyalty tier
    if total_lifetime_spent >= 5000:
        loyalty_tier = "Gold"
    elif total_lifetime_spent >= 1000:
        loyalty_tier = "Silver"
    else:
        loyalty_tier = "Bronze"

    #  Update guest loyalty tier
    cursor.execute("""
        UPDATE Guests
        SET LoyaltyTier = ?
        WHERE GuestID = ?
    """, (loyalty_tier, guest_id))

    conn.commit()
    conn.close()



def get_guest_avg_spend(guest_id: int):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT 
            COALESCE(AVG(TotalSpent), 0)
        FROM PastStays
        WHERE GuestID = ?
    """, (guest_id,))

    avg_spend = cursor.fetchone()[0]

    conn.close()
    return float(avg_spend)





def save_offer(guest_id, offer_text, valid_until):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO Offers (GuestID, OfferText, ValidUntil)
        OUTPUT INSERTED.OfferID
        VALUES (?, ?, ?)
    """, (guest_id, offer_text, valid_until))

    offer_id = cursor.fetchone()[0]

    conn.commit()
    conn.close()

    return offer_id




# ========== OFFERS ==========
def get_offers_for_guest(guest_id: int):    #TODO: fallback for no offers found
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT OfferText, CreatedAt, ValidUntil
        FROM Offers
        WHERE GuestID = ?
        ORDER BY OfferID DESC
    """, guest_id)

    rows = cursor.fetchall()
    conn.close()

    return [
        {
            "offer_text": r[0],
            "created_at": str(r[1]),
            "valid_until": str(r[2])
        }
        for r in rows
    ]