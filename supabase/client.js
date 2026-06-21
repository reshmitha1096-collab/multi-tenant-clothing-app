/**
 * PostgreSQL API Client Integration
 * Calls local Express backend at http://localhost:3000
 */

// Helper to make API calls with auth token
async function apiCall(endpoint, method = 'GET', body = null) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('auth_token') || ''}`
  };

  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);

  try {
    const response = await fetch(`${API_CONFIG.url}${endpoint}`, options);
    const data = await response.json();

    if (!response.ok) {
      return { data: null, error: data.error || 'Request failed' };
    }

    return { data, error: null };
  } catch (error) {
    console.error('API call failed:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Initialize API client
 * Test connection to backend
 */
async function initializeSupabase() {
  if (!validateApiConfig()) return false;

  try {
    const result = await apiCall('/api/health', 'GET');
    if (result.error) {
      console.error('❌ API server not responding:', result.error);
      return false;
    }

    console.log('✅ API client initialized');
    return true;
  } catch (error) {
    console.error('Failed to connect to API server:', error);
    return false;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// AUTHENTICATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Sign in with email and password
 */
async function signInWithEmail(email, password) {
  const result = await apiCall('/api/auth/login', 'POST', { email, password });

  if (result.error) {
    if (typeof window.toast === 'function') {
      window.toast(result.error, 'error');
    } else {
      console.error('Login failed:', result.error);
    }
    return { data: null, error: result.error };
  }

  // Store auth token
  localStorage.setItem('auth_token', result.data.token);

  return { data: result.data.user, error: null };
}

/**
 * Sign out current user
 */
async function signOut() {
  localStorage.removeItem('auth_token');
  return { data: null, error: null };
}

/**
 * Get current session
 */
async function getSession() {
  const token = localStorage.getItem('auth_token');
  if (!token) return null;

  const result = await apiCall('/api/auth/me', 'GET');
  if (result.error) return null;

  return result.data;
}

/**
 * Listen to auth state changes
 */
function onAuthStateChange(callback) {
  // Check token on page load and interval
  const checkAuth = async () => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      const session = await getSession();
      if (session) callback('SIGNED_IN', session);
      else callback('SIGNED_OUT', null);
    } else {
      callback('SIGNED_OUT', null);
    }
  };

  checkAuth();
  // Check every 30 seconds
  setInterval(checkAuth, 30000);
}

// ═══════════════════════════════════════════════════════════════════════════
// USER OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get user profile
 */
async function getUserProfile(userId) {
  return await apiCall(`/api/users/${userId}`, 'GET');
}

// ═══════════════════════════════════════════════════════════════════════════
// CUSTOMER OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get all customers
 */
async function getCustomers(locationId = null) {
  const query = locationId ? `?locationId=${locationId}` : '';
  return await apiCall(`/api/customers${query}`, 'GET');
}

/**
 * Search customers
 */
async function searchCustomers(query, locationId = null) {
  const params = new URLSearchParams({ q: query });
  if (locationId) params.append('locationId', locationId);
  return await apiCall(`/api/customers/search?${params}`, 'GET');
}

/**
 * Create new customer
 */
async function createCustomer(firstName, lastName, phoneMobile, email, locationId, type, commPref) {
  return await apiCall('/api/customers', 'POST', {
    first_name: firstName,
    last_name: lastName,
    phone_mobile: phoneMobile,
    email: email || null,
    location_id: locationId,
    type: type || 'Regular',
    comm_pref: commPref || 'None'
  });
}

/**
 * Update customer
 */
async function updateCustomer(customerId, updates) {
  return await apiCall(`/api/customers/${customerId}`, 'PUT', updates);
}

// ═══════════════════════════════════════════════════════════════════════════
// ORDER OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get all orders with filters
 */
async function getOrders(filters = {}) {
  const params = new URLSearchParams(filters);
  return await apiCall(`/api/orders?${params}`, 'GET');
}

/**
 * Get single order
 */
async function getOrder(orderId) {
  return await apiCall(`/api/orders/${orderId}`, 'GET');
}

/**
 * Create new order
 */
async function createOrder(orderData) {
  return await apiCall('/api/orders', 'POST', orderData);
}

/**
 * Update order
 */
async function updateOrder(orderId, updates) {
  return await apiCall(`/api/orders/${orderId}`, 'PUT', updates);
}

/**
 * Add garment to order
 */
async function addGarment(orderId, garmentData) {
  return await apiCall(`/api/orders/${orderId}/garments`, 'POST', garmentData);
}

/**
 * Add alteration to garment
 */
async function addGarmentAlteration(garmentId, alterationData) {
  return await apiCall(`/api/garments/${garmentId}/alterations`, 'POST', alterationData);
}

// ═══════════════════════════════════════════════════════════════════════════
// LOCATION OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get all active locations
 */
async function getLocations() {
  return await apiCall('/api/locations', 'GET');
}

// ═══════════════════════════════════════════════════════════════════════════
// PAYMENT OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Record payment for order
 */
async function recordPayment(orderId, paymentData) {
  return await apiCall(`/api/orders/${orderId}/payments`, 'POST', paymentData);
}

/**
 * Get payments for order
 */
async function getPayments(orderId) {
  return await apiCall(`/api/orders/${orderId}/payments`, 'GET');
}

// ═══════════════════════════════════════════════════════════════════════════
// GARMENT TYPES & ALTERATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get all active garment types
 */
async function getGarmentTypes() {
  return await apiCall('/api/garment-types', 'GET');
}

/**
 * Get alterations for a garment type
 */
async function getAlterations(garmentTypeId) {
  return await apiCall(`/api/garment-types/${garmentTypeId}/alterations`, 'GET');
}
