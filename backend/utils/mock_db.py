# Mock user storage (in-memory)
# This replaces the database for testing purposes

mock_users = {
    "demo": {
        "id": 1,
        "username": "demo",
        "email": "demo@example.com",
        "password_hash": "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYqgOqZzW3.",  # password: demo123
        "full_name": "Demo User",
        "is_active": True
    }
}

mock_preferences = {
    1: {
        "preferred_voice_speed": 1.0,
        "preferred_response_style": "balanced",
        "theme": "dark"
    }
}

mock_conversations = []
mock_emotional_patterns = {}

def get_mock_user(username: str):
    """Get user by username from mock storage"""
    return mock_users.get(username)

def create_mock_user(username: str, email: str, password_hash: str, full_name: str = None):
    """Create a new mock user"""
    user_id = len(mock_users) + 1
    mock_users[username] = {
        "id": user_id,
        "username": username,
        "email": email,
        "password_hash": password_hash,
        "full_name": full_name,
        "is_active": True
    }
    # Create default preferences
    mock_preferences[user_id] = {
        "preferred_voice_speed": 1.0,
        "preferred_response_style": "balanced",
        "theme": "dark"
    }
    return mock_users[username]

def get_mock_preferences(user_id: int):
    """Get user preferences"""
    return mock_preferences.get(user_id, {
        "preferred_voice_speed": 1.0,
        "preferred_response_style": "balanced",
        "theme": "dark"
    })

def save_mock_conversation(user_id: int, user_message: str, ai_response: str, emotion: str):
    """Save conversation to mock storage"""
    mock_conversations.append({
        "user_id": user_id,
        "user_message": user_message,
        "ai_response": ai_response,
        "detected_emotion": emotion
    })

def get_mock_conversations(user_id: int, limit: int = 5):
    """Get recent conversations for user"""
    user_convos = [c for c in mock_conversations if c["user_id"] == user_id]
    return user_convos[-limit:] if user_convos else []

def update_mock_emotional_pattern(user_id: int, emotion: str):
    """Update emotional pattern tracking"""
    key = f"{user_id}_{emotion}"
    if key in mock_emotional_patterns:
        mock_emotional_patterns[key]["frequency"] += 1
    else:
        mock_emotional_patterns[key] = {
            "user_id": user_id,
            "emotion": emotion,
            "frequency": 1
        }

def get_mock_emotional_patterns(user_id: int):
    """Get emotional patterns for user"""
    patterns = [v for k, v in mock_emotional_patterns.items() if v["user_id"] == user_id]
    return sorted(patterns, key=lambda x: x["frequency"], reverse=True)[:3]
