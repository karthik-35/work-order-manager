const WorkOrder = require('../../src/models/WorkOrder');

jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
}));

const db = require('../../src/config/database');

describe('WorkOrder model', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('SLA_HOURS', () => {
    it('has correct SLA hours for each priority', () => {
      expect(WorkOrder.SLA_HOURS.low).toBe(72);
      expect(WorkOrder.SLA_HOURS.medium).toBe(48);
      expect(WorkOrder.SLA_HOURS.high).toBe(24);
      expect(WorkOrder.SLA_HOURS.critical).toBe(4);
    });
  });

  describe('findById', () => {
    it('returns the work order when found', async () => {
      const mockOrder = { id: 1, title: 'Fix HVAC', status: 'open' };
      db.query.mockResolvedValueOnce({ rows: [mockOrder] });

      const result = await WorkOrder.findById(1);

      expect(result).toEqual(mockOrder);
      expect(db.query).toHaveBeenCalledWith(expect.stringContaining('WHERE wo.id = $1'), [1]);
    });

    it('returns null when not found', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const result = await WorkOrder.findById(999);

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('inserts a work order and returns it', async () => {
      const mockOrder = { id: 1, title: 'Replace filter', priority: 'high' };
      db.query.mockResolvedValueOnce({ rows: [mockOrder] });

      const result = await WorkOrder.create({
        title: 'Replace filter',
        description: 'HVAC filter replacement',
        priority: 'high',
        assignedTo: 2,
        createdBy: 1,
      });

      expect(result).toEqual(mockOrder);
      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO work_orders'),
        expect.arrayContaining(['Replace filter', 'HVAC filter replacement', 'high'])
      );
    });
  });

  describe('update', () => {
    it('returns null when work order does not exist', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const result = await WorkOrder.update(999, { status: 'completed' });

      expect(result).toBeNull();
    });

    it('returns the current record when no fields are provided', async () => {
      const mockOrder = { id: 1, title: 'Test', status: 'open' };
      db.query.mockResolvedValueOnce({ rows: [mockOrder] });

      const result = await WorkOrder.update(1, {});

      expect(result).toEqual(mockOrder);
    });

    it('updates the provided fields', async () => {
      const updated = { id: 1, status: 'in_progress' };
      db.query.mockResolvedValueOnce({ rows: [updated] });

      const result = await WorkOrder.update(1, { status: 'in_progress' });

      expect(result).toEqual(updated);
      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE work_orders SET'),
        expect.arrayContaining(['in_progress'])
      );
    });
  });

  describe('remove', () => {
    it('returns true when deleted successfully', async () => {
      db.query.mockResolvedValueOnce({ rowCount: 1 });

      const result = await WorkOrder.remove(1);

      expect(result).toBe(true);
    });

    it('returns false when nothing was deleted', async () => {
      db.query.mockResolvedValueOnce({ rowCount: 0 });

      const result = await WorkOrder.remove(999);

      expect(result).toBe(false);
    });
  });

  describe('findAll', () => {
    it('returns paginated results with total count', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [{ count: '5' }] })
        .mockResolvedValueOnce({ rows: [{ id: 1 }, { id: 2 }] });

      const result = await WorkOrder.findAll({ page: 1, limit: 20 });

      expect(result.total).toBe(5);
      expect(result.data).toHaveLength(2);
      expect(result.pages).toBe(1);
    });

    it('filters by status', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [{ count: '1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 1, status: 'open' }] });

      await WorkOrder.findAll({ status: 'open' });

      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('wo.status = $1'),
        expect.arrayContaining(['open'])
      );
    });
  });
});
