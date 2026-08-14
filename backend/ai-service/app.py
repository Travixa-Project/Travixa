import logging
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from config import config
from models import (
    ChatRequest, ChatResponse,
    RecommendationRequest, RecommendationResponse,
    DescriptionRequest, DescriptionResponse
)
from ai_service import AIService

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("ai_service_app")

app = FastAPI(
    title="Travixa AI Service",
    description="Python FastAPI Microservice replacing Java AI service for Travixa Tour Management System",
    version="1.0.0"
)

# Enable CORS for React Frontend and Microservices
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
@app.get("/health")
def health_check():
    """Service health check endpoint."""
    return {"status": "UP", "service": "Travixa Python AI Microservice"}

# Chat Endpoints
@app.post("/api/ai/chat", response_model=ChatResponse)
@app.post("/ai/chat", response_model=ChatResponse)
async def chat_assistant(request: ChatRequest):
    """
    POST /api/ai/chat
    AI Travel Assistant conversation endpoint.
    """
    try:
        logger.info(f"Received chat request: message='{request.message}', userId={request.userId}")
        return AIService.chat_assistant(request)
    except Exception as e:
        logger.error(f"Error handling chat assistant request: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

# Package Recommendation Endpoints
@app.post("/api/ai/recommend", response_model=RecommendationResponse)
@app.post("/ai/recommend", response_model=RecommendationResponse)
async def recommend_packages(request: RecommendationRequest):
    """
    POST /api/ai/recommend
    Recommends packages based on budget, category, duration, and travellers.
    """
    try:
        return AIService.recommend_packages(request)
    except Exception as e:
        logger.error(f"Error handling package recommendation request: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

# Generate Description Endpoints
@app.post("/api/ai/generate-description", response_model=DescriptionResponse)
@app.post("/ai/generate-description", response_model=DescriptionResponse)
async def generate_description(request: DescriptionRequest):
    """
    POST /api/ai/generate-description
    Generates AI package description.
    """
    try:
        return AIService.generate_package_description(request)
    except Exception as e:
        logger.error(f"Error generating package description: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=config.PORT, reload=True)
