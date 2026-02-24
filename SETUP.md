# Voice Chat Agent - Setup Instructions

## Prerequisites

1. **PostgreSQL Database**
   - Install PostgreSQL if not already installed
   - Create a database named `voicechat`:
     ```sql
     CREATE DATABASE voicechat;
     ```
   - Update the `DATABASE_URL` in `backend/.env` if your credentials differ from defaults

2. **Python 3.11+** and **Node.js 16+**

## Initial Setup

### 1. Database Initialization

Run the schema to create tables:
```bash
cd backend
psql -U postgres -d voicechat -f schema.sql
```

Or connect to PostgreSQL and run the schema manually.

### 2. Backend Setup

```bash
cd backend
pip install -r requirements.txt
python main.py
```

The backend will run on `http://localhost:8000`

### 3. Frontend Setup

```bash
cd frontend
npm install
npm start
```

The frontend will run on `http://localhost:3000`

## Environment Configuration

The `backend/.env` file contains:

- `GOOGLE_API_KEY`: Your Google Gemini API key
- `DATABASE_URL`: PostgreSQL connection string
- `SECRET_KEY`: JWT secret for authentication
- `ACCESS_TOKEN_EXPIRE_MINUTES`: Token expiration time

## First Time Usage

1. Open `http://localhost:3000`
2. Click "Sign up" to create an account
3. Fill in your details and create an account
4. Log in with your credentials
5. You'll hear a personalized voice greeting!
6. Allow camera and microphone permissions when prompted
7. Start chatting with the voice agent

## Features

- **Authentication**: Secure login/signup with JWT
- **Voice Greeting**: Personalized greeting on login
- **Emotion Detection**: Real-time facial emotion analysis
- **Voice Chat**: Speech-to-text and text-to-speech
- **Personalization**: AI remembers your conversation history and emotional patterns
- **AR Mode**: 3D avatar in augmented reality
- **Emotional Support**: AI provides empathetic responses based on your emotions

## Troubleshooting

- **Database connection error**: Check PostgreSQL is running and credentials in `.env` are correct
- **Audio not playing**: Check browser permissions for audio autoplay
- **Camera not working**: Grant camera permissions in browser settings
- **Backend errors**: Check logs in terminal for detailed error messages
