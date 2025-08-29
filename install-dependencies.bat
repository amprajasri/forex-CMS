@echo off
REM Install dependencies for all backend services
echo 🔧 Installing dependencies for all backend services...

echo.
echo 📦 Installing shared utilities...
cd backend\shared
call npm install
if errorlevel 1 (
    echo ❌ Failed to install shared dependencies
    pause
    exit /b 1
)

echo.
echo 🔐 Installing Auth Service dependencies...
cd ..\auth-service
call npm install
if errorlevel 1 (
    echo ❌ Failed to install auth-service dependencies
    pause
    exit /b 1
)

echo.
echo 💳 Installing Transaction Service dependencies...
cd ..\transaction-service
call npm install
if errorlevel 1 (
    echo ❌ Failed to install transaction-service dependencies
    pause
    exit /b 1
)

echo.
echo 📈 Installing Exchange Rate Service dependencies...
cd ..\exchange-rate-service
call npm install
if errorlevel 1 (
    echo ❌ Failed to install exchange-rate-service dependencies
    pause
    exit /b 1
)

echo.
echo 📊 Installing Report Service dependencies...
cd ..\report-service
call npm install
if errorlevel 1 (
    echo ❌ Failed to install report-service dependencies
    pause
    exit /b 1
)

echo.
echo 🔔 Installing Alert Service dependencies...
cd ..\alert-service
call npm install
if errorlevel 1 (
    echo ❌ Failed to install alert-service dependencies
    pause
    exit /b 1
)

echo.
echo ⚛️ Installing Frontend dependencies...
cd ..\..\frontend
call npm install
if errorlevel 1 (
    echo ❌ Failed to install frontend dependencies
    pause
    exit /b 1
)

cd ..

echo.
echo ✅ All dependencies installed successfully!
echo.
echo 🚀 To start the services manually:
echo   1. Open 6 separate command prompts
echo   2. Run each service in its own terminal:
echo.
echo Terminal 1: cd backend\auth-service ^&^& npm start
echo Terminal 2: cd backend\transaction-service ^&^& npm start  
echo Terminal 3: cd backend\exchange-rate-service ^&^& npm start
echo Terminal 4: cd backend\report-service ^&^& npm start
echo Terminal 5: cd backend\alert-service ^&^& npm start
echo Terminal 6: cd frontend ^&^& npm start
echo.
echo 🌐 Frontend will be available at: http://localhost:3000
echo 📡 Backend services will run on ports 3001-3005

pause
