import logging
import requests
from typing import List, Dict, Any, Optional
from config import config

logger = logging.getLogger(__name__)

class MicroserviceClient:
    """Client for fetching live data from existing microservices."""

    @staticmethod
    def get_active_packages() -> List[Dict[str, Any]]:
        """Fetch all active tour packages from Package Service."""
        try:
            url = f"{config.PACKAGE_SERVICE_URL}/packages"
            response = requests.get(url, timeout=5)
            if response.status_code == 200:
                data = response.json()
                logger.info(f"Fetched {len(data)} active package(s) from Package Service.")
                return data
            logger.warning(f"Package Service returned status code {response.status_code}")
        except Exception as e:
            logger.error(f"Error connecting to Package Service: {e}")
        return []

    @staticmethod
    def get_package_by_id(package_id: int) -> Optional[Dict[str, Any]]:
        """Fetch specific package details by ID."""
        try:
            url = f"{config.PACKAGE_SERVICE_URL}/packages/{package_id}"
            response = requests.get(url, timeout=5)
            if response.status_code == 200:
                return response.json()
        except Exception as e:
            logger.error(f"Error fetching package #{package_id} from Package Service: {e}")
        return None

    @staticmethod
    def get_package_reviews(package_id: int) -> List[Dict[str, Any]]:
        """Fetch reviews for a package from Review Service."""
        try:
            url = f"{config.REVIEW_SERVICE_URL}/reviews/package/{package_id}"
            response = requests.get(url, timeout=5)
            if response.status_code == 200:
                return response.json()
        except Exception as e:
            logger.error(f"Error fetching reviews for package #{package_id} from Review Service: {e}")
        return []

    @staticmethod
    def get_user_profile(user_id: int) -> Optional[Dict[str, Any]]:
        """Fetch customer profile from User Service."""
        try:
            url = f"{config.USER_SERVICE_URL}/users/{user_id}"
            response = requests.get(url, timeout=5)
            if response.status_code == 200:
                return response.json()
        except Exception as e:
            logger.error(f"Error fetching profile for user #{user_id} from User Service: {e}")
        return None

    @staticmethod
    def get_user_bookings(user_id: int) -> List[Dict[str, Any]]:
        """Fetch user bookings from Booking Service."""
        try:
            url = f"{config.BOOKING_SERVICE_URL}/bookings/all"
            response = requests.get(url, timeout=5)
            if response.status_code == 200:
                all_bookings = response.json()
                return [b for b in all_bookings if b.get("userId") == user_id]
        except Exception as e:
            logger.error(f"Error fetching bookings for user #{user_id}: {e}")
        return []
