@echo off
setlocal enabledelayedexpansion
title Tour Management System - Services Launcher

echo ===================================================
echo   Tour Management System - Starting All Services
echo ===================================================
echo.

set "SCRIPT_DIR=%~dp0"

if exist "%SCRIPT_DIR%..\apache-maven-3.9.9\bin\mvn.cmd" (
    set "MAVEN_CMD=%SCRIPT_DIR%..\apache-maven-3.9.9\bin\mvn.cmd"
) else (
    set "MAVEN_CMD=mvn"
)

echo [1/9] Starting Authentication Service (Port 8081)...
start "Authentication Service (8081)" cmd /k "cd /d %SCRIPT_DIR%backend\authentication-service && "%MAVEN_CMD%" spring-boot:run"
ping 127.0.0.1 -n 5 >nul

echo [2/9] Starting User Service (Port 8082)...
start "User Service (8082)" cmd /k "cd /d %SCRIPT_DIR%backend\user-service && "%MAVEN_CMD%" spring-boot:run"
ping 127.0.0.1 -n 5 >nul

echo [3/9] Starting Package Service (Port 8083)...
start "Package Service (8083)" cmd /k "cd /d %SCRIPT_DIR%backend\package-service && "%MAVEN_CMD%" spring-boot:run"
ping 127.0.0.1 -n 5 >nul

echo [4/9] Starting Booking Service (Port 8084)...
start "Booking Service (8084)" cmd /k "cd /d %SCRIPT_DIR%backend\booking-service && "%MAVEN_CMD%" spring-boot:run"
ping 127.0.0.1 -n 5 >nul

echo [5/9] Starting Payment Service (Port 8085)...
start "Payment Service (8085)" cmd /k "cd /d %SCRIPT_DIR%backend\payment-service && "%MAVEN_CMD%" spring-boot:run"
ping 127.0.0.1 -n 5 >nul

echo [6/9] Starting Enquiry Service (Port 8086)...
start "Enquiry Service (8086)" cmd /k "cd /d %SCRIPT_DIR%backend\enquiry-service && "%MAVEN_CMD%" spring-boot:run"
ping 127.0.0.1 -n 5 >nul

echo [7/9] Starting Review Service (.NET 10 - Port 5000)...
start "Review Service (5000)" cmd /k "cd /d %SCRIPT_DIR%backend\review-service && dotnet run"
ping 127.0.0.1 -n 4 >nul

echo [8/9] Starting AI Service (Python FastAPI - Port 8000)...
start "AI Service (8000)" cmd /k "cd /d %SCRIPT_DIR%backend\ai-service && .\venv\Scripts\python.exe -m uvicorn app:app --reload --port 8000"
ping 127.0.0.1 -n 4 >nul

echo [9/9] Starting React Frontend (Port 5173)...
start "React Frontend (5173)" cmd /k "cd /d %SCRIPT_DIR%frontend && npm run dev"

echo.
echo ===================================================
echo All microservices and frontend launched successfully!
echo.
echo  - Frontend UI:             http://localhost:5173
echo  - Auth Service:            http://localhost:8081
echo  - User Service:            http://localhost:8082
echo  - Package Service:         http://localhost:8083
echo  - Booking Service:         http://localhost:8084
echo  - Payment Service:         http://localhost:8085
echo  - Enquiry Service:         http://localhost:8086
echo  - Review Service:          http://localhost:5000
echo  - AI Service:              http://localhost:8000
echo ===================================================
echo.
pause
