const { User, Company } = require('../models');

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Please fill in all fields.' });
    }

    const user = await User.findOne({ 
      where: { email },
      include: [{ model: Company }]
    });
    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const name = email.split('@')[0];
    const displayName = name.charAt(0).toUpperCase() + name.slice(1);

    let parsedPermissions = null;
    if (user.permissions) {
      try {
        parsedPermissions = JSON.parse(user.permissions);
      } catch (e) {
        parsedPermissions = [];
      }
    }

    res.json({
      success: true,
      user: {
        name: displayName,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
        companyName: user.Company ? user.Company.name : null,
        permissions: parsedPermissions
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) {
      return res.status(400).json({ error: 'Please provide both email and new password.' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json({ error: 'Email address not registered.' });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password reset successfully!'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
