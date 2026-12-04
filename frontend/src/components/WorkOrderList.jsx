import { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const PRIORITY_COLORS = {
  low: '#6b7280',
  medium: '#2563eb',
  high: '#d97706',
  critical: '#dc2626',
};

const STATUS_COLORS = {
  open: '#2563eb',
  in_progress: '#d97706',
  completed: '#16a34a',
  cancelled: '#6b7280',
};

const STATUSES = ['open', 'in_progress', 'completed', 'cancelled'];

const WorkOrderList = ({ refresh }) => {
  const { isAdmin } = useAuth();
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ status: '', priority: '', page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.status) params.set('status', filters.status);
      if (filters.priority) params.set('priority', filters.priority);
      params.set('page', filters.page);

      const data = await api.get(`/work-orders?${params}`);
      setOrders(data.data);
      setMeta({ total: data.total, page: data.page, pages: data.pages });
    } catch (err) {
      setError(err.message || 'Failed to load work orders');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders, refresh]);

  const handleStatusChange = async (id, status) => {
    setUpdatingId(id);
    try {
      const updated = await api.patch(`/work-orders/${id}`, { status });
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this work order?')) return;
    try {
      await api.delete(`/work-orders/${id}`);
      setOrders((prev) => prev.filter((o) => o.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div style={styles.filters}>
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
          style={styles.select}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </select>

        <select
          value={filters.priority}
          onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value, page: 1 }))}
          style={styles.select}
        >
          <option value="">All priorities</option>
          {['low', 'medium', 'high', 'critical'].map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {error && <p style={styles.error}>{error}</p>}

      {loading ? (
        <p>Loading…</p>
      ) : orders.length === 0 ? (
        <p style={styles.empty}>No work orders found.</p>
      ) : (
        <>
          <table style={styles.table}>
            <thead>
              <tr>
                {['ID', 'Title', 'Priority', 'Status', 'SLA Due', 'Assigned To', 'Actions'].map(
                  (h) => (
                    <th key={h} style={styles.th}>
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} style={o.sla_breached ? styles.slaBreached : {}}>
                  <td style={styles.td}>{o.id}</td>
                  <td style={styles.td}>{o.title}</td>
                  <td style={styles.td}>
                    <span style={{ ...styles.badge, color: PRIORITY_COLORS[o.priority] }}>
                      {o.priority}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <select
                      value={o.status}
                      disabled={updatingId === o.id}
                      onChange={(e) => handleStatusChange(o.id, e.target.value)}
                      style={{ ...styles.select, color: STATUS_COLORS[o.status] }}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td style={styles.td}>
                    {o.sla_due_at ? new Date(o.sla_due_at).toLocaleString() : '—'}
                    {o.sla_breached && <span style={styles.slaTag}> BREACHED</span>}
                  </td>
                  <td style={styles.td}>{o.assigned_to_name || '—'}</td>
                  <td style={styles.td}>
                    {isAdmin && (
                      <button onClick={() => handleDelete(o.id)} style={styles.deleteBtn}>
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={styles.pagination}>
            <button
              disabled={meta.page <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              style={styles.pageBtn}
            >
              &laquo; Prev
            </button>
            <span>
              Page {meta.page} of {meta.pages} ({meta.total} total)
            </span>
            <button
              disabled={meta.page >= meta.pages}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              style={styles.pageBtn}
            >
              Next &raquo;
            </button>
          </div>
        </>
      )}
    </div>
  );
};

WorkOrderList.propTypes = {
  refresh: PropTypes.number,
};

const styles = {
  filters: { display: 'flex', gap: '0.75rem', marginBottom: '1rem' },
  select: { padding: '0.4rem 0.6rem', borderRadius: '4px', border: '1px solid #d1d5db' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'left',
    padding: '0.75rem',
    borderBottom: '2px solid #e5e7eb',
    color: '#374151',
    fontWeight: 600,
  },
  td: { padding: '0.75rem', borderBottom: '1px solid #e5e7eb', verticalAlign: 'middle' },
  badge: { fontWeight: 600, textTransform: 'capitalize' },
  slaBreached: { background: '#fef2f2' },
  slaTag: { color: '#dc2626', fontWeight: 700, fontSize: '0.75rem' },
  error: { color: '#dc2626' },
  empty: { color: '#6b7280', textAlign: 'center', padding: '2rem' },
  pagination: {
    display: 'flex',
    gap: '1rem',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: '1rem',
  },
  pageBtn: {
    padding: '0.4rem 0.8rem',
    border: '1px solid #d1d5db',
    borderRadius: '4px',
    background: '#fff',
    cursor: 'pointer',
  },
  deleteBtn: {
    padding: '0.25rem 0.6rem',
    background: '#fee2e2',
    color: '#dc2626',
    border: '1px solid #fca5a5',
    borderRadius: '4px',
    cursor: 'pointer',
  },
};

export default WorkOrderList;
