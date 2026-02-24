# Voice Agent

A voice-based conversational AI agent with real-time speech interaction and animated avatar.

## Features

- **User Authentication** — Login/signup with JWT tokens
- **Voice Interaction** — Push-to-talk (hold spacebar) with speech-to-text and text-to-speech
- **AI Responses** — Context-aware responses powered by Google Gemini
- **Animated Avatar** — Responsive avatar with listening, thinking, and speaking states

---

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 16+
- Google Gemini API key ([Get one here](https://makersuite.google.com/app/apikey))

### Backend

```bash
cd backend
pip install -r requirements.txt
```

Create `backend/.env`:
```env
GOOGLE_API_KEY=your_google_gemini_api_key_here
SECRET_KEY=your_secret_jwt_key_here
```

```bash
python main.py
```

Backend runs on `http://localhost:8000`

### Frontend

```bash
cd frontend
npm install
npm start
```

Frontend runs on `http://localhost:3000`

---

## Usage

1. Open `http://localhost:3000`
2. Sign up or log in (demo user: `demo` / any password)
3. **Hold Spacebar** to record your message
4. Release to send — AI responds with voice
5. Avatar shows current state (listening, thinking, speaking)

---

## Project Structure

```
├── backend/
│   ├── main.py              # FastAPI entry point
│   ├── routes/
│   │   ├── auth.py          # Authentication
│   │   ├── chat.py          # AI chat
│   │   ├── emotion.py       # Emotion detection
│   │   ├── greeting.py      # Login greeting
│   │   └── speech.py        # Voice processing
│   ├── utils/
│   │   ├── ai_chat.py       # Google Gemini
│   │   ├── speech_to_text.py
│   │   └── text_to_speech.py
│   ├── models/              # Pydantic models
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── App.js            # Main app
    │   ├── context/
    │   │   └── AuthContext.js
    │   └── components/
    │       ├── Login.js
    │       ├── Signup.js
    │       ├── CuteAvatar.js
    │       ├── SpacebarIndicator.js
    │       └── Loader.js
    └── package.json
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/signup` | Create account |
| POST | `/auth/login` | Login (returns JWT) |
| GET | `/auth/profile` | Get user profile |
| POST | `/speech/transcribe` | Transcribe audio + AI response |
| POST | `/speech/synthesize` | Text to speech |
| GET | `/greeting/initial` | Personalized greeting |

---

## Tech Stack

**Backend:** FastAPI, Google Gemini, pyttsx3, SQLite, JWT  
**Frontend:** React 18, Web Audio API, WebRTC

---

## License

MIT
