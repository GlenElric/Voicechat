from fastapi import APIRouter, HTTPException, status, Depends
from datetime import datetime, timedelta

from models.auth_model import UserSignup, UserLogin, Token, UserProfile, UserPreferenceUpdate, UserPreferenceResponse
from utils.mock_db import (
    get_mock_user, create_mock_user, get_mock_preferences,
    mock_users, mock_preferences
)
from utils.auth_utils import (
    get_password_hash, 
    authenticate_user, 
    create_access_token, 
    get_current_active_user,
    ACCESS_TOKEN_EXPIRE_MINUTES
)

router = APIRouter(prefix="/auth", tags=["authentication"])

@router.post("/signup", response_model=UserProfile, status_code=status.HTTP_201_CREATED)
async def signup(user_data: UserSignup):
    """Register a new user"""
    # Check if username already exists
    if get_mock_user(user_data.username):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )
    
    # Check if email already exists
    for user in mock_users.values():
        if user["email"] == user_data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
    
    # Create new user
    hashed_password = get_password_hash(user_data.password)
    new_user = create_mock_user(
        username=user_data.username,
        email=user_data.email,
        password_hash=hashed_password,
        full_name=user_data.full_name
    )
    
    return UserProfile(
        id=new_user["id"],
        username=new_user["username"],
        email=new_user["email"],
        full_name=new_user.get("full_name"),
        created_at=datetime.utcnow(),
        last_login=None
    )

@router.post("/login", response_model=Token)
async def login(user_credentials: UserLogin):
    """Authenticate user and return JWT token"""
    user = authenticate_user(user_credentials.username, user_credentials.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["username"]}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/profile", response_model=UserProfile)
async def get_profile(current_user: dict = Depends(get_current_active_user)):
    """Get current user profile"""
    return UserProfile(
        id=current_user["id"],
        username=current_user["username"],
        email=current_user["email"],
        full_name=current_user.get("full_name"),
        created_at=datetime.utcnow(),
        last_login=None
    )

@router.get("/preferences", response_model=UserPreferenceResponse)
async def get_preferences(current_user: dict = Depends(get_current_active_user)):
    """Get user preferences"""
    prefs = get_mock_preferences(current_user["id"])
    return UserPreferenceResponse(**prefs)

@router.put("/preferences", response_model=UserPreferenceResponse)
async def update_preferences(
    preference_update: UserPreferenceUpdate,
    current_user: dict = Depends(get_current_active_user)
):
    """Update user preferences"""
    prefs = mock_preferences.get(current_user["id"], {
        "preferred_voice_speed": 1.0,
        "preferred_response_style": "balanced",
        "theme": "dark"
    })
    
    # Update only provided fields
    if preference_update.preferred_voice_speed is not None:
        prefs["preferred_voice_speed"] = preference_update.preferred_voice_speed
    if preference_update.preferred_response_style is not None:
        prefs["preferred_response_style"] = preference_update.preferred_response_style
    if preference_update.theme is not None:
        prefs["theme"] = preference_update.theme
    
    mock_preferences[current_user["id"]] = prefs
    return UserPreferenceResponse(**prefs)
