using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ReviewService.Models;

[Table("reviews")]
public class Review
{
    [Key]
    [Column("review_id")]
    public long ReviewId { get; set; }

    [Column("booking_id")]
    [Required]
    public long BookingId { get; set; }

    [Column("customer_id")]
    [Required]
    public long CustomerId { get; set; }

    [Column("package_id")]
    [Required]
    public long PackageId { get; set; }

    [Column("rating")]
    [Required]
    [Range(1, 5, ErrorMessage = "Rating must be between 1 and 5")]
    public int Rating { get; set; }

    [Column("review_text")]
    public string? ReviewText { get; set; }

    [Column("status")]
    [Required]
    public string Status { get; set; } = "ACTIVE";

    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [Column("updated_at")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
