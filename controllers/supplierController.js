const { Supplier } = require('../models');

exports.getAll = async (req, res) => {
  try {
    const items = await Supplier.findAll({ where: { companyId: req.user.companyId } });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, gstin } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Supplier Name is required.' });
    }

    const normalize = (str) => (str || '').replace(/[\s\.]+/g, '').toLowerCase();
    const normName = normalize(name);
    const normGstin = normalize(gstin);

    const existing = await Supplier.findAll({ where: { companyId: req.user.companyId } });
    for (const s of existing) {
      if (normalize(s.name) === normName) {
        return res.status(400).json({ error: 'Supplier Name can not be same.' });
      }
      if (normGstin && normalize(s.gstin) === normGstin) {
        return res.status(400).json({ error: 'GSTIN can not be same.' });
      }
    }

    const item = await Supplier.create({ ...req.body, companyId: req.user.companyId });
    res.json(item);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, gstin } = req.body;

    const normalize = (str) => (str || '').replace(/[\s\.]+/g, '').toLowerCase();

    const existing = await Supplier.findAll({ where: { companyId: req.user.companyId } });

    if (name) {
      const normName = normalize(name);
      for (const s of existing) {
        if (String(s.id) !== String(id) && normalize(s.name) === normName) {
          return res.status(400).json({ error: 'Supplier Name can not be same.' });
        }
      }
    }

    if (gstin) {
      const normGstin = normalize(gstin);
      for (const s of existing) {
        if (String(s.id) !== String(id) && normalize(s.gstin) === normGstin) {
          return res.status(400).json({ error: 'GSTIN can not be same.' });
        }
      }
    }

    await Supplier.update(req.body, { where: { id, companyId: req.user.companyId } });
    const updated = await Supplier.findOne({ where: { id, companyId: req.user.companyId } });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    await Supplier.destroy({ where: { id, companyId: req.user.companyId } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
