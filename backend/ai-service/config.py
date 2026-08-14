import os
from dotenv import load_dotenv

# Load environment variables from .env file if available
load_dotenv()

class Config:
   GCP_API_KEY = os.getenv("GCP_API_KEY")
    PACKAGE_SERVICE_URL: str = os.getenv("PACKAGE_SERVICE_URL", "http://localhost:8083/api")
    USER_SERVICE_URL: str = os.getenv("USER_SERVICE_URL", "http://localhost:8082/api")
    BOOKING_SERVICE_URL: str = os.getenv("BOOKING_SERVICE_URL", "http://localhost:8084/api")
    REVIEW_SERVICE_URL: str = os.getenv("REVIEW_SERVICE_URL", "http://localhost:5000/api")
    WISHLIST_SERVICE_URL: str = os.getenv("WISHLIST_SERVICE_URL", "http://localhost:8086/api")
    PORT: int = int(os.getenv("PORT", "8000"))

config = Config()
