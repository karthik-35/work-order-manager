import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import WorkOrderList from '../components/WorkOrderList';
import WorkOrderForm from '../components/WorkOrderForm';

const Dashboard = () => {
  const { user, logout, isAdmin } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleCreated = () => {
    setShowForm(false);
    setRefreshKey((k) => k + 1);
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <h1 style={styles.logo}>Work Order Manager</h1>
        <div style={styles.userInfo}>
          <span style={styles.role}>{user.role}</span>
          <span>{user.name}</span>
          <button onClick={logout} style={styles.logoutBtn}>Logout</button>
        </div>
      </header>

      <main style={styles.main}>
        <div style={styles.toolbar}>
          <h2>Work Orders</h2>
          {isAdmin && !showForm && (
            <button onClick={() => setShowForm(true)} style={styles.newBtn}>
              + New Work Order
            </button>
          )}
        </div>

        {showForm && (
          <div style={styles.formCard}>
            <WorkOrderForm
              onCreated={handleCreated}
              onCancel={() => setShowForm(false)}
            />
          </div>
        )}

        <WorkOrderList refresh={refreshKey} />
      </main>
    </div>
  );
};

const styles = {
  page: { minHeight: '100vh', background: '#f9fafb' },
  header: {
    background: '#1e3a5f',
    color: '#fff',
    padding: '1rem 2rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: { margin: 0, fontSize: '1.25rem' },
  userInfo: { display: 'flex', gap: '1rem', alignItems: 'center', fontSize: '0.9rem' },
  role: {
    background: '#2563eb',
    padding: '2px 8px',
    borderRadius: '9999px',
    fontSize: '0.75rem',
    textTransform: 'capitalize',
  },
  logoutBtn: {
    padding: '0.35rem 0.75rem',
    background: 'transparent',
    color: '#fff',
    border: '1px solid rgba(255,255,255,0.4)',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  main: { maxWidth: '1200px', margin: '0 auto', padding: '2rem' },
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
  },
  newBtn: {
    padding: '0.5rem 1rem',
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.95rem',
  },
  formCard: {
    background: '#fff',
    padding: '1.5rem',
    borderRadius: '8px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
    marginBottom: '1.5rem',
  },
};

export default Dashboard;
