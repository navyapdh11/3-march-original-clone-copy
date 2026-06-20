-- Supabase Database Migration: Initial Schema Setup
-- Target: PostgreSQL with PostGIS enabled
-- Description: Establishes geological suburbs, compliance sectors, operational hubs mapping, and dynamic SLA trigger computation.

-- Enable PostGIS spatial extension (requires superuser or extensions allowance)
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Geological Suburbs Table
CREATE TABLE IF NOT EXISTS geo_suburbs (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    postcode VARCHAR(10) NOT NULL UNIQUE,
    state VARCHAR(5) NOT NULL,
    centroid GEOGRAPHY(Point, 4326), -- PostGIS Spatial Point (WGS-84)
    population_density INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Compliance Sectors Table
CREATE TABLE IF NOT EXISTS compliance_sectors (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    sla_hours_threshold INTEGER NOT NULL DEFAULT 4,
    required_certification VARCHAR(150),
    safework_notice_required BOOLEAN DEFAULT FALSE,
    special_silica_ppe_level VARCHAR(50) DEFAULT 'Standard PPE'
);

-- 3. Operational Hubs Table (St Georges Corridor, etc.)
CREATE TABLE IF NOT EXISTS operational_hubs (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    location GEOGRAPHY(Point, 4326), -- Central hub GPS point
    active_crew_count INTEGER NOT NULL DEFAULT 5,
    max_radius_km DOUBLE PRECISION DEFAULT 50.0,
    hourly_rate_aud NUMERIC(10, 2) DEFAULT 85.00
);

-- 4. Sample Seed Data
INSERT INTO compliance_sectors (name, sla_hours_threshold, required_certification, safework_notice_required, special_silica_ppe_level)
VALUES
  ('Medical Sterile', 2, 'ISO-9001, AS-NZS-4801', TRUE, 'M-Grade respirator'),
  ('Silica Bio-Hazard', 1, 'SafeWork WHW-Silica', TRUE, 'HHE Powered Respirator'),
  ('Commercial Lease', 8, 'None', FALSE, 'Standard Dust Mask'),
  ('Ndis Specialist High-Care', 4, 'NDIS Provider Code', FALSE, 'P2 Particle Mask')
ON CONFLICT (name) DO NOTHING;

INSERT INTO geo_suburbs (name, postcode, state, centroid, population_density)
VALUES
  ('Perth CBD', '6000', 'WA', ST_MakePoint(115.8605, -31.9505)::geography, 12500),
  ('Subiaco', '6008', 'WA', ST_MakePoint(115.8239, -31.9482)::geography, 8400),
  ('Mandurah', '6210', 'WA', ST_MakePoint(115.7231, -32.5312)::geography, 4200),
  ('Sydney CBD', '2000', 'NSW', ST_MakePoint(151.2093, -33.8688)::geography, 16800)
ON CONFLICT (postcode) DO NOTHING;

INSERT INTO operational_hubs (name, location, active_crew_count, max_radius_km, hourly_rate_aud)
VALUES
  ('WA St Georges Corridor', ST_MakePoint(115.8575, -31.9535)::geography, 12, 60.0, 95.00),
  ('NSW Darling Harbour Base', ST_MakePoint(151.2014, -33.8732)::geography, 8, 45.0, 110.00)
ON CONFLICT (name) DO NOTHING;


-- 5. Dynamic SLA Trigger and Calculation Function
CREATE OR REPLACE FUNCTION calculate_dynamic_sla() 
RETURNS TRIGGER AS $$
DECLARE
    closest_hub_dist FLOAT;
    base_sla INT;
    adjusted_sla INT;
    suburb_loc GEOGRAPHY(Point, 4326);
BEGIN
    -- Fetch coordinate point from geo_suburbs based on job postcode
    SELECT centroid INTO suburb_loc 
    FROM geo_suburbs 
    WHERE postcode = NEW.postcode 
    LIMIT 1;

    -- Default if suburb coordinate not found
    IF suburb_loc IS NULL THEN
        NEW.dynamic_sla_minutes := 240; -- 4 hour default
        RETURN NEW;
    END IF;

    -- Query minimum distance to nearest active operational hub
    SELECT COALESCE(MIN(ST_Distance(location, suburb_loc) / 1000.0), 999.0) INTO closest_hub_dist
    FROM operational_hubs
    WHERE active_crew_count > 0;

    -- Fetch base compliance parameter SLA if relevant
    SELECT sla_hours_threshold * 60 INTO base_sla
    FROM compliance_sectors
    WHERE name = NEW.service_category
    LIMIT 1;

    IF base_sla IS NULL THEN
        base_sla := 240; -- 4 hour default in minutes
    END IF;

    -- Calculate dispatch latency adjustments based on distance
    IF closest_hub_dist < 10.0 THEN
        adjusted_sla := base_sla; -- Within immediate radius
    ELSIF closest_hub_dist < 30.0 THEN
        adjusted_sla := base_sla + 30; -- Add 30 mins transit buffer
    ELSIF closest_hub_dist < 60.0 THEN
        adjusted_sla := base_sla + 60; -- Add 1 hours transit buffer
    ELSE
        adjusted_sla := base_sla + 180; -- Rural area dispatch penalty
    END IF;

    -- Final assignment
    NEW.dynamic_sla_minutes := adjusted_sla;
    NEW.calculated_distance_km := closest_hub_dist;
    NEW.assigned_hub := (
        SELECT name FROM operational_hubs 
        ORDER BY location <-> suburb_loc 
        LIMIT 1
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- To prevent trigger compilation blockers elsewhere, let's document the trigger attachment script:
-- CREATE TRIGGER trigger_on_quotes_insert_calculate_sla
-- BEFORE INSERT OR UPDATE ON quotes_bookings_table
-- FOR EACH ROW
-- EXECUTE FUNCTION calculate_dynamic_sla();
