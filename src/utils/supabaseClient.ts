import { createClient } from "@supabase/supabase-js";

// Check environment configuration keys
const SUPABASE_URL = (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_SUPABASE_URL) || 
                       (typeof process !== "undefined" && process.env?.SUPABASE_URL) || 
                       "";
const SUPABASE_KEY = (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_SUPABASE_ANON_KEY) || 
                       (typeof process !== "undefined" && process.env?.SUPABASE_ANON_KEY) || 
                       "";

// Types for relational dataset mockups
export interface GeoSuburbRecord {
  id: string;
  suburb_name: string;
  postcode: string;
  state: "NSW" | "VIC" | "QLD" | "WA" | "SA" | "TAS" | "ACT" | "NT";
  lga_name: string;
  coordinates: { lon: number; lat: number } | string;
  primary_economic_sector: "Medical" | "Industrial" | "Corporate" | "Aviation" | "Education";
  local_landmark: string;
  nearest_transit_hub: string;
  sla_response_minutes: number;
  operational_hub_id?: string;
  operational_hubs?: {
    hq_address: string;
    dispatch_phone: string;
    regional_director_email: string;
  };
}

// 🧪 Sandboxed Seed Data matching 2026 Production Schemas
const simulatedSuburbsSeed: GeoSuburbRecord[] = [
  {
    id: "sub-101",
    suburb_name: "Subiaco",
    postcode: "6008",
    state: "WA",
    lga_name: "City of Subiaco",
    coordinates: "POINT(115.8244 -31.9461)",
    primary_economic_sector: "Medical",
    local_landmark: "Subiaco Arts Centre",
    nearest_transit_hub: "Subiaco Train Station",
    sla_response_minutes: 30,
    operational_hubs: {
      hq_address: "Subiaco High-St Dispatch Center",
      dispatch_phone: "1300 600 801",
      regional_director_email: "wa.subiaco.hq@aastaclean.com.au"
    }
  },
  {
    id: "sub-102",
    suburb_name: "Fremantle",
    postcode: "6160",
    state: "WA",
    lga_name: "City of Fremantle",
    coordinates: "POINT(115.7439 -32.0569)",
    primary_economic_sector: "Industrial",
    local_landmark: "Fremantle Markets",
    nearest_transit_hub: "Fremantle Terminus",
    sla_response_minutes: 45,
    operational_hubs: {
      hq_address: "Port-Road Logistics Depot",
      dispatch_phone: "1300 616 002",
      regional_director_email: "wa.fremantle.hq@aastaclean.com.au"
    }
  },
  {
    id: "sub-103",
    suburb_name: "Perth CBD",
    postcode: "6000",
    state: "WA",
    lga_name: "City of Perth",
    coordinates: "POINT(115.8575 -31.9505)",
    primary_economic_sector: "Corporate",
    local_landmark: "Elizabeth Quay",
    nearest_transit_hub: "Perth Central Station",
    sla_response_minutes: 30,
    operational_hubs: {
      hq_address: "St Georges Terrace Central Hub",
      dispatch_phone: "1300 600 001",
      regional_director_email: "wa.perth.hq@aastaclean.com.au"
    }
  }
];

class MockSupabaseQueryBuilder {
  private tableName: string;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  select(fields?: string) {
    console.log(`[Supabase CLIENT Sandbox]: Querying fields "${fields || "*"}" on table "${this.tableName}"`);
    return {
      eq: (field: string, val: any) => {
        const filtered = simulatedSuburbsSeed.filter(item => {
          if (field === "suburb_name") return item.suburb_name.toLowerCase() === String(val).toLowerCase();
          if (field === "postcode") return item.postcode === String(val);
          if (field === "state") return item.state === String(val);
          return true;
        });
        return Promise.resolve({ data: filtered, error: null });
      },
      order: (field: string) => {
        return Promise.resolve({ data: [...simulatedSuburbsSeed].sort((a: any, b: any) => String(a[field]).localeCompare(String(b[field]))), error: null });
      },
      then: (resolve: (value: any) => void) => {
        resolve({ data: simulatedSuburbsSeed, error: null });
      }
    };
  }

  insert(data: any) {
    console.log(`[Supabase CLIENT Sandbox]: Simulating record insertion into "${this.tableName}":`, data);
    return Promise.resolve({ data, error: null });
  }

  update(data: any) {
    console.log(`[Supabase CLIENT Sandbox]: Simulating record update in "${this.tableName}":`, data);
    return {
      eq: (field: string, val: any) => Promise.resolve({ data, error: null })
    };
  }
}

/**
 * 🛡️ Lazy connection initializer to prevent application boot crash
 */
export function getSupabase() {
  const isCredentialsConfigured = SUPABASE_URL && SUPABASE_KEY;

  if (isCredentialsConfigured) {
    try {
      return createClient(SUPABASE_URL, SUPABASE_KEY);
    } catch (e) {
      console.warn("🔐 Supabase initialization failed. Booting in diagnostic Mock Mode instead.", e);
    }
  }

  // Fallback seamlessly to the fully typed mock simulation layer
  return {
    from: (tableName: string) => new MockSupabaseQueryBuilder(tableName)
  } as any;
}
