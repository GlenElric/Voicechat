from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Voice Chat Agent Backend - Test Mode")

# CORS middleware - Allow all origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"]
)

# Simple models for testing
class TestLogin(BaseModel):
    username: str
    password: str

class TestResponse(BaseModel):
    message: str
    username: str
    success: bool

# Root endpoint
@app.get("/")
async def root():
    return {"message": "Voice Chat Agent Backend is running - TEST MODE"}

# Test login endpoint without authentication
@app.post("/auth/test-login", response_model=TestResponse)
async def test_login(credentials: TestLogin):
    """Simple test endpoint to verify CORS is working"""
    return {
        "message": f"Test login successful for {credentials.username}!",
        "username": credentials.username,
        "success": True
    }

# Test GET endpoint
@app.get("/test")
async def test_get():
    return {"message": "GET request successful", "cors": "working"}

if __name__ == "__main__":
    import uvicorn
    print("=" * 60)
    print("STARTING BACKEND IN TEST MODE")
    print("CORS is configured to allow ALL origins")
    print("Test endpoint: POST /auth/test-login")
    print("=" * 60)
    uvicorn.run(app, host="0.0.0.0", port=8000)
