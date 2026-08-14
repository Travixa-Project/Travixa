using System.ComponentModel.DataAnnotations;

namespace ReviewService.Models;

public class ReviewRequest
{
    [Required(ErrorMessage = "Booking ID is required")]
    public long BookingId { get; set; }

    [Required(ErrorMessage = "Package ID is required")]
    public long PackageId { get; set; }

    [Required(ErrorMessage = "Rating is required")]
    [Range(1, 5, ErrorMessage = "Rating must be between 1 and 5")]
    public int Rating { get; set; }

    [Required(ErrorMessage = "Review comment is required")]
    [StringLength(500, MinimumLength = 10, ErrorMessage = "Review comment must be between 10 and 500 characters")]
    public string ReviewText { get; set; } = string.Empty;
}
