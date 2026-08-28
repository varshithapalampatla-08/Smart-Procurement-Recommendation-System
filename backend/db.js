const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = path.join(__dirname, 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const FILES = {
  vendors: path.join(DATA_DIR, 'vendors.json'),
  materials: path.join(DATA_DIR, 'materials.json'),
  purchases: path.join(DATA_DIR, 'purchases.json'),
  auditLogs: path.join(DATA_DIR, 'audit_logs.json'),
  alerts: path.join(DATA_DIR, 'alerts.json')
};

// Initial Data Seed
const SEED_DATA = {
  vendors: [
    { id: 'V001', name: 'Apex Industrial Solutions', contactName: 'Hans Becker', phone: '+49 89 123456', email: 'h.becker@apex-industrial.de', location: 'Munich, Germany', status: 'Active' },
    { id: 'V002', name: 'Global Logistics & Parts', contactName: 'Sarah Connor', phone: '+1 312 555 0199', email: 'sconnor@global-parts.com', location: 'Chicago, USA', status: 'Active' },
    { id: 'V003', name: 'Shenzhen Precision Components', contactName: 'Wei Chen', phone: '+86 755 8888 9999', email: 'w.chen@sz-precision.cn', location: 'Shenzhen, China', status: 'Active' },
    { id: 'V004', name: 'Reliable Supply Corp', contactName: 'Kenji Sato', phone: '+81 3 5555 6666', email: 'k.sato@reliable-supply.co.jp', location: 'Tokyo, Japan', status: 'Active' },
    { id: 'V005', name: 'EuroParts GmbH', contactName: 'Dieter Meyer', phone: '+49 711 765432', email: 'd.meyer@europarts.de', location: 'Stuttgart, Germany', status: 'Inactive' },
    { id: 'V006', name: 'Alpha Manufacturing', contactName: 'John Doe', phone: '+1 617 555 9012', email: 'j.doe@alphamanufacturing.com', location: 'Boston, USA', status: 'Active' }
  ],
  materials: [
    { id: 'M001', name: 'Microprocessor Core X1', category: 'Electronics', uom: 'PC' },
    { id: 'M002', name: 'Steel Sheet Grade A', category: 'Raw Materials', uom: 'KG' },
    { id: 'M003', name: 'Copper Wire 2.5mm', category: 'Raw Materials', uom: 'M' },
    { id: 'M004', name: 'Recycled Cardboard Box', category: 'Packaging', uom: 'PC' },
    { id: 'M005', name: 'Lithium Ion Battery Cell', category: 'Electronics', uom: 'PC' }
  ],
  purchases: [
    // Microprocessor Core X1 (M001) Transactions
    { id: 'P001', vendorId: 'V001', materialId: 'M001', quantity: 500, unitPrice: 45.00, deliveryDays: 2, qualityRating: 5, purchaseDate: '2026-01-10' },
    { id: 'P002', vendorId: 'V002', materialId: 'M001', quantity: 500, unitPrice: 38.00, deliveryDays: 5, qualityRating: 4, purchaseDate: '2026-01-15' },
    { id: 'P003', vendorId: 'V003', materialId: 'M001', quantity: 500, unitPrice: 28.00, deliveryDays: 14, qualityRating: 4, purchaseDate: '2026-01-20' },
    { id: 'P004', vendorId: 'V004', materialId: 'M001', quantity: 500, unitPrice: 42.00, deliveryDays: 3, qualityRating: 5, purchaseDate: '2026-02-05' },
    { id: 'P005', vendorId: 'V006', materialId: 'M001', quantity: 500, unitPrice: 34.00, deliveryDays: 8, qualityRating: 2, purchaseDate: '2026-02-12' },
    { id: 'P006', vendorId: 'V001', materialId: 'M001', quantity: 1000, unitPrice: 43.00, deliveryDays: 3, qualityRating: 5, purchaseDate: '2026-03-01' },
    { id: 'P007', vendorId: 'V002', materialId: 'M001', quantity: 1000, unitPrice: 37.00, deliveryDays: 6, qualityRating: 4, purchaseDate: '2026-03-10' },
    { id: 'P008', vendorId: 'V003', materialId: 'M001', quantity: 1000, unitPrice: 27.00, deliveryDays: 15, qualityRating: 3, purchaseDate: '2026-03-15' },
    { id: 'P009', vendorId: 'V004', materialId: 'M001', quantity: 1000, unitPrice: 41.00, deliveryDays: 3, qualityRating: 5, purchaseDate: '2026-04-05' },
    { id: 'P010', vendorId: 'V006', materialId: 'M001', quantity: 800, unitPrice: 35.50, deliveryDays: 7, qualityRating: 3, purchaseDate: '2026-04-18' },

    // Steel Sheet Grade A (M002) Transactions
    { id: 'P011', vendorId: 'V001', materialId: 'M002', quantity: 2000, unitPrice: 4.50, deliveryDays: 4, qualityRating: 5, purchaseDate: '2026-01-22' },
    { id: 'P012', vendorId: 'V002', materialId: 'M002', quantity: 2000, unitPrice: 4.10, deliveryDays: 6, qualityRating: 4, purchaseDate: '2026-02-01' },
    { id: 'P013', vendorId: 'V003', materialId: 'M002', quantity: 3000, unitPrice: 3.20, deliveryDays: 12, qualityRating: 4, purchaseDate: '2026-02-15' },
    { id: 'P014', vendorId: 'V001', materialId: 'M002', quantity: 2000, unitPrice: 4.45, deliveryDays: 3, qualityRating: 5, purchaseDate: '2026-03-22' },
    { id: 'P015', vendorId: 'V003', materialId: 'M002', quantity: 4000, unitPrice: 3.50, deliveryDays: 18, qualityRating: 3, purchaseDate: '2026-04-02' }, // Delivery Delay Alert Trigger!
    { id: 'P016', vendorId: 'V006', materialId: 'M002', quantity: 1500, unitPrice: 3.90, deliveryDays: 4, qualityRating: 2, purchaseDate: '2026-04-20' }, // Quality Alert Trigger!

    // Copper Wire 2.5mm (M003) Transactions
    { id: 'P017', vendorId: 'V002', materialId: 'M003', quantity: 1500, unitPrice: 12.00, deliveryDays: 5, qualityRating: 4, purchaseDate: '2026-02-28' },
    { id: 'P018', vendorId: 'V004', materialId: 'M003', quantity: 1500, unitPrice: 13.50, deliveryDays: 2, qualityRating: 5, purchaseDate: '2026-03-05' },
    { id: 'P019', vendorId: 'V003', materialId: 'M003', quantity: 2000, unitPrice: 9.80, deliveryDays: 11, qualityRating: 4, purchaseDate: '2026-03-12' },
    { id: 'P020', vendorId: 'V002', materialId: 'M003', quantity: 1500, unitPrice: 14.50, deliveryDays: 6, qualityRating: 4, purchaseDate: '2026-04-10' }, // Price Spike Alert!

    // Recycled Cardboard Box (M004) Transactions
    { id: 'P021', vendorId: 'V002', materialId: 'M004', quantity: 5000, unitPrice: 0.85, deliveryDays: 7, qualityRating: 4, purchaseDate: '2026-03-25' },
    { id: 'P022', vendorId: 'V003', materialId: 'M004', quantity: 8000, unitPrice: 0.60, deliveryDays: 10, qualityRating: 4, purchaseDate: '2026-04-05' },

    // Lithium Ion Battery Cell (M005) Transactions
    { id: 'P023', vendorId: 'V001', materialId: 'M005', quantity: 1000, unitPrice: 15.00, deliveryDays: 3, qualityRating: 5, purchaseDate: '2026-03-30' },
    { id: 'P024', vendorId: 'V004', materialId: 'M005', quantity: 1000, unitPrice: 14.80, deliveryDays: 4, qualityRating: 5, purchaseDate: '2026-04-12' }
  ],
  auditLogs: [
    { id: 'A001', timestamp: '2026-04-20T10:15:30Z', userId: 'usr_mgr', userRole: 'Procurement Manager', action: 'CREATE', entity: 'Material', details: 'Added Lithium Ion Battery Cell (M005)' },
    { id: 'A002', timestamp: '2026-04-20T11:00:12Z', userId: 'usr_adm', userRole: 'Vendor Administrator', action: 'UPDATE', entity: 'Vendor', details: 'Deactivated EuroParts GmbH (V005) due to vendor audit failure.' }
  ],
  alerts: [
    { id: 'AL001', vendorId: 'V003', alertType: 'Delivery Delay', severity: 'Medium', message: 'Average delivery days for Shenzhen Precision (V003) on Steel Sheet M002 has increased to 18 days (target < 7 days).', date: '2026-04-02', resolved: false },
    { id: 'AL002', vendorId: 'V006', alertType: 'Quality Defect', severity: 'High', message: 'Alpha Manufacturing (V006) received a Quality Rating of 2/5 for purchase P016.', date: '2026-04-20', resolved: false },
    { id: 'AL003', vendorId: 'V002', alertType: 'Price Increase', severity: 'Low', message: 'Price for Copper Wire M003 spike of +20.8% detected in recent purchase P020 ($14.50 vs avg $12.00).', date: '2026-04-10', resolved: false }
  ]
};

// Database helper
class DB {
  constructor() {
    this.data = {};
    this.init();
  }

  init() {
    Object.keys(FILES).forEach(key => {
      const filePath = FILES[key];
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify(SEED_DATA[key] || [], null, 2));
      }
      this.data[key] = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    });
  }

  save(key) {
    fs.writeFileSync(FILES[key], JSON.stringify(this.data[key], null, 2));
  }

  // Generic CRUD
  getAll(table) {
    return this.data[table];
  }

  getById(table, id) {
    return this.data[table].find(item => item.id === id);
  }

  insert(table, item, userSession = {}) {
    const newId = item.id || (table === 'vendors' ? `V${String(this.data[table].length + 1).padStart(3, '0')}` : 
                              table === 'materials' ? `M${String(this.data[table].length + 1).padStart(3, '0')}` : 
                              table === 'purchases' ? `P${String(this.data[table].length + 1).padStart(3, '0')}` : 
                              uuidv4());
    const newItem = { ...item, id: newId };
    this.data[table].push(newItem);
    this.save(table);

    // Logging
    if (table !== 'auditLogs' && table !== 'alerts') {
      this.logAudit(
        userSession.userId || 'system',
        userSession.userRole || 'System',
        'CREATE',
        table.charAt(0).toUpperCase() + table.slice(1, -1),
        `Created record with ID ${newId}: ${newItem.name || newItem.id}`
      );
    }

    return newItem;
  }

  update(table, id, updates, userSession = {}) {
    const index = this.data[table].findIndex(item => item.id === id);
    if (index === -1) return null;

    this.data[table][index] = { ...this.data[table][index], ...updates };
    this.save(table);

    // Logging
    if (table !== 'auditLogs' && table !== 'alerts') {
      this.logAudit(
        userSession.userId || 'system',
        userSession.userRole || 'System',
        'UPDATE',
        table.charAt(0).toUpperCase() + table.slice(1, -1),
        `Updated record with ID ${id}`
      );
    }

    return this.data[table][index];
  }

  delete(table, id, userSession = {}) {
    const index = this.data[table].findIndex(item => item.id === id);
    if (index === -1) return false;

    const removed = this.data[table].splice(index, 1)[0];
    this.save(table);

    // Logging
    if (table !== 'auditLogs' && table !== 'alerts') {
      this.logAudit(
        userSession.userId || 'system',
        userSession.userRole || 'System',
        'DELETE',
        table.charAt(0).toUpperCase() + table.slice(1, -1),
        `Deleted record with ID ${id}: ${removed.name || removed.id}`
      );
    }

    return true;
  }

  logAudit(userId, userRole, action, entity, details) {
    const log = {
      id: `A${String(this.data.auditLogs.length + 1).padStart(3, '0')}`,
      timestamp: new Date().toISOString(),
      userId,
      userRole,
      action,
      entity,
      details
    };
    this.data.auditLogs.push(log);
    this.save('auditLogs');
    return log;
  }
}

module.exports = new DB();
