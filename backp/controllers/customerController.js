const { Customer } = require('../models');

exports.getAll = async (req, res) => {
  try {
    const items = await Customer.findAll({ where: { companyId: req.user.companyId } });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const item = await Customer.create({ ...req.body, companyId: req.user.companyId });
    res.json(item);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    await Customer.update(req.body, { where: { id, companyId: req.user.companyId } });
    const updated = await Customer.findOne({ where: { id, companyId: req.user.companyId } });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    await Customer.destroy({ where: { id, companyId: req.user.companyId } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
