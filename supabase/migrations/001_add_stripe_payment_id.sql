-- Add stripe_payment_id column to payments table for Stripe webhook tracking
-- This allows us to prevent duplicate payments from webhook retries

ALTER TABLE payments 
ADD COLUMN stripe_payment_id TEXT UNIQUE;

-- Create index for faster lookups
CREATE INDEX idx_payments_stripe_id ON payments(stripe_payment_id);

-- Add comment
COMMENT ON COLUMN payments.stripe_payment_id IS 'Stripe PaymentIntent ID for webhook tracking and deduplication';
