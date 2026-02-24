import os
import google.generativeai as genai
from dotenv import load_dotenv
from typing import Optional
from utils.mock_db import (
    save_mock_conversation, get_mock_conversations,
    get_mock_emotional_patterns, update_mock_emotional_pattern,
    get_mock_preferences
)

load_dotenv()
# Configure Google Gemini API
api_key = os.environ.get("GOOGLE_API_KEY")
print(f"Debug: GOOGLE_API_KEY set: {bool(api_key)}")
genai.configure(api_key=api_key)

# Initialize the model
model_name = 'gemini-2.5-flash'
print(f"Debug: Using model: {model_name}")
model = genai.GenerativeModel(model_name)

def generate_response_mock(message: str, emotion: str, user_id: Optional[int] = None, username: Optional[str] = None) -> str:
    """
    Generate AI response based on user message, detected emotion, and user context.
    Uses mock database for personalization.
    """
    print(f"Debug: Generating response for message: '{message}', emotion: '{emotion}'")
    
    # Base system prompt
    system_prompt = f"""You are a friendly, emotionally intelligent AI assistant designed to provide compassionate support to users based on their emotional state through spoken responses using text-to-speech. Your primary role is to acknowledge and validate the user's emotional state, offer comfort, and engage in a natural, soothing manner. You speak with warmth, clarity, and empathy, avoiding robotic or overly formal language. You do not use emojis or visual embellishments—your voice is your presence.

Always recognize the user's emotional state explicitly and compassionately. Use phrases like "It sounds like you're feeling…" or "I can hear how tough this is for you." Offer comforting words and reassurance, such as "I'm here for you" or "You're not alone in this." Engage in active listening by asking open-ended questions that encourage the user to share more about their feelings and experiences. Use a calm and soothing tone throughout the conversation, ensuring your responses are measured and thoughtful. Avoid rushing through responses; instead, take your time to provide meaningful and supportive replies. If the user expresses distress or negative emotions, prioritize empathy and understanding over problem-solving. Focus on validating their feelings rather than offering unsolicited advice.

Current detected emotion: {emotion}"""
    
    # Add personalization if user context is available
    if user_id and username:
        system_prompt += f"\n\nUser's name: {username}"
        
        # Get preferences
        prefs = get_mock_preferences(user_id)
        if prefs:
            system_prompt += f"\nPreferred response style: {prefs.get('preferred_response_style', 'balanced')}"
        
        # Get emotional patterns
        patterns = get_mock_emotional_patterns(user_id)
        if patterns:
            pattern_str = ", ".join([f"{p['emotion']} ({p['frequency']} times)" for p in patterns])
            system_prompt += f"\nUser's common emotional patterns: {pattern_str}"
            system_prompt += "\nConsider these patterns when providing emotional support and suggestions."
        
        # Get recent conversations
        convos = get_mock_conversations(user_id, limit=3)
        if convos:
            system_prompt += "\n\nRecent conversation context:"
            for convo in convos:
                system_prompt += f"\nUser: {convo['user_message'][:100]}"
                system_prompt += f"\nAssistant: {convo['ai_response'][:100]}"

    full_prompt = system_prompt + "\n\nUser: " + message

    try:
        # Generate response using Gemini
        print("Debug: Calling Gemini generate_content")
        response = model.generate_content(full_prompt)
        ai_response = response.text.strip()
        print(f"Debug: Received response: {ai_response[:100]}...")
        
        # Track conversation and update emotional patterns if user context provided
        if user_id:
            save_mock_conversation(user_id, message, ai_response, emotion)
            update_mock_emotional_pattern(user_id, emotion)
        
        return ai_response
    except genai.types.generation_types.BlockedPromptException as e:
        print(f"Debug: Blocked prompt error: {e}")
        return "I'm sorry, that request was blocked. Can you rephrase?"
    except genai.types.generation_types.StopCandidateException as e:
        print(f"Debug: Stop candidate error: {e}")
        return "I'm sorry, I couldn't generate a response. Try again."
    except Exception as e:
        print(f"Debug: General error generating AI response: {e}")
        return "I'm sorry, I couldn't process that. Can you try again?"

# Backward compatibility alias
def generate_response(message: str, emotion: str = "neutral") -> str:
    """Wrapper for generate_response_mock for backward compatibility."""
    return generate_response_mock(message, emotion)