-- ============================================================================
-- AI-Powered Tour Planner & Real-Time Travel Companion
-- PostgreSQL Schema & Seed Data (database/init.sql)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Drop tables in reverse dependency order for clean re-initialization
DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS financial_ledger CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS location_logs CASCADE;
DROP TABLE IF EXISTS itinerary_days CASCADE;
DROP TABLE IF EXISTS tourist_places CASCADE;
DROP TABLE IF EXISTS tour_requests CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================================
-- 1. USERS
-- ============================================================================
CREATE TABLE users (
    id                  BIGSERIAL PRIMARY KEY,
    name                VARCHAR(120) NOT NULL,
    email               VARCHAR(180) NOT NULL UNIQUE,
    password_hash       VARCHAR(255) NOT NULL,
    role                VARCHAR(30)  NOT NULL DEFAULT 'ROLE_USER', -- ROLE_USER, ROLE_ADMIN
    subscription_status VARCHAR(30)  NOT NULL DEFAULT 'FREE',      -- FREE, ACTIVE_PRO, EXPIRED
    auth_provider       VARCHAR(30)  NOT NULL DEFAULT 'LOCAL',     -- LOCAL, GOOGLE (SSO-ready)
    provider_id         VARCHAR(180),
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);

-- ============================================================================
-- 2. TOUR REQUESTS
-- ============================================================================
CREATE TABLE tour_requests (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    destination         VARCHAR(150) NOT NULL,
    start_date          DATE NOT NULL,
    end_date            DATE NOT NULL,
    budget              NUMERIC(12, 2) NOT NULL,
    travelers_count     INT NOT NULL DEFAULT 1,
    interests           TEXT,
    status              VARCHAR(30) NOT NULL DEFAULT 'PLANNED',    -- PLANNED, ACTIVE, COMPLETED, CANCELLED
    payment_status      VARCHAR(30) NOT NULL DEFAULT 'PENDING',    -- PENDING, PAID, UNLOCKED_BY_SUBSCRIPTION
    generation_source   VARCHAR(40) NOT NULL DEFAULT 'AI_GEMINI',  -- AI_GEMINI, FALLBACK_RULE_BASED
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tour_requests_user ON tour_requests(user_id);
CREATE INDEX idx_tour_requests_dest ON tour_requests(LOWER(destination));

-- ============================================================================
-- 3. TOURIST PLACES (Also powers the Rule-Based Fallback Engine)
-- ============================================================================
CREATE TABLE tourist_places (
    id                  BIGSERIAL PRIMARY KEY,
    name                VARCHAR(180) NOT NULL,
    city                VARCHAR(120) NOT NULL,
    category            VARCHAR(80)  NOT NULL,                     -- Heritage, Nature, Food, Adventure, Spiritual, Culture
    description         TEXT NOT NULL,
    avg_cost            NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    best_time_to_visit  VARCHAR(120) NOT NULL,
    latitude            DOUBLE PRECISION,
    longitude           DOUBLE PRECISION,
    is_fallback_default BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_tourist_places_city ON tourist_places(LOWER(city));
CREATE INDEX idx_tourist_places_fallback ON tourist_places(is_fallback_default);

-- ============================================================================
-- 4. ITINERARY DAYS
-- ============================================================================
CREATE TABLE itinerary_days (
    id                  BIGSERIAL PRIMARY KEY,
    tour_request_id     BIGINT NOT NULL REFERENCES tour_requests(id) ON DELETE CASCADE,
    day_number          INT NOT NULL,
    activities_json     TEXT NOT NULL,                             -- Structured JSON array of day activities
    estimated_cost      NUMERIC(12, 2) NOT NULL DEFAULT 0.00
);

CREATE INDEX idx_itinerary_days_tour ON itinerary_days(tour_request_id);

-- ============================================================================
-- 5. LOCATION LOGS (Real-Time Travel Companion)
-- ============================================================================
CREATE TABLE location_logs (
    id                  BIGSERIAL PRIMARY KEY,
    tour_request_id     BIGINT NOT NULL REFERENCES tour_requests(id) ON DELETE CASCADE,
    latitude            DOUBLE PRECISION NOT NULL,
    longitude           DOUBLE PRECISION NOT NULL,
    logged_at           TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    alert_generated     TEXT
);

CREATE INDEX idx_location_logs_tour ON location_logs(tour_request_id);

-- ============================================================================
-- 6. PAYMENTS (Razorpay Per-Tour & Subscription)
-- ============================================================================
CREATE TABLE payments (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tour_request_id     BIGINT REFERENCES tour_requests(id) ON DELETE SET NULL,
    amount              NUMERIC(12, 2) NOT NULL,
    type                VARCHAR(30) NOT NULL,                      -- PER_TOUR, SUBSCRIPTION
    gateway_ref_id      VARCHAR(180) NOT NULL,
    payment_method      VARCHAR(50) DEFAULT 'UPI',                 -- UPI, GPAY, PHONEPE, CARD
    status              VARCHAR(30) NOT NULL DEFAULT 'CREATED',    -- CREATED, SUCCESS, FAILED, REFUNDED
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_user ON payments(user_id);
CREATE INDEX idx_payments_gateway_ref ON payments(gateway_ref_id);

-- ============================================================================
-- 7. FINANCIAL LEDGER (Admin Balance Sheet: Income & Expenses)
-- ============================================================================
CREATE TABLE financial_ledger (
    id                  BIGSERIAL PRIMARY KEY,
    entry_type          VARCHAR(20) NOT NULL,                      -- INCOME, EXPENSE
    category            VARCHAR(80) NOT NULL,                      -- TOUR_PLAN_FEE, SUBSCRIPTION_FEE, GEMINI_API, CLOUD_HOSTING, REFUND, MARKETING
    amount              NUMERIC(12, 2) NOT NULL,
    description         TEXT NOT NULL,
    entry_date          DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE INDEX idx_ledger_date ON financial_ledger(entry_date);

-- ============================================================================
-- 8. REVIEWS & RATINGS
-- ============================================================================
CREATE TABLE reviews (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    place_id            BIGINT NOT NULL REFERENCES tourist_places(id) ON DELETE CASCADE,
    rating              INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment             TEXT,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reviews_place ON reviews(place_id);

-- ============================================================================
-- 9. ACTIVITY LOGS (Audit & Admin Reporting)
-- ============================================================================
CREATE TABLE activity_logs (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action              VARCHAR(100) NOT NULL,
    endpoint            VARCHAR(200) NOT NULL,
    metadata            TEXT,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activity_logs_user ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_created ON activity_logs(created_at DESC);

-- ============================================================================
-- SEED DATA
-- ============================================================================
-- Passwords (BCrypt):
--   admin@tourplanner.ai -> Admin@123
--   arjun@traveler.in    -> User@123
--   priya@traveler.in    -> User@123
INSERT INTO users (name, email, password_hash, role, subscription_status, auth_provider) VALUES
('System Admin', 'admin@tourplanner.ai', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'ROLE_ADMIN', 'ACTIVE_PRO', 'LOCAL'),
('Arjun Mehta', 'arjun@traveler.in', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'ROLE_USER', 'FREE', 'LOCAL'),
('Priya Sharma', 'priya@traveler.in', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'ROLE_USER', 'ACTIVE_PRO', 'LOCAL');

-- Fallback & Popular Tourist Places (India + Global)
INSERT INTO tourist_places (name, city, category, description, avg_cost, best_time_to_visit, latitude, longitude, is_fallback_default) VALUES
-- Jaipur
('Amber Fort & Palace', 'Jaipur', 'Heritage', 'Majestic hilltop Rajput fort overlooking Maota Lake with intricate mirror work at Sheesh Mahal.', 550.00, '08:00 AM - 11:30 AM', 26.9855, 75.8513, TRUE),
('Hawa Mahal', 'Jaipur', 'Heritage', 'Iconic five-story pink sandstone palace with 953 jharokha lattice windows in the heart of Jaipur.', 200.00, '09:00 AM - 11:00 AM', 26.9239, 75.8267, TRUE),
('City Palace Jaipur', 'Jaipur', 'Culture', 'Royal residence blending Mughal and Rajput architecture with courtyards, museums, and art galleries.', 700.00, '10:00 AM - 01:00 PM', 26.9258, 75.8237, TRUE),
('Chokhi Dhani Village', 'Jaipur', 'Food', 'Traditional Rajasthani cultural village offering folk dances, camel rides, and authentic thali dinner.', 950.00, '06:00 PM - 09:30 PM', 26.7685, 75.8384, TRUE),
('Nahargarh Fort Sunset Point', 'Jaipur', 'Nature', 'Scenic Aravalli ridge fort famous for panoramic sunset views over the Pink City.', 250.00, '04:30 PM - 06:30 PM', 26.9373, 75.8155, TRUE),

-- Goa
('Baga & Calangute Beach', 'Goa', 'Nature', 'Lively North Goa coastline known for water sports, beach shacks, and sunset strolls.', 600.00, '04:00 PM - 07:30 PM', 15.5553, 73.7517, TRUE),
('Fort Aguada', 'Goa', 'Heritage', '17th-century Portuguese sea fort and lighthouse offering sweeping views of the Arabian Sea.', 150.00, '09:30 AM - 12:00 PM', 15.4920, 73.7737, TRUE),
('Basilica of Bom Jesus', 'Goa', 'Spiritual', 'UNESCO World Heritage baroque church in Old Goa housing the mortal remains of St. Francis Xavier.', 100.00, '09:00 AM - 11:30 AM', 15.5009, 73.9116, TRUE),
('Dudhsagar Waterfalls', 'Goa', 'Adventure', 'Spectacular four-tiered waterfall on the Mandovi River surrounded by lush Western Ghats forest.', 1400.00, '07:00 AM - 02:00 PM', 15.3144, 74.3143, TRUE),

-- Manali
('Solang Valley', 'Manali', 'Adventure', 'Alpine valley famous for paragliding, zorbing, skiing, and snow-capped Himalayan views.', 1200.00, '09:00 AM - 03:00 PM', 32.3161, 77.1570, TRUE),
('Hadimba Devi Temple', 'Manali', 'Spiritual', 'Ancient cedar-wood pagoda temple nestled inside peaceful Dhungiri Van Vihar forest.', 100.00, '08:30 AM - 11:00 AM', 32.2484, 77.1806, TRUE),
('Old Manali Cafe Trail', 'Manali', 'Food', 'Riverside bohemian lanes lined with mountain cafes, live acoustic music, and local Himachali trout.', 750.00, '05:00 PM - 09:00 PM', 32.2569, 77.1842, TRUE),

-- Bengaluru
('Lalbagh Botanical Garden', 'Bengaluru', 'Nature', 'Historic 240-acre botanical garden featuring a Victorian glasshouse and rare tropical flora.', 100.00, '07:00 AM - 10:00 AM', 12.9507, 77.5848, TRUE),
('Bangalore Palace', 'Bengaluru', 'Heritage', 'Tudor-style royal palace with fortified towers, wood carvings, and lush grounds.', 480.00, '10:30 AM - 01:00 PM', 12.9988, 77.5921, TRUE),
('VV Puram Food Street', 'Bengaluru', 'Food', 'Iconic evening street-food lane serving hot dosas, holige, and South Indian delicacies.', 400.00, '06:30 PM - 09:30 PM', 12.9486, 77.5754, TRUE),

-- Global Fallback Defaults (Generic / Paris / Tokyo / Bali)
('Eiffel Tower & Champ de Mars', 'Paris', 'Heritage', 'World-famous iron lattice tower with panoramic views over the Seine and Paris skyline.', 2500.00, '09:30 AM - 12:30 PM', 48.8584, 2.2945, TRUE),
('Louvre Museum', 'Paris', 'Culture', 'Historic palace and the world''s largest art museum, home to the Mona Lisa and classical sculptures.', 1900.00, '10:00 AM - 02:00 PM', 48.8606, 2.3376, TRUE),
('Senso-ji Temple Asakusa', 'Tokyo', 'Spiritual', 'Tokyo''s oldest Buddhist temple approached via lively Nakamise-dori craft and snack street.', 500.00, '08:00 AM - 11:00 AM', 35.7148, 139.7967, TRUE);

-- Sample Financial Ledger Data for Admin Dashboard Charts
INSERT INTO financial_ledger (entry_type, category, amount, description, entry_date) VALUES
('INCOME', 'TOUR_PLAN_FEE', 499.00, 'Per-tour itinerary unlock - Jaipur Heritage Trip', CURRENT_DATE - INTERVAL '14 days'),
('INCOME', 'SUBSCRIPTION_FEE', 1499.00, 'Pro Traveler Quarterly Subscription - Priya Sharma', CURRENT_DATE - INTERVAL '12 days'),
('EXPENSE', 'CLOUD_HOSTING', 850.00, 'PostgreSQL & Spring Boot Cloud Instance', CURRENT_DATE - INTERVAL '10 days'),
('INCOME', 'TOUR_PLAN_FEE', 499.00, 'Per-tour itinerary unlock - Goa Coastal Escape', CURRENT_DATE - INTERVAL '8 days'),
('EXPENSE', 'GEMINI_API', 220.00, 'Gemini API Pro quota overage buffer', CURRENT_DATE - INTERVAL '6 days'),
('INCOME', 'TOUR_PLAN_FEE', 499.00, 'Per-tour itinerary unlock - Manali Adventure', CURRENT_DATE - INTERVAL '4 days'),
('EXPENSE', 'REFUND', 199.00, 'Partial goodwill refund for cancelled trip', CURRENT_DATE - INTERVAL '2 days'),
('INCOME', 'SUBSCRIPTION_FEE', 1499.00, 'Pro Traveler Quarterly Subscription - Renewal', CURRENT_DATE - INTERVAL '1 day');

-- Sample Reviews
INSERT INTO reviews (user_id, place_id, rating, comment) VALUES
(2, 1, 5, 'Amber Fort at 8 AM was breathtaking! The AI schedule helped us beat the noon crowd.'),
(3, 6, 4, 'Baga Beach sunset shacks were great, though weekends get busy.'),
(2, 10, 5, 'Solang Valley paragliding was unforgettable. Smooth timing!');
