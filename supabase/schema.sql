-- ════════════════════════════════════════════════════════════════════
-- AMS Phase 5A - PostgreSQL Schema (Local)
-- ════════════════════════════════════════════════════════════════════

-- ── LOCATIONS ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS locations (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL,
  type TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  status TEXT DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ── USERS (Local Authentication) ───────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL,
  location_id BIGINT REFERENCES locations(id),
  status TEXT DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ── CUSTOMERS ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
  id BIGSERIAL PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone_mobile TEXT,
  phone_landline TEXT,
  email TEXT,
  location_id BIGINT NOT NULL REFERENCES locations(id),
  type TEXT DEFAULT 'Regular',
  comm_pref TEXT DEFAULT 'None',
  status TEXT DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ── GARMENT TYPES ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS garment_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  emoji TEXT,
  color_idx SMALLINT DEFAULT 0,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ── ALTERATIONS ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS alterations (
  id BIGSERIAL PRIMARY KEY,
  garment_id TEXT NOT NULL REFERENCES garment_types(id),
  name TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ── ORDERS ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  invoice_num TEXT NOT NULL UNIQUE,
  customer_id BIGINT NOT NULL REFERENCES customers(id),
  location_id BIGINT NOT NULL REFERENCES locations(id),
  status TEXT NOT NULL,
  work_status TEXT,
  due_date DATE NOT NULL,
  priority TEXT DEFAULT 'Normal',
  notes TEXT,
  delivery_method TEXT,
  created_by_id BIGINT REFERENCES users(id),
  created_date DATE NOT NULL,
  collected_date DATE,
  collected_time TIME,
  collected_by_id BIGINT REFERENCES users(id),
  cancelled_reason TEXT,
  cancelled_notes TEXT,
  cancelled_by_id BIGINT REFERENCES users(id),
  cancelled_at TIMESTAMP,
  discount_type TEXT,
  discount_value DECIMAL(10,2),
  discount_reason TEXT,
  discount_id_type TEXT,
  discount_id_note TEXT,
  applied_by_id BIGINT REFERENCES users(id),
  applied_at TIMESTAMP,
  payment_status TEXT DEFAULT 'Unpaid',
  amount_paid DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ── GARMENTS (items in an order) ────────────────────────────────────
CREATE TABLE IF NOT EXISTS garments (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  garment_type TEXT NOT NULL REFERENCES garment_types(id),
  description TEXT,
  material_cost DECIMAL(10,2) DEFAULT 0,
  additional_notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ── GARMENT ALTERATIONS (specific alterations for a garment) ────────
CREATE TABLE IF NOT EXISTS garment_alterations (
  id BIGSERIAL PRIMARY KEY,
  garment_id BIGINT NOT NULL REFERENCES garments(id) ON DELETE CASCADE,
  alteration_name TEXT NOT NULL,
  extra_cost DECIMAL(10,2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ── PAYMENTS ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  method TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_date DATE NOT NULL,
  staff_id BIGINT REFERENCES users(id),
  card_type TEXT,
  card_last4 TEXT,
  notes TEXT,
  voided BOOLEAN DEFAULT FALSE,
  void_reason TEXT,
  void_notes TEXT,
  voided_by_id BIGINT REFERENCES users(id),
  voided_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ── COMMUNICATION LOG ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS comm_log (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  method TEXT NOT NULL,
  sent_by_id BIGINT REFERENCES users(id),
  sent_at TIMESTAMP DEFAULT NOW(),
  status TEXT,
  notes TEXT
);

-- ════════════════════════════════════════════════════════════════════
-- INDEXES for performance
-- ════════════════════════════════════════════════════════════════════

CREATE INDEX idx_customers_location ON customers(location_id);
CREATE INDEX idx_customers_status ON customers(status);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_location ON orders(location_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_due_date ON orders(due_date);
CREATE INDEX idx_orders_created_by ON orders(created_by_id);
CREATE INDEX idx_garments_order ON garments(order_id);
CREATE INDEX idx_alterations_garment ON garment_alterations(garment_id);
CREATE INDEX idx_payments_order ON payments(order_id);
CREATE INDEX idx_comm_log_order ON comm_log(order_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_location ON users(location_id);

-- ════════════════════════════════════════════════════════════════════
-- SEED DATA
-- ════════════════════════════════════════════════════════════════════

-- Locations
INSERT INTO locations (name, code, type, phone, address, status) VALUES
  ('Head Office', 'HO', 'Head Office', '03 9000 0000', '1 Main St, Melbourne VIC 3000', 'Active'),
  ('Maryland Branch', 'MD', 'Licensee Branch', '0412 345 678', '45 Maryland Ave, Maryland NSW 2287', 'Active')
ON CONFLICT (name) DO NOTHING;

-- Garment Types (insert basic types)
INSERT INTO garment_types (id, name, emoji, color_idx, active) VALUES
  ('pants', 'Pants', '👖', 0, TRUE),
  ('shirt', 'Shirt', '👔', 6, TRUE),
  ('dress', 'Dress', '👗', 3, TRUE),
  ('skirt', 'Skirt', '🩱', 7, TRUE),
  ('jacket', 'Jacket', '🧥', 9, TRUE),
  ('uniform', 'Uniform', '🦺', 4, TRUE),
  ('blouse', 'Blouse', '👚', 1, TRUE),
  ('formal', 'Formal wear', '🤵', 9, TRUE),
  ('bridal', 'Bridal', '👰', 7, TRUE),
  ('curtains', 'Curtains', '🪟', 2, TRUE),
  ('special', 'Special order', '⭐', 4, TRUE)
ON CONFLICT (id) DO NOTHING;

-- Sample Alterations for Pants
INSERT INTO alterations (garment_id, name) VALUES
  ('pants', 'Hem — shorten'),
  ('pants', 'Hem — lengthen'),
  ('pants', 'Waist — take in'),
  ('pants', 'Waist — let out'),
  ('pants', 'Sides — take in'),
  ('pants', 'Sides — let out'),
  ('pants', 'Leg taper'),
  ('pants', 'Zip replacement')
ON CONFLICT DO NOTHING;

-- Sample Alterations for Shirt
INSERT INTO alterations (garment_id, name) VALUES
  ('shirt', 'Collar replacement'),
  ('shirt', 'Sleeve — shorten'),
  ('shirt', 'Sleeve — lengthen'),
  ('shirt', 'Sides — take in'),
  ('shirt', 'Sides — let out'),
  ('shirt', 'Cuff replacement'),
  ('shirt', 'Button replacement')
ON CONFLICT DO NOTHING;

-- Sample Alterations for Dress
INSERT INTO alterations (garment_id, name) VALUES
  ('dress', 'Hem — shorten'),
  ('dress', 'Hem — lengthen'),
  ('dress', 'Waist — take in'),
  ('dress', 'Waist — let out'),
  ('dress', 'Bust — take in'),
  ('dress', 'Shoulder — take in'),
  ('dress', 'Strap adjustment'),
  ('dress', 'Zip replacement')
ON CONFLICT DO NOTHING;
