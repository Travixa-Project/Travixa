import { useEffect, useState } from 'react';
import { userApi } from '../../api/axiosConfig';
import { FaUser, FaEnvelope, FaPhone, FaMapMarkerAlt } from 'react-icons/fa';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    userApi.get('/users/all')
      .then(r => setCustomers(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="spinner"></div>;

  return (
    <div>
      <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '24px', color: 'var(--secondary)' }}>Registered Customers</h1>
      {customers.length === 0 ? (
        <div className="empty-state"><h3>No customer profiles found</h3></div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Profile ID</th>
                <th>Auth User ID</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Location</th>
              </tr>
            </thead>
            <tbody>
              {customers.map(c => (
                <tr key={c.id}>
                  <td>#{c.id}</td>
                  <td>#{c.authUserId}</td>
                  <td style={{ fontWeight: 600, color: 'var(--secondary)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <FaUser style={{ color: 'var(--primary)' }} /> {c.fullName || 'N/A'}
                    </span>
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <FaEnvelope style={{ color: 'var(--gray-500)' }} /> {c.email || 'N/A'}
                    </span>
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <FaPhone style={{ color: 'var(--gray-500)' }} /> {c.phone || 'N/A'}
                    </span>
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <FaMapMarkerAlt style={{ color: 'var(--gray-500)' }} /> {[c.city, c.state, c.country].filter(Boolean).join(', ') || 'N/A'}
                    </span>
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
