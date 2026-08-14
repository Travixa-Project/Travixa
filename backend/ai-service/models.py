from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field

class ChatRequest(BaseModel):
    message: str = Field(..., description="User chat query")
    userId: Optional[int] = Field(default=None, description="Optional User ID for personalized queries")

class ChatResponse(BaseModel):
    response: str = Field(..., description="AI Assistant response string")
    reply: Optional[str] = Field(default=None, description="Alias response string for frontend compatibility")

class RecommendationRequest(BaseModel):
    budget: Optional[float] = None
    category: Optional[str] = None
    duration: Optional[int] = None
    travellers: Optional[int] = None

class RecommendationResponse(BaseModel):
    recommendedPackages: List[Dict[str, Any]] = []
    summary: str = ""
    reason: str = ""

class DescriptionRequest(BaseModel):
    packageTitle: str
    category: Optional[str] = None
    destinations: Optional[str] = None

class DescriptionResponse(BaseModel):
    description: str
