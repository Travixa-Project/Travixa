import { useEffect, useState } from 'react';
import { packageApi } from '../../api/axiosConfig';
import { FaClock, FaTag, FaUsers, FaRupeeSign, FaCalendarAlt, FaCalendarCheck, FaEdit, FaTrash, FaPowerOff, FaUpload } from 'react-icons/fa';
import { getImageUrl, DEFAULT_PLACEHOLDER_IMAGE } from '../../utils/imageHelper';
import './AdminPackages.css';

const DEFAULT_CATEGORIES = [
  { value: 'ADVENTURE', label: 'Adventure' },
  { value: 'FAMILY', label: 'Family' },
  { value: 'HONEYMOON', label: 'Honeymoon' },
  { value: 'RELIGIOUS', label: 'Religious' },
  { value: 'BEACH', label: 'Beach' },
  { value: 'WILDLIFE', label: 'Wildlife' },
  { value: 'HILL_STATION', label: 'Hill Station' },
  { value: 'DOMESTIC', label: 'Domestic' },
  { value: 'INTERNATIONAL', label: 'International' }
];

export default function AdminPackages() {
  const [packages, setPackages] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);

  // File upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  // Search & Filter state
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  const [form, setForm] = useState({
    title: '', description: '', category: '', destinationsCovered: '',
    durationDays: 1, durationNights: 0, price: '', maxPersons: 50,
    availableSlots: 50, startDate: '', endDate: '', imageUrl: '', highlights: '',
    inclusions: '', exclusions: '', featured: false
  });

  useEffect(() => {
    load();
    packageApi.get('/packages/categories')
      .then(r => {
        if (Array.isArray(r.data) && r.data.length > 0) {
          setCategories(r.data.map(cat => ({
            value: cat,
            label: cat.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())
          })));
        }
      })
      .catch(() => {});
  }, []);

  const load = () => {
    setLoading(true);
    packageApi.get('/packages/admin/all')
      .then(r => setPackages(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const resetForm = () => {
    setForm({
      title: '', description: '', category: '', destinationsCovered: '',
      durationDays: 1, durationNights: 0, price: '', maxPersons: 50,
      availableSlots: 50, startDate: '', endDate: '', imageUrl: '', highlights: '',
      inclusions: '', exclusions: '', featured: false
    });
    setSelectedFile(null);
    setFileError('');
    setPreviewUrl('');
    setEditId(null);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) {
      setSelectedFile(null);
      setFileError('');
      setPreviewUrl('');
      return;
    }

    // Allowed extensions: JPG, JPEG, PNG, WEBP
    const validExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    const fileName = file.name.toLowerCase();
    const isValidFormat = validExtensions.some(ext => fileName.endsWith(ext));

    if (!isValidFormat) {
      setFileError('Unsupported file format. Only JPG, JPEG, PNG, and WEBP images are allowed.');
      setSelectedFile(null);
      setPreviewUrl('');
      e.target.value = '';
      return;
    }

    // Max size: 5 MB (5 * 1024 * 1024)
    if (file.size > 5 * 1024 * 1024) {
      setFileError('File size exceeds the maximum limit of 5 MB.');
      setSelectedFile(null);
      setPreviewUrl('');
      e.target.value = '';
      return;
    }

    setFileError('');
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const startEdit = (p) => {
    setEditId(p.id);
    setForm({
      title: p.title || '',
      description: p.description || '',
      category: p.category || '',
      destinationsCovered: p.destinationsCovered || '',
      durationDays: p.durationDays || 1,
      durationNights: p.durationNights || 0,
      price: p.price || '',
      maxPersons: p.maxPersons || 50,
      availableSlots: p.availableSlots || 50,
      startDate: p.startDate || '',
      endDate: p.endDate || '',
      imageUrl: p.imageUrl || '',
      highlights: p.highlights || '',
      inclusions: p.inclusions || '',
      exclusions: p.exclusions || '',
      featured: p.featured || false
    });
    setSelectedFile(null);
    setFileError('');
    setPreviewUrl(p.imageUrl ? getImageUrl(p.imageUrl) : '');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (fileError) return;

    try {
      let finalImageUrl = form.imageUrl;

      // Upload local image file if selected
      if (selectedFile) {
        const formData = new FormData();
        formData.append('image', selectedFile);

        const uploadRes = await packageApi.post('/packages/upload-image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        finalImageUrl = uploadRes.data.imageUrl;
      }

      const data = { ...form, imageUrl: finalImageUrl, category: form.category || null };

      if (editId) {
        await packageApi.put(`/packages/${editId}`, data);
      } else {
        await packageApi.post('/packages', data);
      }

      setShowForm(false);
      resetForm();
      load();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Error saving package');
    }
  };

  const deletePackage = async (id) => {
    if (!window.confirm('Are you sure you want to delete this package? The corresponding image file will also be deleted.')) return;
    await packageApi.delete(`/packages/${id}`);
    load();
  };

  const toggleStatus = async (p) => {
    const newStatus = p.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    await packageApi.put(`/packages/${p.id}/status?status=${newStatus}`);
    load();
  };

  const filteredPackages = packages.filter(p => {
    const matchesSearch = !search || 
      p.title?.toLowerCase().includes(search.toLowerCase()) || 
      p.destinationsCovered?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = !selectedCategory || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (loading) return <div className="spinner"></div>;

  return (
    <div>
      {/* Header */}
      <div className="admin-packages-header">
        <h1 className="admin-packages-title">Manage Packages</h1>
        <button 
          onClick={() => { if (showForm) resetForm(); setShowForm(!showForm); }} 
          className="btn btn-primary"
        >
          {showForm ? 'Close Form' : '+ Add Package'}
        </button>
      </div>

      {/* Add / Edit Form Modal / Card */}
      {showForm && (
        <div className="card" style={{ marginBottom: '24px', borderLeft: '4px solid var(--primary)' }}>
          <h3 style={{ marginBottom: '16px', fontSize: '20px', fontWeight: 700, color: 'var(--secondary)' }}>
            {editId ? 'Edit Package' : 'Create New Package'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div className="grid-2">
              <div className="form-group">
                <label>Title *</label>
                <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Majestic Goa Beach Tour" />
              </div>
              <div className="form-group">
                <label>Price (₹) *</label>
                <input type="number" step="0.01" required value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="e.g. 15000" />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  <option value="">Select Category</option>
                  {categories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>

              {/* Package Image File Picker */}
              <div className="form-group">
                <label>Package Image (JPG, JPEG, PNG, WEBP - Max 5MB)</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <input 
                    type="file" 
                    accept="image/jpeg,image/jpg,image/png,image/webp" 
                    onChange={handleFileChange}
                    style={{ padding: '8px', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius)' }}
                  />
                  {selectedFile && (
                    <span style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: 600 }}>
                      Selected File: {selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  )}
                  {fileError && (
                    <span style={{ fontSize: '13px', color: 'var(--danger)', fontWeight: 600 }}>
                      {fileError}
                    </span>
                  )}
                  {previewUrl && (
                    <div style={{ marginTop: '6px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--gray-500)', display: 'block', marginBottom: '4px' }}>Image Preview:</span>
                      <img 
                        src={previewUrl} 
                        alt="Package Preview" 
                        style={{ width: '120px', height: '80px', objectFit: 'cover', borderRadius: 'var(--radius)', border: '1px solid var(--gray-300)' }} 
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label>Duration Days *</label>
                <input type="number" min={1} required value={form.durationDays} onChange={e => setForm({ ...form, durationDays: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Duration Nights *</label>
                <input type="number" min={0} required value={form.durationNights} onChange={e => setForm({ ...form, durationNights: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Max Persons</label>
                <input type="number" min={1} value={form.maxPersons} onChange={e => setForm({ ...form, maxPersons: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Available Slots</label>
                <input type="number" min={0} value={form.availableSlots} onChange={e => setForm({ ...form, availableSlots: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Departure Date (Start Date)</label>
                <input type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Return Date (End Date)</label>
                <input type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Destinations Covered</label>
              <textarea rows={3} placeholder="e.g. Panjim, Baga Beach, Calangute" value={form.destinationsCovered} onChange={e => setForm({ ...form, destinationsCovered: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Highlights</label>
              <textarea rows={2} value={form.highlights} onChange={e => setForm({ ...form, highlights: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Inclusions</label>
              <textarea rows={2} value={form.inclusions} onChange={e => setForm({ ...form, inclusions: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Exclusions</label>
              <textarea rows={2} value={form.exclusions} onChange={e => setForm({ ...form, exclusions: e.target.value })} />
            </div>
            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
              <input type="checkbox" id="featured" checked={form.featured} onChange={e => setForm({ ...form, featured: e.target.checked })} />
              <label htmlFor="featured" style={{ margin: 0, cursor: 'pointer' }}>Featured Package ⭐</label>
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button type="submit" className="btn btn-primary" disabled={!!fileError}>
                {editId ? 'Update Package' : 'Create Package'}
              </button>
              <button type="button" onClick={() => { resetForm(); setShowForm(false); }} className="btn btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Category Filter Controls */}
      <div className="admin-filter-bar">
        <input 
          type="text" 
          className="admin-filter-input"
          placeholder="Search by package name or destination..." 
          value={search} 
          onChange={e => setSearch(e.target.value)} 
        />
        <select 
          className="admin-filter-select"
          value={selectedCategory} 
          onChange={e => setSelectedCategory(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </div>

      {/* Cards List */}
      {filteredPackages.length === 0 ? (
        <div className="empty-state">
          <h3>No packages found</h3>
          <p style={{ fontSize: '14px', color: 'var(--gray-500)' }}>Try adjusting your search or category filter.</p>
        </div>
      ) : (
        <div className="admin-packages-grid">
          {filteredPackages.map(pkg => {
            const imgSrc = getImageUrl(pkg.imageUrl);
            const isStatusActive = pkg.status === 'ACTIVE';

            return (
              <div key={pkg.id} className="admin-package-card">
                {/* Image & Overlay Badges */}
                <div className="admin-card-img-container">
                  <img 
                    src={imgSrc} 
                    alt={pkg.title} 
                    onError={(e) => { e.target.onerror = null; e.target.src = DEFAULT_PLACEHOLDER_IMAGE; }}
                  />
                  {pkg.featured && <span className="admin-badge-featured">⭐ Featured</span>}
                  <span className={`admin-badge-status ${isStatusActive ? 'admin-badge-active' : 'admin-badge-inactive'}`}>
                    {pkg.status}
                  </span>
                </div>

                {/* Card Content */}
                <div className="admin-card-content">
                  <div>
                    <h3 className="admin-card-title">{pkg.title}</h3>
                    
                    <div className="admin-card-info-list">
                      <div className="admin-card-info-row">
                        <span className="admin-card-info-label"><FaTag style={{ color: 'var(--primary)' }} /> Category</span>
                        <span className="admin-card-info-value">{pkg.category ? pkg.category.replace('_', ' ') : 'General'}</span>
                      </div>
                      <div className="admin-card-info-row">
                        <span className="admin-card-info-label"><FaClock style={{ color: 'var(--primary)' }} /> Duration</span>
                        <span className="admin-card-info-value">{pkg.durationDays}D / {pkg.durationNights}N</span>
                      </div>
                      <div className="admin-card-info-row">
                        <span className="admin-card-info-label"><FaCalendarAlt style={{ color: 'var(--primary)' }} /> Departure</span>
                        <span className="admin-card-info-value">{pkg.startDate || 'N/A'}</span>
                      </div>
                      <div className="admin-card-info-row">
                        <span className="admin-card-info-label"><FaCalendarCheck style={{ color: 'var(--primary)' }} /> Return</span>
                        <span className="admin-card-info-value">{pkg.endDate || 'N/A'}</span>
                      </div>
                      <div className="admin-card-info-row">
                        <span className="admin-card-info-label"><FaUsers style={{ color: 'var(--primary)' }} /> Available Seats</span>
                        <span className="admin-card-info-value">{pkg.availableSlots} / {pkg.maxPersons}</span>
                      </div>
                      <div className="admin-card-price-row">
                        <span style={{ fontSize: '13px', color: 'var(--gray-500)', fontWeight: 500 }}>Price</span>
                        <span className="admin-card-price">
                          <FaRupeeSign style={{ fontSize: '14px' }} />{Number(pkg.price).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Admin Actions */}
                  <div className="admin-card-actions">
                    <button 
                      onClick={() => startEdit(pkg)} 
                      className="btn btn-secondary btn-sm"
                      title="Edit package"
                    >
                      <FaEdit /> Edit
                    </button>
                    <button 
                      onClick={() => toggleStatus(pkg)} 
                      className="btn btn-sm"
                      style={{ 
                        background: isStatusActive ? '#F59E0B' : '#10B981', 
                        color: '#FFFFFF',
                        border: 'none'
                      }}
                      title={isStatusActive ? "Deactivate package" : "Activate package"}
                    >
                      <FaPowerOff /> {isStatusActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button 
                      onClick={() => deletePackage(pkg.id)} 
                      className="btn btn-danger btn-sm"
                      title="Delete package"
                    >
                      <FaTrash /> Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
