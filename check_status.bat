@echo off
echo ========================================
echo Voice Chat Agent - Diagnostic Tool
echo ========================================
echo.

echo Checking Backend (Port 8000)...
curl -s http://localhost:8000/ >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Backend is running on port 8000
    curl http://localhost:8000/
) else (
    echo [ERROR] Backend is NOT running on port 8000
    echo Please start backend: cd backend ^&^& python main.py
)
echo.

echo Checking Frontend (Port 3000)...
netstat -ano | findstr :3000 >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Frontend is running on port 3000
) else (
    echo [ERROR] Frontend is NOT running on port 3000
    echo Please start frontend: cd frontend ^&^& npm start
)
echo.

echo Checking Database...
if exist backend\voicechat.db (
    echo [OK] Database file exists
) else (
    echo [WARNING] Database file not found
    echo It will be created automatically when backend starts
)
echo.

echo Testing Auth Endpoint...
curl -s -X POST http://localhost:8000/auth/signup -H "Content-Type: application/json" -d "{\"username\":\"test\",\"email\":\"test@test.com\",\"password\":\"test123\"}" 2>nul
if %errorlevel% equ 0 (
    echo [OK] Auth endpoint is responding
) else (
    echo [ERROR] Auth endpoint not responding
)
echo.

echo ========================================
echo Diagnostic Complete
echo ========================================
echo.
echo If you see "Failed to fetch" error:
echo 1. Hard refresh browser: Ctrl + Shift + R
echo 2. Clear browser cache
echo 3. Check browser console (F12) for errors
echo 4. Make sure both servers are running
echo.
pause
