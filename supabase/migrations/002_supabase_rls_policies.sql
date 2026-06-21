-- Supabase RLS policies for AMS roles: Admin, Licensee, Staff
-- Apply this migration in Supabase SQL editor or migration pipeline.

CREATE SCHEMA IF NOT EXISTS app;

-- Enable RLS on core tables.
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE garments ENABLE ROW LEVEL SECURITY;
ALTER TABLE garment_alterations ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE comm_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE garment_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE alterations ENABLE ROW LEVEL SECURITY;

-- Utility functions to read JWT claims passed by Supabase PostgREST.
CREATE OR REPLACE FUNCTION app.jwt_claim_text(claim TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE((current_setting('request.jwt.claims', true)::jsonb ->> claim), '');
$$;

CREATE OR REPLACE FUNCTION app.jwt_claim_bigint(claim TEXT)
RETURNS BIGINT
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(app.jwt_claim_text(claim), '')::BIGINT;
$$;

-- Clean up old policies to keep migration idempotent.
DROP POLICY IF EXISTS locations_admin_all ON locations;
DROP POLICY IF EXISTS locations_role_read ON locations;
DROP POLICY IF EXISTS users_admin_all ON users;
DROP POLICY IF EXISTS users_role_read ON users;
DROP POLICY IF EXISTS customers_role_access ON customers;
DROP POLICY IF EXISTS orders_role_access ON orders;
DROP POLICY IF EXISTS garments_role_access ON garments;
DROP POLICY IF EXISTS garment_alterations_role_access ON garment_alterations;
DROP POLICY IF EXISTS payments_role_access ON payments;
DROP POLICY IF EXISTS comm_log_role_access ON comm_log;
DROP POLICY IF EXISTS garment_types_role_read ON garment_types;
DROP POLICY IF EXISTS alterations_role_read ON alterations;

-- Locations
CREATE POLICY locations_admin_all ON locations
  FOR ALL
  USING (app.jwt_claim_text('role') = 'Admin')
  WITH CHECK (app.jwt_claim_text('role') = 'Admin');

CREATE POLICY locations_role_read ON locations
  FOR SELECT
  USING (
    app.jwt_claim_text('role') IN ('Licensee', 'Staff')
    AND id = app.jwt_claim_bigint('location_id')
  );

-- Users
CREATE POLICY users_admin_all ON users
  FOR ALL
  USING (app.jwt_claim_text('role') = 'Admin')
  WITH CHECK (app.jwt_claim_text('role') = 'Admin');

CREATE POLICY users_role_read ON users
  FOR SELECT
  USING (
    app.jwt_claim_text('role') IN ('Licensee', 'Staff')
    AND (
      id = app.jwt_claim_bigint('id')
      OR location_id = app.jwt_claim_bigint('location_id')
    )
  );

-- Customers
CREATE POLICY customers_role_access ON customers
  FOR ALL
  USING (
    app.jwt_claim_text('role') = 'Admin'
    OR location_id = app.jwt_claim_bigint('location_id')
  )
  WITH CHECK (
    app.jwt_claim_text('role') = 'Admin'
    OR location_id = app.jwt_claim_bigint('location_id')
  );

-- Orders
CREATE POLICY orders_role_access ON orders
  FOR ALL
  USING (
    app.jwt_claim_text('role') = 'Admin'
    OR location_id = app.jwt_claim_bigint('location_id')
  )
  WITH CHECK (
    app.jwt_claim_text('role') = 'Admin'
    OR location_id = app.jwt_claim_bigint('location_id')
  );

-- Garments inherit order location.
CREATE POLICY garments_role_access ON garments
  FOR ALL
  USING (
    app.jwt_claim_text('role') = 'Admin'
    OR EXISTS (
      SELECT 1
      FROM orders o
      WHERE o.id = garments.order_id
        AND o.location_id = app.jwt_claim_bigint('location_id')
    )
  )
  WITH CHECK (
    app.jwt_claim_text('role') = 'Admin'
    OR EXISTS (
      SELECT 1
      FROM orders o
      WHERE o.id = garments.order_id
        AND o.location_id = app.jwt_claim_bigint('location_id')
    )
  );

-- Garment alterations inherit garment -> order location.
CREATE POLICY garment_alterations_role_access ON garment_alterations
  FOR ALL
  USING (
    app.jwt_claim_text('role') = 'Admin'
    OR EXISTS (
      SELECT 1
      FROM garments g
      JOIN orders o ON o.id = g.order_id
      WHERE g.id = garment_alterations.garment_id
        AND o.location_id = app.jwt_claim_bigint('location_id')
    )
  )
  WITH CHECK (
    app.jwt_claim_text('role') = 'Admin'
    OR EXISTS (
      SELECT 1
      FROM garments g
      JOIN orders o ON o.id = g.order_id
      WHERE g.id = garment_alterations.garment_id
        AND o.location_id = app.jwt_claim_bigint('location_id')
    )
  );

-- Payments inherit order location.
CREATE POLICY payments_role_access ON payments
  FOR ALL
  USING (
    app.jwt_claim_text('role') = 'Admin'
    OR EXISTS (
      SELECT 1
      FROM orders o
      WHERE o.id = payments.order_id
        AND o.location_id = app.jwt_claim_bigint('location_id')
    )
  )
  WITH CHECK (
    app.jwt_claim_text('role') = 'Admin'
    OR EXISTS (
      SELECT 1
      FROM orders o
      WHERE o.id = payments.order_id
        AND o.location_id = app.jwt_claim_bigint('location_id')
    )
  );

-- Communication log inherits order location.
CREATE POLICY comm_log_role_access ON comm_log
  FOR ALL
  USING (
    app.jwt_claim_text('role') = 'Admin'
    OR EXISTS (
      SELECT 1
      FROM orders o
      WHERE o.id = comm_log.order_id
        AND o.location_id = app.jwt_claim_bigint('location_id')
    )
  )
  WITH CHECK (
    app.jwt_claim_text('role') = 'Admin'
    OR EXISTS (
      SELECT 1
      FROM orders o
      WHERE o.id = comm_log.order_id
        AND o.location_id = app.jwt_claim_bigint('location_id')
    )
  );

-- Catalog tables: readable by all authenticated roles.
CREATE POLICY garment_types_role_read ON garment_types
  FOR SELECT
  USING (app.jwt_claim_text('role') IN ('Admin', 'Licensee', 'Staff'));

CREATE POLICY alterations_role_read ON alterations
  FOR SELECT
  USING (app.jwt_claim_text('role') IN ('Admin', 'Licensee', 'Staff'));
