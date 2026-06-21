# HTML Integration Quick Reference

This file shows exactly which HTML functions need to be updated and how to update them.

## 1. Add Script Imports to HTML Head

Add these lines to `<head>` section BEFORE the main `<script>` tag:

```html
<!-- API Integration Scripts -->
<script src="supabase/config.js"></script>
<script src="supabase/client.js"></script>
<script src="supabase/api-integration.js"></script>
```

## 2. Update Login Handler

### Original Code (line ~853)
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

### New Code
```javascript
async function doLogin() {
  if (!apiInitialized) {
    const initResult = await initializeApiIntegration();
    if (!initResult) return;
  }
  await APIIntegration.doLoginAPI();
}
document.getElementById('lpw').addEventListener('keydown',e=>{if(e.key==='Enter')doLogin();});
```

## 3. Update Logout Handler

### Original Code (line ~858)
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

### New Code
```javascript
function doLogout() {
  APIIntegration.doLogoutAPI();
}
```

## 4. Update renderCustomers Function

### Location in HTML
Search for: `function renderCustomers` or look around line 900+

### Key Changes
- Replace: `customers.filter(c => c.status === 'Active')`
- With: `await APIIntegration.renderCustomersFromAPI()`
- Handle async/await pattern

### Example Pattern
```javascript
// OLD
const activeCustomers = customers.filter(c => c.status === 'Active');
activeCustomers.forEach(customer => {
  // render...
});

// NEW
const activeCustomers = await APIIntegration.renderCustomersFromAPI();
if (!activeCustomers) return; // Handle error
activeCustomers.forEach(customer => {
  // render... (same code)
});
```

## 5. Update applyFilters Function

### Key Changes
- Replace: `orders` array filtering
- With: `await APIIntegration.renderOrdersFromAPI(filters)`

### Example Pattern
```javascript
// OLD
function applyFilters() {
  let filtered = orders;
  if (selectedStatus) filtered = filtered.filter(o => o.status === selectedStatus);
  if (selectedLoc) filtered = filtered.filter(o => o.loc === selectedLoc);
  renderOrders(filtered);
}

// NEW
async function applyFilters() {
  const filters = {};
  if (selectedStatus) filters.status = selectedStatus;
  if (cu.role === 'Staff') filters.locationId = cu.location_id;
  
  const orders = await APIIntegration.renderOrdersFromAPI(filters);
  if (orders) renderOrders(orders);
}
```

## 6. Update saveOrder Function

### Key Changes
- Create order object with API field names
- Call: `await APIIntegration.saveOrderViaAPI(orderData)`

### Example Pattern
```javascript
// OLD
function saveOrder(order) {
  if (!order.id) {
    orders.push(order); // Add to array
    order.id = Math.max(...orders.map(o => o.id)) + 1;
  } else {
    const idx = orders.findIndex(o => o.id === order.id);
    orders[idx] = order; // Update in array
  }
  renderOrders();
}

// NEW
async function saveOrder(order) {
  const orderData = {
    invNum: order.invNum,
    custId: order.custId,
    status: order.status,
    due: order.due,
    priority: order.priority
  };
  
  const saved = await APIIntegration.saveOrderViaAPI(orderData);
  if (saved) renderOrders();
}
```

## 7. Update saveCustomer Function

### Example Pattern
```javascript
// OLD
function saveCustomer(customer) {
  if (!customer.id) {
    customers.push(customer);
    customer.id = Math.max(...customers.map(c => c.id)) + 1;
  } else {
    const idx = customers.findIndex(c => c.id === customer.id);
    customers[idx] = customer;
  }
  renderCustomers();
}

// NEW
async function saveCustomer(customer) {
  const saved = await APIIntegration.saveCustomerViaAPI(customer);
  if (saved) renderCustomers();
}
```

## 8. Update recordPayment Function

### Example Pattern
```javascript
// OLD
function recordPayment(orderId, paymentData) {
  const order = orders.find(o => o.id === orderId);
  order.payments.push(paymentData);
  syncPayStatus(order);
}

// NEW
async function recordPayment(orderId, paymentData) {
  const saved = await APIIntegration.recordPaymentViaAPI(orderId, paymentData);
  if (saved) {
    // Refresh order to get updated payment status
    const order = await getOrder(orderId);
    renderOrders();
  }
}
```

## 9. Async/Await Best Practices

### Pattern 1: Function Directly Awaits
```javascript
async function doSomething() {
  const result = await APIIntegration.renderOrdersFromAPI();
  if (result) renderUI();
}
```

### Pattern 2: Using .then() (alternative)
```javascript
function doSomething() {
  APIIntegration.renderOrdersFromAPI()
    .then(result => {
      if (result) renderUI();
    })
    .catch(err => console.error(err));
}
```

### Pattern 3: Error Handling
```javascript
async function safeFetch() {
  try {
    const result = await APIIntegration.renderOrdersFromAPI();
    if (!result) {
      showToast('Failed to load orders', 'error');
      return;
    }
    renderUI(result);
  } catch (error) {
    console.error('Error:', error);
    showToast('An error occurred', 'error');
  }
}
```

## 10. Field Name Mapping

API uses snake_case, HTML uses camelCase. When creating objects:

| HTML Field | API Field | Example |
|-----------|-----------|---------|
| `fn` | `first_name` | `fn: "John"` → `first_name: "John"` |
| `ln` | `last_name` | `ln: "Doe"` → `last_name: "Doe"` |
| `em` | `email` | `em: "john@example.com"` → `email: "john@example.com"` |
| `mob` | `phone_mobile` | `mob: "0412..."` → `phone_mobile: "0412..."` |
| `custId` | `customer_id` | `custId: 5` → `customer_id: 5` |
| `invNum` | `invoice_num` | `invNum: "ALT-MD-..."` → `invoice_num: "ALT-MD-..."` |

## 11. Global Variables That Work With API

These variables can remain as they are:

```javascript
// Still use these as-is (don't need API)
let cu = null;              // Current user (set on login)
let draft = {active:false}; // Current draft order
const garmentTypes = [...]; // Reference data (can optionally load from API)
const locs = [...];         // Locations (can optionally load from API)

// These can be removed or kept for reference
const USERS = [...];        // No longer used
const customers = [...];    // Replaced with API calls
const orders = [...];       // Replaced with API calls
```

## 12. Testing Checklist After Each Update

After updating each function:

- [ ] Open browser console (F12)
- [ ] Check for any JavaScript errors
- [ ] Verify API call is being made (Network tab in DevTools)
- [ ] Check response status is 200
- [ ] Verify UI updates correctly
- [ ] Test error scenarios (enter invalid data, etc.)

## 13. Common Mistakes to Avoid

❌ **Don't**:
- Forget `await` keyword before API calls
- Mix snake_case and camelCase field names
- Forget to check for errors in response
- Skip adding script imports in `<head>`
- Try to access `cu.location_id` before it's set (do it after login)
- Use `email` instead of `em` when API expects snake_case conversion

✅ **Do**:
- Add `async` to functions that use `await`
- Convert field names correctly
- Handle errors with try/catch
- Test with browser DevTools Network tab
- Initialize API before making calls
- Use consistent naming in conversion functions

## 14. Debugging Tips

### Check API Server Status
```javascript
// In browser console
await apiCall('/api/health', 'GET')
```

### Check Auth Token
```javascript
// In browser console
localStorage.getItem('auth_token')
```

### Check Current User
```javascript
// In browser console
console.log('Current user:', cu)
```

### Check Network Calls
- Open DevTools (F12)
- Go to Network tab
- Filter by XHR
- Watch for API calls to http://localhost:3000
- Check response status and JSON

### Enable API Logging
```javascript
// Add to HTML script section
window.API_DEBUG = true; // Logs all API calls
```

## 15. Step-by-Step Integration Order

Recommended order for integrating functions:

1. ✅ Add script imports
2. ✅ Update doLogin
3. ✅ Update doLogout
4. ✅ Add page load initialization
5. ⏳ Test login (very important!)
6. ⏳ Update renderCustomers
7. ⏳ Update renderOrders
8. ⏳ Update saveOrder
9. ⏳ Update saveCustomer
10. ⏳ Update recordPayment
11. ⏳ Test all CRUD operations
12. ⏳ Remove in-memory seed data (optional)

---

## Need More Help?

- **Setup Issues?** → See POSTGRESQL_SETUP.md
- **API Endpoints?** → See server.js comments
- **Database Schema?** → See schema.sql
- **Full Guide?** → See COMPLETION_SUMMARY.md
