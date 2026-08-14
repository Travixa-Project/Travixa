using System.ComponentModel.DataAnnotations;

namespace ReviewService.Models;

public class UpdateReviewRequest
{
    [Range(1, 5, ErrorMessage = "Rating must be between 1 and 5")]
    public int? Rating { get; set; }

    [StringLength(500, MinimumLength = 10, ErrorMessage = "Review comment must be between 10 and 500 characters")]
    public string? ReviewText { get; set; }
}
