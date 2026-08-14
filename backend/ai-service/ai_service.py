import logging
import requests
from typing import List, Dict, Any, Optional
from config import config
from models import ChatRequest, ChatResponse, RecommendationRequest, RecommendationResponse, DescriptionRequest, DescriptionResponse
from package_service import MicroserviceClient
from prompt_builder import build_system_prompt

logger = logging.getLogger(__name__)

# Try importing google.generativeai if installed
try:
    import google.generativeai as genai
    GENAI_AVAILABLE = True
except ImportError:
    GENAI_AVAILABLE = False

class AIService:

    @staticmethod
    def chat_assistant(request: ChatRequest) -> ChatResponse:
        """Handle AI chatbot conversation."""
        active_packages = MicroserviceClient.get_active_packages()
        logger.info(f"AI Service -> Total active packages fetched: {len(active_packages)}")

        user_info = None
        if request.userId:
            user_info = MicroserviceClient.get_user_profile(request.userId)

        system_prompt = build_system_prompt(active_packages, user_info)
        logger.info(f"AI Service -> System Prompt constructed. Length: {len(system_prompt)} chars.")

        reply_text = AIService._call_gemini_api(system_prompt, request.message, active_packages)

        return ChatResponse(response=reply_text, reply=reply_text)

    @staticmethod
    def recommend_packages(request: RecommendationRequest) -> RecommendationResponse:
        """Filter packages based on request parameters."""
        active_packages = MicroserviceClient.get_active_packages()
        filtered = []

        for p in active_packages:
            price = p.get("price")
            category = p.get("category", "")
            duration = p.get("durationDays")

            if request.budget and price and price > request.budget:
                continue
            if request.category and category.lower() != request.category.lower():
                continue
            if request.duration and duration and duration > request.duration:
                continue

            filtered.append(p)

        summary = f"Found {len(filtered)} package(s) matching your criteria."
        reason = "These packages fit your budget and tour preferences." if filtered else "No packages match your specific budget or duration filters."

        return RecommendationResponse(
            recommendedPackages=filtered,
            summary=summary,
            reason=reason
        )

    @staticmethod
    def generate_package_description(request: DescriptionRequest) -> DescriptionResponse:
        """Generate short tour package description using Gemini."""
        prompt = (
            f"Write an attractive 3-sentence tour package description for a tour titled '{request.packageTitle}' "
            f"in category '{request.category or 'General'}' covering {request.destinations or 'top attractions'}."
        )
        system_prompt = "You are a travel copywriting assistant for Travixa."
        text = AIService._call_gemini_api(system_prompt, prompt, [])
        return DescriptionResponse(description=text)

    @staticmethod
    def _call_gemini_api(system_prompt: str, user_message: str, active_packages: List[Dict[str, Any]]) -> str:
        api_key = config.GEMINI_API_KEY.strip()

        # Only invoke Gemini API if key is valid (Google AI keys start with AIzaSy)
        if api_key and api_key.startswith("AIzaSy"):
            # 1. Try google-generativeai SDK if available
            if GENAI_AVAILABLE:
                try:
                    genai.configure(api_key=api_key)
                    model_names = ["gemini-1.5-flash", "gemini-2.0-flash", "gemini-1.5-pro", "gemini-pro"]
                    for m_name in model_names:
                        try:
                            model = genai.GenerativeModel(m_name)
                            full_prompt = f"{system_prompt}\n\nUser Question: {user_message}"
                            response = model.generate_content(full_prompt)
                            if response and response.text:
                                return response.text.strip()
                        except Exception:
                            continue
                except Exception as e:
                    logger.warning(f"Google Generative AI SDK call failed: {e}")

            # 2. Direct HTTP REST call to Gemini API
            try:
                for model_name in ["gemini-1.5-flash", "gemini-2.0-flash", "gemini-1.5-pro"]:
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
                    payload = {
                        "contents": [
                            {
                                "parts": [
                                    {"text": f"{system_prompt}\n\nUser Question: {user_message}"}
                                ]
                            }
                        ]
                    }
                    headers = {"Content-Type": "application/json"}
                    res = requests.post(url, json=payload, headers=headers, timeout=10)
                    if res.status_code == 200:
                        data = res.json()
                        candidates = data.get("candidates", [])
                        if candidates:
                            parts = candidates[0].get("content", {}).get("parts", [])
                            if parts and parts[0].get("text"):
                                return parts[0]["text"].strip()
                    logger.warning(f"Gemini HTTP API model {model_name} returned status {res.status_code}: {res.text}")
            except Exception as e:
                logger.error(f"Error executing Gemini API HTTP call: {e}")

        # Fallback: Knowledge-based live package matching engine
        logger.info("Using knowledge-based fallback reply engine.")
        return AIService._generate_knowledge_based_reply(user_message, active_packages)

    @staticmethod
    def _generate_knowledge_based_reply(user_message: str, active_packages: List[Dict[str, Any]]) -> str:
        query = user_message.lower().strip()
        query_words = set(query.split())

        # Handle greetings
        if any(w in query_words for w in ["hi", "hello", "hey", "greetings"]) or query in ["hi", "hello", "hey", "good morning", "good evening"]:
            return (
                "Hello! 👋 I'm your Travixa AI Travel Assistant.\n\n"
                "I can help you with:\n"
                "• Tour package details, destinations & pricing\n"
                "• Personalized recommendations & budget tours\n"
                "• Booking steps, payment options (Razorpay) & cancellation policy\n"
                "• Wishlist & Customer Reviews\n\n"
                "How can I help with your travel plans today?"
            )

        # Handle identity / help questions
        if any(w in query for w in ["who are you", "what can you do", "help", "support"]):
            return (
                "I'm Travixa's AI Travel Assistant! ✈️\n\n"
                "Here is what I can do for you:\n"
                "1. Recommend tour packages based on destination, budget, or category.\n"
                "2. Guide you through the online booking and payment process.\n"
                "3. Explain cancellation policies and account features like Wishlist.\n\n"
                "Try asking me: 'Show me beach packages' or 'Tell me about Goa'"
            )

        if any(w in query for w in ["booking", "how to book", "reserve", "book a tour"]):
            return (
                "To book a tour package on Travixa:\n"
                "1. Browse our available packages and select your desired tour.\n"
                "2. On the package details page, enter the number of travellers.\n"
                "3. Click 'Proceed to Payment (Razorpay)' to complete secure payment.\n"
                "4. Your booking will be instantly confirmed!"
            )

        if any(w in query for w in ["payment", "pay", "upi", "card", "razorpay"]):
            return "Travixa supports secure payments via Razorpay. You can pay using Credit/Debit Cards, UPI (Google Pay, PhonePe, Paytm), and Net Banking."

        if any(w in query for w in ["review", "rating", "feedback"]):
            return "Only customers who have a confirmed and paid booking can write reviews for a package. Reviews show real traveller ratings and comments!"

        if any(w in query for w in ["wishlist", "save"]):
            return "You can save any tour package to your Wishlist by clicking the 'Add to Wishlist' button on the package card or package details page."

        if any(w in query for w in ["cancel", "cancellation", "refund"]):
            return "You can cancel confirmed bookings from 'My Bookings'. Refunds will be processed according to Travixa's cancellation policy."

        if not active_packages:
            return "Currently, there are no active tour packages available in our system. Please check back soon!"

        # Search for matching packages by title, destination, category, price
        matches = []
        for p in active_packages:
            title = str(p.get("title") or "").strip()
            cat = str(p.get("category") or "").strip()
            dest = str(p.get("destinationsCovered") or "").strip()
            desc = str(p.get("description") or "").strip()

            title_clean = title.lower()
            cat_clean = cat.lower().replace("_", " ")
            dest_clean = dest.lower()
            desc_clean = desc.lower()

            matches_query = False

            # 1. Direct title matching (e.g. "goa", "kashmir", "paris", "raigad", "kerala")
            if title_clean and (title_clean in query or any(w in query_words for w in title_clean.split() if len(w) > 2)):
                matches_query = True

            # 2. Destination matching (e.g. "srinagar", "panjim", "baga beach", "eiffel tower", "munnar", "alleppey")
            if dest_clean:
                dest_parts = [d.strip().lower() for d in dest_clean.replace("\n", ",").split(",") if d.strip()]
                for d_part in dest_parts:
                    if d_part in query or any(w in query_words for w in d_part.split() if len(w) > 2):
                        matches_query = True
                        break

            # 3. Category matching (BEACH, FAMILY, DOMESTIC, ADVENTURE, HERITAGE, INTERNATIONAL, etc.)
            if cat_clean and cat_clean in query:
                matches_query = True

            if "beach" in query and ("beach" in cat_clean or "beach" in dest_clean or "beach" in title_clean or "beach" in desc_clean):
                matches_query = True

            if "family" in query and ("family" in cat_clean or "family" in desc_clean):
                matches_query = True

            if "adventure" in query and ("adventure" in cat_clean or "fort" in desc_clean or "trek" in desc_clean):
                matches_query = True

            if "heritage" in query and ("heritage" in cat_clean or "historic" in desc_clean or "fort" in desc_clean):
                matches_query = True

            if ("domestic" in query or "india" in query) and (cat.upper() == "DOMESTIC" or any(loc in dest_clean or loc in title_clean for loc in ["kashmir", "goa", "kerala", "raigad", "srinagar", "india"])):
                matches_query = True

            if ("international" in query or "foreign" in query or "abroad" in query) and (cat.upper() == "INTERNATIONAL" or any(loc in dest_clean or loc in title_clean for loc in ["paris", "france", "eiffel", "dubai", "bali", "singapore", "thailand", "london", "europe"])):
                matches_query = True

            if "general" in query and (cat_clean == "general" or not cat_clean):
                matches_query = True

            if matches_query:
                matches.append(p)

        if matches:
            response_parts = ["Here are the tour packages matching your query:\n"]
            for p in matches:
                title = str(p.get("title") or "Tour").strip()
                cat = str(p.get("category") or "General").replace("_", " ").strip()
                dest = str(p.get("destinationsCovered") or "India").replace("\n", ", ").strip()
                days = int(p.get("durationDays") or 0)
                nights = int(p.get("durationNights") or 0)
                price = float(p.get("price") or 0)
                slots = int(p.get("availableSlots") or 0)
                desc = str(p.get("description") or "").strip()
                
                response_parts.append(
                    f"• {title} ({cat})\n"
                    f"  Destinations: {dest}\n"
                    f"  Duration: {days} Days / {nights} Nights | Price: ₹{price:,.0f} per person\n"
                    f"  Available Seats: {slots}\n"
                    f"  Description: {desc}\n"
                )
            response_parts.append("You can click on any package to view full details and book online!")
            return "\n".join(response_parts)

        # Default response listing all active packages stored in Package Service
        response_parts = ["Here are our tour packages currently available on Travixa:\n"]
        for p in active_packages:
            title = str(p.get("title") or "Tour").strip()
            cat = str(p.get("category") or "General").replace("_", " ").strip()
            price = float(p.get("price") or 0)
            days = int(p.get("durationDays") or 0)
            nights = int(p.get("durationNights") or 0)
            dest = str(p.get("destinationsCovered") or "India").replace("\n", ", ").strip()
            response_parts.append(f"• {title} ({cat}) — ₹{price:,.0f} per person ({days} Days / {nights} Nights)\n  Destinations: {dest}\n")

        response_parts.append("Feel free to ask me for package recommendations by destination, category, or budget!")
        return "\n".join(response_parts)

