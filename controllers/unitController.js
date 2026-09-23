const { Unit } = require('../models');

exports.getAll = async (req, res) => {
  try {
    const items = await Unit.findAll({ where: { companyId: req.user.companyId } });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, unitName } = req.body;
    if (!name || !unitName) {
      return res.status(400).json({ error: 'Unit Code and Unit Name are required.' });
    }

    const normalize = (str) => (str || '').replace(/[\s\.]+/g, '').toLowerCase();
    const normName = normalize(name);
    const normUnitName = normalize(unitName);

    const existing = await Unit.findAll({ where: { companyId: req.user.companyId } });
    for (const u of existing) {
      if (normalize(u.name) === normName) {
        return res.status(400).json({ error: 'Unit Code can not be same.' });
      }
      if (normalize(u.unitName) === normUnitName) {
        return res.status(400).json({ error: 'Unit Name can not be same.' });
      }
    }

    const item = await Unit.create({ ...req.body, companyId: req.user.companyId });
    res.json(item);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, unitName } = req.body;

    const normalize = (str) => (str || '').replace(/[\s\.]+/g, '').toLowerCase();

    const existing = await Unit.findAll({ where: { companyId: req.user.companyId } });

    if (name) {
      const normName = normalize(name);
      for (const u of existing) {
        if (String(u.id) !== String(id) && normalize(u.name) === normName) {
          return res.status(400).json({ error: 'Unit Code can not be same.' });
        }
      }
    }

    if (unitName) {
      const normUnitName = normalize(unitName);
      for (const u of existing) {
        if (String(u.id) !== String(id) && normalize(u.unitName) === normUnitName) {
          return res.status(400).json({ error: 'Unit Name can not be same.' });
        }
      }
    }

    await Unit.update(req.body, { where: { id, companyId: req.user.companyId } });
    const updated = await Unit.findOne({ where: { id, companyId: req.user.companyId } });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    await Unit.destroy({ where: { id, companyId: req.user.companyId } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
