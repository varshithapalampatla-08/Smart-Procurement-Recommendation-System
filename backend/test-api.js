const http = require('http');

const PORT = 5001;
const BASE_URL = `http://localhost:${PORT}`;

function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', (e) => reject(e));

    if (postData) {
      req.write(JSON.stringify(postData));
    }
    req.end();
  });
}

async function runTests() {
  console.log('Starting API Verification Tests...');
  
  try {
    // 1. Check Root Endpoint
    const root = await makeRequest({
      hostname: '127.0.0.1',
      port: PORT,
      path: '/',
      method: 'GET'
    });
    console.log('✓ Root Endpoint Check:', root.status === 200 ? 'PASS' : 'FAIL');

    // 2. Fetch Vendors as Executive
    const vendors = await makeRequest({
      hostname: '127.0.0.1',
      port: PORT,
      path: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/vendors',
      method: 'GET',
      headers: {
        'x-user-role': 'Procurement Executive',
        'x-user-id': 'usr_exec'
      }
    });
    console.log('✓ Fetch Vendors Check:', vendors.status === 200 && Array.isArray(vendors.data) ? `PASS (${vendors.data.length} vendors found)` : 'FAIL');

    // 3. Test RBAC - Unauthorized Audit Log access for Executive
    const unauthorizedAudit = await makeRequest({
      hostname: '127.0.0.1',
      port: PORT,
      path: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/audit-logs',
      method: 'GET',
      headers: {
        'x-user-role': 'Procurement Executive',
        'x-user-id': 'usr_exec'
      }
    });
    console.log('✓ RBAC Security Check (Executive blocked from Audits):', unauthorizedAudit.status === 403 ? 'PASS' : 'FAIL');

    // 4. Run Recommendation Engine for Microprocessor (M001)
    const recResult = await makeRequest({
      hostname: '127.0.0.1',
      port: PORT,
      path: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/recommendations',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': 'Procurement Manager',
        'x-user-id': 'usr_mgr'
      }
    }, { materialId: 'M001', quantity: 500 });
    
    console.log('✓ Recommendation Engine Scoring Check:', 
      recResult.status === 200 && recResult.data.recommendedVendor ? 
      `PASS (Recommended Vendor: ${recResult.data.recommendedVendor.vendorName}, Score: ${recResult.data.recommendedVendor.score})` : 
      'FAIL'
    );
    if (recResult.data.recommendations) {
      console.log('  Rankings:');
      recResult.data.recommendations.forEach((r, idx) => {
        console.log(`    Rank ${idx+1}: ${r.vendorName} - Score: ${r.score} (Price: ${r.priceScore}, Deliv: ${r.deliveryScore}, Qual: ${r.qualityScore})`);
      });
    }

    // 5. Fetch Analytics Dashboard Stats
    const analytics = await makeRequest({
      hostname: '127.0.0.1',
      port: PORT,
      path: '/sap/opu/odata/sap/ZPROCUREMENT_SRV/analytics',
      method: 'GET',
      headers: {
        'x-user-role': 'Procurement Manager',
        'x-user-id': 'usr_mgr'
      }
    });
    console.log('✓ Analytics Dashboard Check:', 
      analytics.status === 200 && analytics.data.kpis ? 
      `PASS (Total Volume: $${analytics.data.kpis.procurementVolume}, Savings: $${analytics.data.costSavings})` : 
      'FAIL'
    );

    console.log('API verification completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('API verification failed with error:', err.message);
    console.log('Make sure the backend server is running before executing tests.');
    process.exit(1);
  }
}

runTests();
