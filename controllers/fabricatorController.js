const { Fabricator } = require('../models');

exports.getAll = async (req, res) => {
  try {
    const items = await Fabricator.findAll({ where: { companyId: req.user.companyId } });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, gstin } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Fabricator Name is required.' });
    }

    const normalize = (str) => (str || '').replace(/[\s\.]+/g, '').toLowerCase();
    const normName = normalize(name);
    const normGstin = normalize(gstin);

    const existing = await Fabricator.findAll({ where: { companyId: req.user.companyId } });
    for (const f of existing) {
      if (normalize(f.name) === normName) {
        return res.status(400).json({ error: 'Fabricator Name can not be same.' });
      }
      if (normGstin && normalize(f.gstin) === normGstin) {
        return res.status(400).json({ error: 'GSTIN can not be same.' });
      }
    }

    const item = await Fabricator.create({ ...req.body, companyId: req.user.companyId });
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

    const existing = await Fabricator.findAll({ where: { companyId: req.user.companyId } });

    if (name) {
      const normName = normalize(name);
      for (const f of existing) {
        if (String(f.id) !== String(id) && normalize(f.name) === normName) {
          return res.status(400).json({ error: 'Fabricator Name can not be same.' });
        }
      }
    }

    if (gstin) {
      const normGstin = normalize(gstin);
      for (const f of existing) {
        if (String(f.id) !== String(id) && normalize(f.gstin) === normGstin) {
          return res.status(400).json({ error: 'GSTIN can not be same.' });
        }
      }
    }

    await Fabricator.update(req.body, { where: { id, companyId: req.user.companyId } });
    const updated = await Fabricator.findOne({ where: { id, companyId: req.user.companyId } });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    await Fabricator.destroy({ where: { id, companyId: req.user.companyId } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
