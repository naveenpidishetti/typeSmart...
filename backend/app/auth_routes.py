import os, re, secrets, time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field, field_validator
from sqlalchemy.orm import Session
from .database import get_db
from . import models
from .security import hash_password, verify_password, make_token
from .mailer import send_mail, DEV, APP_URL

router = APIRouter(prefix="/api/auth", tags=["auth"])
REQUIRE_VERIFY = os.getenv("TYPESMART_REQUIRE_VERIFY", "0" if DEV else "1") == "1"
USERNAME_RE = re.compile(r"^[A-Za-z0-9_\-]{3,24}$")

_attempts: dict[str, list[float]] = defaultdict(list)
def _throttle(key: str, limit=8, window=300):
    now = time.time()
    _attempts[key] = [t for t in _attempts[key] if now - t < window]
    if len(_attempts[key]) >= limit:
        raise HTTPException(429, "Too many attempts. Please wait a few minutes.")
    _attempts[key].append(now)


def check_password_strength(pw: str):
    if len(pw) < 8 or not re.search(r"[A-Za-z]", pw) or not re.search(r"\d", pw):
        raise ValueError("Password must be at least 8 characters with a letter and a number")
    return pw


class RegisterIn(BaseModel):
    username: str
    email: EmailStr
    password: str
    confirm_password: str

    @field_validator("username")
    @classmethod
    def _u(cls, v):
        if not USERNAME_RE.match(v):
            raise ValueError("Username: 3–24 letters, numbers, _ or -")
        return v

    @field_validator("password")
    @classmethod
    def _p(cls, v): return check_password_strength(v)


class LoginIn(BaseModel):
    email: EmailStr
    password: str
    remember: bool = False


class ForgotIn(BaseModel):
    email: EmailStr


class ResetIn(BaseModel):
    token: str
    password: str
    @field_validator("password")
    @classmethod
    def _p(cls, v): return check_password_strength(v)


@router.post("/register", status_code=201)
def register(data: RegisterIn, request: Request, db: Session = Depends(get_db)):
    _throttle("reg:" + (request.client.host if request.client else "x"), 10, 600)
    if data.password != data.confirm_password:
        raise HTTPException(422, "Passwords do not match")
    email = data.email.lower()
    if db.query(models.User).filter(models.User.email == email).first():
        raise HTTPException(409, "That email is already registered")
    if db.query(models.User).filter(models.User.username.ilike(data.username)).first():
        raise HTTPException(409, "That username is taken")
    token = secrets.token_urlsafe(32)
    user = models.User(username=data.username, email=email,
                       password_hash=hash_password(data.password), verify_token=token,
                       is_verified=False)
    user.profile = models.Profile()
    db.add(user); db.commit()
    link = f"{APP_URL}/verify?token={token}"
    sent = send_mail(email, "Verify your TypeSmart account",
                     f"Welcome to TypeSmart, {data.username}!\n\nVerify your email: {link}\n")
    out = {"message": "Account created. Check your email to verify your address.",
           "verification_required": REQUIRE_VERIFY, "email_sent": sent}
    if DEV and not sent:
        out["dev_verify_token"] = token  # only exposed in dev mode without SMTP
    return out


@router.post("/verify")
def verify(token: str, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.verify_token == token).first()
    if not user:
        raise HTTPException(400, "Invalid or already-used verification link")
    user.is_verified, user.verify_token = True, None
    db.commit()
    return {"message": "Email verified. You can log in now."}


@router.post("/login")
def login(data: LoginIn, request: Request, db: Session = Depends(get_db)):
    _throttle("login:" + data.email.lower() + ":" + (request.client.host if request.client else "x"))
    user = db.query(models.User).filter(models.User.email == data.email.lower()).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(401, "Incorrect email or password")
    if REQUIRE_VERIFY and not user.is_verified:
        raise HTTPException(403, "Please verify your email first")
    return {"access_token": make_token(user.id, data.remember), "token_type": "bearer"}


@router.post("/resend-verification")
def resend(data: ForgotIn, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == data.email.lower()).first()
    out = {"message": "If that account exists and is unverified, a new link was sent."}
    if user and not user.is_verified:
        user.verify_token = secrets.token_urlsafe(32); db.commit()
        sent = send_mail(user.email, "Verify your TypeSmart account",
                         f"Verify: {APP_URL}/verify?token={user.verify_token}")
        if DEV and not sent:
            out["dev_verify_token"] = user.verify_token
    return out


@router.post("/forgot")
def forgot(data: ForgotIn, request: Request, db: Session = Depends(get_db)):
    _throttle("forgot:" + (request.client.host if request.client else "x"), 5, 600)
    user = db.query(models.User).filter(models.User.email == data.email.lower()).first()
    out = {"message": "If that email is registered, a reset link has been sent."}
    if user:
        user.reset_token = secrets.token_urlsafe(32)
        user.reset_expires = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(hours=1)
        db.commit()
        sent = send_mail(user.email, "Reset your TypeSmart password",
                         f"Reset link (valid 1 hour): {APP_URL}/reset?token={user.reset_token}")
        if DEV and not sent:
            out["dev_reset_token"] = user.reset_token
    return out


@router.post("/reset")
def reset(data: ResetIn, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.reset_token == data.token).first()
    if not user or not user.reset_expires or user.reset_expires < datetime.now(timezone.utc).replace(tzinfo=None):
        raise HTTPException(400, "Reset link is invalid or has expired")
    user.password_hash = hash_password(data.password)
    user.reset_token = user.reset_expires = None
    db.commit()
    return {"message": "Password updated. Please log in."}
