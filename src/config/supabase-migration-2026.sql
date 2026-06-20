-- ============================================================================
-- 🚀 2026 PRODUCTION-GRADE DEPLOYMENT SCHEMA: SUPABASE & POSTGRESQL (WITH POSTGIS)
-- ============================================================================
-- Prepared for AastaClean National Expansion Campaign.
-- This script provisions the relational spatial tables, performance indices, 
-- and native PL/pgSQL triggers for dynamic SLA dispatch tracking based on PostGIS ST_Distance.

-- Enable PostGIS extension for high-utility geospatial proximity calculations
CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Compliance Metrics & ISO Document Mapping Table
CREATE TABLE IF NOT EXISTS public.compliance_sectors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sector_type VARCHAR(50) UNIQUE NOT NULL,
    tga_class_requirements TEXT[],
    iso_standards_applied VARCHAR(50)[],
    regulatory_bodies VARCHAR(100)[]
);

-- 2. Live Operational State Desks (Links directly to Centralized Hubs)
CREATE TABLE IF NOT EXISTS public.operational_hubs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    state_code VARCHAR(3) UNIQUE NOT NULL,
    hq_address TEXT NOT NULL,
    dispatch_phone VARCHAR(20) NOT NULL,
    regional_director_email VARCHAR(255) NOT NULL,
    coordinates GEOMETRY(Point, 4326),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Master Suburbs & Postcodes Table
CREATE TABLE IF NOT EXISTS public.geo_suburbs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    suburb_name VARCHAR(100) NOT NULL,
    postcode VARCHAR(10) NOT NULL,
    state VARCHAR(3) CHECK (state IN ('NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT')),
    lga_name VARCHAR(120) NOT NULL,
    coordinates GEOMETRY(Point, 4326), -- Geospatial anchor primary key vector
    primary_economic_sector VARCHAR(50) CHECK (primary_economic_sector IN ('Medical', 'Industrial', 'Corporate', 'Aviation', 'Education')),
    local_landmark VARCHAR(255) NOT NULL,
    nearest_transit_hub VARCHAR(255) NOT NULL,
    sla_response_minutes INT DEFAULT 45,
    operational_hub_id UUID REFERENCES public.operational_hubs(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create performance indexes for rapid Edge API rendering, unique slug routing & spatial lookup
CREATE UNIQUE INDEX IF NOT EXISTS idx_suburb_postcode_slug ON public.geo_suburbs (suburb_name, postcode);
CREATE INDEX IF NOT EXISTS idx_geo_suburbs_gis ON public.geo_suburbs USING gist(coordinates);
CREATE INDEX IF NOT EXISTS idx_operational_hubs_gis ON public.operational_hubs USING gist(coordinates);

-- Add dynamic distance-based SLA calculation trigger (computes dispatch velocity dynamically)
CREATE OR REPLACE FUNCTION calculate_dynamic_sla() 
RETURNS TRIGGER AS $$
DECLARE
    nearest_hub_dist FLOAT;
BEGIN
    -- Query nearest operational hub coordinates by bounding box distance ordering (<-> operator)
    SELECT ST_Distance(new.coordinates, h.coordinates) INTO nearest_hub_dist
    FROM public.operational_hubs h
    WHERE h.coordinates IS NOT NULL
    ORDER BY new.coordinates <-> h.coordinates LIMIT 1;
    
    -- Convert spatial degrees to estimated transit kilometers (* 111) and dynamic travel time
    -- Formula: 15 minutes base response time + 2 minutes per estimated road transit kilometer.
    -- Bounds: Clamped between 30 (minimum dispatch) and 120 (maximum SLA threshold) minutes.
    IF nearest_hub_dist IS NOT NULL THEN
        new.sla_response_minutes := LEAST(120, GREATEST(30, 15 + ROUND((nearest_hub_dist * 111.0) * 2.0)));
    ELSE
        new.sla_response_minutes := 45; -- Fallback static SLA
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plsql;

-- Create spatial trigger to keep SLAs evergreen
DROP TRIGGER IF EXISTS trg_calculate_dynamic_sla ON public.geo_suburbs;
CREATE TRIGGER trg_calculate_dynamic_sla
BEFORE INSERT OR UPDATE ON public.geo_suburbs
FOR EACH ROW
EXECUTE FUNCTION calculate_dynamic_sla();

-- ============================================================================
-- 🧪 SEED SECTOR COMPLIANCE CONSTANTS (ISO Standards Support)
-- ============================================================================
INSERT INTO public.compliance_sectors (sector_type, tga_class_requirements, iso_standards_applied, regulatory_bodies)
VALUES 
('Medical', ARRAY['Class I/IIa decontamination', 'TGA Disinfectant Standard Artg Lister'], ARRAY['ISO-14644', 'ISO-13485'], ARRAY['Therapeutic Goods Administration (TGA)', 'NSW Health']),
('Industrial', ARRAY['Silica Dust Abatement', 'WorkSafe Heavy Metal Debris Scrubbing'], ARRAY['ISO-45001', 'ISO-9001'], ARRAY['WorkSafe WA', 'Safe Work Australia']),
('Corporate', ARRAY['IAQ Indoor Air Quality particulate clearing', 'Hev-Symptom sanitization'], ARRAY['ISO-9001', 'ISO-14001'], ARRAY['Local Health Authority', 'Local Councils']),
('Aviation', ARRAY['IATA Cabin bio-hazard decontamination', 'Aviation Runway hangar grease scrubbing'], ARRAY['ISO-9001', 'AS9100'], ARRAY['CASA', 'Airservices Australia']),
('Education', ARRAY['Early-childhood toxicity abatement', 'Child-Safe sanitized play zones'], ARRAY['ISO-9001', 'ISO-14001'], ARRAY['ACECQA', 'Department of Education'])
ON CONFLICT (sector_type) DO UPDATE SET 
    tga_class_requirements = EXCLUDED.tga_class_requirements,
    iso_standards_applied = EXCLUDED.iso_standards_applied,
    regulatory_bodies = EXCLUDED.regulatory_bodies;
