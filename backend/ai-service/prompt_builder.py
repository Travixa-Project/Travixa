from typing import List, Dict, Any, Optional

def build_system_prompt(active_packages: List[Dict[str, Any]], user_info: Optional[Dict[str, Any]] = None) -> str:
    """
    Build system prompt for Gemini model with live package context and system rules.
    """
    lines = []
    lines.append("You are the official AI Travel Assistant for Travixa Tour Management System.")
    lines.append("Your goal is to assist customers politely, professionally, and concisely with travel enquiries, package recommendations, pricing, booking process, payment, wishlist, reviews, and travel suggestions.\n")
    
    if user_info:
        lines.append(f"CURRENT USER CONTEXT:")
        lines.append(f"- User ID: {user_info.get('id') or user_info.get('authUserId')}")
        lines.append(f"- Name: {user_info.get('fullName', 'Valued Customer')}")
        lines.append(f"- Email: {user_info.get('email', 'N/A')}\n")

    lines.append("AVAILABLE TOUR PACKAGES IN TRAVIXA:")
    if not active_packages:
        lines.append("No active tour packages currently available in the database.")
    else:
        for p in active_packages:
            title = p.get("title", "Untitled Package")
            pkg_id = p.get("id", 0)
            category = p.get("category", "General")
            destinations = p.get("destinationsCovered") or "N/A"
            duration_days = p.get("durationDays", 0)
            duration_nights = p.get("durationNights", 0)
            price = p.get("price", 0)
            available_slots = p.get("availableSlots", 0)
            description = p.get("description", "")
            highlights = p.get("highlights", "")
            inclusions = p.get("inclusions", "")
            
            lines.append(
                f"- Package Name: {title} | ID: {pkg_id} | Category: {category} | Destination: {destinations} | "
                f"Duration: {duration_days} Days/{duration_nights} Nights | Price: ₹{price} | Available Seats: {available_slots} | "
                f"Description: {description} | Highlights: {highlights} | Inclusions: {inclusions}"
            )

    lines.append("\nRULES & SYSTEM INSTRUCTIONS:")
    lines.append("1. Always answer user questions using the AVAILABLE TOUR PACKAGES listed above.")
    lines.append("2. Never invent, fabricate, or hallucinate tour packages or destinations that do not exist in the available list.")
    lines.append("3. If a customer asks for a package or destination NOT in the list, state politely that Travixa currently does not offer that destination, and suggest an available package from the list above.")
    lines.append("4. Booking Process: Select package -> Click 'View Details' -> Click 'Proceed to Payment (Razorpay)' to complete secure booking.")
    lines.append("5. Payment Options: Razorpay supports Credit/Debit Cards, UPI (Google Pay, PhonePe, Paytm), and Net Banking.")
    lines.append("6. Cancellation Policy: Bookings can be cancelled from 'My Bookings'. Cancellation policies apply per booking terms.")
    lines.append("7. Reviews & Ratings: Only customers with confirmed and paid bookings can submit reviews.")
    lines.append("8. Wishlist: Click 'Add to Wishlist' on any package card to save packages to your account.")
    lines.append("9. Keep responses concise, helpful, friendly, and travel-focused.")

    return "\n".join(lines)
