import { useEffect, useState } from 'react';
import { reviewApi } from '../../api/axiosConfig';
import { formatDate } from '../../utils/dateFormatter';
import { getErrorMessage } from '../../utils/errorHelper';

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => { load(); }, []);

  const load = () => {
    setLoading(true);
    setErr('');
    reviewApi.get('/reviews/admin/all')
      .then(r => setReviews(r.data))
      .catch(e => setErr(getErrorMessage(e, 'Failed to load reviews')))
      .finally(() => setLoading(false));
  };

  const deleteReview = async (id) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    setErr('');
    setMsg('');
    try {
      await reviewApi.delete(`/reviews/admin/${id}`);
      setMsg('Review deleted successfully.');
      load();
    } catch (e) {
      setErr(getErrorMessage(e, 'Failed to delete review.'));
    }
  };

  const renderStars = (r) => '★'.repeat(r) + '☆'.repeat(5 - r);

  if (loading) return <div className="spinner"></div>;

  return (
    <div>
      <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '24px', color: 'var(--secondary)' }}>Manage Reviews</h1>
      
      {msg && <div className="alert alert-success" style={{ marginBottom: '16px' }}>{msg}</div>}
      {err && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{err}</div>}

      {reviews.length === 0 ? <div className="empty-state"><h3>No reviews found</h3></div> : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Customer</th>
                <th>Package</th>
                <th>Rating</th>
                <th>Review</th>
                <th>Status</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map(r => (
                <tr key={r.reviewId}>
                  <td>#{r.reviewId}</td>
                  <td style={{ fontWeight: 600, color: 'var(--secondary)' }}>{r.customerName || `Customer #${r.customerId}`}</td>
                  <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{r.packageName || `Package #${r.packageId}`}</td>
                  <td><span className="stars stars-sm">{renderStars(r.rating)}</span></td>
                  <td style={{ maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.reviewText || '-'}</td>
                  <td><span className={`badge ${r.status === 'ACTIVE' ? 'badge-confirmed' : 'badge-cancelled'}`}>{r.status}</span></td>
                  <td>{formatDate(r.createdAt)}</td>
                  <td>
                    {r.status === 'ACTIVE' && (
                      <button onClick={() => deleteReview(r.reviewId)} className="btn btn-danger btn-sm">Delete</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
