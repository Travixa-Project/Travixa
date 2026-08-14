import { useEffect, useState } from 'react';
import { enquiryApi } from '../../api/axiosConfig';
import { formatDate } from '../../utils/dateFormatter';
import { FaCommentDots, FaReply, FaCheckCircle, FaTrashAlt } from 'react-icons/fa';

export default function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Reply Modal State
  const [activeReplyEnquiry, setActiveReplyEnquiry] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  useEffect(() => { load(); }, []);

  const load = () => {
    setLoading(true);
    enquiryApi.get('/enquiries/all')
      .then(r => setEnquiries(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const openReplyModal = (e) => {
    setActiveReplyEnquiry(e);
    setReplyText(e.adminReply || '');
  };

  const handleReplySubmit = async (ev) => {
    ev.preventDefault();
    if (!activeReplyEnquiry) return;
    setSubmittingReply(true);
    setMsg(''); setErr('');

    try {
      await enquiryApi.put(`/enquiries/${activeReplyEnquiry.id}/reply`, {
        adminReply: replyText
      });
      setMsg(`Replied to enquiry #${activeReplyEnquiry.id} successfully.`);
      setActiveReplyEnquiry(null);
      setReplyText('');
      load();
    } catch {
      setErr('Failed to submit reply.');
    } finally {
      setSubmittingReply(false);
    }
  };

  const closeEnquiry = async (id) => {
    if (!window.confirm('Close this enquiry?')) return;
    setMsg(''); setErr('');
    try {
      await enquiryApi.put(`/enquiries/${id}/close`);
      setMsg(`Enquiry #${id} closed.`);
      load();
    } catch {
      setErr('Failed to close enquiry.');
    }
  };

  const deleteEnquiry = async (id) => {
    if (!window.confirm('Delete this enquiry record?')) return;
    setMsg(''); setErr('');
    try {
      await enquiryApi.delete(`/enquiries/${id}`);
      setMsg(`Enquiry #${id} deleted.`);
      load();
    } catch {
      setErr('Failed to delete enquiry.');
    }
  };

  const getStatusBadge = (s) => {
    if (s === 'ANSWERED' || s === 'REPLIED') return <span className="badge badge-success">ANSWERED</span>;
    if (s === 'CLOSED') return <span className="badge badge-cancelled">CLOSED</span>;
    return <span className="badge badge-pending">PENDING</span>;
  };

  if (loading) return <div className="spinner"></div>;

  return (
    <div>
      <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <FaCommentDots style={{ color: 'var(--primary)' }} />
        Manage Customer Enquiries
      </h1>

      {msg && <div className="alert alert-success" style={{ marginBottom: '16px' }}>{msg}</div>}
      {err && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{err}</div>}

      {enquiries.length === 0 ? <div className="empty-state"><h3>No enquiries submitted yet</h3></div> : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Package Title</th>
                <th>Customer Name</th>
                <th>Customer Email</th>
                <th>Subject & Message</th>
                <th>Enquiry Date</th>
                <th>Status</th>
                <th>Admin Reply</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.map(e => (
                <tr key={e.id}>
                  <td>#{e.id}</td>
                  <td style={{ fontWeight: 600, color: 'var(--secondary)' }}>{e.packageTitle || 'General Package Enquiry'}</td>
                  <td>{e.userName}</td>
                  <td style={{ fontSize: '13px' }}>{e.userEmail}</td>
                  <td style={{ maxWidth: '280px' }}>
                    <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--gray-800)' }}>{e.subject}</div>
                    <div style={{ fontSize: '12px', color: 'var(--gray-600)', whiteSpace: 'pre-wrap' }}>"{e.message}"</div>
                  </td>
                  <td>{formatDate(e.createdAt)}</td>
                  <td>{getStatusBadge(e.status)}</td>
                  <td style={{ maxWidth: '220px', fontSize: '12px' }}>
                    {e.adminReply ? (
                      <span style={{ color: '#166534', fontWeight: 500 }}>"{e.adminReply}"</span>
                    ) : (
                      <span style={{ color: 'var(--gray-400)', fontStyle: 'italic' }}>Pending Response</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <button onClick={() => openReplyModal(e)} className="btn btn-primary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <FaReply /> Reply
                      </button>

                      {e.status !== 'CLOSED' && (
                        <button onClick={() => closeEnquiry(e.id)} className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <FaCheckCircle /> Close
                        </button>
                      )}

                      <button onClick={() => deleteEnquiry(e.id)} className="btn btn-danger btn-sm" title="Delete Enquiry">
                        <FaTrashAlt />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Admin Reply Modal */}
      {activeReplyEnquiry && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div className="card" style={{ maxWidth: '520px', width: '90%', background: '#fff', padding: '24px', borderRadius: 'var(--radius-lg)' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px', color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FaReply style={{ color: 'var(--primary)' }} />
              Reply to Customer Enquiry
            </h2>

            <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: 'var(--radius)', border: '1px solid var(--gray-200)', marginBottom: '16px', fontSize: '13px' }}>
              <div><strong>Customer:</strong> {activeReplyEnquiry.userName} ({activeReplyEnquiry.userEmail})</div>
              <div><strong>Package:</strong> {activeReplyEnquiry.packageTitle || 'General Enquiry'}</div>
              <div><strong>Subject:</strong> {activeReplyEnquiry.subject}</div>
              <div style={{ color: 'var(--gray-700)', marginTop: '4px' }}>"{activeReplyEnquiry.message}"</div>
            </div>

            <form onSubmit={handleReplySubmit}>
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label style={{ fontWeight: 600, display: 'block', marginBottom: '6px' }}>Your Official Reply *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Enter your response regarding pickup, hotel upgrade, availability, etc..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  style={{ width: '100%', padding: '10px', fontSize: '14px', borderRadius: 'var(--radius)', border: '1px solid var(--gray-300)' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setActiveReplyEnquiry(null)}
                  className="btn btn-secondary"
                  disabled={submittingReply}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingReply}
                >
                  {submittingReply ? 'Sending Reply...' : 'Send Reply'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
