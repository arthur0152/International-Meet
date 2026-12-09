import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import date
import sqlite3
import hashlib
import secrets

app = FastAPI(
    title="International Meet",
    description="A global platform for meaningful connections.",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[x.strip() for x in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173").split(",") if x.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATABASE = os.getenv("DATABASE_PATH", str(Path(__file__).with_name("international_meet.db")))


def get_db():
    return sqlite3.connect(DATABASE)


def create_tables():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                phone TEXT NOT NULL UNIQUE,
                date_of_birth TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS beta_invites (
                code TEXT PRIMARY KEY,
                used_by INTEGER REFERENCES users(id),
                used_at TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)


create_tables()


class RegisterData(BaseModel):
    full_name: str
    email: str
    phone: str
    date_of_birth: date
    password: str
    invite_code: str


def hash_password(password):
    salt = secrets.token_hex(16)
    hashed = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode(),
        salt.encode(),
        600000
    )
    return salt + ":" + hashed.hex()


@app.get("/")
def home():
    return {
        "company": "International Meet",
        "founder": "Nyagol Edwin",
        "founded": "2026-12-06",
        "message": "Welcome to International Meet!"
    }


@app.get("/health")
def health():
    return {"status": "operational"}



@app.post("/register")
def register(user: RegisterData):
    if len(user.full_name.strip()) < 2:
        raise HTTPException(400, "Please enter your full name.")

    if len(user.password) < 8:
        raise HTTPException(400, "Password must be at least 8 characters.")

    if not is_adult(user.date_of_birth):
        raise HTTPException(
            403,
            "International Meet is restricted to adults aged 18 and above."
        )

    email = user.email.strip().lower()
    phone = user.phone.strip()
    invite_code = user.invite_code.strip().upper()

    if "@" not in email or "." not in email:
        raise HTTPException(400, "Please enter a valid email address.")

    try:
        with get_db() as conn:
            invite = conn.execute(
                "SELECT code FROM beta_invites WHERE code = ? AND used_by IS NULL",
                (invite_code,)
            ).fetchone()

            if not invite:
                raise HTTPException(403, "Invalid or already used invitation code.")

            cursor = conn.execute("""
                INSERT INTO users
                (full_name, email, phone, date_of_birth, password_hash)
                VALUES (?, ?, ?, ?, ?)
            """, (
                user.full_name.strip(),
                email,
                phone,
                user.date_of_birth.isoformat(),
                hash_password(user.password)
            ))
            user_id = cursor.lastrowid

            updated = conn.execute("""
                UPDATE beta_invites
                SET used_by = ?, used_at = CURRENT_TIMESTAMP
                WHERE code = ? AND used_by IS NULL
            """, (user_id, invite_code))

            if updated.rowcount != 1:
                raise HTTPException(403, "This invitation code has already been used.")


        return {
            "success": True,
            "message": "Account created. Please verify your email.",
            "user_id": user_id
        }

    except sqlite3.IntegrityError:
        raise HTTPException(
            409,
            "This email address or phone number is already registered."
        )

# LOGIN AND SESSION SYSTEM

import hmac
from datetime import datetime, timedelta, timezone
from fastapi import Header, Depends


class LoginData(BaseModel):
    email: str
    password: str


def verify_password(password, stored_hash):
    try:
        salt, expected = stored_hash.split(":", 1)
        actual = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode(),
            salt.encode(),
            600000
        ).hex()
        return hmac.compare_digest(actual, expected)
    except (ValueError, AttributeError):
        return False


def is_adult(date_of_birth):
    today = date.today()
    age = today.year - date_of_birth.year
    if (today.month, today.day) < (date_of_birth.month, date_of_birth.day):
        age -= 1
    return age >= 18


with get_db() as conn:
    conn.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            expires_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
    """)


@app.post("/login")
def login(credentials: LoginData):
    email = credentials.email.strip().lower()

    with get_db() as conn:
        user = conn.execute("""
            SELECT id, full_name, email, date_of_birth, password_hash, is_verified
            FROM users
            WHERE email = ?
        """, (email,)).fetchone()

    if not user or not verify_password(credentials.password, user[4]):
        raise HTTPException(401, "Email or password is incorrect.")

    if not user[5]:
        raise HTTPException(
            403,
            "Please verify your email before logging in."
        )

    birth_date = date.fromisoformat(user[3])

    if not is_adult(birth_date):
        raise HTTPException(
            403,
            "International Meet is restricted to adults aged 18 and above."
        )

    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    expiry = datetime.now(timezone.utc) + timedelta(days=7)

    with get_db() as conn:
        conn.execute("""
            INSERT INTO sessions (token_hash, user_id, expires_at)
            VALUES (?, ?, ?)
        """, (token_hash, user[0], expiry.isoformat()))

    return {
        "success": True,
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user[0],
            "full_name": user[1],
            "email": user[2]
        }
    }


def get_current_user(authorization: str | None = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Please log in.")

    token = authorization.split(" ", 1)[1].strip()
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    with get_db() as conn:
        session = conn.execute("""
            SELECT sessions.user_id, sessions.expires_at,
                   users.full_name, users.email
            FROM sessions
            JOIN users ON users.id = sessions.user_id
            WHERE sessions.token_hash = ?
        """, (token_hash,)).fetchone()

        if not session:
            raise HTTPException(401, "Your session is invalid.")

        expiry = datetime.fromisoformat(session[1])

        if datetime.now(timezone.utc) >= expiry:
            conn.execute(
                "DELETE FROM sessions WHERE token_hash = ?",
                (token_hash,)
            )
            raise HTTPException(401, "Your session has expired.")

    return {
        "id": session[0],
        "full_name": session[2],
        "email": session[3],
        "token_hash": token_hash
    }


@app.get("/me")
class ProfileUpdate(BaseModel):
    username: str | None = None
    bio: str | None = None
    interests: str | None = None
    country: str | None = None
    location: str | None = None
    profile_picture: str | None = None


def get_profile(user: dict = Depends(get_current_user)):
    with get_db() as conn:
        row = conn.execute(
            "SELECT id, full_name, username, bio, interests, country, location, profile_picture FROM users WHERE id = ?",
            (user["id"],)
        ).fetchone()

    return dict(row)


@app.put("/profile")
def update_profile(data: ProfileUpdate, user: dict = Depends(get_current_user)):
    from datetime import datetime, timezone, timedelta

    updates = data.model_dump(exclude_unset=True)

    allowed = {
        "username", "bio", "interests",
        "country", "location", "profile_picture"
    }

    updates = {k: v for k, v in updates.items() if k in allowed}

    if not updates:
        raise HTTPException(400, "No profile changes provided.")

    with get_db() as conn:
        current = conn.execute(
            "SELECT username, username_updated_at FROM users WHERE id = ?",
            (user["id"],)
        ).fetchone()

        if "username" in updates:
            username = (updates["username"] or "").strip()

            if len(username) < 3 or len(username) > 24:
                raise HTTPException(400, "Username must be 3?24 characters.")

            if current["username"] != username:
                if current["username_updated_at"]:
                    last = datetime.fromisoformat(current["username_updated_at"])
                    if datetime.now(timezone.utc) - last < timedelta(days=14):
                        raise HTTPException(429, "Username can only be changed every 14 days.")

                duplicate = conn.execute(
                    "SELECT id FROM users WHERE username = ? AND id != ?",
                    (username, user["id"])
                ).fetchone()

                if duplicate:
                    raise HTTPException(409, "Username is already taken.")

                updates["username_updated_at"] = datetime.now(timezone.utc).isoformat()

            updates["username"] = username

        assignments = ", ".join(f"{key} = ?" for key in updates)
        values = list(updates.values()) + [user["id"]]

        conn.execute(
            f"UPDATE users SET {assignments} WHERE id = ?",
            values
        )

    return {"message": "Profile updated successfully."}


@app.post("/logout")
def logout(user: dict = Depends(get_current_user)):
    with get_db() as conn:
        conn.execute(
            "DELETE FROM sessions WHERE token_hash = ?",
            (user["token_hash"],)
        )

    return {"success": True, "message": "Logged out successfully."}

# EMAIL VERIFICATION AND PASSWORD RECOVERY

class VerifyEmailData(BaseModel):
    email: str
    code: str


class ResendCodeData(BaseModel):
    email: str


class ResetPasswordData(BaseModel):
    email: str
    code: str
    new_password: str


def code_hash(email, code):
    return hashlib.pbkdf2_hmac(
        "sha256",
        code.encode(),
        email.lower().encode(),
        100000
    ).hex()


def issue_code(table, email, purpose):
    code = f"{secrets.randbelow(1000000):06d}"
    expiry = datetime.now(timezone.utc) + timedelta(minutes=5)

    with get_db() as conn:
        conn.execute(
            f"DELETE FROM {table} WHERE email = ?",
            (email,)
        )
        conn.execute(
            f"""INSERT INTO {table}
                (email, code_hash, expires_at, attempts)
                VALUES (?, ?, ?, 0)""",
            (email, code_hash(email, code), expiry.isoformat())
        )

    print(f"\n--- {purpose} ---")
    print(f"Email: {email}")
    print(f"Development verification code: {code}")
    print("This code expires in five minutes.\n")


def check_code(table, email, code):
    with get_db() as conn:
        row = conn.execute(
            f"""SELECT id, code_hash, expires_at, attempts
                FROM {table} WHERE email = ?""",
            (email,)
        ).fetchone()

        if not row:
            return False

        if row[3] >= 5:
            conn.execute(f"DELETE FROM {table} WHERE id = ?", (row[0],))
            return False

        expiry = datetime.fromisoformat(row[2])

        if datetime.now(timezone.utc) >= expiry:
            conn.execute(f"DELETE FROM {table} WHERE id = ?", (row[0],))
            return False

        if not hmac.compare_digest(row[1], code_hash(email, code)):
            attempts = row[3] + 1
            if attempts >= 5:
                conn.execute(f"DELETE FROM {table} WHERE id = ?", (row[0],))
            else:
                conn.execute(
                    f"UPDATE {table} SET attempts = ? WHERE id = ?",
                    (attempts, row[0])
                )
            return False

        conn.execute(f"DELETE FROM {table} WHERE id = ?", (row[0],))
        return True


@app.post("/verify-email")
def verify_email(data: VerifyEmailData):
    email = data.email.strip().lower()

    if not data.code.isdigit() or len(data.code) != 6:
        raise HTTPException(400, "Enter a valid six-digit code.")

    with get_db() as conn:
        user = conn.execute(
            "SELECT id FROM users WHERE email = ?",
            (email,)
        ).fetchone()

    if not user:
        raise HTTPException(404, "Account not found.")

    if not check_code("verification_codes", email, data.code):
        raise HTTPException(400, "Invalid or expired verification code.")

    with get_db() as conn:
        conn.execute(
            "UPDATE users SET is_verified = 1 WHERE email = ?",
            (email,)
        )

    return {"success": True, "message": "Email verified successfully."}


@app.post("/resend-verification")
def resend_verification(data: ResendCodeData):
    email = data.email.strip().lower()

    with get_db() as conn:
        user = conn.execute(
            "SELECT is_verified FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        if not user:
            raise HTTPException(404, "Account not found.")

        if user[0]:
            return {"success": True, "message": "Email is already verified."}

        previous = conn.execute(
            """SELECT created_at FROM verification_codes
               WHERE email = ? ORDER BY id DESC LIMIT 1""",
            (email,)
        ).fetchone()

    if previous:
        last_sent = datetime.fromisoformat(previous[0])
        now = datetime.now(timezone.utc).replace(tzinfo=None)

        if (now - last_sent).total_seconds() < 60:
            raise HTTPException(429, "Please wait one minute before requesting another code.")

    issue_code("verification_codes", email, "EMAIL VERIFICATION")

    return {"success": True, "message": "A new verification code has been generated."}


@app.post("/forgot-password")
def forgot_password(data: ResendCodeData):
    email = data.email.strip().lower()

    with get_db() as conn:
        user = conn.execute(
            "SELECT id FROM users WHERE email = ?",
            (email,)
        ).fetchone()

    if user:
        issue_code("password_reset_codes", email, "PASSWORD RESET")

    return {
        "success": True,
        "message": "If the account exists, password recovery instructions will be sent."
    }


@app.post("/reset-password")
def reset_password(data: ResetPasswordData):
    email = data.email.strip().lower()

    if len(data.new_password) < 8:
        raise HTTPException(400, "New password must be at least eight characters.")

    special_characters = sum(
        not character.isalnum() and not character.isspace()
        for character in data.new_password
    )

    if special_characters < 2:
        raise HTTPException(
            400,
            "New password must contain at least two special characters."
        )

    if not data.code.isdigit() or len(data.code) != 6:
        raise HTTPException(400, "Enter a valid six-digit code.")

    with get_db() as conn:
        user = conn.execute(
            "SELECT id FROM users WHERE email = ?",
            (email,)
        ).fetchone()

    if not user or not check_code("password_reset_codes", email, data.code):
        raise HTTPException(400, "Invalid or expired password reset code.")

    new_hash = hash_password(data.new_password)

    with get_db() as conn:
        conn.execute(
            "UPDATE users SET password_hash = ? WHERE email = ?",
            (new_hash, email)
        )
        conn.execute(
            "DELETE FROM sessions WHERE user_id = ?",
            (user[0],)
        )

    return {
        "success": True,
        "message": "Password changed successfully. Please log in again."
    }



@app.get("/discover")
def discover_members(user: dict = Depends(get_current_user)):
    today = date.today()

    with get_db() as conn:
        conn.row_factory = sqlite3.Row
        ensure_friend_requests_table(conn)
        members = conn.execute("""
            SELECT id, username, date_of_birth, bio,
                   interests, country, location, profile_picture
            FROM users
            WHERE id != ?
              AND is_verified = 1
              AND username IS NOT NULL
              AND username != ''
              AND id NOT IN (
                  SELECT sender_id FROM friend_requests
                  WHERE recipient_id = ? AND status = 'declined'
              )
        """, (user["id"], user["id"])).fetchall()

    results = []
    for member in members:
        dob = date.fromisoformat(member["date_of_birth"])
        age = today.year - dob.year
        if (today.month, today.day) < (dob.month, dob.day):
            age -= 1

        if age >= 18:
            results.append({
                "id": member["id"],
                "username": member["username"],
                "age": age,
                "bio": member["bio"],
                "interests": member["interests"],
                "country": member["country"],
                "location": member["location"],
                "profile_picture": member["profile_picture"]
            })

    return results



# INTERNATIONAL MEET: FRIEND REQUESTS
from datetime import datetime, timezone

class FriendRequestResponse(BaseModel):
    status: str

def ensure_friend_requests_table(conn):
    conn.execute("""
        CREATE TABLE IF NOT EXISTS friend_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender_id INTEGER NOT NULL REFERENCES users(id),
            recipient_id INTEGER NOT NULL REFERENCES users(id),
            status TEXT NOT NULL DEFAULT 'pending'
                CHECK(status IN ('pending', 'accepted', 'declined')),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            responded_at TEXT,
            UNIQUE(sender_id, recipient_id),
            CHECK(sender_id != recipient_id)
        )
    """)
    conn.execute("""
        CREATE INDEX IF NOT EXISTS idx_friend_requests_recipient
        ON friend_requests(recipient_id, status)
    """)

@app.post("/friend-requests/{recipient_id}")
def send_friend_request(
    recipient_id: int,
    user: dict = Depends(get_current_user)
):
    if recipient_id == user["id"]:
        raise HTTPException(400, "You cannot send a request to yourself.")

    with get_db() as conn:
        ensure_friend_requests_table(conn)

        recipient = conn.execute("""
            SELECT id FROM users
            WHERE id = ? AND is_verified = 1
        """, (recipient_id,)).fetchone()

        if not recipient:
            raise HTTPException(404, "Member not found.")

        existing = conn.execute("""
            SELECT id, status FROM friend_requests
            WHERE (sender_id = ? AND recipient_id = ?)
               OR (sender_id = ? AND recipient_id = ?)
        """, (user["id"], recipient_id, recipient_id, user["id"])).fetchone()

        if existing:
            raise HTTPException(
                409,
                "A friend request has already been sent to this member."
            )

        conn.execute("""
            INSERT INTO friend_requests (sender_id, recipient_id)
            VALUES (?, ?)
        """, (user["id"], recipient_id))

    return {"message": "Friend request sent successfully."}


@app.get("/friend-requests/received")
def received_friend_requests(user: dict = Depends(get_current_user)):
    with get_db() as conn:
        conn.row_factory = sqlite3.Row
        ensure_friend_requests_table(conn)

        rows = conn.execute("""
            SELECT
                fr.id AS request_id,
                fr.status,
                fr.created_at,
                u.id AS member_id,
                u.username,
                u.bio,
                u.interests,
                u.country,
                u.location,
                u.profile_picture
            FROM friend_requests fr
            JOIN users u ON u.id = fr.sender_id
            WHERE fr.recipient_id = ? AND fr.status = 'pending'
            ORDER BY fr.created_at DESC
        """, (user["id"],)).fetchall()

        return [dict(row) for row in rows]


@app.get("/friend-requests/sent")
def sent_friend_requests(user: dict = Depends(get_current_user)):
    with get_db() as conn:
        conn.row_factory = sqlite3.Row
        ensure_friend_requests_table(conn)

        rows = conn.execute("""
            SELECT
                fr.id AS request_id,
                fr.status,
                fr.created_at,
                u.id AS member_id,
                u.username,
                u.bio,
                u.country,
                u.location,
                u.profile_picture
            FROM friend_requests fr
            JOIN users u ON u.id = fr.recipient_id
            WHERE fr.sender_id = ?
            ORDER BY fr.created_at DESC
        """, (user["id"],)).fetchall()

        return [dict(row) for row in rows]


@app.post("/friend-requests/{request_id}/respond")
def respond_to_friend_request(
    request_id: int,
    response: FriendRequestResponse,
    user: dict = Depends(get_current_user)
):
    if response.status not in ("accepted", "declined"):
        raise HTTPException(400, "Choose accepted or declined.")

    with get_db() as conn:
        ensure_friend_requests_table(conn)

        request = conn.execute("""
            SELECT id, status FROM friend_requests
            WHERE id = ? AND recipient_id = ?
        """, (request_id, user["id"])).fetchone()

        if not request:
            raise HTTPException(404, "Friend request not found.")

        if request[1] != "pending":
            raise HTTPException(409, "This request has already been answered.")

        conn.execute("""
            UPDATE friend_requests
            SET status = ?, responded_at = ?
            WHERE id = ?
        """, (
            response.status,
            datetime.now(timezone.utc).isoformat(),
            request_id
        ))

    return {
        "message": "Friend request " + response.status + ".",
        "status": response.status
    }



# INTERNATIONAL MEET: CONNECTIONS AND MATCH SUGGESTIONS

def is_connected(conn, user_id, member_id):
    ensure_friend_requests_table(conn)
    result = conn.execute("""
        SELECT id FROM friend_requests
        WHERE status = 'accepted'
          AND (
              (sender_id = ? AND recipient_id = ?)
              OR
              (sender_id = ? AND recipient_id = ?)
          )
        LIMIT 1
    """, (user_id, member_id, member_id, user_id)).fetchone()
    return result is not None


@app.get("/connections")
def get_connections(user: dict = Depends(get_current_user)):
    with get_db() as conn:
        conn.row_factory = sqlite3.Row
        ensure_friend_requests_table(conn)

        rows = conn.execute("""
            SELECT
                u.id, u.username, u.bio, u.interests,
                u.country, u.location, u.profile_picture,
                fr.responded_at AS connected_at
            FROM friend_requests fr
            JOIN users u
              ON u.id = CASE
                  WHEN fr.sender_id = ? THEN fr.recipient_id
                  ELSE fr.sender_id
              END
            WHERE fr.status = 'accepted'
              AND (fr.sender_id = ? OR fr.recipient_id = ?)
            ORDER BY fr.responded_at DESC
        """, (user["id"], user["id"], user["id"])).fetchall()

        return [dict(row) for row in rows]


@app.get("/connections/{member_id}/access")
def check_connection_access(
    member_id: int,
    user: dict = Depends(get_current_user)
):
    if member_id == user["id"]:
        raise HTTPException(400, "Invalid member.")

    with get_db() as conn:
        connected = is_connected(conn, user["id"], member_id)

    return {
        "member_id": member_id,
        "connected": connected,
        "private_chat_allowed": connected,
        "calls_allowed": connected
    }


@app.get("/suggestions")
def get_match_suggestions(user: dict = Depends(get_current_user)):
    today = date.today()

    with get_db() as conn:
        conn.row_factory = sqlite3.Row
        ensure_friend_requests_table(conn)

        members = conn.execute("""
            SELECT id, username, date_of_birth, bio,
                   interests, country, location, profile_picture
            FROM users
            WHERE id != ?
              AND is_verified = 1
              AND username IS NOT NULL
              AND username != ''
              AND id NOT IN (
                  SELECT CASE
                      WHEN sender_id = ? THEN recipient_id
                      ELSE sender_id
                  END
                  FROM friend_requests
                  WHERE sender_id = ? OR recipient_id = ?
              )
        """, (
            user["id"], user["id"], user["id"], user["id"]
        )).fetchall()

        own = conn.execute("""
            SELECT interests FROM users WHERE id = ?
        """, (user["id"],)).fetchone()

    def interest_set(value):
        if not value:
            return set()
        return {
            item.strip().casefold()
            for item in value.replace(";", ",").split(",")
            if item.strip()
        }

    own_interests = interest_set(own["interests"] if own else "")
    suggestions = []

    for member in members:
        try:
            dob = date.fromisoformat(member["date_of_birth"])
            age = today.year - dob.year
            if (today.month, today.day) < (dob.month, dob.day):
                age -= 1
        except (ValueError, TypeError):
            continue

        if age < 18:
            continue

        shared = sorted(
            own_interests.intersection(interest_set(member["interests"]))
        )

        suggestions.append({
            "id": member["id"],
            "username": member["username"],
            "age": age,
            "bio": member["bio"],
            "interests": member["interests"],
            "shared_interests": shared,
            "match_score": len(shared),
            "country": member["country"],
            "location": member["location"],
            "profile_picture": member["profile_picture"]
        })

    suggestions.sort(
        key=lambda item: item["match_score"],
        reverse=True
    )

    return suggestions[:20]

