-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name          VARCHAR(255) NOT NULL,
  role          VARCHAR(50)  NOT NULL DEFAULT 'technician' CHECK (role IN ('admin', 'technician')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Create work_orders table
CREATE TABLE IF NOT EXISTS work_orders (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(500)  NOT NULL,
  description TEXT          NOT NULL,
  status      VARCHAR(50)   NOT NULL DEFAULT 'open'
                CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
  priority    VARCHAR(50)   NOT NULL DEFAULT 'medium'
                CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  assigned_to INTEGER       REFERENCES users(id) ON DELETE SET NULL,
  created_by  INTEGER       REFERENCES users(id) ON DELETE SET NULL,
  sla_due_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_work_orders_status    ON work_orders(status);
CREATE INDEX IF NOT EXISTS idx_work_orders_priority  ON work_orders(priority);
CREATE INDEX IF NOT EXISTS idx_work_orders_assigned  ON work_orders(assigned_to);
CREATE INDEX IF NOT EXISTS idx_work_orders_created   ON work_orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_work_orders_sla       ON work_orders(sla_due_at) WHERE status NOT IN ('completed', 'cancelled');

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE OR REPLACE TRIGGER work_orders_updated_at
  BEFORE UPDATE ON work_orders
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
