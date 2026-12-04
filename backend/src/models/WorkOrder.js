const db = require('../config/database');

const VALID_STATUSES = ['open', 'in_progress', 'completed', 'cancelled'];
const VALID_PRIORITIES = ['low', 'medium', 'high', 'critical'];

// SLA hours by priority
const SLA_HOURS = { low: 72, medium: 48, high: 24, critical: 4 };

const findAll = async ({ page = 1, limit = 20, status, priority, assignedTo, search }) => {
  const offset = (page - 1) * limit;
  const conditions = [];
  const params = [];

  if (status) {
    conditions.push(`wo.status = $${params.push(status)}`);
  }
  if (priority) {
    conditions.push(`wo.priority = $${params.push(priority)}`);
  }
  if (assignedTo) {
    conditions.push(`wo.assigned_to = $${params.push(parseInt(assignedTo))}`);
  }
  if (search) {
    conditions.push(
      `(wo.title ILIKE $${params.push(`%${search}%`)} OR wo.description ILIKE $${params.push(`%${search}%`)})`
    );
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await db.query(`SELECT COUNT(*) FROM work_orders wo ${where}`, params);
  const total = parseInt(countResult.rows[0].count);

  params.push(limit, offset);
  const { rows } = await db.query(
    `SELECT wo.*, u.name AS assigned_to_name,
            NOW() > wo.sla_due_at AS sla_breached
     FROM work_orders wo
     LEFT JOIN users u ON wo.assigned_to = u.id
     ${where}
     ORDER BY wo.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return { data: rows, total, page, limit, pages: Math.ceil(total / limit) };
};

const findById = async (id) => {
  const { rows } = await db.query(
    `SELECT wo.*, u.name AS assigned_to_name,
            NOW() > wo.sla_due_at AS sla_breached
     FROM work_orders wo
     LEFT JOIN users u ON wo.assigned_to = u.id
     WHERE wo.id = $1`,
    [id]
  );
  return rows[0] || null;
};

const create = async ({ title, description, priority = 'medium', assignedTo, createdBy }) => {
  const slaHours = SLA_HOURS[priority] || SLA_HOURS.medium;
  const { rows } = await db.query(
    `INSERT INTO work_orders (title, description, priority, assigned_to, created_by, sla_due_at)
     VALUES ($1, $2, $3, $4, $5, NOW() + INTERVAL '1 hour' * $6)
     RETURNING *`,
    [title, description, priority, assignedTo || null, createdBy, slaHours]
  );
  return rows[0];
};

const update = async (id, { title, description, priority, status, assignedTo }) => {
  const fields = [];
  const params = [];

  if (title !== undefined) {
    fields.push(`title = $${params.push(title)}`);
  }
  if (description !== undefined) {
    fields.push(`description = $${params.push(description)}`);
  }
  if (priority !== undefined) {
    fields.push(`priority = $${params.push(priority)}`);
  }
  if (status !== undefined) {
    fields.push(`status = $${params.push(status)}`);
  }
  if (assignedTo !== undefined) {
    fields.push(`assigned_to = $${params.push(assignedTo)}`);
  }

  if (!fields.length) {
    return findById(id);
  }

  fields.push(`updated_at = NOW()`);
  params.push(id);

  const { rows } = await db.query(
    `UPDATE work_orders SET ${fields.join(', ')} WHERE id = $${params.length} RETURNING *`,
    params
  );
  return rows[0] || null;
};

const remove = async (id) => {
  const { rowCount } = await db.query('DELETE FROM work_orders WHERE id = $1', [id]);
  return rowCount > 0;
};

module.exports = {
  findAll,
  findById,
  create,
  update,
  remove,
  VALID_STATUSES,
  VALID_PRIORITIES,
  SLA_HOURS,
};
