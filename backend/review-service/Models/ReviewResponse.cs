namespace ReviewService.Models;

public class ReviewResponse
{
    public long ReviewId { get; set; }
    public long BookingId { get; set; }
    public long CustomerId { get; set; }
    public string? CustomerName { get; set; }
    public long PackageId { get; set; }
    public string? PackageName { get; set; }
    public int Rating { get; set; }
    public string? ReviewText { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
