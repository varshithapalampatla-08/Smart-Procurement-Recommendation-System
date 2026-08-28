const express = require('express');
const router = express.Router();
const db = require('./db');

// ---------------------------------------------------------------------------
// AUTHENTICATION MIDDLEWARE
// ---------------------------------------------------------------------------
// Checks the x-user-role request header and blocks access if the role is not
// in the allowed list. This is prototype-level auth — not production security.
function checkRole(allowedRoles) {
  return (req, res, next) => {
    const role = req.headers['x-user-role'] || 'Guest';
    const userId = req.headers['x-user-id'] || 'anonymous';

    req.user = { userId, role };

    if (allowedRoles.includes('*') || allowedRoles.includes(role)) {
      next();
    } else {
      db.logAudit(userId, role, 'UNAUTHORIZED_ACCESS', 'API',
        `Attempted to access restricted resource: ${req.originalUrl}`);
      res.status(403).json({
        error: 'Access Denied',
        message: `Your role (${role}) does not have permission to perform this action.`
      });
    }
  };
}

// ---------------------------------------------------------------------------
// USER CREDENTIALS
// ---------------------------------------------------------------------------
// Prototype-level user store. In a real system this would be a database query.
const CREDENTIALS = {
  'manager':      { password: 'password123', role: 'Procurement Manager',  userId: 'usr_mgr',  name: 'Varsh (Manager)'           },
  'executive':    { password: 'password123', role: 'Procurement Executive', userId: 'usr_exec', name: 'Jane Doe (Executive)'       },
  'vendor_admin': { password: 'password123', role: 'Vendor Administrator',  userId: 'usr_adm',  name: 'John Smith (Vendor Admin)'  }
};

// ---------------------------------------------------------------------------
// AUTH ROUTES
// ---------------------------------------------------------------------------

// Login — validates username and password, returns user info
router.post('/auth/login', (req, res) => {
  const { client, username, password, language } = req.body;

  // The client field is passed by the frontend for OData compatibility.
  // Client 100 is the only accepted value in this prototype.
  if (client !== '100') {
    db.logAudit('unknown', 'Guest', 'LOGIN_FAILED', 'Auth', `Invalid client: ${client}`);
    return res.status(400).json({
      error: 'Login Error',
      message: `Client ${client} is not valid. Use client 100.`
    });
  }

  const user = CREDENTIALS[username?.toLowerCase()];
  if (!user || user.password !== password) {
    db.logAudit(username || 'unknown', 'Guest', 'LOGIN_FAILED', 'Auth',
      `Failed login attempt for user: ${username}`);
    return res.status(401).json({
      error: 'Login Error',
      message: 'Invalid username or password.'
    });
  }

  db.logAudit(user.userId, user.role, 'LOGIN', 'Auth', `User logged in successfully`);
  res.json({
    success: true,
    user: {
      userId:   user.userId,
      role:     user.role,
      name:     user.name,
      client:   client,
      language: language || 'EN'
    }
  });
});

// Session — kept for backward compatibility with the frontend role switcher
router.post('/auth/session', (req, res) => {
  const { role, userId } = req.body;
  const validRoles = ['Procurement Manager', 'Procurement Executive', 'Vendor Administrator'];

  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }

  const mappedUser = Object.values(CREDENTIALS).find(c => c.role === role);
  db.logAudit(userId, role, 'ROLE_SWITCH', 'Auth', `Role context switched to ${role}`);
  res.json({
    success: true,
    user: {
      userId,
      role,
      name:     mappedUser ? mappedUser.name : role,
      client:   '100',
      language: 'EN'
    }
  });
});

// ---------------------------------------------------------------------------
// VENDOR ROUTES
// ---------------------------------------------------------------------------
// Managers and Vendor Admins can read/write. Executives are read-only.

router.get('/vendors', checkRole(['Procurement Manager', 'Procurement Executive', 'Vendor Administrator']), (req, res) => {
  res.json(db.getAll('vendors'));
});

router.post('/vendors', checkRole(['Procurement Manager', 'Vendor Administrator']), (req, res) => {
  const { name, contactName, phone, email, location, status } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and Email are required.' });
  }
  const vendor = db.insert('vendors', { name, contactName, phone, email, location, status: status || 'Active' }, req.user);
  res.status(201).json(vendor);
});

router.put('/vendors/:id', checkRole(['Procurement Manager', 'Vendor Administrator']), (req, res) => {
  const vendor = db.update('vendors', req.params.id, req.body, req.user);
  if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
  res.json(vendor);
});

router.delete('/vendors/:id', checkRole(['Procurement Manager', 'Vendor Administrator']), (req, res) => {
  const success = db.delete('vendors', req.params.id, req.user);
  if (!success) return res.status(404).json({ error: 'Vendor not found' });
  res.json({ success: true, message: 'Vendor deleted.' });
});

// ---------------------------------------------------------------------------
// MATERIAL ROUTES
// ---------------------------------------------------------------------------
// Only Managers can write. Executives are read-only.

router.get('/materials', checkRole(['Procurement Manager', 'Procurement Executive']), (req, res) => {
  res.json(db.getAll('materials'));
});

router.post('/materials', checkRole(['Procurement Manager']), (req, res) => {
  const { name, category, uom } = req.body;
  if (!name || !category || !uom) {
    return res.status(400).json({ error: 'Name, Category, and Unit of Measure are required.' });
  }
  const material = db.insert('materials', { name, category, uom }, req.user);
  res.status(201).json(material);
});

router.put('/materials/:id', checkRole(['Procurement Manager']), (req, res) => {
  const material = db.update('materials', req.params.id, req.body, req.user);
  if (!material) return res.status(404).json({ error: 'Material not found' });
  res.json(material);
});

router.delete('/materials/:id', checkRole(['Procurement Manager']), (req, res) => {
  const success = db.delete('materials', req.params.id, req.user);
  if (!success) return res.status(404).json({ error: 'Material not found' });
  res.json({ success: true, message: 'Material deleted.' });
});

// ---------------------------------------------------------------------------
// PURCHASE ROUTES
// ---------------------------------------------------------------------------

// Get all purchases, enriched with vendor and material names
router.get('/purchases', checkRole(['Procurement Manager', 'Procurement Executive']), (req, res) => {
  const purchases  = db.getAll('purchases');
  const vendors    = db.getAll('vendors');
  const materials  = db.getAll('materials');

  const enriched = purchases.map(p => {
    const vendor   = vendors.find(v => v.id === p.vendorId);
    const material = materials.find(m => m.id === p.materialId);
    return {
      ...p,
      vendorName:   vendor   ? vendor.name   : 'Unknown Vendor',
      materialName: material ? material.name : 'Unknown Material',
      uom:          material ? material.uom  : ''
    };
  });

  res.json(enriched.reverse()); // most recent first
});

// Record a new purchase and automatically check business-rule alerts
router.post('/purchases', checkRole(['Procurement Manager', 'Procurement Executive']), (req, res) => {
  const { vendorId, materialId, quantity, unitPrice, deliveryDays, qualityRating, purchaseDate } = req.body;

  if (!vendorId || !materialId || !quantity || !unitPrice || !deliveryDays || !qualityRating) {
    return res.status(400).json({ error: 'All purchase fields are required.' });
  }

  const vendor = db.getById('vendors', vendorId);
  if (!vendor || vendor.status !== 'Active') {
    return res.status(400).json({ error: 'Vendor is invalid or inactive.' });
  }

  const material = db.getById('materials', materialId);
  if (!material) {
    return res.status(400).json({ error: 'Material not found.' });
  }

  const newPurchase = db.insert('purchases', {
    vendorId,
    materialId,
    quantity:      Number(quantity),
    unitPrice:     Number(unitPrice),
    deliveryDays:  Number(deliveryDays),
    qualityRating: Number(qualityRating),
    purchaseDate:  purchaseDate || new Date().toISOString().split('T')[0]
  }, req.user);

  // Check business-rule thresholds and create alerts if needed
  checkAlertThresholds(newPurchase, vendor.name, material.name);

  res.status(201).json(newPurchase);
});

// ---------------------------------------------------------------------------
// ALERT THRESHOLD CHECKS
// ---------------------------------------------------------------------------
// These are business rules — not machine learning. Each rule has a fixed
// threshold. If the threshold is crossed, an alert record is created.
function checkAlertThresholds(purchase, vendorName, materialName) {
  // Rule 1: Quality rating <= 2 out of 5 triggers a High severity alert
  if (purchase.qualityRating <= 2) {
    db.insert('alerts', {
      vendorId:  purchase.vendorId,
      alertType: 'Quality Defect',
      severity:  'High',
      message:   `${vendorName} received a quality rating of ${purchase.qualityRating}/5 on order ${purchase.id} for ${materialName}.`,
      date:      purchase.purchaseDate,
      resolved:  false
    });
  }

  // Rule 2: Delivery exceeding 10 days triggers a Medium severity alert
  if (purchase.deliveryDays > 10) {
    db.insert('alerts', {
      vendorId:  purchase.vendorId,
      alertType: 'Delivery Delay',
      severity:  'Medium',
      message:   `${vendorName} took ${purchase.deliveryDays} days to deliver order ${purchase.id} for ${materialName} (threshold: 10 days).`,
      date:      purchase.purchaseDate,
      resolved:  false
    });
  }

  // Rule 3: Price increase > 20% vs historical average triggers a Low severity alert
  const history = db.getAll('purchases').filter(
    p => p.vendorId === purchase.vendorId && p.materialId === purchase.materialId && p.id !== purchase.id
  );
  if (history.length > 0) {
    const avgPrice  = history.reduce((sum, h) => sum + h.unitPrice, 0) / history.length;
    const pctChange = ((purchase.unitPrice - avgPrice) / avgPrice) * 100;
    if (pctChange > 20) {
      db.insert('alerts', {
        vendorId:  purchase.vendorId,
        alertType: 'Price Increase',
        severity:  'Low',
        message:   `Unit price for ${materialName} from ${vendorName} rose by ${pctChange.toFixed(1)}% ($${purchase.unitPrice.toFixed(2)} vs historical avg $${avgPrice.toFixed(2)}).`,
        date:      purchase.purchaseDate,
        resolved:  false
      });
    }
  }
}

// ---------------------------------------------------------------------------
// RECOMMENDATION ENGINE
// ---------------------------------------------------------------------------
// Ranks active vendors for a given material using a weighted scoring formula:
//   Price Score    (40%) — lower average price relative to the cheapest vendor = higher score
//   Delivery Score (30%) — faster average delivery relative to the fastest vendor = higher score
//   Quality Score  (30%) — higher average quality rating = higher score
//
// After the base weighted score is computed, a small rule-based trend adjustment
// is applied based on whether the vendor's price or delivery time is improving
// or worsening over their recorded history.
router.post('/recommendations', checkRole(['Procurement Manager', 'Procurement Executive']), (req, res) => {
  const { materialId, quantity } = req.body;
  if (!materialId || !quantity) {
    return res.status(400).json({ error: 'Material ID and Quantity are required.' });
  }

  const activeVendors = db.getAll('vendors').filter(v => v.status === 'Active');
  const purchases     = db.getAll('purchases').filter(p => p.materialId === materialId);

  // No purchase history — return all active vendors with a neutral default score
  if (purchases.length === 0) {
    return res.json({
      materialId,
      message: 'No purchase history for this material. Showing active vendors with default scores.',
      recommendations: activeVendors.map(v => ({
        vendorId:      v.id,
        vendorName:    v.name,
        location:      v.location,
        score:         50,
        priceScore:    50,
        deliveryScore: 50,
        qualityScore:  50,
        details:       'No historical data available.'
      })),
      recommendedVendor: activeVendors[0]
        ? { vendorId: activeVendors[0].id, vendorName: activeVendors[0].name }
        : null
    });
  }

  // Aggregate purchase stats per vendor
  const vendorStats = {};
  purchases.forEach(p => {
    if (!vendorStats[p.vendorId]) {
      vendorStats[p.vendorId] = { prices: [], deliveries: [], ratings: [] };
    }
    vendorStats[p.vendorId].prices.push(p.unitPrice);
    vendorStats[p.vendorId].deliveries.push(p.deliveryDays);
    vendorStats[p.vendorId].ratings.push(p.qualityRating);
  });

  // Build a flat list of stats, but only for currently active vendors
  const activeVendorStats = [];
  Object.keys(vendorStats).forEach(vId => {
    const vendorObj = activeVendors.find(v => v.id === vId);
    if (!vendorObj) return; // skip inactive vendors

    const stats = vendorStats[vId];
    const avg = arr => arr.reduce((a, b) => a + b, 0) / arr.length;

    activeVendorStats.push({
      vendorId:      vId,
      vendorName:    vendorObj.name,
      location:      vendorObj.location,
      avgPrice:      avg(stats.prices),
      avgDelivery:   avg(stats.deliveries),
      avgRating:     avg(stats.ratings),
      // priceTrend: positive means price is rising, negative means falling
      priceTrend:    stats.prices.length > 1
        ? (stats.prices[stats.prices.length - 1] - stats.prices[0]) / stats.prices[0]
        : 0,
      // deliveryTrend: positive means delivery is getting slower, negative means faster
      deliveryTrend: stats.deliveries.length > 1
        ? stats.deliveries[stats.deliveries.length - 1] - stats.deliveries[0]
        : 0
    });
  });

  // No active vendors with history
  if (activeVendorStats.length === 0) {
    return res.json({
      materialId,
      message: 'No active vendors have supplied this material before. Showing active vendors with baseline scores.',
      recommendations: activeVendors.map(v => ({
        vendorId:      v.id,
        vendorName:    v.name,
        location:      v.location,
        score:         60,
        priceScore:    60,
        deliveryScore: 60,
        qualityScore:  60
      })),
      recommendedVendor: activeVendors[0]
        ? { vendorId: activeVendors[0].id, vendorName: activeVendors[0].name }
        : null
    });
  }

  // Benchmarks: find the best (lowest) price and fastest delivery across all candidates
  const minAvgPrice    = Math.min(...activeVendorStats.map(v => v.avgPrice));
  const minAvgDelivery = Math.min(...activeVendorStats.map(v => v.avgDelivery));

  // Score each vendor
  const rankedVendors = activeVendorStats.map(v => {
    // Price score (40%): vendor with the lowest average price gets 100; others are scaled proportionally
    const priceScore = (minAvgPrice / v.avgPrice) * 100;

    // Delivery score (30%): 10-point penalty per day slower than the fastest vendor
    const deliveryScore = Math.max(0, 100 - (v.avgDelivery - minAvgDelivery) * 10);

    // Quality score (30%): average rating out of 5, scaled to 0–100
    const qualityScore = (v.avgRating / 5) * 100;

    // Base weighted score
    const baseScore = (priceScore * 0.40) + (deliveryScore * 0.30) + (qualityScore * 0.30);

    // Rule-based trend adjustment: small bonus or penalty based on recent performance direction.
    // This uses simple comparisons — not machine learning.
    let trendAdjustment = 0;
    if (v.priceTrend > 0.1)      trendAdjustment -= 3; // price rising >10%: penalty
    else if (v.priceTrend < -0.1) trendAdjustment += 2; // price falling >10%: bonus
    if (v.deliveryTrend > 2)      trendAdjustment -= 4; // delivery slowing >2 days: penalty
    else if (v.deliveryTrend < -2) trendAdjustment += 2; // delivery speeding up: bonus

    const finalScore = Math.min(100, Math.max(0, Math.round(baseScore + trendAdjustment)));

    return {
      vendorId:        v.vendorId,
      vendorName:      v.vendorName,
      location:        v.location,
      avgPrice:        v.avgPrice,
      avgDelivery:     v.avgDelivery,
      avgRating:       v.avgRating,
      priceScore:      Math.round(priceScore),
      deliveryScore:   Math.round(deliveryScore),
      qualityScore:    Math.round(qualityScore),
      trendAdjustment,
      score:           finalScore,
      riskLevel:       getRiskLevel(v.avgRating, v.avgDelivery)
    };
  });

  // Sort highest score first
  rankedVendors.sort((a, b) => b.score - a.score);

  db.logAudit(req.user.userId, req.user.role, 'RECOMMENDATION', 'Engine',
    `Ran vendor recommendation for material ${materialId} (qty: ${quantity}). Top: ${rankedVendors[0].vendorName}`);

  res.json({
    materialId,
    quantity,
    recommendedVendor: rankedVendors[0],
    recommendations:   rankedVendors,
    alternates:        rankedVendors.slice(1, 3)
  });
});

// Determine vendor risk level based on average quality and average delivery days
function getRiskLevel(avgRating, avgDelivery) {
  if (avgRating < 3.0 || avgDelivery > 10) return 'Red';
  if (avgRating < 4.0 || avgDelivery > 5)  return 'Yellow';
  return 'Green';
}

// ---------------------------------------------------------------------------
// VENDOR RISK ASSESSMENT
// ---------------------------------------------------------------------------
// Computes a risk classification (Red/Yellow/Green) for each vendor based on:
//   - Quality rating average
//   - Delivery time average
//   - Price volatility (coefficient of variation)
//   - Open high/medium severity alerts
//   - Vendor status (Active/Inactive)
router.get('/risks', checkRole(['Procurement Manager', 'Procurement Executive']), (req, res) => {
  const vendors   = db.getAll('vendors');
  const purchases = db.getAll('purchases');
  const alerts    = db.getAll('alerts');

  const riskAssessment = vendors.map(vendor => {
    const vPurchases = purchases.filter(p => p.vendorId === vendor.id);
    const vAlerts    = alerts.filter(a => a.vendorId === vendor.id && !a.resolved);

    let avgRating      = 5;
    let avgDelivery    = 0;
    let priceVolatility = 0;
    let delayRate      = 0;

    if (vPurchases.length > 0) {
      avgRating   = vPurchases.reduce((sum, p) => sum + p.qualityRating, 0) / vPurchases.length;
      avgDelivery = vPurchases.reduce((sum, p) => sum + p.deliveryDays, 0)  / vPurchases.length;

      // Price volatility: coefficient of variation (std dev / mean)
      const avgPrice     = vPurchases.reduce((sum, p) => sum + p.unitPrice, 0) / vPurchases.length;
      const variance     = vPurchases.reduce((sum, p) => sum + Math.pow(p.unitPrice - avgPrice, 2), 0) / vPurchases.length;
      priceVolatility    = avgPrice > 0 ? (Math.sqrt(variance) / avgPrice) * 100 : 0;

      // Delay rate: percentage of orders that took more than 6 days
      delayRate = (vPurchases.filter(p => p.deliveryDays > 6).length / vPurchases.length) * 100;
    }

    // Classify risk level using business-rule thresholds
    let riskLevel   = 'Green';
    const riskReasons = [];

    if (vendor.status === 'Inactive') {
      riskLevel = 'Red';
      riskReasons.push('Vendor is inactive');
    } else {
      if (avgRating < 3.0) {
        riskLevel = 'Red';
        riskReasons.push('Average quality rating below 3.0');
      } else if (avgRating < 4.0) {
        if (riskLevel !== 'Red') riskLevel = 'Yellow';
        riskReasons.push('Average quality rating below 4.0');
      }

      if (avgDelivery > 10) {
        riskLevel = 'Red';
        riskReasons.push('Average delivery exceeds 10 days');
      } else if (avgDelivery > 6) {
        if (riskLevel !== 'Red') riskLevel = 'Yellow';
        riskReasons.push('Average delivery exceeds 6 days');
      }

      if (priceVolatility > 20) {
        if (riskLevel !== 'Red') riskLevel = 'Yellow';
        riskReasons.push('Price volatility above 20%');
      }

      const highAlerts = vAlerts.filter(a => a.severity === 'High');
      const medAlerts  = vAlerts.filter(a => a.severity === 'Medium');

      if (highAlerts.length > 0) {
        riskLevel = 'Red';
        riskReasons.push(`${highAlerts.length} unresolved high severity alert(s)`);
      } else if (medAlerts.length > 0 && riskLevel !== 'Red') {
        riskLevel = 'Yellow';
        riskReasons.push(`${medAlerts.length} unresolved medium severity alert(s)`);
      }
    }

    if (riskReasons.length === 0) {
      riskReasons.push('No issues detected. Quality, delivery, and pricing are within acceptable thresholds.');
    }

    return {
      vendorId:               vendor.id,
      vendorName:             vendor.name,
      location:               vendor.location,
      status:                 vendor.status,
      avgQualityRating:       parseFloat(avgRating.toFixed(2)),
      avgDeliveryDays:        parseFloat(avgDelivery.toFixed(1)),
      priceVolatilityPercent: parseFloat(priceVolatility.toFixed(1)),
      delayRatePercent:       parseFloat(delayRate.toFixed(1)),
      activeAlertsCount:      vAlerts.length,
      riskLevel,
      riskReasons
    };
  });

  res.json(riskAssessment);
});

// ---------------------------------------------------------------------------
// ALERT ROUTES
// ---------------------------------------------------------------------------

// Get all alerts, enriched with vendor names
router.get('/alerts', checkRole(['Procurement Manager', 'Procurement Executive', 'Vendor Administrator']), (req, res) => {
  const alerts  = db.getAll('alerts');
  const vendors = db.getAll('vendors');

  const enriched = alerts.map(a => {
    const vendor = vendors.find(v => v.id === a.vendorId);
    return { ...a, vendorName: vendor ? vendor.name : 'Unknown Vendor' };
  });

  res.json(enriched.reverse()); // most recent first
});

// Mark an alert as resolved
router.put('/alerts/:id/resolve', checkRole(['Procurement Manager']), (req, res) => {
  const alert = db.update('alerts', req.params.id, { resolved: true }, req.user);
  if (!alert) return res.status(404).json({ error: 'Alert not found' });
  res.json(alert);
});

// ---------------------------------------------------------------------------
// ANALYTICS DASHBOARD
// ---------------------------------------------------------------------------
// Computes summary KPIs and chart data from the current purchase/vendor data.
// Note: the qualityTrends chart uses static demo data — it is not dynamically
// computed from purchases. All other values are calculated from live records.
router.get('/analytics', checkRole(['Procurement Manager', 'Procurement Executive']), (req, res) => {
  const vendors   = db.getAll('vendors');
  const materials = db.getAll('materials');
  const purchases = db.getAll('purchases');
  const alerts    = db.getAll('alerts');

  // --- KPIs ---
  const totalVendors   = vendors.length;
  const activeVendors  = vendors.filter(v => v.status === 'Active').length;
  const totalMaterials = materials.length;
  const totalVolume    = purchases.reduce((sum, p) => sum + p.quantity * p.unitPrice, 0);

  // Average quality rating scaled to 0–100 as a proxy vendor performance score
  const avgQuality       = purchases.length > 0
    ? purchases.reduce((sum, p) => sum + p.qualityRating, 0) / purchases.length
    : 5;
  const averageVendorScore = Math.round((avgQuality / 5) * 100);

  // Count vendors classified as high risk (Red)
  let highRiskVendors = 0;
  vendors.forEach(v => {
    const vPurchases = purchases.filter(p => p.vendorId === v.id);
    const vAlerts    = alerts.filter(a => a.vendorId === v.id && !a.resolved);
    const avgRating  = vPurchases.length > 0
      ? vPurchases.reduce((sum, p) => sum + p.qualityRating, 0) / vPurchases.length : 5;
    const avgDelivery = vPurchases.length > 0
      ? vPurchases.reduce((sum, p) => sum + p.deliveryDays, 0) / vPurchases.length : 0;
    if (v.status === 'Inactive' || avgRating < 3.0 || avgDelivery > 10 || vAlerts.some(a => a.severity === 'High')) {
      highRiskVendors++;
    }
  });

  // --- Chart data: spend per vendor ---
  const spendByVendor = vendors
    .map(v => ({
      name:  v.name,
      spend: Math.round(purchases.filter(p => p.vendorId === v.id).reduce((sum, p) => sum + p.quantity * p.unitPrice, 0))
    }))
    .filter(item => item.spend > 0)
    .sort((a, b) => b.spend - a.spend);

  // --- Chart data: average delivery time per vendor ---
  const deliveryTimeByVendor = vendors
    .map(v => {
      const vPurchases = purchases.filter(p => p.vendorId === v.id);
      const avgDays    = vPurchases.length > 0
        ? vPurchases.reduce((sum, p) => sum + p.deliveryDays, 0) / vPurchases.length : 0;
      return { name: v.name, deliveryTime: parseFloat(avgDays.toFixed(1)) };
    })
    .filter(item => item.deliveryTime > 0);

  // --- Chart data: quality rating trends by month ---
  // This is static demo data representing the four seed vendors over four months.
  // It is not dynamically computed from the purchase records.
  const qualityTrends = [
    { month: 'Jan 2026', V001: 5.0, V002: 4.0, V003: 4.0, V004: 5.0 },
    { month: 'Feb 2026', V001: 4.5, V002: 4.0, V003: 4.0, V004: 5.0 },
    { month: 'Mar 2026', V001: 5.0, V002: 4.0, V003: 3.5, V004: 5.0 },
    { month: 'Apr 2026', V001: 5.0, V002: 4.0, V003: 3.0, V004: 5.0 }
  ];

  // --- Cost savings estimate ---
  // Savings per purchase = (highest price paid for that material - price actually paid) * quantity
  let totalSavings = 0;
  purchases.forEach(p => {
    const sameMaterial = purchases.filter(x => x.materialId === p.materialId);
    const maxPrice     = Math.max(...sameMaterial.map(x => x.unitPrice));
    totalSavings      += (maxPrice - p.unitPrice) * p.quantity;
  });

  res.json({
    kpis: {
      totalVendors,
      activeVendors,
      totalMaterials,
      procurementVolume:  parseFloat(totalVolume.toFixed(2)),
      averageVendorScore,
      highRiskVendors
    },
    spendByVendor,
    deliveryTimeByVendor,
    qualityTrends,
    costSavings: parseFloat(totalSavings.toFixed(2))
  });
});

// ---------------------------------------------------------------------------
// PROCUREMENT INSIGHTS
// ---------------------------------------------------------------------------
// Generates plain-language observations by applying rule-based checks to the
// purchase data. These are not AI-generated — each insight is produced by a
// specific condition checked against the historical records.
router.get('/insights', checkRole(['Procurement Manager', 'Procurement Executive']), (req, res) => {
  const vendors   = db.getAll('vendors').filter(v => v.status === 'Active');
  const materials = db.getAll('materials');
  const purchases = db.getAll('purchases');
  const alerts    = db.getAll('alerts').filter(a => !a.resolved);

  const insights = [];

  // Insight 1: Best-performing vendor per material (by average quality rating)
  materials.forEach(mat => {
    const matPurchases = purchases.filter(p => p.materialId === mat.id);
    if (matPurchases.length < 3) return;

    const vendorAverages = {};
    matPurchases.forEach(p => {
      if (!vendorAverages[p.vendorId]) vendorAverages[p.vendorId] = { total: 0, count: 0 };
      vendorAverages[p.vendorId].total += p.qualityRating;
      vendorAverages[p.vendorId].count++;
    });

    let bestVendorId   = null;
    let highestRating  = 0;
    Object.keys(vendorAverages).forEach(vId => {
      const avg = vendorAverages[vId].total / vendorAverages[vId].count;
      if (avg > highestRating) { highestRating = avg; bestVendorId = vId; }
    });

    const bestVendor = vendors.find(v => v.id === bestVendorId);
    if (bestVendor) {
      insights.push({
        type:     'Recommendation',
        severity: 'Low',
        title:    `Best Vendor for ${mat.name}`,
        message:  `${bestVendor.name} has the highest average quality rating (${highestRating.toFixed(1)}/5) for ${mat.name} based on purchase history.`
      });
    }
  });

  // Insight 2: Declining quality trend (recent 2 purchases vs earlier history)
  vendors.forEach(v => {
    const vPurchases = purchases
      .filter(p => p.vendorId === v.id)
      .sort((a, b) => new Date(a.purchaseDate) - new Date(b.purchaseDate));
    if (vPurchases.length < 4) return;

    const recent       = vPurchases.slice(-2);
    const past         = vPurchases.slice(0, -2);
    const recentAvg    = recent.reduce((s, p) => s + p.qualityRating, 0) / 2;
    const pastAvg      = past.reduce((s, p) => s + p.qualityRating, 0) / past.length;

    if (recentAvg < pastAvg - 1.0) {
      insights.push({
        type:     'Declining Performance',
        severity: 'High',
        title:    `${v.name} — Quality Drop`,
        message:  `${v.name}'s recent quality average (${recentAvg.toFixed(1)}/5) is more than 1 point below their historical average (${pastAvg.toFixed(1)}/5).`
      });
    }
  });

  // Insight 3: Significant price increase from first to latest purchase
  vendors.forEach(v => {
    const vPurchases = purchases
      .filter(p => p.vendorId === v.id)
      .sort((a, b) => new Date(a.purchaseDate) - new Date(b.purchaseDate));
    if (vPurchases.length < 3) return;

    const firstPrice = vPurchases[0].unitPrice;
    const lastPrice  = vPurchases[vPurchases.length - 1].unitPrice;
    const pctIncrease = ((lastPrice - firstPrice) / firstPrice) * 100;

    if (pctIncrease > 15) {
      const mat = materials.find(m => m.id === vPurchases[vPurchases.length - 1].materialId);
      insights.push({
        type:     'Cost Inflation',
        severity: 'Medium',
        title:    `Price Increase from ${v.name}`,
        message:  `Prices for ${mat ? mat.name : 'materials'} from ${v.name} have risen by ${pctIncrease.toFixed(1)}% since the first recorded purchase. Consider requesting alternative quotes.`
      });
    }
  });

  // Insight 4: Suggest an alternate vendor when a high-severity alert exists
  const highAlerts = alerts.filter(a => a.severity === 'High');
  highAlerts.forEach(alert => {
    const vendor = vendors.find(v => v.id === alert.vendorId);
    if (!vendor) return;

    const affected = purchases.filter(p => p.vendorId === vendor.id);
    if (affected.length === 0) return;

    const matId     = affected[0].materialId;
    const mat       = materials.find(m => m.id === matId);
    const altPurchase = purchases.find(p => p.materialId === matId && p.vendorId !== vendor.id);
    const altVendor   = altPurchase ? vendors.find(v => v.id === altPurchase.vendorId) : null;

    if (altVendor) {
      insights.push({
        type:     'Risk Mitigation',
        severity: 'High',
        title:    `Alternate Vendor for ${vendor.name}`,
        message:  `${vendor.name} has an unresolved high severity alert. Consider routing ${mat ? mat.name : 'orders'} to ${altVendor.name} as an alternative.`
      });
    }
  });

  // Default message when no conditions trigger
  if (insights.length === 0) {
    insights.push({
      type:     'General',
      severity: 'Low',
      title:    'All Vendors Meeting Targets',
      message:  'No quality drops, delivery delays, or price spikes detected. All vendors are within acceptable thresholds.'
    });
  }

  res.json(insights);
});

// ---------------------------------------------------------------------------
// AUDIT LOG ROUTE
// ---------------------------------------------------------------------------
// Returns all audit entries, most recent first. Manager only.
router.get('/audit-logs', checkRole(['Procurement Manager']), (req, res) => {
  res.json(db.getAll('auditLogs').reverse());
});

module.exports = router;
