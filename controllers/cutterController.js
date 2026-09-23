const { Cutter } = require('../models');

exports.getAll = async (req, res) => {
  try {
    const items = await Cutter.findAll({ where: { companyId: req.user.companyId } });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, gstin } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Cutter Name is required.' });
    }

    const normalize = (str) => (str || '').replace(/[\s\.]+/g, '').toLowerCase();
    const normName = normalize(name);
    const normGstin = normalize(gstin);

    const existing = await Cutter.findAll({ where: { companyId: req.user.companyId } });
    for (const c of existing) {
      if (normalize(c.name) === normName) {
        return res.status(400).json({ error: 'Cutter Name can not be same.' });
      }
      if (normGstin && normalize(c.gstin) === normGstin) {
        return res.status(400).json({ error: 'GSTIN can not be same.' });
      }
    }

    const item = await Cutter.create({ ...req.body, companyId: req.user.companyId });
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

    const existing = await Cutter.findAll({ where: { companyId: req.user.companyId } });

    if (name) {
      const normName = normalize(name);
      for (const c of existing) {
        if (String(c.id) !== String(id) && normalize(c.name) === normName) {
          return res.status(400).json({ error: 'Cutter Name can not be same.' });
        }
      }
    }

    if (gstin) {
      const normGstin = normalize(gstin);
      for (const c of existing) {
        if (String(c.id) !== String(id) && normalize(c.gstin) === normGstin) {
          return res.status(400).json({ error: 'GSTIN can not be same.' });
        }
      }
    }

    await Cutter.update(req.body, { where: { id, companyId: req.user.companyId } });
    const updated = await Cutter.findOne({ where: { id, companyId: req.user.companyId } });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    await Cutter.destroy({ where: { id, companyId: req.user.companyId } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
