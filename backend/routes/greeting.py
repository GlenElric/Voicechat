from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional

from utils.auth_utils import get_current_active_user
from utils.text_to_speech import synthesize_speech

router = APIRouter(prefix="/greeting", tags=["greeting"])

class GreetingResponse(BaseModel):
    text: str
    audio_base64: str

@router.get("/initial", response_model=GreetingResponse)
async def get_initial_greeting(current_user: dict = Depends(get_current_active_user)):
    """
    Generate personalized login greeting with voice.
    Asks 'How are you doing?' with user's name.
    """
    try:
        # Personalized greeting text
        greeting_text = f"Hello {current_user.get('full_name') or current_user['username']}! How are you doing today?"
        
        # Generate audio
        audio_base64 = synthesize_speech(greeting_text)
        
        return {
            "text": greeting_text,
            "audio_base64": audio_base64
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate greeting: {str(e)}")
