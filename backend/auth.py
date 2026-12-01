import logging
import os
from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from database import get_db
from models import User

logger = logging.getLogger("tripgenie.auth")
_DEV_FALLBACK_SECRET = "development-only-change-me"
SECRET_KEY = os.getenv("JWT_SECRET", "").strip() or _DEV_FALLBACK_SECRET
_IS_CLOUD = bool(os.getenv("VERCEL") or os.getenv("RENDER") or os.getenv("RAILWAY_ENVIRONMENT") or os.getenv("ENV") == "production")
if SECRET_KEY == _DEV_FALLBACK_SECRET:
    if _IS_CLOUD:
        raise RuntimeError("JWT_SECRET must be set to a secure random value in production.")
    logger.warning("Using development fallback JWT_SECRET. Set JWT_SECRET in backend/.env before deploying.")
elif len(SECRET_KEY) < 24 and _IS_CLOUD:
    raise RuntimeError("JWT_SECRET must be at least 24 characters in production.")

ALGORITHM = "HS256"
pwd_context = CryptContext(schemes=["bcrypt_sha256", "bcrypt"], deprecated="auto")
bearer = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return pwd_context.verify(password, password_hash)


def create_token(user_id: int) -> str:
    expiry = datetime.now(timezone.utc) + timedelta(days=7)
    return jwt.encode({"sub": str(user_id), "exp": expiry}, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer), db: Session = Depends(get_db)) -> User:
    unauthorized = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Please log in to continue")
    if not credentials:
        raise unauthorized
    try:
        user_id = int(jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])["sub"])
    except (JWTError, KeyError, ValueError):
        raise unauthorized
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise unauthorized
    return user
