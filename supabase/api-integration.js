/**
 * AMS Integration Script - PostgreSQL Backend Integration
 * Load this script BEFORE the main HTML's script section
 * This provides the API integration for the Alteration Management System
 */

// Store API state
let apiInitialized = false;
let apiUrl = 'http://localhost:3000';

// Safe toast function
function safeToast(msg, type) {
  if (typeof window.toast === 'function') {
    window.toast(msg, type);
  } else {
    const level = (type || 'info').toUpperCase();
    console.log(`[${level}] ${msg}`);
  }
}

/**
 * Initialize API integration and load config/client
 */
async function initializeApiIntegration() {
  // Check if config and client are loaded
  if (typeof API_CONFIG === 'undefined' || typeof apiCall === 'undefined') {
    console.error('❌ API config or client not loaded. Make sure config.js and client.js are imported.');
    safeToast('API integration failed. Server may not be running.', 'error');
    return false;
  }

  // Validate API config
  if (!validateApiConfig()) {
    safeToast('API server not configured correctly', 'error');
    return false;
  }

  // Initialize API client
  const initialized = await initializeSupabase();
  if (!initialized) {
    safeToast('Failed to connect to API server. Make sure it is running on ' + API_CONFIG.url, 'error');
    return false;
  }

  apiInitialized = true;
  console.log('✅ API integration initialized');
  return true;
}

/**
 * Updated doLogin function - calls API instead of searching USERS array
 */
async function doLoginAPI() {
  const em = document.getElementById('lem').value.trim().toLowerCase();
  const pw = document.getElementById('lpw').value;

  if (!em || !pw) {
    document.getElementById('lerr').style.display = 'block';
    document.getElementById('lerr').textContent = 'Email and password required';
    return;
  }

  try {
    // Call API login endpoint
    const result = await signInWithEmail(em, pw);

    if (result.error) {
      document.getElementById('lerr').style.display = 'block';
      document.getElementById('lerr').textContent = result.error;
      return;
    }

    // Convert API user object to match HTML's format
    const user = result.data;
    const locationName = user.location_name || user.location_id;

    cu = {
      id: user.id,
      fn: user.first_name || 'User',
      ln: user.last_name || '',
      em: user.email,
      role: user.role,
      loc: locationName,
      location_id: user.location_id,
      status: 'Active'
    };

    document.getElementById('lerr').style.display = 'none';
    startApp();
  } catch (error) {
    console.error('Login error:', error);
    document.getElementById('lerr').style.display = 'block';
    document.getElementById('lerr').textContent = 'Login failed: ' + error.message;
  }
}

/**
 * Updated doLogout function - clears API token
 */
function doLogoutAPI() {
  signOut();
  cu = null;
  draft = { active: false };
  editingOrderId = null;
  document.getElementById('app').style.display = 'none';
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('lpw').value = '';
  document.getElementById('lem').value = '';
}

/**
 * API-aware render functions - fetch data from backend
 */

async function renderCustomersFromAPI() {
  try {
    const result = await getCustomers(cu.location_id);
    if (result.error) {
      console.error('Failed to fetch customers:', result.error);
      safeToast('Failed to load customers', 'error');
      return [];
    }
    return result.data || [];
  } catch (error) {
    console.error('Customer fetch error:', error);
    return [];
  }
}

async function renderOrdersFromAPI(filters = {}) {
  try {
    // Add location filter based on role
    if (cu.role === 'Staff') {
      filters.locationId = cu.location_id;
    }

    const result = await getOrders(filters);
    if (result.error) {
      console.error('Failed to fetch orders:', result.error);
      safeToast('Failed to load orders', 'error');
      return [];
    }
    return result.data || [];
  } catch (error) {
    console.error('Orders fetch error:', error);
    return [];
  }
}

async function renderLocationsFromAPI() {
  try {
    const result = await getLocations();
    if (result.error) {
      console.error('Failed to fetch locations:', result.error);
      return [];
    }
    return result.data || [];
  } catch (error) {
    console.error('Locations fetch error:', error);
    return [];
  }
}

/**
 * Save operations via API
 */

async function saveCustomerViaAPI(customer) {
  try {
    if (!customer.id) {
      // Create new customer
      const result = await createCustomer(
        customer.fn,
        customer.ln,
        customer.mob || '',
        customer.email || '',
        cu.location_id,
        customer.type || 'Regular',
        customer.commPref || 'None'
      );

      if (result.error) {
        safeToast('Failed to save customer: ' + result.error, 'error');
        return null;
      }

      return result.data;
    } else {
      // Update existing customer
      const result = await updateCustomer(customer.id, {
        first_name: customer.fn,
        last_name: customer.ln,
        phone_mobile: customer.mob || '',
        email: customer.email || '',
        type: customer.type,
        comm_pref: customer.commPref
      });

      if (result.error) {
        safeToast('Failed to update customer: ' + result.error, 'error');
        return null;
      }

      return result.data;
    }
  } catch (error) {
    console.error('Save customer error:', error);
    safeToast('Failed to save customer', 'error');
    return null;
  }
}

async function saveOrderViaAPI(order) {
  try {
    if (!order.id) {
      // Create new order
      const result = await createOrder({
        invoice_num: order.invNum,
        customer_id: order.custId,
        location_id: cu.location_id,
        status: order.status || 'NEW',
        due_date: order.due,
        priority: order.priority || 'Normal'
      });

      if (result.error) {
        safeToast('Failed to create order: ' + result.error, 'error');
        return null;
      }

      return result.data;
    } else {
      // Update existing order
      const updateData = {
        status: order.status,
        due_date: order.due,
        priority: order.priority
      };

      // Add optional fields if present
      if (order.discount) {
        updateData.discount_type = order.discount.type;
        updateData.discount_value = order.discount.value;
      }

      const result = await updateOrder(order.id, updateData);

      if (result.error) {
        safeToast('Failed to update order: ' + result.error, 'error');
        return null;
      }

      return result.data;
    }
  } catch (error) {
    console.error('Save order error:', error);
    safeToast('Failed to save order', 'error');
    return null;
  }
}

async function recordPaymentViaAPI(orderId, payment) {
  try {
    const result = await recordPayment(orderId, {
      method: payment.method,
      amount: payment.amount,
      payment_date: payment.date,
      card_type: payment.cardType || null,
      last4: payment.last4 || null
    });

    if (result.error) {
      safeToast('Failed to record payment: ' + result.error, 'error');
      return null;
    }

    safeToast('Payment recorded successfully', 'success');
    return result.data;
  } catch (error) {
    console.error('Record payment error:', error);
    safeToast('Failed to record payment', 'error');
    return null;
  }
}

// Export for use in HTML
window.APIIntegration = {
  initializeApiIntegration,
  doLoginAPI,
  doLogoutAPI,
  renderCustomersFromAPI,
  renderOrdersFromAPI,
  renderLocationsFromAPI,
  saveCustomerViaAPI,
  saveOrderViaAPI,
  recordPaymentViaAPI
};

console.log('✅ API Integration script loaded');
