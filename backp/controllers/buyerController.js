const { Buyer } = require('../models');

exports.getAll = async (req, res) => {
  try {
    const items = await Buyer.findAll({ where: { companyId: req.user.companyId } });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { name, taxRegNo } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Buyer Name is required.' });
    }

    const normalize = (str) => (str || '').replace(/[\s\.]+/g, '').toLowerCase();
    const normName = normalize(name);
    const normTaxReg = normalize(taxRegNo);

    const existing = await Buyer.findAll({ where: { companyId: req.user.companyId } });
    for (const b of existing) {
      if (normalize(b.name) === normName) {
        return res.status(400).json({ error: 'Buyer Name can not be same.' });
      }
      if (normTaxReg && normalize(b.taxRegNo) === normTaxReg) {
        return res.status(400).json({ error: 'Tax reg No can not be same.' });
      }
    }

    const item = await Buyer.create({ ...req.body, companyId: req.user.companyId });
    res.json(item);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, taxRegNo } = req.body;

    const normalize = (str) => (str || '').replace(/[\s\.]+/g, '').toLowerCase();

    const existing = await Buyer.findAll({ where: { companyId: req.user.companyId } });

    if (name) {
      const normName = normalize(name);
      for (const b of existing) {
        if (String(b.id) !== String(id) && normalize(b.name) === normName) {
          return res.status(400).json({ error: 'Buyer Name can not be same.' });
        }
      }
    }

    if (taxRegNo) {
      const normTaxReg = normalize(taxRegNo);
      for (const b of existing) {
        if (String(b.id) !== String(id) && normalize(b.taxRegNo) === normTaxReg) {
          return res.status(400).json({ error: 'Tax reg No can not be same.' });
        }
      }
    }

    await Buyer.update(req.body, { where: { id, companyId: req.user.companyId } });
    const updated = await Buyer.findOne({ where: { id, companyId: req.user.companyId } });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    await Buyer.destroy({ where: { id, companyId: req.user.companyId } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
