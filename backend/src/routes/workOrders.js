const { Router } = require('express');
const { body, query, param } = require('express-validator');
const ctrl = require('../controllers/workOrderController');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { VALID_STATUSES, VALID_PRIORITIES } = require('../models/WorkOrder');

const router = Router();

router.use(authenticate);

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isIn(VALID_STATUSES),
    query('priority').optional().isIn(VALID_PRIORITIES),
  ],
  validate,
  ctrl.list
);

router.get(
  '/:id',
  [param('id').isInt({ min: 1 })],
  validate,
  ctrl.get
);

router.post(
  '/',
  requireRole('admin'),
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('priority').optional().isIn(VALID_PRIORITIES),
    body('assigned_to').optional().isInt({ min: 1 }),
  ],
  validate,
  ctrl.create
);

router.patch(
  '/:id',
  [
    param('id').isInt({ min: 1 }),
    body('title').optional().trim().notEmpty(),
    body('description').optional().trim().notEmpty(),
    body('priority').optional().isIn(VALID_PRIORITIES),
    body('status').optional().isIn(VALID_STATUSES),
    body('assigned_to').optional().isInt({ min: 1 }),
  ],
  validate,
  ctrl.update
);

router.delete(
  '/:id',
  requireRole('admin'),
  [param('id').isInt({ min: 1 })],
  validate,
  ctrl.remove
);

module.exports = router;
