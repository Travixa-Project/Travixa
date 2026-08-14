using Microsoft.EntityFrameworkCore;
using ReviewService.Data;
using ReviewService.Models;
using System.Text.Json;

namespace ReviewService.Services;

public class ReviewServiceImpl : IReviewService
{
    private readonly ReviewDbContext _context;
    private readonly IHttpClientFactory _httpClientFactory;

    public ReviewServiceImpl(ReviewDbContext context, IHttpClientFactory httpClientFactory)
    {
        _context = context;
        _httpClientFactory = httpClientFactory;
    }

    // Create a review (only if customer has a confirmed/paid booking for this package)
    public async Task<ReviewResponse> CreateReview(long customerId, ReviewRequest request)
    {
        // Verify the customer has a confirmed/paid booking via Booking Service
        var hasBooking = await VerifyBooking(customerId, request.PackageId, request.BookingId);
        if (!hasBooking)
        {
            throw new InvalidOperationException(
                "You can only review a package that you have a confirmed and paid booking for.");
        }

        // Check if a review record already exists for this booking (ACTIVE or DELETED)
        var existingReview = await _context.Reviews
            .FirstOrDefaultAsync(r => r.BookingId == request.BookingId);

        if (existingReview != null)
        {
            if (existingReview.Status == "ACTIVE")
            {
                throw new InvalidOperationException("You have already reviewed this booking. Please edit your existing review instead.");
            }

            // Re-activate and update soft-deleted review to avoid MySQL UNIQUE constraint violation on booking_id (IX_reviews_booking_id)
            existingReview.CustomerId = customerId;
            existingReview.PackageId = request.PackageId;
            existingReview.Rating = request.Rating;
            existingReview.ReviewText = request.ReviewText;
            existingReview.Status = "ACTIVE";
            existingReview.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return await MapToEnrichedResponse(existingReview);
        }

        var review = new Review
        {
            BookingId = request.BookingId,
            CustomerId = customerId,
            PackageId = request.PackageId,
            Rating = request.Rating,
            ReviewText = request.ReviewText,
            Status = "ACTIVE",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Reviews.Add(review);
        await _context.SaveChangesAsync();

        return await MapToEnrichedResponse(review);
    }

    // Update own review
    public async Task<ReviewResponse> UpdateReview(long customerId, long reviewId, UpdateReviewRequest request)
    {
        var review = await _context.Reviews.FindAsync(reviewId);
        if (review == null || review.Status != "ACTIVE")
            throw new KeyNotFoundException("Review not found.");

        if (review.CustomerId != customerId)
            throw new UnauthorizedAccessException("You can only edit your own reviews.");

        if (request.Rating.HasValue)
            review.Rating = request.Rating.Value;

        if (request.ReviewText != null)
            review.ReviewText = request.ReviewText;

        review.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return await MapToEnrichedResponse(review);
    }

    // Customer deletes own review
    public async Task<bool> DeleteReview(long customerId, long reviewId)
    {
        var review = await _context.Reviews.FindAsync(reviewId);
        if (review == null)
            throw new KeyNotFoundException("Review not found.");

        if (review.CustomerId != customerId)
            throw new UnauthorizedAccessException("You can only delete your own reviews.");

        review.Status = "DELETED";
        review.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return true;
    }

    // Admin deletes inappropriate review
    public async Task<bool> AdminDeleteReview(long reviewId)
    {
        var review = await _context.Reviews.FindAsync(reviewId);
        if (review == null)
            throw new KeyNotFoundException("Review not found.");

        review.Status = "DELETED";
        review.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return true;
    }

    // Get all active reviews for a package (public)
    public async Task<List<ReviewResponse>> GetReviewsByPackage(long packageId)
    {
        var reviews = await _context.Reviews
            .Where(r => r.PackageId == packageId && r.Status == "ACTIVE")
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        return await MapToEnrichedResponses(reviews);
    }

    // Get all reviews (Admin)
    public async Task<List<ReviewResponse>> GetAllReviews()
    {
        var reviews = await _context.Reviews
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        return await MapToEnrichedResponses(reviews);
    }

    // Get my reviews (Customer)
    public async Task<List<ReviewResponse>> GetMyReviews(long customerId)
    {
        var reviews = await _context.Reviews
            .Where(r => r.CustomerId == customerId && r.Status == "ACTIVE")
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        return await MapToEnrichedResponses(reviews);
    }

    // Get average rating for a package (public)
    public async Task<PackageRatingResponse> GetPackageRating(long packageId)
    {
        var activeReviews = await _context.Reviews
            .Where(r => r.PackageId == packageId && r.Status == "ACTIVE")
            .ToListAsync();

        return new PackageRatingResponse
        {
            PackageId = packageId,
            AverageRating = activeReviews.Count > 0 ? Math.Round(activeReviews.Average(r => r.Rating), 1) : 0,
            TotalReviews = activeReviews.Count
        };
    }

    // Get review by ID
    public async Task<ReviewResponse?> GetReviewById(long reviewId)
    {
        var review = await _context.Reviews.FindAsync(reviewId);
        return review != null ? await MapToEnrichedResponse(review) : null;
    }

    // Call Booking Service to verify the customer has a confirmed & paid booking
    private async Task<bool> VerifyBooking(long userId, long packageId, long bookingId)
    {
        try
        {
            var client = _httpClientFactory.CreateClient("BookingService");
            var response = await client.GetAsync($"/api/bookings/verify?userId={userId}&packageId={packageId}&bookingId={bookingId}");

            if (response.IsSuccessStatusCode)
            {
                var result = await response.Content.ReadAsStringAsync();
                return bool.TryParse(result, out var verified) && verified;
            }

            return false;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error verifying booking: {ex.Message}");
            return false;
        }
    }

    // Fetch customer name dynamically from User Service
    private async Task<string> GetCustomerName(long customerId)
    {
        try
        {
            var client = _httpClientFactory.CreateClient("UserService");
            var response = await client.GetAsync($"/api/users/{customerId}");

            if (response.IsSuccessStatusCode)
            {
                var json = await response.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(json);
                if (doc.RootElement.TryGetProperty("fullName", out var nameProp) && !string.IsNullOrEmpty(nameProp.GetString()))
                {
                    return nameProp.GetString()!;
                }
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Warning: Could not fetch customer name for user #{customerId} - {ex.Message}");
        }

        return $"Customer #{customerId}";
    }

    // Fetch package name dynamically from Package Service
    private async Task<string> GetPackageName(long packageId)
    {
        try
        {
            var client = _httpClientFactory.CreateClient("PackageService");
            var response = await client.GetAsync($"/api/packages/{packageId}");

            if (response.IsSuccessStatusCode)
            {
                var json = await response.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(json);
                if (doc.RootElement.TryGetProperty("title", out var titleProp) && !string.IsNullOrEmpty(titleProp.GetString()))
                {
                    return titleProp.GetString()!;
                }
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Warning: Could not fetch package name for package #{packageId} - {ex.Message}");
        }

        return $"Package #{packageId}";
    }

    private async Task<ReviewResponse> MapToEnrichedResponse(Review review, Dictionary<long, string>? userCache = null, Dictionary<long, string>? pkgCache = null)
    {
        string customerName;
        if (userCache != null && userCache.TryGetValue(review.CustomerId, out var cachedName))
        {
            customerName = cachedName;
        }
        else
        {
            customerName = await GetCustomerName(review.CustomerId);
            if (userCache != null) userCache[review.CustomerId] = customerName;
        }

        string packageName;
        if (pkgCache != null && pkgCache.TryGetValue(review.PackageId, out var cachedPkg))
        {
            packageName = cachedPkg;
        }
        else
        {
            packageName = await GetPackageName(review.PackageId);
            if (pkgCache != null) pkgCache[review.PackageId] = packageName;
        }

        return new ReviewResponse
        {
            ReviewId = review.ReviewId,
            BookingId = review.BookingId,
            CustomerId = review.CustomerId,
            CustomerName = customerName,
            PackageId = review.PackageId,
            PackageName = packageName,
            Rating = review.Rating,
            ReviewText = review.ReviewText,
            Status = review.Status,
            CreatedAt = review.CreatedAt,
            UpdatedAt = review.UpdatedAt
        };
    }

    private async Task<List<ReviewResponse>> MapToEnrichedResponses(List<Review> reviews)
    {
        var userCache = new Dictionary<long, string>();
        var pkgCache = new Dictionary<long, string>();
        var resultList = new List<ReviewResponse>();

        foreach (var r in reviews)
        {
            resultList.Add(await MapToEnrichedResponse(r, userCache, pkgCache));
        }

        return resultList;
    }
}
