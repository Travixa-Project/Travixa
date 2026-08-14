namespace ReviewService.Models;

/// <summary>
/// Holds the average rating and total review count for a package
/// </summary>
public class PackageRatingResponse
{
    public long PackageId { get; set; }
    public double AverageRating { get; set; }
    public int TotalReviews { get; set; }
}
