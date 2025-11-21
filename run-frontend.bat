@echo off
echo.
echo ========================================
echo VocabMaster Frontend - React + Vite
echo ========================================
echo.

@REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js 16 or higher
    echo Download from: https://nodejs.org/
    pause
    exit /b 1
)

echo Node.js found!
echo.

@REM Check if node_modules exists
if not exist "node_modules\" (
    echo Installing dependencies...
    echo This may take a few minutes...
    echo.
    call npm install
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
)

echo.
echo Starting development server...
echo Frontend will be available at: http://localhost:5173
echo.
echo Make sure the backend is running at: http://localhost:8080
echo.

call npm run dev

pause
