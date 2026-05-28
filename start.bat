@echo off
REM Trello Automation System - Quick Start Script for Windows
REM Run this script to automatically set up and start the automation system

setlocal enabledelayedexpansion

echo.
echo 🚀 Trello Automation - Quick Start
echo ==================================
echo.

REM Check Node.js
where node >nul 2>nul
if errorlevel 1 (
    echo ❌ Node.js is not installed
    echo Download from: https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i

echo ✓ Node.js %NODE_VERSION% installed
echo ✓ npm %NPM_VERSION% installed
echo.

REM Check if .env exists
if not exist .env (
    echo 📝 Creating .env file...
    copy .env.example .env
    echo.
    echo ⚠️  IMPORTANT: Edit .env file with your Trello API credentials:
    echo    - TRELLO_API_KEY
    echo    - TRELLO_API_TOKEN
    echo    - Board ID
    echo.
    echo Get credentials from: https://trello.com/app-key
    echo.
    echo Then run this script again!
    pause
    exit /b 0
)

REM Install dependencies
if not exist node_modules (
    echo 📦 Installing dependencies...
    call npm install
    echo.
)

REM Test API connection
echo 🧪 Testing Trello API connection...
call npm test

echo.
echo ✅ Setup complete!
echo.
echo 🌐 Starting server at http://localhost:3000
call npm start

pause
