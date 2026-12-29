const { sequelize } = require('../config/database');
const { Company, User } = require('../models');

// Public list for the login page — only id/name/logo of Active companies, no auth
exports.getPublic = async (req, res) => {
  try {
    const companies = await Company.findAll({
      where: { status: 'Active' },
      attributes: ['id', 'name', 'logo'],
      order: [['id', 'ASC']]
    });
    res.json(companies);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAll = async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied. Superadmin role required.' });
    }
    const companies = await Company.findAll();
    res.json(companies);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied. Superadmin role required.' });
    }

    const { name, email, password, phone, logo } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Please provide company name, admin email, and password.' });
    }

    // Check if email is already taken
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email address is already in use.' });
    }

    const existingCompany = await Company.findOne({ where: { email } });
    if (existingCompany) {
      return res.status(400).json({ error: 'Email address is already in use by a company.' });
    }

    // 1. Create Company
    const company = await Company.create({
      name,
      email,
      phone,
      logo: logo || null,
      status: 'Active'
    }, { transaction });

    // 2. Create associated Admin User
    await User.create({
      email,
      password,
      role: 'admin',
      companyId: company.id
    }, { transaction });

    await transaction.commit();
    res.json({ success: true, company });
  } catch (err) {
    await transaction.rollback();
    res.status(500).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied. Superadmin role required.' });
    }

    const { id } = req.params;
    const { name, email, password, phone, logo, status } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'Please provide company name and admin email.' });
    }

    const company = await Company.findByPk(id);
    if (!company) {
      return res.status(404).json({ error: 'Company not found.' });
    }

    // Check if new email is already in use by another user
    if (email !== company.email) {
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser && existingUser.companyId !== company.id) {
        return res.status(400).json({ error: 'Email address is already in use.' });
      }
    }

    // 1. Update Company details
    company.name = name;
    company.email = email;
    company.phone = phone;
    if (logo !== undefined) company.logo = logo || null;
    if (status) {
      company.status = status;
    }
    await company.save({ transaction });

    // 2. Update associated Admin User details
    const user = await User.findOne({ where: { companyId: company.id, role: 'admin' } });
    if (user) {
      user.email = email;
      if (password) {
        user.password = password;
      }
      await user.save({ transaction });
    }

    await transaction.commit();
    res.json({ success: true, company });
  } catch (err) {
    await transaction.rollback();
    res.status(500).json({ error: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    if (req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied. Superadmin role required.' });
    }

    const { id } = req.params;
    const company = await Company.findByPk(id);
    if (!company) {
      return res.status(404).json({ error: 'Company not found.' });
    }

    // Destroy the company record (DB cascades deletion to associated admin User record)
    await company.destroy();

    res.json({ success: true, message: 'Company and associated users deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

