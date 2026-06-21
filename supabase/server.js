/**
 * Express.js Backend Server
 * Handles API requests and queries PostgreSQL database
 * Run with: node server.js
 */

const express = require('express');
const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecretKey ? require('stripe')(stripeSecretKey) : null;

const app = express();
const PORT = process.env.PORT || 3000;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error('JWT_SECRET is required. Refusing to start insecurely.');
  process.exit(1);
}

if (!stripeSecretKey) {
  console.warn('STRIPE_SECRET_KEY not set. Stripe card payments are disabled.');
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' }
});

const paymentLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many payment requests. Please slow down.' }
});

// Middleware
// Webhook endpoint must have raw body - set before express.json()
app.post('/api/stripe/webhook', express.raw({type: 'application/json'}), async (req, res) => {
  if (!stripe || !STRIPE_WEBHOOK_SECRET) {
    return res.status(503).json({ error: 'Stripe webhook is not configured' });
  }

  const sig = req.headers['stripe-signature'];
  
  if (!sig) {
    return res.status(400).json({ error: 'Missing stripe-signature header' });
  }

  try {
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      STRIPE_WEBHOOK_SECRET
    );

    // Handle payment_intent.succeeded
    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object;
      const metadata = paymentIntent.metadata || {};
      const orderId = metadata.order_id;
      const amount = paymentIntent.amount_received / 100; // Convert cents to dollars

      if (!orderId) {
        console.warn('Payment succeeded but no order_id in metadata:', paymentIntent.id);
        return res.json({ received: true });
      }

      // Record payment in database
      try {
        const paymentId = `PAY-${paymentIntent.id}`;
        
        // Insert payment record
        await pool.query(
          `INSERT INTO payments (id, order_id, method, amount, payment_date, card_type, card_last4, voided, stripe_payment_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (stripe_payment_id) DO NOTHING`,
          [
            paymentId,
            orderId,
            'Stripe Card',
            amount,
            new Date(),
            paymentIntent.payment_method_details?.card?.brand?.toUpperCase() || 'Card',
            paymentIntent.payment_method_details?.card?.last4 || null,
            false,
            paymentIntent.id
          ]
        );

        // Update order payment_status and amount_paid
        await pool.query(
          `UPDATE orders 
           SET amount_paid = amount_paid + $1,
               payment_status = CASE 
                 WHEN (amount_paid + $1) > 0 THEN 'Partly Paid'
                 ELSE 'Unpaid'
               END,
               updated_at = NOW()
           WHERE id = $2`,
          [amount, orderId]
        );

        console.log(`✅ Payment recorded for order ${orderId}: $${amount}`);
      } catch (dbError) {
        console.error('Database error recording payment:', dbError);
      }
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook signature verification failed:', error.message);
    return res.status(400).json({ error: 'Webhook signature verification failed' });
  }
});

// Standard JSON middleware for other endpoints
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database connection pool
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'ams',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

// JWT Middleware
function verifyToken(req, res, next) {
  const token = req.headers['authorization']?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
}

function sanitizeString(value, maxLen = 255) {
  if (typeof value !== 'string') return null;
  return value.trim().replace(/[\u0000-\u001F\u007F]/g, '').slice(0, maxLen);
}

function parsePositiveInt(value) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function parseCurrencyAmount(value) {
  const amount = Number.parseFloat(value);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) return null;
  return Math.round(amount * 100) / 100;
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isAdmin(user) {
  return user?.role === 'Admin';
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ error: 'Insufficient permissions for this action' });
    }
    next();
  };
}

async function getOrderById(orderId) {
  return pool.query('SELECT id, location_id, amount_paid FROM orders WHERE id = $1', [orderId]);
}

async function enforceOrderAccess(req, res, next) {
  const orderId = parsePositiveInt(req.params.orderId || req.params.id || req.body.orderId);
  if (!orderId) {
    return res.status(400).json({ error: 'Invalid order id' });
  }

  try {
    const result = await getOrderById(orderId);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const order = result.rows[0];
    if (!isAdmin(req.user) && Number(order.location_id) !== Number(req.user.location_id)) {
      return res.status(403).json({ error: 'Insufficient permissions for this order' });
    }

    req.order = order;
    req.orderId = orderId;
    next();
  } catch (error) {
    return handleError(res, error, 'Failed to validate order access');
  }
}

function enforceLocationAccess(req, res, next) {
  const locationId = parsePositiveInt(req.body.location_id || req.query.locationId);
  if (!locationId) {
    return res.status(400).json({ error: 'Valid location_id is required' });
  }

  if (!isAdmin(req.user) && Number(locationId) !== Number(req.user.location_id)) {
    return res.status(403).json({ error: 'Insufficient permissions for this location' });
  }

  req.validatedLocationId = locationId;
  next();
}

// Error handler
function handleError(res, err, message = 'Database error') {
  console.error(`${message}:`, err);
  res.status(500).json({ error: message, details: err.message });
}

// ═══════════════════════════════════════════════════════════════════════════
// HEALTH CHECK
// ═══════════════════════════════════════════════════════════════════════════

app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ status: 'ok', timestamp: result.rows[0].now });
  } catch (error) {
    handleError(res, error, 'Health check failed');
  }
});

app.get('/api/config/public', (req, res) => {
  res.json({
    stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY || ''
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// AUTHENTICATION
// ═══════════════════════════════════════════════════════════════════════════

app.post('/api/auth/login', loginLimiter, async (req, res) => {
  const email = sanitizeString(req.body?.email, 320)?.toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password || !isValidEmail(email) || password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  try {
    const result = await pool.query(
      'SELECT id, email, first_name, last_name, role, location_id, password_hash FROM users WHERE email = $1 AND status = $2',
      [email.toLowerCase(), 'Active']
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        location_id: user.location_id
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        location_id: user.location_id
      }
    });
  } catch (error) {
    handleError(res, error, 'Login failed');
  }
});

app.get('/api/auth/me', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, email, first_name, last_name, role, location_id FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    handleError(res, error, 'Failed to get user profile');
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// LOCATIONS
// ═══════════════════════════════════════════════════════════════════════════

app.get('/api/locations', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, code, status FROM locations WHERE status = $1 ORDER BY name',
      ['Active']
    );
    res.json(result.rows);
  } catch (error) {
    handleError(res, error, 'Failed to fetch locations');
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// CUSTOMERS
// ═══════════════════════════════════════════════════════════════════════════

app.get('/api/customers', verifyToken, async (req, res) => {
  try {
    const locationId = parsePositiveInt(req.query?.locationId);
    let query = 'SELECT * FROM customers WHERE status = $1';
    const params = ['Active'];

    // Non-admin users are restricted to their location.
    if (req.user.role !== 'Admin') {
      query += ' AND location_id = $2';
      params.push(req.user.location_id);
    } else if (locationId) {
      query += ` AND location_id = $${params.length + 1}`;
      params.push(locationId);
    }

    query += ' ORDER BY last_name, first_name';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    handleError(res, error, 'Failed to fetch customers');
  }
});

app.get('/api/customers/search', verifyToken, async (req, res) => {
  try {
    const q = sanitizeString(req.query?.q, 100);
    const locationId = parsePositiveInt(req.query?.locationId);

    if (!q || q.length < 2) {
      return res.status(400).json({ error: 'Search query required' });
    }

    const searchTerm = `%${q}%`;
    let query = `
      SELECT * FROM customers 
      WHERE status = $1 
      AND (first_name ILIKE $2 OR last_name ILIKE $2 OR phone_mobile ILIKE $2 OR email ILIKE $2)
    `;
    const params = ['Active', searchTerm];

    if (req.user.role !== 'Admin') {
      query += ' AND location_id = $3';
      params.push(req.user.location_id);
    } else if (locationId) {
      query += ` AND location_id = $${params.length + 1}`;
      params.push(locationId);
    }

    query += ' ORDER BY last_name, first_name';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    handleError(res, error, 'Search failed');
  }
});

app.post('/api/customers', verifyToken, enforceLocationAccess, async (req, res) => {
  const first_name = sanitizeString(req.body?.first_name, 80);
  const last_name = sanitizeString(req.body?.last_name, 80);
  const phone_mobile = sanitizeString(req.body?.phone_mobile, 20);
  const email = sanitizeString(req.body?.email, 320);
  const location_id = req.validatedLocationId;
  const type = sanitizeString(req.body?.type, 30);
  const comm_pref = sanitizeString(req.body?.comm_pref, 30);

  if (!first_name || !last_name || !location_id) {
    return res.status(400).json({ error: 'first_name, last_name, and location_id required' });
  }

  if (email && !isValidEmail(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO customers (first_name, last_name, phone_mobile, email, location_id, type, comm_pref, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [first_name, last_name, phone_mobile || null, email || null, location_id, type || 'Regular', comm_pref || 'None', 'Active']
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    handleError(res, error, 'Failed to create customer');
  }
});

app.put('/api/customers/:id', verifyToken, async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  const updates = req.body;

  if (!id) {
    return res.status(400).json({ error: 'Invalid customer id' });
  }

  try {
    const customerResult = await pool.query('SELECT id, location_id FROM customers WHERE id = $1', [id]);
    if (customerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    if (!isAdmin(req.user) && Number(customerResult.rows[0].location_id) !== Number(req.user.location_id)) {
      return res.status(403).json({ error: 'Insufficient permissions for this customer' });
    }

    const fields = [];
    const values = [];
    let paramCount = 1;
    let invalidEmail = false;

    Object.entries(updates).forEach(([key, value]) => {
      if (['first_name', 'last_name', 'phone_mobile', 'email', 'type', 'comm_pref', 'status'].includes(key)) {
        const safeValue = typeof value === 'string' ? sanitizeString(value, 320) : value;
        if (key === 'email' && safeValue && !isValidEmail(safeValue)) {
          invalidEmail = true;
          return;
        }
        fields.push(`${key} = $${paramCount}`);
        values.push(safeValue);
        paramCount++;
      }
    });

    if (invalidEmail) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    values.push(id);
    const query = `UPDATE customers SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    handleError(res, error, 'Failed to update customer');
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// ORDERS
// ═══════════════════════════════════════════════════════════════════════════

app.get('/api/orders', verifyToken, async (req, res) => {
  try {
    const locationId = parsePositiveInt(req.query?.locationId);
    const status = sanitizeString(req.query?.status, 30);
    const customerId = parsePositiveInt(req.query?.customerId);
    const params = [];
    let query = `
      SELECT
        o.*,
        c.first_name as cust_first_name, c.last_name as cust_last_name, c.phone_mobile, c.email,
        l.name as loc_name, l.code as loc_code,
        COALESCE(gdata.garments, '[]'::json) as garments
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      LEFT JOIN locations l ON o.location_id = l.id
      LEFT JOIN LATERAL (
        SELECT json_agg(
          json_build_object(
            'id', g.id,
            'garment_type', g.garment_type,
            'description', g.description,
            'material_cost', g.material_cost,
            'additional_notes', g.additional_notes,
            'alterations', COALESCE((
              SELECT json_agg(json_build_object(
                'id', ga.id,
                'alteration_name', ga.alteration_name,
                'extra_cost', ga.extra_cost,
                'notes', ga.notes
              ))
              FROM garment_alterations ga
              WHERE ga.garment_id = g.id
            ), '[]'::json)
          )
          ORDER BY g.id
        ) AS garments
        FROM garments g
        WHERE g.order_id = o.id
      ) gdata ON true
      WHERE 1=1
    `;

    // Apply filters based on role
    if (req.user.role !== 'Admin') {
      query += ' AND o.location_id = $1';
      params.push(req.user.location_id);
    } else if (locationId) {
      query += ` AND o.location_id = $${params.length + 1}`;
      params.push(locationId);
    }

    if (status) {
      query += ` AND o.status = $${params.length + 1}`;
      params.push(status);
    }

    if (customerId) {
      query += ` AND o.customer_id = $${params.length + 1}`;
      params.push(customerId);
    }

    query += ' ORDER BY o.created_at DESC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    handleError(res, error, 'Failed to fetch orders');
  }
});

app.get('/api/orders/:id', verifyToken, enforceOrderAccess, async (req, res) => {
  try {
    const id = req.orderId;

    const result = await pool.query(
      `
      SELECT
        o.*,
        c.first_name as cust_first_name, c.last_name as cust_last_name, c.phone_mobile, c.email,
        l.name as loc_name, l.code as loc_code,
        COALESCE(gdata.garments, '[]'::json) as garments
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      LEFT JOIN locations l ON o.location_id = l.id
      LEFT JOIN LATERAL (
        SELECT json_agg(
          json_build_object(
            'id', g.id,
            'garment_type', g.garment_type,
            'description', g.description,
            'material_cost', g.material_cost,
            'additional_notes', g.additional_notes,
            'alterations', COALESCE((
              SELECT json_agg(json_build_object(
                'id', ga.id,
                'alteration_name', ga.alteration_name,
                'extra_cost', ga.extra_cost,
                'notes', ga.notes
              ))
              FROM garment_alterations ga
              WHERE ga.garment_id = g.id
            ), '[]'::json)
          )
          ORDER BY g.id
        ) AS garments
        FROM garments g
        WHERE g.order_id = o.id
      ) gdata ON true
      WHERE o.id = $1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    handleError(res, error, 'Failed to fetch order');
  }
});

app.post('/api/orders', verifyToken, async (req, res) => {
  const invoice_num = sanitizeString(req.body?.invoice_num, 64);
  const customer_id = parsePositiveInt(req.body?.customer_id);
  const location_id = parsePositiveInt(req.body?.location_id);
  const status = sanitizeString(req.body?.status, 30);
  const due_date = sanitizeString(req.body?.due_date, 20);
  const priority = sanitizeString(req.body?.priority, 20);

  if (!invoice_num || !customer_id || !location_id) {
    return res.status(400).json({ error: 'invoice_num, customer_id, and location_id required' });
  }

  if (!isAdmin(req.user) && Number(location_id) !== Number(req.user.location_id)) {
    return res.status(403).json({ error: 'Insufficient permissions for this location' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO orders (invoice_num, customer_id, location_id, status, due_date, priority, created_by_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [invoice_num, customer_id, location_id, status || 'NEW', due_date || null, priority || 'Normal', req.user.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    handleError(res, error, 'Failed to create order');
  }
});

app.put('/api/orders/:id', verifyToken, enforceOrderAccess, async (req, res) => {
  const id = req.orderId;
  const updates = req.body;

  try {
    const fields = [];
    const values = [];
    let paramCount = 1;

    const allowedByRole = {
      Admin: ['status', 'due_date', 'priority', 'discount_type', 'discount_value', 'discount_reason', 'discount_id_type', 'discount_id_note', 'payment_status', 'amount_paid', 'collected_date', 'collected_time', 'collected_by', 'cancelled_reason', 'cancelled_notes'],
      Licensee: ['status', 'due_date', 'priority', 'discount_type', 'discount_value', 'discount_reason', 'discount_id_type', 'discount_id_note', 'collected_date', 'collected_time', 'collected_by', 'cancelled_reason', 'cancelled_notes'],
      Staff: ['status', 'due_date', 'priority', 'collected_date', 'collected_time', 'collected_by']
    };
    const allowedFields = allowedByRole[req.user.role] || [];

    Object.entries(updates).forEach(([key, value]) => {
      if (allowedFields.includes(key)) {
        const safeValue = typeof value === 'string' ? sanitizeString(value, 255) : value;
        fields.push(`${key} = $${paramCount}`);
        values.push(safeValue);
        paramCount++;
      }
    });

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    values.push(id);
    const query = `UPDATE orders SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    handleError(res, error, 'Failed to update order');
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// GARMENTS
// ═══════════════════════════════════════════════════════════════════════════

app.post('/api/orders/:orderId/garments', verifyToken, enforceOrderAccess, async (req, res) => {
  const orderId = req.orderId;
  const garment_type = sanitizeString(req.body?.garment_type, 50);
  const description = sanitizeString(req.body?.description, 500) || '';
  const material_cost = parseCurrencyAmount(req.body?.material_cost) || 0;
  const additional_notes = sanitizeString(req.body?.additional_notes, 1000) || '';

  if (!garment_type) {
    return res.status(400).json({ error: 'garment_type required' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO garments (order_id, garment_type, description, material_cost, additional_notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [orderId, garment_type, description || '', material_cost || 0, additional_notes || '']
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    handleError(res, error, 'Failed to add garment');
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// ALTERATIONS
// ═══════════════════════════════════════════════════════════════════════════

app.post('/api/garments/:garmentId/alterations', verifyToken, async (req, res) => {
  const garmentId = parsePositiveInt(req.params.garmentId);
  const alteration_name = sanitizeString(req.body?.alteration_name, 120);
  const extra_cost = parseCurrencyAmount(req.body?.extra_cost) || 0;
  const notes = sanitizeString(req.body?.notes, 1000) || '';

  if (!garmentId) {
    return res.status(400).json({ error: 'Invalid garment id' });
  }

  if (!alteration_name) {
    return res.status(400).json({ error: 'alteration_name required' });
  }

  try {
    const garmentLookup = await pool.query(
      `SELECT g.id, o.location_id
       FROM garments g
       JOIN orders o ON o.id = g.order_id
       WHERE g.id = $1`,
      [garmentId]
    );

    if (garmentLookup.rows.length === 0) {
      return res.status(404).json({ error: 'Garment not found' });
    }

    if (!isAdmin(req.user) && Number(garmentLookup.rows[0].location_id) !== Number(req.user.location_id)) {
      return res.status(403).json({ error: 'Insufficient permissions for this garment' });
    }

    const result = await pool.query(
      `INSERT INTO garment_alterations (garment_id, alteration_name, extra_cost, notes)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [garmentId, alteration_name, extra_cost, notes]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    handleError(res, error, 'Failed to add alteration');
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// PAYMENTS
// ═══════════════════════════════════════════════════════════════════════════

app.get('/api/orders/:orderId/payments', verifyToken, enforceOrderAccess, async (req, res) => {
  try {
    const orderId = req.orderId;
    const result = await pool.query(
      'SELECT * FROM payments WHERE order_id = $1 AND voided = false ORDER BY payment_date DESC',
      [orderId]
    );
    res.json(result.rows);
  } catch (error) {
    handleError(res, error, 'Failed to fetch payments');
  }
});

app.post('/api/orders/:orderId/payments', verifyToken, paymentLimiter, enforceOrderAccess, async (req, res) => {
  const orderId = req.orderId;
  const method = sanitizeString(req.body?.method, 40);
  const amount = parseCurrencyAmount(req.body?.amount);
  const payment_date = sanitizeString(req.body?.payment_date, 20);
  const card_type = sanitizeString(req.body?.card_type, 30);
  const last4 = sanitizeString(req.body?.last4, 4);

  if (!method || !amount) {
    return res.status(400).json({ error: 'method and amount required' });
  }

  const allowedMethods = new Set(['Cash', 'Bank Transfer', 'EFTPOS', 'Stripe Card']);
  if (!allowedMethods.has(method)) {
    return res.status(400).json({ error: 'Unsupported payment method' });
  }

  try {
    // Generate payment ID
    const paymentId = `PAY-${Date.now()}`;

    const result = await pool.query(
      `INSERT INTO payments (id, order_id, method, amount, payment_date, staff_id, card_type, card_last4, voided)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [paymentId, orderId, method, amount, payment_date || new Date(), req.user.id, card_type || null, last4 || null, false]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    handleError(res, error, 'Failed to record payment');
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// STRIPE INTEGRATION
// ═══════════════════════════════════════════════════════════════════════════

// Create a Stripe PaymentIntent for an order
app.post('/api/stripe/create-payment-intent', verifyToken, paymentLimiter, enforceOrderAccess, async (req, res) => {
  const orderId = req.orderId;
  const amount = parseCurrencyAmount(req.body?.amount);

  if (!amount) {
    return res.status(400).json({ error: 'orderId and amount required' });
  }

  if (!stripe) {
    return res.status(503).json({ error: 'Stripe is not configured on server' });
  }

  try {
    // Verify order exists and belongs to user's location (if Staff)
    const orderResult = await pool.query(
      'SELECT id, customer_id, amount_paid, location_id FROM orders WHERE id = $1',
      [orderId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const order = orderResult.rows[0];
    if (!isAdmin(req.user) && Number(order.location_id) !== Number(req.user.location_id)) {
      return res.status(403).json({ error: 'Insufficient permissions for this order' });
    }
    const amountInCents = Math.round(amount * 100);

    // Create Stripe PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'aud', // Australian Dollars
      metadata: {
        order_id: orderId,
        customer_id: order.customer_id,
        user_id: req.user.id
      },
      description: `Order #${orderId}`,
      statement_descriptor: 'ALTEM STITCHES'
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: amount
    });
  } catch (error) {
    handleError(res, error, 'Failed to create payment intent');
  }
});

// Get payment intent status
app.get('/api/stripe/payment-intent/:paymentIntentId', verifyToken, async (req, res) => {
  const paymentIntentId = sanitizeString(req.params.paymentIntentId, 64);

  if (!paymentIntentId) {
    return res.status(400).json({ error: 'paymentIntentId required' });
  }

  if (!stripe) {
    return res.status(503).json({ error: 'Stripe is not configured on server' });
  }

  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    
    res.json({
      status: paymentIntent.status,
      amount: paymentIntent.amount / 100,
      currency: paymentIntent.currency,
      clientSecret: paymentIntent.client_secret
    });
  } catch (error) {
    handleError(res, error, 'Failed to retrieve payment intent');
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// GARMENT TYPES
// ═══════════════════════════════════════════════════════════════════════════

app.get('/api/garment-types', verifyToken, requireRoles('Admin', 'Licensee'), async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM garment_types WHERE active = true ORDER BY name'
    );
    res.json(result.rows);
  } catch (error) {
    handleError(res, error, 'Failed to fetch garment types');
  }
});

app.get('/api/garment-types/:id/alterations', verifyToken, requireRoles('Admin', 'Licensee'), async (req, res) => {
  try {
    const id = sanitizeString(req.params.id, 50);
    if (!id) {
      return res.status(400).json({ error: 'Invalid garment type id' });
    }
    const result = await pool.query(
      'SELECT * FROM alterations WHERE garment_type_id = $1 ORDER BY name',
      [id]
    );
    res.json(result.rows);
  } catch (error) {
    handleError(res, error, 'Failed to fetch alterations');
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// START SERVER
// ═══════════════════════════════════════════════════════════════════════════

app.listen(PORT, () => {
  console.log(`✅ AMS API Server running on http://localhost:${PORT}`);
  console.log(`   Database: ${process.env.DB_NAME || 'ams'}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
});

process.on('SIGINT', async () => {
  await pool.end();
  process.exit(0);
});
