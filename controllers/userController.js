const { User } = require('../models');

exports.getAll = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied. Admin role required.' });
    }
    const companyId = req.user.companyId;
    if (!companyId) {
      return res.status(400).json({ error: 'Company context required.' });
    }
    const users = await User.findAll({
      where: { companyId },
      attributes: ['id', 'name', 'email', 'role', 'permissions', 'createdAt']
    });
    // Filter out superadmins and the current user
    const filteredUsers = users.filter(u => u.role !== 'superadmin' && u.id !== req.user.id);
    
    // Parse permissions before sending
    const parsedUsers = filteredUsers.map(u => {
      const userObj = u.toJSON();
      if (userObj.permissions) {
        try {
          userObj.permissions = JSON.parse(userObj.permissions);
        } catch (e) {
          userObj.permissions = [];
        }
      } else {
        userObj.permissions = [];
      }
      return userObj;
    });
    res.json(parsedUsers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied. Admin role required.' });
    }

    const { name, email, password, role, permissions } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    // Check if email already in use
    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(400).json({ error: 'Email is already in use.' });
    }

    const newUser = await User.create({
      name: name || '',
      email,
      password,
      role: role || 'user',
      companyId: req.user.companyId,
      permissions: permissions ? JSON.stringify(permissions) : null
    });

    res.json({
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      permissions: permissions || []
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied. Admin role required.' });
    }

    const { id } = req.params;
    const { name, email, password, role, permissions } = req.body;

    const user = await User.findOne({ where: { id, companyId: req.user.companyId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (name) {
      user.name = name;
    }

    if (email && email !== user.email) {
      const existing = await User.findOne({ where: { email } });
      if (existing && existing.id !== user.id) {
        return res.status(400).json({ error: 'Email is already in use.' });
      }
      user.email = email;
    }

    if (password) {
      user.password = password;
    }
    
    // Only allow setting permissions / roles for other users, not self
    if (user.id !== req.user.id) {
      if (role) user.role = role;
      if (permissions !== undefined) {
        user.permissions = permissions ? JSON.stringify(permissions) : null;
      }
    }

    await user.save();
    
    let parsedPermissions = [];
    if (user.permissions) {
      try {
        parsedPermissions = JSON.parse(user.permissions);
      } catch (e) {
        parsedPermissions = [];
      }
    }

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      permissions: parsedPermissions
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.delete = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Access denied. Admin role required.' });
    }

    const { id } = req.params;
    if (Number(id) === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete your own account.' });
    }

    const user = await User.findOne({ where: { id, companyId: req.user.companyId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    await user.destroy();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
