import { useState } from 'react';
import PropTypes from 'prop-types';
import { api } from '../api/client';

const PRIORITIES = ['low', 'medium', 'high', 'critical'];

const WorkOrderForm = ({ onCreated, onCancel }) => {
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    assigned_to: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = { ...form };
      if (!payload.assigned_to) delete payload.assigned_to;
      else payload.assigned_to = parseInt(payload.assigned_to);

      const order = await api.post('/work-orders', payload);
      onCreated(order);
    } catch (err) {
      setError(err.message || 'Failed to create work order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={styles.form}>
      <h2>New Work Order</h2>

      <div style={styles.field}>
        <label htmlFor="title">Title *</label>
        <input
          id="title"
          name="title"
          value={form.title}
          onChange={handleChange}
          required
          style={styles.input}
        />
      </div>

      <div style={styles.field}>
        <label htmlFor="description">Description *</label>
        <textarea
          id="description"
          name="description"
          value={form.description}
          onChange={handleChange}
          required
          rows={4}
          style={{ ...styles.input, resize: 'vertical' }}
        />
      </div>

      <div style={styles.field}>
        <label htmlFor="priority">Priority</label>
        <select
          id="priority"
          name="priority"
          value={form.priority}
          onChange={handleChange}
          style={styles.input}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div style={styles.field}>
        <label htmlFor="assigned_to">Assign to (User ID, optional)</label>
        <input
          id="assigned_to"
          name="assigned_to"
          type="number"
          min="1"
          value={form.assigned_to}
          onChange={handleChange}
          style={styles.input}
        />
      </div>

      {error && <p style={styles.error}>{error}</p>}

      <div style={styles.actions}>
        <button type="button" onClick={onCancel} style={styles.cancelBtn}>
          Cancel
        </button>
        <button type="submit" disabled={loading} style={styles.submitBtn}>
          {loading ? 'Creating…' : 'Create'}
        </button>
      </div>
    </form>
  );
};

WorkOrderForm.propTypes = {
  onCreated: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

const styles = {
  form: { display: 'flex', flexDirection: 'column', gap: '1rem' },
  field: { display: 'flex', flexDirection: 'column', gap: '4px' },
  input: {
    padding: '0.5rem',
    border: '1px solid #d1d5db',
    borderRadius: '4px',
    fontSize: '1rem',
  },
  error: { color: '#dc2626', fontSize: '0.875rem' },
  actions: { display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' },
  cancelBtn: {
    padding: '0.5rem 1rem',
    border: '1px solid #d1d5db',
    borderRadius: '4px',
    background: '#fff',
    cursor: 'pointer',
  },
  submitBtn: {
    padding: '0.5rem 1rem',
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
};

export default WorkOrderForm;
