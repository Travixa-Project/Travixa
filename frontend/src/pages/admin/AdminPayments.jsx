import { useEffect, useState } from 'react';
import { paymentApi } from '../../api/axiosConfig';
import { formatDate } from '../../utils/dateFormatter';

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    paymentApi.get('/payments/all').then(r => setPayments(r.data)).catch(() => { }).finally(() => setLoading(false));
  }, []);

  const badge = (s) => ({ PENDING: 'badge-pending', SUCCESS: 'badge-confirmed', PAID: 'badge-confirmed', FAILED: 'badge-cancelled' }[s] || '');

  if (loading) return <div className="spinner"></div>;

  return (
    <div>
      <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '24px' }}>All Payments</h1>
      {payments.length === 0 ? <div className="empty-state"><h3>No payments yet</h3></div> : (
        <div className="table-container">
          <table>
            <thead><tr><th>ID</th><th>Booking</th><th>User</th><th>Amount</th><th>Method</th><th>Transaction ID</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {payments.map(p => (
                <tr key={p.id}>
                  <td>#{p.id}</td><td>Booking #{p.bookingId}</td><td>User #{p.userId}</td>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>₹{Number(p.amount).toLocaleString()}</td><td>{p.paymentMethod}</td>
                  <td style={{ fontSize: '12px', fontFamily: 'monospace' }}>{p.transactionId}</td>
                  <td><span className={`badge ${badge(p.status)}`}>{p.status}</span></td>
                  <td>{formatDate(p.paymentDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
