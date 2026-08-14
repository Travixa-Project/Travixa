using ReviewService.Models;

namespace ReviewService.Services;

public interface IReviewService
{
    Task<ReviewResponse> CreateReview(long customerId, ReviewRequest request);
    Task<ReviewResponse> UpdateReview(long customerId, long reviewId, UpdateReviewRequest request);
    Task<bool> DeleteReview(long customerId, long reviewId);
    Task<bool> AdminDeleteReview(long reviewId);
    Task<List<ReviewResponse>> GetReviewsByPackage(long packageId);
    Task<List<ReviewResponse>> GetAllReviews();
    Task<List<ReviewResponse>> GetMyReviews(long customerId);
    Task<PackageRatingResponse> GetPackageRating(long packageId);
    Task<ReviewResponse?> GetReviewById(long reviewId);
}
