# Travixa Python AI Microservice

This microservice replaces the Java AI implementation for the Travixa Tour Management System. Built using Python 3.12, FastAPI, Uvicorn, and Google Gemini API, it dynamically fetches live data from existing REST microservices (Package, User, Booking, Review, Wishlist) to power the Travixa AI Chatbot.

## Features

- **REST API Endpoints**: Exposes `/api/ai/chat`, `/api/ai/recommend`, and `/api/ai/generate-description`.
- **Google Gemini API Integration**: Uses Google Generative AI with structured prompt engineering.
- **Live Data Fetching**: Retrieves real-time active tour packages, reviews, user profiles, and bookings from existing microservices.
- **Smart Fallback Engine**: Provides accurate tour package details and general FAQs even if the Gemini API Key is unconfigured or offline.
- **CORS Enabled**: Ready to connect with the React Frontend.

## Architecture

```
React Frontend
      │
      ▼
Python FastAPI AI Service (Port 8000)
      │
      ├── Package Service (Port 8083)
      ├── Booking Service (Port 8084)
      ├── User Service (Port 8082)
      ├── Review Service (Port 5000)
      └── Gemini API
```

## Setup & Execution Instructions

### 1. Create Virtual Environment
```bash
python -m venv venv
```

Activate virtual environment:
- **Windows (PowerShell)**: `.\venv\Scripts\Activate.ps1`
- **Linux / macOS**: `source venv/bin/activate`

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables
Set your Google Gemini API key inside `.env`:
```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

### 4. Run AI Microservice
```bash
uvicorn app:app --reload --port 8000
```

## API Specification

### Chat Assistant Endpoint
- **URL**: `POST /api/ai/chat`
- **Body**:
  ```json
  {
      "message": "Tell me about Raigad",
      "userId": 2
  }
  ```
- **Response**:
  ```json
  {
      "response": "...",
      "reply": "..."
  }
  ```
