using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ReviewService.Models;
using ReviewService.Services;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace ReviewService.Controllers;

[ApiController]
[Route("api/reviews")]
public class ReviewsController : ControllerBase
{
    private readonly IReviewService _reviewService;
    private readonly ILogger<ReviewsController> _logger;

    public ReviewsController(IReviewService reviewService, ILogger<ReviewsController> logger)
    {
        _reviewService = reviewService;
        _logger = logger;
    }

    // PUBLIC: Get reviews for a package (visitors can see)
    [HttpGet("package/{packageId}")]
    [AllowAnonymous]
    [EndpointSummary("Get reviews by package ID")]
    [EndpointDescription("Retrieves all customer reviews and ratings submitted for a specific tour package.")]
    [ProducesResponseType(typeof(IEnumerable<ReviewResponse>), 200)]
    [ProducesResponseType(500)]
    public async Task<IActionResult> GetReviewsByPackage(long packageId)
    {
        try
        {
            var reviews = await _reviewService.GetReviewsByPackage(packageId);
            return Ok(reviews);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching reviews for package #{PackageId}", packageId);
            return StatusCode(500, new { message = "Unable to fetch reviews for package." });
        }
    }

    // PUBLIC: Get average rating for a package
    [HttpGet("package/{packageId}/rating")]
    [AllowAnonymous]
    [EndpointSummary("Get package average rating")]
    [EndpointDescription("Retrieves average star rating (1.0 to 5.0) and total review count for a package.")]
    [ProducesResponseType(typeof(PackageRatingResponse), 200)]
    [ProducesResponseType(500)]
    public async Task<IActionResult> GetPackageRating(long packageId)
    {
        try
        {
            var rating = await _reviewService.GetPackageRating(packageId);
            return Ok(rating);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching rating for package #{PackageId}", packageId);
            return StatusCode(500, new { message = "Unable to fetch rating for package." });
        }
    }

    // CUSTOMER: Submit a review
    [HttpPost]
    [Authorize]
    [EndpointSummary("Submit package review (Customer)")]
    [EndpointDescription("Allows customers who have a confirmed/completed booking for a tour package to submit a rating and review.")]
    [ProducesResponseType(typeof(ReviewResponse), 201)]
    [ProducesResponseType(400)]
    [ProducesResponseType(401)]
    [ProducesResponseType(500)]
    public async Task<IActionResult> CreateReview([FromBody] ReviewRequest request)
    {
        try
        {
            var customerId = GetUserIdFromToken();
            var review = await _reviewService.CreateReview(customerId, request);
            return CreatedAtAction(nameof(GetReviewById), new { id = review.ReviewId }, review);
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning("Review validation warning: {Message}", ex.Message);
            return BadRequest(new { message = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            _logger.LogWarning("Unauthorized review attempt: {Message}", ex.Message);
            return Unauthorized(new { message = ex.Message });
        }
        catch (DbUpdateException ex)
        {
            _logger.LogError(ex, "Database update exception in CreateReview for booking #{BookingId}", request.BookingId);
            return BadRequest(new { message = "A database constraint issue occurred while saving your review. Please try again." });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception in CreateReview for booking #{BookingId}", request.BookingId);
            return StatusCode(500, new { message = "An error occurred while saving your review. Please try again." });
        }
    }

    // CUSTOMER: Update own review
    [HttpPut("{id}")]
    [Authorize]
    [EndpointSummary("Update my review (Customer)")]
    [EndpointDescription("Allows a customer to edit their existing tour package review and rating.")]
    [ProducesResponseType(typeof(ReviewResponse), 200)]
    [ProducesResponseType(400)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    [ProducesResponseType(500)]
    public async Task<IActionResult> UpdateReview(long id, [FromBody] UpdateReviewRequest request)
    {
        try
        {
            var customerId = GetUserIdFromToken();
            var review = await _reviewService.UpdateReview(customerId, id, request);
            return Ok(review);
        }
        catch (KeyNotFoundException ex)
        {
            _logger.LogWarning("Review not found for update: #{Id}", id);
            return NotFound(new { message = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            _logger.LogWarning("Unauthorized review update attempt for review #{Id}: {Message}", id, ex.Message);
            return StatusCode(403, new { message = ex.Message });
        }
        catch (DbUpdateException ex)
        {
            _logger.LogError(ex, "Database update exception in UpdateReview for review #{Id}", id);
            return BadRequest(new { message = "Failed to update review due to a database constraint issue." });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception in UpdateReview for review #{Id}", id);
            return StatusCode(500, new { message = "An error occurred while updating your review." });
        }
    }

    // CUSTOMER: Delete own review
    [HttpDelete("{id}")]
    [Authorize]
    [EndpointSummary("Delete my review (Customer)")]
    [EndpointDescription("Allows a customer to delete their own review.")]
    [ProducesResponseType(204)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    [ProducesResponseType(500)]
    public async Task<IActionResult> DeleteReview(long id)
    {
        try
        {
            var customerId = GetUserIdFromToken();
            await _reviewService.DeleteReview(customerId, id);
            return NoContent();
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(403, new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception in DeleteReview for review #{Id}", id);
            return StatusCode(500, new { message = "An error occurred while deleting your review." });
        }
    }

    // CUSTOMER: Get my reviews
    [HttpGet("my")]
    [Authorize]
    [EndpointSummary("Get my reviews (Customer)")]
    [EndpointDescription("Retrieves all package reviews written by the currently authenticated customer.")]
    [ProducesResponseType(typeof(IEnumerable<ReviewResponse>), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(500)]
    public async Task<IActionResult> GetMyReviews()
    {
        try
        {
            var customerId = GetUserIdFromToken();
            var reviews = await _reviewService.GetMyReviews(customerId);
            return Ok(reviews);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching user reviews");
            return StatusCode(500, new { message = "Unable to fetch your reviews." });
        }
    }

    // ADMIN: Get all reviews
    [HttpGet("admin/all")]
    [Authorize(Roles = "ADMIN")]
    [EndpointSummary("Get all reviews (Admin)")]
    [EndpointDescription("Retrieves all customer reviews across system for admin moderation.")]
    [ProducesResponseType(typeof(IEnumerable<ReviewResponse>), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(500)]
    public async Task<IActionResult> GetAllReviews()
    {
        try
        {
            var reviews = await _reviewService.GetAllReviews();
            return Ok(reviews);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching all reviews for Admin");
            return StatusCode(500, new { message = "Unable to fetch all reviews." });
        }
    }

    // ADMIN: Delete inappropriate review
    [HttpDelete("admin/{id}")]
    [Authorize(Roles = "ADMIN")]
    [EndpointSummary("Delete inappropriate review (Admin)")]
    [EndpointDescription("Deletes any review by ID with admin privileges.")]
    [ProducesResponseType(204)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    [ProducesResponseType(404)]
    [ProducesResponseType(500)]
    public async Task<IActionResult> AdminDeleteReview(long id)
    {
        try
        {
            await _reviewService.AdminDeleteReview(id);
            return NoContent();
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting review #{Id} by Admin", id);
            return StatusCode(500, new { message = "An error occurred while deleting review." });
        }
    }

    // Get review by ID
    [HttpGet("{id}")]
    [AllowAnonymous]
    [EndpointSummary("Get review details by ID")]
    [EndpointDescription("Retrieves details of a specific review by its unique ID.")]
    [ProducesResponseType(typeof(ReviewResponse), 200)]
    [ProducesResponseType(404)]
    [ProducesResponseType(500)]
    public async Task<IActionResult> GetReviewById(long id)
    {
        try
        {
            var review = await _reviewService.GetReviewById(id);
            if (review == null)
                return NotFound(new { message = "Review not found." });
            return Ok(review);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching review #{Id}", id);
            return StatusCode(500, new { message = "Unable to fetch review details." });
        }
    }

    /// <summary>
    /// Extract the userId claim from the JWT token.
    /// The Spring Boot Auth Service puts userId as a custom claim.
    /// </summary>
    private long GetUserIdFromToken()
    {
        var userIdClaim = User.FindFirst("userId");
        if (userIdClaim != null && long.TryParse(userIdClaim.Value, out var userId))
        {
            return userId;
        }

        // Fallback: try the standard "sub" claim
        var subClaim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst(JwtRegisteredClaimNames.Sub);
        if (subClaim != null && long.TryParse(subClaim.Value, out var subId))
        {
            return subId;
        }

        throw new UnauthorizedAccessException("Unable to extract user ID from authorization token.");
    }
}
