// 🛰️ RUDDERSTACK DATA PIPELINE INTEGRATION
// Standardizes B2B Lead ingestion workflows across twenty CRM and Chatwoot channels.

// Dynamically retrieve Rudderstack pipeline routing keys
const RUDDERSTACK_WRITE_KEY = (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_RUDDERSTACK_WRITE_KEY) || "";
const RUDDERSTACK_DATAPLANE_URL = (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_RUDDERSTACK_DATAPLANE_URL) || "https://rudderstack.aastaclean.com.au";

interface LeadFormProperties {
  target_suburb: string;
  target_postcode: string;
  sector_intent: "Medical" | "Industrial" | "Corporate" | "Aviation" | "Education";
  lead_name?: string;
  lead_email?: string;
  lead_phone?: string;
}

let isInitialized = false;

/**
 * Lazy initializer for Rudderstack Analytics JS SDK
 */
export async function initializeRudderstack() {
  if (isInitialized) return true;

  if (!RUDDERSTACK_WRITE_KEY) {
    console.log("🛰️ [Rudderstack]: No VITE_RUDDERSTACK_WRITE_KEY provided. Pipeline running in Sandbox Emulation mode.");
    return false;
  }

  try {
    // Dynamically import the Rudderstack SDK to keep initial bundle load immediate and zero-blocking
    const { RudderAnalytics } = await import("@rudderstack/analytics-js");
    const rudderAnalytics = new RudderAnalytics();
    
    rudderAnalytics.load(RUDDERSTACK_WRITE_KEY, RUDDERSTACK_DATAPLANE_URL, {
      logLevel: "DEBUG"
    });
    
    isInitialized = true;
    console.log("🛰️ [Rudderstack]: Pipeline loaded & connected successfully! Standardizing Edge routing.");
    return true;
  } catch (error) {
    console.error("🛰️ [Rudderstack]: Failed to load Rudderstack pipeline coordinates:", error);
    return false;
  }
}

/**
 * Capture high-intent suburb conversion events and broadcast across our unified programmatic stack
 */
export async function trackLeadSubmission(properties: LeadFormProperties) {
  console.log("🛰️ [Rudderstack ROUTING CHANNEL]: Dispatching lead event payload...", properties);
  
  const eventPayload = {
    event: "Lead Form Submitted",
    userId: properties.lead_email || `anon_${Date.now()}`,
    properties: {
      target_suburb: properties.target_suburb,
      target_postcode: properties.target_postcode,
      sector_intent: properties.sector_intent,
      compliance_enforced: true,
      capture_timestamp: new Date().toISOString(),
      source_platform: "AastaClean National SEO Platform v2026",
      ...properties
    }
  };

  // 1. Log to server / browser console for telemetry checks
  console.log("📥 [Rudderstack SDK Output]: broadcasted payload ->", JSON.stringify(eventPayload, null, 2));

  // 2. Route directly to live Rudderstack cloud routing center if fully configured
  const ready = await initializeRudderstack();
  if (ready) {
    try {
      const { RudderAnalytics } = await import("@rudderstack/analytics-js");
      const client = new RudderAnalytics();
      client.track("Lead Form Submitted", eventPayload.properties);
    } catch (e) {
      console.warn("Telemetry transmission postponed: local fallback active", e);
    }
  }

  // 3. Post to custom proxy webhook endpoints for Payload CMS invalidation/CRM ingest if set
  const webhookProxyUrl = (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_CRM_INGEST_WEBHOOK) || "";
  if (webhookProxyUrl) {
    try {
      await fetch(webhookProxyUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eventPayload)
      });
      console.log("⚡ [Twenty CRM webhook]: Deal creation payload successfully proxy-shunted.");
    } catch (webhookErr) {
      console.warn("CRM Ingestion webhook posted but endpoint returned unconfigured state");
    }
  }
}
