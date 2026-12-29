const Buyer = require('./Buyer');
const Customer = require('./Customer');
const Cutter = require('./Cutter');
const Fabricator = require('./Fabricator');
const Finisher = require('./Finisher');
const Printer = require('./Printer');
const Supplier = require('./Supplier');
const RawMaterial = require('./RawMaterial');
const Unit = require('./Unit');
const Company = require('./Company');
const User = require('./User');

const PI = require('./PI');
const PIProduct = require('./PIProduct');
const PO = require('./PO');
const POItem = require('./POItem');
const Receipt = require('./Receipt');
const ReceiptItem = require('./ReceiptItem');
const Cutting = require('./Cutting');
const CuttingItem = require('./CuttingItem');

const Accessory = require('./Accessory');
const AccessoryPO = require('./AccessoryPO');
const AccessoryPOItem = require('./AccessoryPOItem');
const AccessoryReceipt = require('./AccessoryReceipt');
const AccessoryReceiptItem = require('./AccessoryReceiptItem');

const PrinterIssue = require('./PrinterIssue');
const PrinterReceive = require('./PrinterReceive');
const StitcherIssue = require('./StitcherIssue');
const StitcherReceive = require('./StitcherReceive');
const Finishing = require('./Finishing');
const Shipment = require('./Shipment');

// ==========================================
// ASSOCIATIONS
// ==========================================

Company.hasMany(User, { foreignKey: 'companyId', onDelete: 'CASCADE' });
User.belongsTo(Company, { foreignKey: 'companyId' });

PI.hasMany(PIProduct, { as: 'products', foreignKey: 'piId', onDelete: 'CASCADE' });
PIProduct.belongsTo(PI, { foreignKey: 'piId' });

PO.hasMany(POItem, { as: 'items', foreignKey: 'poId', onDelete: 'CASCADE' });
POItem.belongsTo(PO, { foreignKey: 'poId' });

Receipt.hasMany(ReceiptItem, { as: 'items', foreignKey: 'receiptId', onDelete: 'CASCADE' });
ReceiptItem.belongsTo(Receipt, { foreignKey: 'receiptId' });

Cutting.hasMany(CuttingItem, { as: 'items', foreignKey: 'cuttingId', onDelete: 'CASCADE' });
CuttingItem.belongsTo(Cutting, { foreignKey: 'cuttingId' });

AccessoryPO.hasMany(AccessoryPOItem, { as: 'items', foreignKey: 'poId', onDelete: 'CASCADE' });
AccessoryPOItem.belongsTo(AccessoryPO, { foreignKey: 'poId' });

AccessoryReceipt.hasMany(AccessoryReceiptItem, { as: 'items', foreignKey: 'receiptId', onDelete: 'CASCADE' });
AccessoryReceiptItem.belongsTo(AccessoryReceipt, { foreignKey: 'receiptId' });

// Ensure exact lowercase table names across all environments (Linux case-sensitivity fix)
const tableMapping = {
  Buyer: 'buyers',
  Customer: 'customers',
  Cutter: 'cutters',
  Fabricator: 'fabricators',
  Finisher: 'finishers',
  Printer: 'printers',
  Supplier: 'suppliers',
  RawMaterial: 'rawmaterials',
  Unit: 'units',
  Company: 'companies',
  User: 'users',
  PI: 'pis',
  PIProduct: 'piproducts',
  PO: 'pos',
  POItem: 'poitems',
  Receipt: 'receipts',
  ReceiptItem: 'receiptitems',
  Cutting: 'cuttings',
  CuttingItem: 'cuttingitems',
  Accessory: 'accessories',
  AccessoryPO: 'accessorypos',
  AccessoryPOItem: 'accessorypoitems',
  AccessoryReceipt: 'accessoryreceipts',
  AccessoryReceiptItem: 'accessoryreceiptitems',
  PrinterIssue: 'printerissues',
  PrinterReceive: 'printerreceives',
  StitcherIssue: 'stitcherissues',
  StitcherReceive: 'stitcherreceives',
  Finishing: 'finishings',
  Shipment: 'shipments'
};

const allModels = {
  Buyer, Customer, Cutter, Fabricator, Finisher, Printer, Supplier, RawMaterial, Unit, Company, User,
  PI, PIProduct, PO, POItem, Receipt, ReceiptItem, Cutting, CuttingItem,
  Accessory, AccessoryPO, AccessoryPOItem, AccessoryReceipt, AccessoryReceiptItem,
  PrinterIssue, PrinterReceive, StitcherIssue, StitcherReceive, Finishing, Shipment
};

for (const [name, tbl] of Object.entries(tableMapping)) {
  if (allModels[name]) {
    allModels[name].tableName = tbl;
  }
}

module.exports = allModels;
