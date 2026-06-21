/**
 * Local PostgreSQL API Configuration
 * Connects to Express backend server at localhost (default: http://localhost:3000)
 */

const API_CONFIG = (() => {
  // Try to load from environment first
  let apiUrl = typeof process !== 'undefined' ? process.env.API_URL : null;
  
  // Fall back to window config
  if (!apiUrl && window.__API_CONFIG__) {
    apiUrl = window.__API_CONFIG__.url;
  }
  
  // Fall back to localStorage
  if (!apiUrl) apiUrl = localStorage.getItem('api_url');
  
  // Default to local development
  if (!apiUrl) apiUrl = 'http://localhost:3000';
  
  return { url: apiUrl.replace(/\/$/, '') }; // Remove trailing slash
})();

function validateApiConfig() {
  if (!API_CONFIG.url) {
    console.error('❌ API_URL not configured. API server not reachable.');
    return false;
  }
  console.log('✅ API Server:', API_CONFIG.url);
  return true;
}

// Export for different module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { API_CONFIG, validateApiConfig };
}

window.STRIPE_PUBLISHABLE_KEY = '';

async function loadPublicConfig() {
  try {
    const response = await fetch(`${API_CONFIG.url}/api/config/public`);
    if (!response.ok) return;

    const data = await response.json();
    window.STRIPE_PUBLISHABLE_KEY = data.stripePublishableKey || '';
  } catch (_error) {
    // Keep empty key if backend is unreachable.
  }
}

loadPublicConfig();
