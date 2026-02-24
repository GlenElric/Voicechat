from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class UserSignup(BaseModel):
    username: str
    email: EmailStr
    password: str
    full_name: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

class UserProfile(BaseModel):
    id: int
    username: str
    email: str
    full_name: Optional[str]
    created_at: datetime
    last_login: Optional[datetime]
    
    class Config:
        from_attributes = True

class UserPreferenceUpdate(BaseModel):
    preferred_voice_speed: Optional[float] = None
    preferred_response_style: Optional[str] = None
    theme: Optional[str] = None

class UserPreferenceResponse(BaseModel):
    preferred_voice_speed: float
    preferred_response_style: str
    theme: str
    
    class Config:
        from_attributes = True
