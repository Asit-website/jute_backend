const express = require('express');
const router = express.Router();
const dbController = require('../controllers/dbController');
const { authenticateUser } = require('../middleware/auth');

router.get('/db', authenticateUser, dbController.getDbState);
router.get('/db/:table', authenticateUser, dbController.getTableData);
router.post('/db/save', authenticateUser, dbController.saveDbState);

module.exports = router;
