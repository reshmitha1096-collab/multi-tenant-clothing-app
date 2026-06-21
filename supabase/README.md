# PostgreSQL + Express.js Backend Setup Guide

This directory contains the local PostgreSQL and Express.js API backend for the AMS (Alteration Management System).

## 📋 Overview

This directory contains all backend integration files:

- **schema.sql** - PostgreSQL database schema (tables, indexes, seed data)
- **server.js** - Express.js API server (runs on localhost:3000)
- **config.js** - API configuration loader
- **client.js** - API client wrapper with all database operations
- **api-integration.js** - HTML integration bridge
- **package.json** - Node.js dependencies
- **.env.example** - Environment variables template
- **POSTGRESQL_SETUP.md** - Comprehensive setup guide

## 🚀 Quick Start

### 1. Create PostgreSQL Database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE ams;

# Exit
\q
```

### 2. Load Database Schema

```bash
# From project root
psql -U postgres -d ams -f supabase/schema.sql
```

### 3. Configure Environment

```bash
# Copy example config
cp supabase/.env.example supabase/.env

# Edit with your PostgreSQL password
nano supabase/.env
```

### 4. Install Dependencies & Start Server

```bash
cd supabase
npm install
npm start
```

You should see:
```
✅ AMS API Server running on http://localhost:3000
   Database: ams
   Environment: development
```

### 5. Update HTML Integration

In your HTML file, add these script imports in the `<head>`:

```html
<script src="supabase/config.js"></script>
<script src="supabase/client.js"></script>
<script src="supabase/api-integration.js"></script>
```

Then update the `doLogin()` function to use the API (see POSTGRESQL_SETUP.md for details).

## 🔑 Test User Credentials

Default users created by schema.sql:

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | password123 | Admin |
| licensee@example.com | password123 | Licensee |
| staff@example.com | password123 | Staff |

## 📚 Documentation

- **[POSTGRESQL_SETUP.md](./POSTGRESQL_SETUP.md)** - Complete setup guide with troubleshooting
- **[schema.sql](./schema.sql)** - Database schema with seed data
- **[server.js](./server.js)** - Express API backend

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Customers
- `GET /api/customers` - List customers
- `GET /api/customers/search` - Search customers
- `POST /api/customers` - Create customer
- `PUT /api/customers/:id` - Update customer

### Orders
- `GET /api/orders` - List orders
- `GET /api/orders/:id` - Get order details
- `POST /api/orders` - Create order
- `PUT /api/orders/:id` - Update order

### Payments
- `GET /api/orders/:orderId/payments` - List payments
- `POST /api/orders/:orderId/payments` - Record payment

## 🛠️ Development

### Auto-reload mode
```bash
npm run dev
```

### Database access
```bash
psql -U postgres -d ams
```

### View API health
```bash
curl http://localhost:3000/api/health
```

## ⚠️ Important Security Notes

- Change `JWT_SECRET` in `.env` for production
- Never commit `.env` to Git
- Keep `.env` in `.gitignore`
- Use strong PostgreSQL password
- Enable HTTPS in production

## 📝 Next Steps

1. ✅ Set up PostgreSQL database
2. ✅ Start Express server
3. ⏳ Update HTML to use API endpoints instead of in-memory arrays
4. ⏳ Test all functionality
5. ⏳ Deploy to production

See **POSTGRESQL_SETUP.md** for complete details and troubleshooting.


Add the following to the `<head>` section of `AMS_Phase5A_v5.html`:

```html
<!-- Supabase Integration -->
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="supabase/config.js"></script>
<script src="supabase/client.js"></script>

<script>
  // Load configuration from .env or environment
  window.__SUPABASE_CONFIG__ = {
    url: process.env.SUPABASE_URL || localStorage.getItem('sb_url'),
    anonKey: process.env.SUPABASE_ANON_KEY || localStorage.getItem('sb_key')
  };
  
  // Initialize Supabase on page load
  window.addEventListener('DOMContentLoaded', async function() {
    const ready = await initializeSupabase();
    if (ready) {
      console.log('✅ Supabase initialized');
    } else {
      console.warn('⚠️ Supabase not available - running in memory-only mode');
    }
  });
</script>
```

### 5. Replace Login Function

Update the `doLogin()` function in your HTML to use Supabase Auth:

```javascript
async function doLogin(){
  const em = document.getElementById('lem').value.trim().toLowerCase();
  const pw = document.getElementById('lpw').value;
  
  if (!supabase) {
    // Fallback to in-memory for testing
    const u = users.find(u=>u.em.toLowerCase()===em&&u.pw===pw&&u.status==='Active');
    if(!u){document.getElementById('lerr').style.display='block';return;}
    document.getElementById('lerr').style.display='none';
    cu=u;
    startApp();
    return;
  }
  
  const result = await signInWithEmail(em, pw);
  if (result.error) {
    document.getElementById('lerr').style.display='block';
    return;
  }
  
  cu = result.data;
  document.getElementById('lerr').style.display='none';
  startApp();
}
```

## 🔑 Database Setup Details

### Tables Created

- **users** - User profiles linked to Supabase Auth
- **locations** - Branch locations
- **customers** - Customer records
- **orders** - Alteration orders
- **garments** - Individual garments in orders
- **garment_types** - Garment categories and alterations
- **alterations** - List of alterations per garment type
- **payments** - Payment records
- **comm_log** - Communication history

### Seed Data Included

- 2 Locations (Head Office, Maryland Branch)
- 11 Garment Types with alterations
- 5 Sample Customers
- 14 Sample Orders with various statuses

### Row-Level Security (RLS)

All tables have RLS enabled. Users can only see data from their location unless they're Admin.

## 🔒 Security

### Important

1. **Never commit credentials to Git**
   - Add `.env` to `.gitignore`
   - Use environment variables in production

2. **Keep Keys Secret**
   - The `anonKey` is safe to expose (limited permissions)
   - The service role key must never be exposed

3. **Enable RLS**
   - All tables have RLS policies
   - Test that Staff can only see their branch data

## 🧪 Testing

### Test With Sample Data

1. Open `AMS_Phase5A_v5.html`
2. Try logging in with any of the sample users:
   - Email: `admin@ams.com` / Password: `password`
   - Email: `licensee@ams.com` / Password: `password`
   - Email: `staff@ams.com` / Password: `password`

3. Verify you can:
   - View orders for your location
   - Create new orders (data saved to Supabase)
   - View customers
   - Create invoices

### Test Data Permissions

As **Staff** user:
- ✅ Should see only Maryland Branch data
- ✅ Should see only customers from Maryland Branch
- ✅ Should see only orders for Maryland Branch

As **Admin** user:
- ✅ Should see all branches
- ✅ Should see all customers
- ✅ Should see all orders

## 📊 Real-Time Features

Supabase supports real-time subscriptions. To add live updates when other users modify data:

```javascript
// Listen for order changes
supabase
  .channel('orders')
  .on('postgres_changes', {event: 'UPDATE', schema: 'public', table: 'orders'}, 
    payload => {
      console.log('Order updated:', payload);
      applyFilters(); // Refresh the table
    })
  .subscribe();
```

## 🆘 Troubleshooting

### Supabase Not Initializing

**Problem**: "Supabase not initialized" error

**Solution**:
1. Check your `SUPABASE_URL` and `SUPABASE_ANON_KEY` are correct
2. Verify the project is running in Supabase dashboard
3. Check browser console for CORS errors

### "No rows found" When Querying

**Problem**: Queries return empty even though data exists

**Solutions**:
1. Check RLS policies - they might be blocking queries
2. Verify the user has a profile row in `users` table
3. Check if `location_id` matches correctly

### Queries Working But Data Not Showing

**Problem**: Database returns data but UI shows nothing

**Solution**:
1. Check the data mapping between DB schema (snake_case) and UI code (camelCase)
2. Verify all required fields are being fetched
3. Check browser console for JavaScript errors

### Can't Create/Update Records

**Problem**: Insert or update queries fail silently

**Solutions**:
1. Check that all required fields are provided
2. Verify foreign key constraints (e.g., customer_id must exist)
3. Check RLS policies allow the operation
4. Check error messages in browser console

## 📖 API Reference

All database operations are in `supabase/client.js`. Key functions:

### Authentication
- `initializeSupabase()` - Initialize client
- `signInWithEmail(email, password)` - Login
- `signOut()` - Logout
- `getSession()` - Get current session

### Customers
- `getCustomers(locationId)` - Fetch all customers
- `searchCustomers(query, locationId)` - Search customers
- `createCustomer(...)` - Create new customer
- `updateCustomer(id, updates)` - Update customer

### Orders
- `getOrders(filters)` - Fetch orders with filters
- `getOrder(id)` - Get single order
- `createOrder(data)` - Create order
- `updateOrder(id, updates)` - Update order

### Payments
- `recordPayment(orderId, data)` - Record payment
- `getPayments(orderId)` - Get order payments

### See `supabase/client.js` for complete API documentation

## 🛠️ Development Workflow

1. **Make schema changes**:
   - Update `schema.sql`
   - Drop tables in Supabase
   - Re-run the updated SQL

2. **Add new database functions**:
   - Add to `supabase/client.js`
   - Follow the error handling pattern
   - Add JSDoc comments

3. **Test thoroughly**:
   - Test with different user roles
   - Test with different locations
   - Test error scenarios

4. **Deploy to production**:
   - Set environment variables on server
   - Run migrations
   - Monitor logs for errors

## 📚 Resources

- [Supabase Documentation](https://supabase.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript)
- [Row Level Security Guide](https://supabase.com/docs/guides/auth/row-level-security)

## 💡 Next Steps

1. ✅ Create Supabase project
2. ✅ Set up database schema
3. ✅ Configure credentials
4. ✅ Update HTML with Supabase CDN
5. ⏭️ Gradually migrate functions (see MIGRATION_GUIDE.md)
6. ⏭️ Test all features
7. ⏭️ Deploy to production

## 📞 Support

If you encounter issues:

1. Check the troubleshooting section above
2. Review error messages in browser console
3. Consult Supabase documentation
4. Check Supabase status page for service outages
