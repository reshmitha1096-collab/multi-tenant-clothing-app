# PostgreSQL Backend Setup Guide

## Overview

This guide explains how to set up the Alteration Management System (AMS) with a local PostgreSQL database and Express.js backend API.

## Architecture

```
┌─────────────────────────────────────────┐
│   AMS_Phase5A_v5.html (Frontend)       │
│   - config.js (API URL config)         │
│   - client.js (API client)             │
│   - api-integration.js (Bridge)        │
└────────────┬────────────────────────────┘
             │ HTTP REST Calls
             ▼
┌─────────────────────────────────────────┐
│   Express.js API Server                 │
│   (server.js on localhost:3000)         │
│   - Authentication (/api/auth)          │
│   - Customers (/api/customers)          │
│   - Orders (/api/orders)                │
│   - Payments (/api/payments)            │
└────────────┬────────────────────────────┘
             │ SQL Queries
             ▼
┌─────────────────────────────────────────┐
│   PostgreSQL Database (localhost:5432)  │
│   - users table                         │
│   - customers table                     │
│   - orders table                        │
│   - garments table                      │
│   - payments table                      │
│   - locations table                     │
│   - garment_types table                 │
│   - alterations table                   │
└─────────────────────────────────────────┘
```

## Prerequisites

1. **PostgreSQL 12+** - Installed and running
2. **Node.js 16+** - For running the Express server
3. **npm** - Package manager (comes with Node.js)

## Setup Steps

### Step 1: Create PostgreSQL Database

```bash
# Connect to PostgreSQL as admin
psql -U postgres

# Create the AMS database
CREATE DATABASE ams;

# Connect to the database
\c ams

# Exit psql
\q
```

### Step 2: Load Database Schema

```bash
# From the project root directory
psql -U postgres -d ams -f supabase/schema.sql

# Verify tables were created
psql -U postgres -d ams -c "\dt"
```

**Expected output:**
```
               List of relations
 Schema |        Name         | Type  |  Owner
--------+---------------------+-------+----------
 public | alterations         | table | postgres
 public | comm_log            | table | postgres
 public | customers           | table | postgres
 public | garment_types       | table | postgres
 public | garments            | table | postgres
 public | locations           | table | postgres
 public | payments            | table | postgres
 public | users               | table | postgres
(8 rows)
```

### Step 3: Set Up Environment Variables

```bash
# Navigate to the supabase folder
cd supabase

# Copy the example file
cp .env.example .env

# Edit .env with your database password
nano .env
```

**Edit these values in `.env`:**
```
API_URL=http://localhost:3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ams
DB_USER=postgres
DB_PASSWORD=your-actual-postgres-password
JWT_SECRET=your-secret-key-change-in-production
```

### Step 4: Install Node.js Dependencies

```bash
# In the supabase folder
npm install
```

### Step 5: Start the Express API Server

```bash
# In the supabase folder
npm start
```

**Expected output:**
```
✅ AMS API Server running on http://localhost:3000
   Database: ams
   Environment: development
```

### Step 6: Update HTML Integration

Modify your `AMS_Phase5A_v5.html` to load the API integration scripts. Add these script imports in the `<head>` section, BEFORE the inline scripts:

```html
<head>
  <!-- ... existing styles ... -->
  
  <!-- API Integration Scripts -->
  <script src="supabase/config.js"></script>
  <script src="supabase/client.js"></script>
  <script src="supabase/api-integration.js"></script>
</head>
```

### Step 7: Update Login Handler

In the HTML's inline JavaScript section (~line 850), replace the `doLogin` function and its keydown listener:

**OLD CODE:**
```javascript
function doLogin(){
  const em=document.getElementById('lem').value.trim().toLowerCase();
  const pw=document.getElementById('lpw').value;
  const u=users.find(u=>u.em.toLowerCase()===em&&u.pw===pw&&u.status==='Active');
  if(!u){
    document.getElementById('lerr').style.display='block';
    return;
  }
  document.getElementById('lerr').style.display='none';
  cu=u;
  startApp();
}
document.getElementById('lpw').addEventListener('keydown',e=>{if(e.key==='Enter')doLogin();});
```

**NEW CODE:**
```javascript
async function doLogin() {
  // Initialize API if not already done
  if (!apiInitialized) {
    const initResult = await initializeApiIntegration();
    if (!initResult) return;
  }
  
  // Call API login
  await APIIntegration.doLoginAPI();
}

document.getElementById('lpw').addEventListener('keydown', e => {
  if (e.key === 'Enter') doLogin();
});
```

### Step 8: Update Logout Handler

Replace the `doLogout` function:

**OLD CODE:**
```javascript
function doLogout(){
  cu=null;
  draft={active:false};
  editingOrderId=null;
  document.getElementById('app').style.display='none';
  document.getElementById('login-screen').style.display='flex';
  document.getElementById('lpw').value='';
}
```

**NEW CODE:**
```javascript
function doLogout() {
  APIIntegration.doLogoutAPI();
}
```

## Testing the Setup

### 1. Test API Server Connection

```bash
# From terminal
curl http://localhost:3000/api/health

# Expected response:
# {"status":"ok","timestamp":"2026-01-15T10:30:45.123Z"}
```

### 2. Test User Login

**Default test users (from schema.sql):**

| Email | Password | Role | Location |
|-------|----------|------|----------|
| admin@example.com | password123 | Admin | HO |
| licensee@example.com | password123 | Licensee | MD |
| staff@example.com | password123 | Staff | MD |

1. Open `AMS_Phase5A_v5.html` in a browser
2. Try logging in with one of the test credentials
3. Check browser console (F12) for any errors

### 3. Verify Database Connection

```bash
# Check if data is being written
psql -U postgres -d ams -c "SELECT COUNT(*) FROM users;"

# Should show: 3 users
```

## Migrating Existing Data

If you have existing data in the in-memory arrays, you can migrate it:

```bash
# Example: Insert a customer from the array data
psql -U postgres -d ams -c "
INSERT INTO customers (first_name, last_name, phone_mobile, email, location_id, type, comm_pref, status)
VALUES ('Maria', 'Santos', '0412345678', 'maria@email.com', 1, 'Regular', 'WhatsApp', 'Active');
"
```

## Troubleshooting

### "Connection refused" at http://localhost:3000

**Solution:** Make sure the Express server is running:
```bash
cd supabase
npm start
```

### "ENOTFOUND localhost"

**Solution:** Database connection failed. Check `.env` file:
- Verify `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
- Make sure PostgreSQL is running: `psql -U postgres`

### "Unauthorized" (401) errors

**Solution:** Check JWT token:
- Make sure auth token is being saved in localStorage
- Verify JWT_SECRET in `.env` matches what server is using
- Clear browser localStorage and try login again

### "ModuleNotFoundError: No module named 'pg'"

**Solution:** Install dependencies:
```bash
cd supabase
npm install
```

## API Endpoints Reference

### Authentication

- `POST /api/auth/login` - Login with email/password
- `GET /api/auth/me` - Get current user profile

### Customers

- `GET /api/customers` - List customers (with optional `locationId` filter)
- `GET /api/customers/search?q=term` - Search customers
- `POST /api/customers` - Create new customer
- `PUT /api/customers/:id` - Update customer

### Orders

- `GET /api/orders` - List orders (with filters: `status`, `customerId`, `locationId`)
- `GET /api/orders/:id` - Get order details with garments
- `POST /api/orders` - Create new order
- `PUT /api/orders/:id` - Update order

### Garments

- `POST /api/orders/:orderId/garments` - Add garment to order
- `POST /api/garments/:garmentId/alterations` - Add alteration to garment

### Payments

- `GET /api/orders/:orderId/payments` - List payments for order
- `POST /api/orders/:orderId/payments` - Record payment

### Reference Data

- `GET /api/locations` - List all active locations
- `GET /api/garment-types` - List garment types
- `GET /api/garment-types/:id/alterations` - List alterations for garment type

## Development

### Running in Development Mode

With auto-reload on file changes:

```bash
cd supabase
npm run dev
```

### Enable Debug Logging

Set environment variable:

```bash
export DEBUG=ams:*
npm start
```

### Database Queries

Connect to database for direct queries:

```bash
psql -U postgres -d ams

# List all users
SELECT * FROM users;

# List all orders with customer names
SELECT o.id, o.invoice_num, c.first_name, c.last_name, o.status
FROM orders o
JOIN customers c ON o.customer_id = c.id;

# Exit
\q
```

## Security Notes

⚠️ **Important for Production:**

1. Change `JWT_SECRET` in `.env` to a strong random value
2. Use environment-specific `.env` files (never commit real `.env` to git)
3. Enable HTTPS in production (use a proxy like nginx)
4. Add rate limiting to API endpoints
5. Implement proper authentication/authorization per role
6. Use strong PostgreSQL password
7. Enable SSL for PostgreSQL connections in production

## Next Steps

1. ✅ Database setup complete
2. ✅ API server running
3. ⏳ Integrate all HTML functions to use API endpoints instead of in-memory arrays
4. ⏳ Test complete workflow (create orders, add payments, etc.)
5. ⏳ Deploy to production environment

## Support

For issues:
1. Check browser console (F12) for errors
2. Check server logs (terminal window running `npm start`)
3. Verify PostgreSQL is running: `psql -U postgres`
4. Review the API server logs for detailed error messages
