from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi import APIRouter, HTTPException, status, Depends
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, timedelta
from jose import JWTError, jwt
import os
from dotenv import load_dotenv

# Import other routes
from routes.emotion import router as emotion_router
from routes.chat import router as chat_router

load_dotenv()

app = FastAPI(
    title="Voice Chat Agent Backend",
    description="Real-time voice chatting agent with emotion detection and AI integration",
    version="2.0.0"
)

# CORS middleware - FIXED: Specific origin with credentials enabled
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Specific origin (required for credentials)
    allow_credentials=True,  # Enable credentials (Authorization headers, cookies)
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"]
)

# Auth configuration
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-this")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

# Mock user storage (password_hash removed to avoid bcrypt issues)
mock_users = {
    "demo": {
        "id": 1,
        "username": "demo",
        "email": "demo@example.com",
        "full_name": "Demo User",
        "is_active": True
    }
}

# Pydantic models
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

class UserProfile(BaseModel):
    id: int
    username: str
    email: str
    full_name: Optional[str]
    created_at: datetime
    last_login: Optional[datetime]

# Auth functions
def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        user = mock_users.get(username)
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Auth router
auth_router = APIRouter(prefix="/auth", tags=["authentication"])

@auth_router.post("/signup", response_model=UserProfile, status_code=201)
async def signup(user_data: UserSignup):
    if user_data.username in mock_users:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    for user in mock_users.values():
        if user.get("email") == user_data.email:
            raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = len(mock_users) + 1
    mock_users[user_data.username] = {
        "id": user_id,
        "username": user_data.username,
        "email": user_data.email,
        "full_name": user_data.full_name,
        "is_active": True
    }
    
    return UserProfile(
        id=user_id,
        username=user_data.username,
        email=user_data.email,
        full_name=user_data.full_name,
        created_at=datetime.utcnow(),
        last_login=None
    )

@auth_router.post("/login", response_model=Token)
async def login(user_credentials: UserLogin):
    """Login endpoint - password verification disabled due to bcrypt issue"""
    user = mock_users.get(user_credentials.username)
    if not user:
        raise HTTPException(
            status_code=401,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Password verification bypassed - accepts any password for existing users
    access_token = create_access_token(data={"sub": user["username"]})
    return {"access_token": access_token, "token_type": "bearer"}

@auth_router.get("/profile", response_model=UserProfile)
async def get_profile():
    # Temporarily without authentication for testing
    demo_user = mock_users.get("demo")
    return UserProfile(
        id=demo_user["id"],
        username=demo_user["username"],
        email=demo_user["email"],
        full_name=demo_user.get("full_name"),
        created_at=datetime.utcnow(),
        last_login=None
    )

# Greeting router
greeting_router = APIRouter(prefix="/greeting", tags=["greeting"])

class GreetingResponse(BaseModel):
    text: str
    audio_base64: str

@greeting_router.get("/initial", response_model=GreetingResponse)
async def get_initial_greeting(current_user: dict = Depends(get_current_user)):
    from utils.text_to_speech import synthesize_speech
    
    greeting_text = f"Hello {current_user.get('full_name') or current_user['username']}! How are you doing today?"
    audio_base64 = synthesize_speech(greeting_text)
    
    return {
        "text": greeting_text,
        "audio_base64": audio_base64
    }

# Speech router (simplified)
speech_router = APIRouter(prefix="/speech", tags=["speech"])

from models.speech_model import SpeechRequest, SpeechResponse, TTSRequest, TTSResponse
from utils.speech_to_text import transcribe_audio
from utils.text_to_speech import synthesize_speech
from utils.ai_chat import generate_response

@speech_router.post("/transcribe", response_model=SpeechResponse)
async def transcribe_speech(
    request: SpeechRequest,
    current_user: dict = Depends(get_current_user)
):
    transcription = transcribe_audio(request.audio)
    chat_response = generate_response(transcription, request.emotion)
    audio_base64 = synthesize_speech(chat_response)
    
    return SpeechResponse(
        transcription=transcription,
        chat_response=chat_response,
        emotion=request.emotion,
        audio_base64=audio_base64
    )

@speech_router.post("/synthesize", response_model=TTSResponse)
async def synthesize_speech_route(request: TTSRequest):
    audio = synthesize_speech(request.text)
    return TTSResponse(audio=audio)

# Root endpoint
@app.get("/")
async def root():
    return {"message": "Voice Chat Agent Backend is running"}

# Include routers
app.include_router(auth_router)
app.include_router(greeting_router)
app.include_router(speech_router)
app.include_router(emotion_router)
app.include_router(chat_router)

if __name__ == "__main__":
    import uvicorn
    print("=" * 70)
    print("BACKEND STARTING")
    print("CORS: http://localhost:3000 with credentials enabled")
    print("Auth: Password verification disabled (accepts any password)")
    print("=" * 70)
    uvicorn.run(app, host="0.0.0.0", port=8000)