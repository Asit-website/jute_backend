const express = require('express');
const router = express.Router();
const { authenticateUser } = require('../middleware/auth');

const buyerController = require('../controllers/buyerController');
const customerController = require('../controllers/customerController');
const cutterController = require('../controllers/cutterController');
const fabricatorController = require('../controllers/fabricatorController');
const finisherController = require('../controllers/finisherController');
const printerController = require('../controllers/printerController');
const supplierController = require('../controllers/supplierController');
const materialController = require('../controllers/materialController');
const unitController = require('../controllers/unitController');
const companyController = require('../controllers/companyController');
const userController = require('../controllers/userController');
const accessoriesController = require('../controllers/accessoriesController');

router.use(authenticateUser);

// Company Management (Superadmin only)
router.get('/companies', companyController.getAll);
router.post('/companies', companyController.create);
router.put('/companies/:id', companyController.update);
router.delete('/companies/:id', companyController.delete);

// User Management (Admin only)
router.get('/users', userController.getAll);
router.post('/users', userController.create);
router.put('/users/:id', userController.update);
router.delete('/users/:id', userController.delete);

// Helper to bind CRUD routes dynamically
const bindRoutes = (basePath, controller) => {
  router.get(`/${basePath}`, controller.getAll);
  router.post(`/${basePath}`, controller.create);
  router.put(`/${basePath}/:id`, controller.update);
  router.delete(`/${basePath}/:id`, controller.delete);
};

bindRoutes('buyers', buyerController);
bindRoutes('customers', customerController);
bindRoutes('cutters', cutterController);
bindRoutes('fabricators', fabricatorController);
bindRoutes('finishers', finisherController);
bindRoutes('printers', printerController);
bindRoutes('suppliers', supplierController);
bindRoutes('materials', materialController);
bindRoutes('units', unitController);
bindRoutes('accessories', accessoriesController);

module.exports = router;
