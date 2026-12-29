const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
require('dotenv').config();

const { ensureDatabaseExists, sequelize } = require('./config/database');
const { ensureDefaultAdmin } = require('./config/adminSetup');
// const { seedInitialData } = require('./config/seed');
const authController = require('./controllers/authController');

const app = express();
const PORT = process.env.PORT || 5001;
const APP_URL = process.env.APP_URL || 'http://localhost:5001';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Allow all origins so local, frontend, and deployed clients can access the API.
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-email'],
  optionsSuccessStatus: 200
}));

// Parse JSON request bodies
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Ensure uploads folder exists and serve statically
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}
app.use('/uploads', express.static(uploadsDir));

app.get('/', (req, res) => {
  res.json({
    name: 'JuteCRM Backend',
    status: 'ok',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  });
});

app.get('/api', (req, res) => {
  res.json({
    name: 'JuteCRM Backend API',
    status: 'ok',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'jutecrm-backend',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Multer Storage Configuration for bill uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// Upload Endpoint
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded.' });
  }
  const fileUrl = `${APP_URL}/uploads/${req.file.filename}`;
  res.json({ filename: req.file.filename, url: fileUrl });
});

// Public Auth Endpoints
app.post('/api/login', authController.login);
app.post('/api/reset-password', authController.resetPassword);

// Public: companies (name + logo) shown on the login page, no auth needed
const companyController = require('./controllers/companyController');
app.get('/api/companies/public', companyController.getPublic);

// Register routers
const dbRoutes = require('./routes/dbRoutes');
const masterRoutes = require('./routes/masterRoutes');

app.use('/api', dbRoutes);
app.use('/api/masters', masterRoutes);


// Database connection & Server Boot
async function startServer() {
  try {
    // 1. Check & Auto-Create Database if not present
    await ensureDatabaseExists();

    // 2. Authenticate connection
    await sequelize.authenticate();
    console.log('Database connected successfully.');

    // 3. Sync Models — alter: true adds new columns/tables without dropping data.
    // FK constraint errors are non-fatal — tables already exist with correct structure.
    // If the bulk sync fails, fall back to syncing each model individually
    // so that new tables are not silently skipped.
    try {
      await sequelize.sync();
      console.log('Sequelize models synchronized.');
    } catch (syncErr) {
      const fkErrorCodes = ['ER_FK_DUP_NAME', 'ER_CANT_CREATE_TABLE', 'ER_FK_INCOMPATIBLE_COLUMNS'];
      const isFkError = (
        (syncErr.original && fkErrorCodes.includes(syncErr.original.code)) ||
        (syncErr.parent && fkErrorCodes.includes(syncErr.parent.code)) ||
        (syncErr.message && (syncErr.message.includes('Foreign key') || syncErr.message.includes('foreign key')))
      );
      if (isFkError) {
        console.warn('Sync warning (non-fatal): FK constraint issue during bulk alter. Syncing each model individually...');
        // Individually sync every registered model so new tables are always created
        for (const modelName of Object.keys(sequelize.models)) {
          try {
            await sequelize.models[modelName].sync({ alter: true });
          } catch (individualErr) {
            console.warn(`  Sync skip: ${modelName} — ${individualErr.message}`);
          }
        }
        console.log('Individual model sync complete.');
      } else {
        throw syncErr;
      }
    }

    // 4. Ensure at least one admin user exists
    await ensureDefaultAdmin();

    // 5. Seed initial data (if needed)
    // await seedInitialData();

    // 6. Start Express server
    app.listen(PORT, () => {
      console.log(`JuteCRM backend server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Database connection failed. Express server could not start:', err);
    process.exit(1);
  }
}

startServer();
