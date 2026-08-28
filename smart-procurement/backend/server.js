const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5001;

// Enable CORS for frontend development server
app.use(cors({
  origin: '*', // Allow all origins for testing/development simplicity
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'x-user-role', 'x-user-id']
}));

app.use(express.json());

// Log incoming API calls to server terminal with simulated SAP ABAP & HANA output
app.use((req, res, next) => {
  const time = new Date().toISOString();
  const wp = `DIA_${String(Math.floor(Math.random() * 10)).padStart(3, '0')}`;
  const table = req.path.includes('vendors') ? 'ZVENDORS' :
                req.path.includes('materials') ? 'ZMATERIALS' :
                req.path.includes('purchases') ? 'ZPURCHASES' :
                req.path.includes('recommendations') ? 'ZRECOMMEND_V' :
                req.path.includes('analytics') ? 'ZANALYTICS_V' : 'ZSYSTEM_LOG';

  console.log(`\x1b[36m[${time}] [SAP NetWeaver - ABAP WorkProcess ${wp}]\x1b[0m Executing RFC/OData call: ${req.method} ${req.path}`);
  if (req.method !== 'OPTIONS') {
    const queryTime = (Math.random() * 0.8 + 0.1).toFixed(2);
    console.log(`\x1b[32m[SAP HANA In-Memory DB]\x1b[0m Executing Column Store query on table "${table}" (Execution time: ${queryTime} ms)`);
  }
  next();
});

// Mount routes simulating SAP ABAP NetWeaver OData Gateway Services
app.use('/sap/opu/odata/sap/ZPROCUREMENT_SRV', routes);

// Base status endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'Running',
    name: 'Smart Procurement Recommendation Engine API',
    version: '1.0.0',
    endpoints: {
      auth_login: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/auth/login',
      auth_session: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/auth/session',
      vendors: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/vendors',
      materials: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/materials',
      purchases: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/purchases',
      recommendations: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/recommendations',
      analytics: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/analytics',
      risks: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/risks',
      alerts: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/alerts',
      auditLogs: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/audit-logs'
    }
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`  Smart Procurement Recommendation Engine Backend API  `);
  console.log(`  Running on: http://localhost:${PORT}                 `);
  console.log(`=======================================================`);
});
