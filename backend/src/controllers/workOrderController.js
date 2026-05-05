const WorkOrder = require('../models/WorkOrder');

const list = async (req, res, next) => {
  try {
    const { page, limit, status, priority, assigned_to, search } = req.query;

    // Technicians can only see their own work orders
    const assignedTo =
      req.user.role === 'technician' ? req.user.id : assigned_to;

    const result = await WorkOrder.findAll({
      page: parseInt(page) || 1,
      limit: Math.min(parseInt(limit) || 20, 100),
      status,
      priority,
      assignedTo,
      search,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
};

const get = async (req, res, next) => {
  try {
    const order = await WorkOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Work order not found' });
    }

    if (
      req.user.role === 'technician' &&
      order.assigned_to !== req.user.id
    ) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
};

const create = async (req, res, next) => {
  try {
    const { title, description, priority, assigned_to } = req.body;
    const order = await WorkOrder.create({
      title,
      description,
      priority,
      assignedTo: assigned_to,
      createdBy: req.user.id,
    });
    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const order = await WorkOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Work order not found' });
    }

    if (req.user.role === 'technician') {
      if (order.assigned_to !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      // Technicians can only update status
      const { status } = req.body;
      const updated = await WorkOrder.update(req.params.id, { status });
      return res.json(updated);
    }

    const { title, description, priority, status, assigned_to } = req.body;
    const updated = await WorkOrder.update(req.params.id, {
      title,
      description,
      priority,
      status,
      assignedTo: assigned_to,
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

const remove = async (req, res, next) => {
  try {
    const deleted = await WorkOrder.remove(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Work order not found' });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

module.exports = { list, get, create, update, remove };
