import { useEffect, useState } from 'react';
import { bookingApi } from '../../api/axiosConfig';
import { formatDate } from '../../utils/dateFormatter';

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => { load(); }, []);
  const load = () => {
    setLoading(true);
    bookingApi.get('/bookings/all').then(r => setBookings(r.data)).catch(() => {}).finally(() => setLoading(false));
  };

  const cancel = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    setMsg(''); setErr('');
    try {
      await bookingApi.put(`/bookings/${id}/admin-cancel`);
      setMsg(`Booking #${id} cancelled.`);
      load();
    } catch {
      setErr('Failed to cancel booking.');
    }
  };

  const completeBooking = async (id) => {
    if (!window.confirm('Mark this tour booking as COMPLETED?')) return;
    setMsg(''); setErr('');
    try {
      await bookingApi.put(`/bookings/${id}/complete`);
      setMsg(`Booking #${id} marked as COMPLETED.`);
      load();
    } catch {
      setErr('Failed to complete booking.');
    }
  };

  const badge = (s) => ({
    PENDING: 'badge-pending',
    PENDING_PAYMENT: 'badge-pending',
    CONFIRMED: 'badge-confirmed',
    COMPLETED: 'badge-success',
    CANCELLED: 'badge-cancelled'
  }[s] || '');

  if (loading) return <div className="spinner"></div>;

  return (
    <div>
      <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '24px' }}>All Bookings</h1>

      {msg && <div className="alert alert-success" style={{ marginBottom: '16px' }}>{msg}</div>}
      {err && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{err}</div>}

      {bookings.length === 0 ? <div className="empty-state"><h3>No bookings yet</h3></div> : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Customer ID</th>
                <th>Package Title</th>
                <th>Booking Date</th>
                <th>Departure Date</th>
                <th>Persons</th>
                <th>Total Amount</th>
                <th>Booking Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map(b => (
                <tr key={b.id}>
                  <td>#{b.id}</td>
                  <td>User #{b.userId}</td>
                  <td style={{ fontWeight: 600 }}>{b.packageTitle}</td>
                  <td>{formatDate(b.bookingDate || b.createdAt)}</td>
                  <td>{formatDate(b.travelDate)}</td>
                  <td>{b.numberOfPersons}</td>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>₹{Number(b.totalAmount).toLocaleString()}</td>
                  <td><span className={`badge ${badge(b.status)}`}>{b.status}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                      {b.status === 'CONFIRMED' && (
                        <button onClick={() => completeBooking(b.id)} className="btn btn-success btn-sm">
                          Mark Completed
                        </button>
                      )}
                      {b.status !== 'CANCELLED' && b.status !== 'COMPLETED' && (
                        <button onClick={() => cancel(b.id)} className="btn btn-danger btn-sm">
                          Cancel
                        </button>
                      )}
                      {b.status === 'COMPLETED' && (
                        <span style={{ fontSize: '13px', color: 'var(--success)', fontWeight: 600 }}>
                          ✓ Tour Completed
                        </span>
                      )}
                    </div>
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
