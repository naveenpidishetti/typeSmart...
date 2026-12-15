import os, secrets
from datetime import datetime, timedelta, timezone
import bcrypt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from .database import get_db
from . import models

# Persisted per-install secret if SECRET_KEY isn't provided.
def _secret():
    key = os.getenv("SECRET_KEY")
    if key:
        return key
    path = os.path.join(os.path.dirname(__file__), "..", ".secret_key")
    if os.path.exists(path):
        return open(path).read().strip()
    key = secrets.token_hex(32)
    with open(path, "w") as f:
        f.write(key)
    os.chmod(path, 0o600)
    return key

SECRET_KEY = _secret()
ALGO = "HS256"
oauth2 = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode()[:72], bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode()[:72], hashed.encode())
    except ValueError:
        return False


def make_token(user_id: int, remember: bool = False) -> str:
    exp = datetime.now(timezone.utc).replace(tzinfo=None) + (timedelta(days=30) if remember else timedelta(hours=12))
    return jwt.encode({"sub": str(user_id), "exp": exp}, SECRET_KEY, algorithm=ALGO)


def user_from_token(token: str, db: Session) -> models.User | None:
    try:
        data = jwt.decode(token, SECRET_KEY, algorithms=[ALGO])
        return db.get(models.User, int(data["sub"]))
    except (JWTError, KeyError, ValueError):
        return None


def current_user(token: str = Depends(oauth2), db: Session = Depends(get_db)) -> models.User:
    user = user_from_token(token, db)
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired session")
    return user
