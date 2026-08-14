import { useEffect, useState } from 'react';
import { bookingApi, paymentApi, reviewApi } from '../api/axiosConfig';
import { useAuth } from '../auth/AuthContext';
import { loadRazorpayScript } from '../utils/razorpayLoader';
import { formatDate } from '../utils/dateFormatter';
import { FaStar } from 'react-icons/fa';

export default function MyBookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [paymentsMap, setPaymentsMap] = useState({});
  const [myReviewsMap, setMyReviewsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [payingBookingId, setPayingBookingId] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Review Modal State
  const [activeReviewBooking, setActiveReviewBooking] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    loadBookingsAndPayments();
  }, []);

  const loadBookingsAndPayments = async () => {
    setLoading(true);
    try {
      const bookingsRes = await bookingApi.get('/bookings/my');
      const bList = bookingsRes.data || [];
      setBookings(bList);

      // Fetch payment status for each booking
      const pMap = {};
      await Promise.all(
        bList.map(async (b) => {
          try {
            const pRes = await paymentApi.get(`/payments/booking/${b.id}`);
            if (Array.isArray(pRes.data) && pRes.data.length > 0) {
              const successfulPayment = pRes.data.find(
                (p) => p.status === 'PAID' || p.status === 'SUCCESS'
              );
              if (successfulPayment) {
                pMap[b.id] = {
                  status: 'PAID',
                  paymentId: successfulPayment.transactionId || `pay_${successfulPayment.id}`,
                  paymentDate: successfulPayment.paymentDate
                };
              } else {
                pMap[b.id] = { status: 'PENDING' };
              }
            } else {
              pMap[b.id] = { status: 'PENDING' };
            }
          } catch {
            pMap[b.id] = { status: 'PENDING' };
          }
        })
      );
      setPaymentsMap(pMap);

      // Fetch customer's reviews to match against bookings
      try {
        const reviewsRes = await reviewApi.get('/reviews/my');
        const revMap = {};
        (reviewsRes.data || []).forEach(r => {
          if (r.bookingId) revMap[r.bookingId] = r;
          if (r.packageId) revMap[`pkg_${r.packageId}`] = r;
        });
        setMyReviewsMap(revMap);
      } catch {
        setMyReviewsMap({});
      }

    } catch {
      setErr('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const cancelBooking = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    setMsg(''); setErr('');
    try {
      await bookingApi.put(`/bookings/${id}/cancel`);
      setMsg(`Booking #${id} cancelled successfully.`);
      loadBookingsAndPayments();
    } catch (error) {
      setErr(error.response?.data?.message || 'Failed to cancel booking.');
    }
  };

  const handlePayNow = async (booking) => {
    setMsg(''); setErr('');

    // Check if already paid
    const pInfo = paymentsMap[booking.id];
    if (pInfo && pInfo.status === 'PAID') {
      alert('This booking has already been paid.');
      return;
    }

    setPayingBookingId(booking.id);
    try {
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        setErr('Failed to load Razorpay Checkout SDK. Please check your network connection.');
        setPayingBookingId(null);
        return;
      }

      // 1. Create Razorpay Order in Backend
      const orderRes = await paymentApi.post(`/payments/create-order?bookingId=${booking.id}&amount=${booking.totalAmount}`);
      const orderData = orderRes.data;

      // 2. Open Razorpay Checkout Modal
      const options = {
        key: orderData.keyId || "rzp_test_TKmAC2UpFqpQYP",
        amount: orderData.amountInPaise,
        currency: orderData.currency || "INR",
        name: "Travixa Tours",
        description: `Payment for ${booking.packageTitle}`,
        image: "/travixa-logo.png",
        order_id: orderData.orderId,
        handler: async function (response) {
          try {
            await paymentApi.post('/payments/verify', {
              bookingId: booking.id,
              packageId: booking.packageId,
              numberOfPersons: booking.numberOfPersons,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature
            });

            setMsg(`Payment Successful! Booking #${booking.id} is confirmed.`);
            loadBookingsAndPayments();
          } catch (error) {
            setErr(error.response?.data?.message || 'Payment verification failed.');
          } finally {
            setPayingBookingId(null);
          }
        },
        prefill: {
          name: user?.name || 'Customer',
          email: user?.email || 'customer@travixa.com',
          contact: '9876543210'
        },
        notes: {
          bookingId: booking.id
        },
        theme: {
          color: "#2563EB"
        },
        modal: {
          ondismiss: function () {
            setPayingBookingId(null);
          }
        }
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on('payment.failed', function (response) {
        setErr(`Payment Failed: ${response.error.description || 'Transaction declined'}`);
        setPayingBookingId(null);
      });
      razorpayInstance.open();

    } catch (error) {
      setErr(error.response?.data?.message || 'Failed to initiate payment.');
      setPayingBookingId(null);
    }
  };

  // Open Review Modal
  const openReviewModal = (booking) => {
    const existingReview = myReviewsMap[booking.id] || myReviewsMap[`pkg_${booking.packageId}`];
    setActiveReviewBooking(booking);
    if (existingReview) {
      setEditingReviewId(existingReview.reviewId);
      setReviewRating(existingReview.rating || 5);
      setReviewText(existingReview.reviewText || '');
    } else {
      setEditingReviewId(null);
      setReviewRating(5);
      setReviewText('');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!activeReviewBooking) return;
    setSubmittingReview(true);
    setMsg(''); setErr('');

    try {
      if (editingReviewId) {
        // Update Review
        await reviewApi.put(`/reviews/${editingReviewId}`, {
          rating: reviewRating,
          reviewText: reviewText
        });
        setMsg(`Review updated successfully!`);
      } else {
        // Create Review
        await reviewApi.post('/reviews', {
          bookingId: activeReviewBooking.id,
          packageId: activeReviewBooking.packageId,
          rating: reviewRating,
          reviewText: reviewText
        });
        setMsg(`Review submitted successfully!`);
      }

      setActiveReviewBooking(null);
      loadBookingsAndPayments();
    } catch (error) {
      setErr(error.response?.data?.message || 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const getStatusBadge = (bStatus, pStatus) => {
    if (bStatus === 'CANCELLED') {
      return <span className="badge badge-cancelled">CANCELLED</span>;
    }
    if (bStatus === 'COMPLETED') {
      return <span className="badge badge-success">COMPLETED</span>;
    }
    if (pStatus === 'PAID' || bStatus === 'CONFIRMED') {
      return <span className="badge badge-confirmed">CONFIRMED</span>;
    }
    return <span className="badge badge-pending">PENDING PAYMENT</span>;
  };

  const getPaymentStatusBadge = (pStatus, bStatus) => {
    if (bStatus === 'CANCELLED') {
      return <span style={{ color: 'var(--gray-400)', fontSize: '13px', fontWeight: 600 }}>N/A</span>;
    }
    if (pStatus === 'PAID' || bStatus === 'CONFIRMED' || bStatus === 'COMPLETED') {
      return <span className="badge badge-confirmed">PAID</span>;
    }
    return <span className="badge badge-pending">PENDING</span>;
  };

  if (loading) return <div className="spinner"></div>;

  return (
    <div>
      <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '24px' }}>My Bookings</h1>

      {msg && <div className="alert alert-success" style={{ marginBottom: '16px' }}>{msg}</div>}
      {err && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{err}</div>}

      {bookings.length === 0 ? (
        <div className="empty-state">
          <h3>No bookings yet</h3>
          <p>Browse our travel packages to book your next adventure!</p>
        </div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Package Name</th>
                <th>Booking Date</th>
                <th>Departure Date</th>
                <th>Travellers</th>
                <th>Total Amount</th>
                <th>Booking Status</th>
                <th>Payment Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => {
                const pInfo = paymentsMap[b.id] || { status: 'PENDING' };
                const isPaid = pInfo.status === 'PAID' || b.status === 'CONFIRMED' || b.status === 'COMPLETED';
                const isCancelled = b.status === 'CANCELLED';
                const isCompleted = b.status === 'COMPLETED';
                const existingReview = myReviewsMap[b.id] || myReviewsMap[`pkg_${b.packageId}`];

                return (
                  <tr key={b.id}>
                    <td>#{b.id}</td>
                    <td style={{ fontWeight: 600 }}>{b.packageTitle}</td>
                    <td>{formatDate(b.bookingDate || b.createdAt)}</td>
                    <td>{formatDate(b.travelDate)}</td>
                    <td>{b.numberOfPersons}</td>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>₹{Number(b.totalAmount).toLocaleString()}</td>
                    <td>{getStatusBadge(b.status, pInfo.status)}</td>
                    <td>{getPaymentStatusBadge(pInfo.status, b.status)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        {!isPaid && !isCancelled && (
                          <>
                            <button
                              onClick={() => handlePayNow(b)}
                              className="btn btn-success btn-sm"
                              disabled={payingBookingId === b.id}
                            >
                              {payingBookingId === b.id ? 'Opening...' : 'Pay Now'}
                            </button>
                            <button
                              onClick={() => cancelBooking(b.id)}
                              className="btn btn-danger btn-sm"
                            >
                              Cancel
                            </button>
                          </>
                        )}

                        {isPaid && (
                          <div style={{ fontSize: '13px', lineHeight: '1.4' }}>
                            <span className="badge badge-confirmed" style={{ marginBottom: '4px', display: 'inline-block' }}>
                              Paid
                            </span>
                            {pInfo.paymentId && (
                              <div style={{ color: 'var(--gray-600)', fontSize: '12px' }}>
                                <strong>ID:</strong> {pInfo.paymentId}
                              </div>
                            )}
                            {pInfo.paymentDate && (
                              <div style={{ color: 'var(--gray-500)', fontSize: '12px' }}>
                                <strong>Date:</strong> {formatDate(pInfo.paymentDate)}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Review Action: Requirement #7 - ONLY allowed if booking status = COMPLETED */}
                        {isCompleted ? (
                          <button
                            onClick={() => openReviewModal(b)}
                            className={`btn btn-sm ${existingReview ? 'btn-secondary' : 'btn-primary'}`}
                            style={{ marginLeft: '4px' }}
                          >
                            {existingReview ? 'Edit Review' : 'Write Review'}
                          </button>
                        ) : !isCancelled && (
                          <span style={{ fontSize: '11px', color: 'var(--gray-500)', display: 'block', marginTop: '4px' }}>
                            You can review this package after completing your tour.
                          </span>
                        )}

                        {isCancelled && (
                          <span style={{ color: 'var(--gray-400)', fontSize: '13px' }}>
                            Cancelled
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Review Modal */}
      {activeReviewBooking && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div className="card" style={{ maxWidth: '500px', width: '90%', background: '#fff', padding: '24px', borderRadius: 'var(--radius-lg)' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '12px', color: 'var(--secondary)' }}>
              {editingReviewId ? 'Edit Your Review' : 'Write a Review'}
            </h2>
            <p style={{ fontSize: '14px', color: 'var(--gray-600)', marginBottom: '16px' }}>
              Sharing your feedback for <strong>{activeReviewBooking.packageTitle}</strong>
            </p>

            <form onSubmit={handleReviewSubmit}>
              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label style={{ fontWeight: 600, display: 'block', marginBottom: '8px' }}>Your Rating *</label>
                <div style={{ display: 'flex', gap: '8px', cursor: 'pointer', fontSize: '24px' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <FaStar
                      key={star}
                      style={{ color: star <= reviewRating ? '#F59E0B' : '#E2E8F0' }}
                      onClick={() => setReviewRating(star)}
                    />
                  ))}
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label style={{ fontWeight: 600, display: 'block', marginBottom: '8px' }}>Review Comment</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Tell us about your experience, hotels, guide, and tour organization..."
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  style={{ width: '100%', padding: '10px', fontSize: '14px', borderRadius: 'var(--radius)', border: '1px solid var(--gray-300)' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setActiveReviewBooking(null)}
                  className="btn btn-secondary"
                  disabled={submittingReview}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingReview}
                >
                  {submittingReview ? 'Submitting...' : editingReviewId ? 'Update Review' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
