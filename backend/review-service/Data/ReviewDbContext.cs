using Microsoft.EntityFrameworkCore;
using ReviewService.Models;

namespace ReviewService.Data;

public class ReviewDbContext : DbContext
{
    public ReviewDbContext(DbContextOptions<ReviewDbContext> options) : base(options) { }

    public DbSet<Review> Reviews { get; set; } = null!;

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Review>(entity =>
        {
            // Ensure one review per booking
            entity.HasIndex(r => r.BookingId).IsUnique();

            // Status must be varchar (not longtext) so MySQL allows a default value
            entity.Property(r => r.Status)
                .HasMaxLength(20)
                .HasDefaultValue("ACTIVE");

            entity.Property(r => r.ReviewText)
                .HasColumnType("text");

            entity.Property(r => r.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP(6)");

            entity.Property(r => r.UpdatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP(6)");
        });
    }
}
