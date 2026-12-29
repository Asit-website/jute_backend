const db = require('../models');

const { Buyer, Customer, Cutter, Fabricator, Finisher, Printer, Supplier, RawMaterial, Unit, Company } = db;

// ==========================================
// INITIAL DATA FOR SEEDING
// ==========================================

const initialCompanys = [
  {
    name: 'R Kumar & Company',
    email: 'admin@rkumar.co.in',
    phone: '+91 98765 43210',
    address: '123 Industrial Area, Mumbai, Maharashtra',
    gstin: '27ABCDE1234F1Z5'
  }
];

const initialBuyers = [
  { name: 'ABC Exports', contactPerson: 'John Doe', email: 'john@abcexports.com', phone: '+91 98765 43211', address: 'Mumbai, Maharashtra' },
  { name: 'Global Textiles', contactPerson: 'Sarah Smith', email: 'sarah@globaltextiles.com', phone: '+91 98765 43212', address: 'Delhi, India' },
  { name: 'Asia Fabrics', contactPerson: 'Raj Kumar', email: 'raj@asiafabrics.com', phone: '+91 98765 43213', address: 'Ahmedabad, Gujarat' }
];

const initialCustomers = [
  { name: 'Rajesh Garments', contactPerson: 'Rajesh Patel', email: 'rajesh@rajeshgarments.com', phone: '+91 98765 43220', address: 'Surat, Gujarat' },
  { name: 'Shree Cotton Mills', contactPerson: 'Vikram Singh', email: 'vikram@shreecotton.com', phone: '+91 98765 43221', address: 'Madurai, Tamil Nadu' },
  { name: 'Quality Wear', contactPerson: 'Priya Sharma', email: 'priya@qualitywear.com', phone: '+91 98765 43222', address: 'Bangalore, Karnataka' }
];

const initialCutters = [
  { name: 'In-House Cutting', contactPerson: 'Amit Sharma', email: 'amit@cutter.com', phone: '+91 98765 43230', address: 'Mumbai, Maharashtra' },
  { name: 'External Cutter 1', contactPerson: 'Ramesh Patil', email: 'ramesh@external.com', phone: '+91 98765 43231', address: 'Nashik, Maharashtra' }
];

const initialFabricators = [
  { name: 'In-House Fabrication', contactPerson: 'Ramesh Kumar', email: 'fabrication@inhouse.com', phone: '+91 98765 43240', address: 'Mumbai, Maharashtra' },
  { name: 'External Fabricator', contactPerson: 'Suresh Mehta', email: 'suresh@externalfab.com', phone: '+91 98765 43241', address: 'Surat, Gujarat' }
];

const initialFinishers = [
  { name: 'In-House Finishing', contactPerson: 'Mahesh Desai', email: 'mahesh@finishing.com', phone: '+91 98765 43250', address: 'Mumbai, Maharashtra' },
  { name: 'External Finisher 1', contactPerson: 'Ganesh Pawar', email: 'ganesh@externalfinish.com', phone: '+91 98765 43251', address: 'Nagpur, Maharashtra' }
];

const initialPrinters = [
  { name: 'In-House Printing', contactPerson: 'Vishal Reddy', email: 'vishal@printing.com', phone: '+91 98765 43260', address: 'Mumbai, Maharashtra' },
  { name: 'External Printer 1', contactPerson: 'Anil Joshi', email: 'anil@externalprint.com', phone: '+91 98765 43261', address: 'Jaipur, Rajasthan' }
];

const initialSuppliers = [
  { name: 'Raw Material Supplier 1', contactPerson: 'Kiran Reddy', email: 'kiran@rawmaterial.com', phone: '+91 98765 43270', address: 'Hyderabad, Telangana' },
  { name: 'Raw Material Supplier 2', contactPerson: 'Ravi Shankar', email: 'ravi@rawmaterial2.com', phone: '+91 98765 43271', address: 'Chennai, Tamil Nadu' }
];

const initialRawMaterials = [
  { name: 'Jute Fiber', type: 'Fiber', defaultSupplier: 'Raw Material Supplier 1' },
  { name: 'Jute Yarn', type: 'Yarn', defaultSupplier: 'Raw Material Supplier 2' },
  { name: 'Jute Sack Cloth', type: 'Fabric', defaultSupplier: 'Raw Material Supplier 1' }
];

const initialUnits = [
  { name: 'Kilogram', code: 'KG', symbol: 'kg' },
  { name: 'Meter', code: 'MTR', symbol: 'm' },
  { name: 'Piece', code: 'PCS', symbol: 'pcs' },
  { name: 'Bag', code: 'BAG', symbol: 'bag' },
  { name: 'Roll', code: 'ROL', symbol: 'roll' }
];

// ==========================================
// SEED FUNCTION - Only seed if data is empty
// ==========================================

async function seedInitialData() {
  console.log('Starting database seeding...');

  try {
    // Check if any data already exists - if so, skip seeding
    const companyCount = await Company.count();
    if (companyCount > 0) {
      console.log('Data already exists. Skipping seeding.');
      return;
    }

    // Seed Units
    console.log('Seeding Units...');
    await Unit.bulkCreate(initialUnits);
    console.log('  Units seeded successfully!');

    // Seed Companies
    console.log('Seeding Companies...');
    await Company.bulkCreate(initialCompanys);
    console.log('  Companies seeded successfully!');

    // Seed Buyers
    console.log('Seeding Buyers...');
    await Buyer.bulkCreate(initialBuyers);
    console.log('  Buyers seeded successfully!');

    // Seed Customers
    console.log('Seeding Customers...');
    await Customer.bulkCreate(initialCustomers);
    console.log('  Customers seeded successfully!');

    // Seed Cutters
    console.log('Seeding Cutters...');
    await Cutter.bulkCreate(initialCutters);
    console.log('  Cutters seeded successfully!');

    // Seed Fabricators
    console.log('Seeding Fabricators...');
    await Fabricator.bulkCreate(initialFabricators);
    console.log('  Fabricators seeded successfully!');

    // Seed Finishers
    console.log('Seeding Finishers...');
    await Finisher.bulkCreate(initialFinishers);
    console.log('  Finishers seeded successfully!');

    // Seed Printers
    console.log('Seeding Printers...');
    await Printer.bulkCreate(initialPrinters);
    console.log('  Printers seeded successfully!');

    // Seed Suppliers
    console.log('Seeding Suppliers...');
    await Supplier.bulkCreate(initialSuppliers);
    console.log('  Suppliers seeded successfully!');

    // Seed Raw Materials
    console.log('Seeding Raw Materials...');
    await RawMaterial.bulkCreate(initialRawMaterials);
    console.log('  Raw Materials seeded successfully!');

    console.log('Database seeding completed successfully!');

  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

module.exports = { seedInitialData };
