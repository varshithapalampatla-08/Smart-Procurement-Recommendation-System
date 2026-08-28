const express = require('express');
const cors = require('cors');
const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 5001;

// Allow requests from the frontend dev server
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'x-user-role', 'x-user-id']
}));

app.use(express.json());

// Log every incoming request to the terminal
app.use((req, res, next) => {
  const time = new Date().toISOString();
  console.log(`[${time}] ${req.method} ${req.path}`);
  next();
});

// All API routes are mounted under this path.
// The OData-style prefix is kept for frontend compatibility.
app.use('/sap/opu/odata/sap/ZPROCUREMENT_SRV', routes);

// Health check / API index
app.get('/', (req, res) => {
  res.json({
    status: 'Running',
    name: 'Smart Procurement API',
    version: '1.0.0',
    note: 'This Node.js backend simulates an OData-style API. It is a prototype, not a live SAP system.',
    endpoints: {
      auth_login:      '/sap/opu/odata/sap/ZPROCUREMENT_SRV/auth/login',
      auth_session:    '/sap/opu/odata/sap/ZPROCUREMENT_SRV/auth/session',
      vendors:         '/sap/opu/odata/sap/ZPROCUREMENT_SRV/vendors',
      materials:       '/sap/opu/odata/sap/ZPROCUREMENT_SRV/materials',
      purchases:       '/sap/opu/odata/sap/ZPROCUREMENT_SRV/purchases',
      recommendations: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/recommendations',
      analytics:       '/sap/opu/odata/sap/ZPROCUREMENT_SRV/analytics',
      risks:           '/sap/opu/odata/sap/ZPROCUREMENT_SRV/risks',
      alerts:          '/sap/opu/odata/sap/ZPROCUREMENT_SRV/alerts',
      auditLogs:       '/sap/opu/odata/sap/ZPROCUREMENT_SRV/audit-logs'
    }
  });
});

app.listen(PORT, () => {
  console.log(`==============================================`);
  console.log(`  Smart Procurement API running on port ${PORT}  `);
  console.log(`==============================================`);
});
