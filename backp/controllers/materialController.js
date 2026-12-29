const { RawMaterial } = require('../models');

exports.getAll = async (req, res) => {
  try {
    const items = await RawMaterial.findAll({ where: { companyId: req.user.companyId } });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, color } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Raw Material Name is required.' });
    }

    const normalize = (str) => (str || '').replace(/[\s\.]+/g, '').toLowerCase();
    const normName = normalize(name);
    const normColor = normalize(color);

    const existing = await RawMaterial.findAll({ where: { companyId: req.user.companyId } });
    for (const item of existing) {
      if (normalize(item.name) === normName && normalize(item.color) === normColor) {
        return res.status(400).json({ error: 'Raw Material Name and Color combination already exists.' });
      }
    }

    const item = await RawMaterial.create({ ...req.body, companyId: req.user.companyId });
    res.json(item);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, color } = req.body;

    const normalize = (str) => (str || '').replace(/[\s\.]+/g, '').toLowerCase();

    const existing = await RawMaterial.findAll({ where: { companyId: req.user.companyId } });

    if (name || color !== undefined) {
      // Find current item's values to fallback if one is not sent in update
      const current = await RawMaterial.findOne({ where: { id, companyId: req.user.companyId } });
      if (current) {
        const normName = normalize(name !== undefined ? name : current.name);
        const normColor = normalize(color !== undefined ? color : current.color);

        for (const item of existing) {
          if (String(item.id) !== String(id) && normalize(item.name) === normName && normalize(item.color) === normColor) {
            return res.status(400).json({ error: 'Raw Material Name and Color combination already exists.' });
          }
        }
      }
    }

    await RawMaterial.update(req.body, { where: { id, companyId: req.user.companyId } });
    const updated = await RawMaterial.findOne({ where: { id, companyId: req.user.companyId } });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    await RawMaterial.destroy({ where: { id, companyId: req.user.companyId } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
