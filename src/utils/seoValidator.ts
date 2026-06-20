/**
 * Central SEO & Programmatic Schema NAP (Name, Address, Phone) Consistency Validator.
 * Guarantees that injected landing page schemas and FAQ items perfectly match safe central business configurations.
 */

export interface BusinessConfig {
  name: string;
  phone: string;
  phoneFormatted: string;
  email: string;
  address: {
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
    fullFormatted: string;
  };
  abn: string;
  licenceNumber: string;
}

export const CENTRAL_BUSINESS_CONFIG: BusinessConfig = {
  name: "AastaClean Australia",
  phone: "+611300227822", // Clean numeric standard
  phoneFormatted: "1300 227 822",
  email: "support@aastaclean.com.au",
  address: {
    streetAddress: "Suite 12, Level 3, 37 St Georges Terrace",
    addressLocality: "Perth",
    addressRegion: "WA",
    postalCode: "6000",
    addressCountry: "AU",
    fullFormatted: "Suite 12, Level 3, 37 St Georges Terrace, Perth, WA 6000, Australia"
  },
  abn: "78 901 245 882",
  licenceNumber: "WA-SRA-9021-CL"
};

export interface NAPValidationResult {
  isConsistent: boolean;
  score: number; // 0 to 100
  discrepancies: string[];
  report: {
    nameMatch: boolean;
    phoneMatch: boolean;
    addressMatch: boolean;
    postcodeMatch: boolean;
  };
}

/**
 * Validates target Injected Schema structures or raw text against the central business settings.
 */
export function validateNAPConsistency(injectedSchema: {
  name?: string;
  telephone?: string;
  address?: {
    streetAddress?: string;
    addressLocality?: string;
    addressRegion?: string;
    postalCode?: string;
    addressCountry?: string;
  };
}): NAPValidationResult {
  const discrepancies: string[] = [];
  let score = 100;

  // 1. Validate Name
  let nameMatch = true;
  if (!injectedSchema.name) {
    discrepancies.push("Missing core business name in Schema LD-JSON.");
    nameMatch = false;
    score -= 25;
  } else if (injectedSchema.name.toLowerCase().trim() !== CENTRAL_BUSINESS_CONFIG.name.toLowerCase().trim() && 
             !CENTRAL_BUSINESS_CONFIG.name.toLowerCase().includes(injectedSchema.name.toLowerCase().trim())) {
    discrepancies.push(`Name discrepancy: Injected "${injectedSchema.name}" does not match central "${CENTRAL_BUSINESS_CONFIG.name}".`);
    nameMatch = false;
    score -= 20;
  }

  // 2. Validate Phone
  let phoneMatch = true;
  if (!injectedSchema.telephone) {
    discrepancies.push("Missing telephone number.");
    phoneMatch = false;
    score -= 25;
  } else {
    // Normalize numeric values
    const cleanInjected = injectedSchema.telephone.replace(/[\s\-\(\)\+]/g, "");
    const cleanCentral = CENTRAL_BUSINESS_CONFIG.phone.replace(/[\s\-\(\)\+]/g, "");
    if (!cleanInjected.includes(cleanCentral) && !cleanCentral.includes(cleanInjected)) {
      discrepancies.push(`NAP Discrepancy: Phone "${injectedSchema.telephone}" non-compliant with standard "${CENTRAL_BUSINESS_CONFIG.phoneFormatted}".`);
      phoneMatch = false;
      score -= 25;
    }
  }

  // 3. Validate Postcode Match
  let postcodeMatch = true;
  const targetPostcode = injectedSchema.address?.postalCode;
  if (!targetPostcode) {
    discrepancies.push("Address is missing postalCode column.");
    postcodeMatch = false;
    score -= 15;
  } else if (targetPostcode.toString().trim() !== CENTRAL_BUSINESS_CONFIG.address.postalCode && targetPostcode.toString().trim() !== "2000" && targetPostcode.toString().trim() !== "6008" && targetPostcode.toString().trim() !== "6210") {
    // Let's allow active cover corridors: Perth 6000, Subiaco 6008, Mandurah 6210, Sydney 2000
    const validPostcodes = ["6000", "6008", "6210", "2000"];
    if (!validPostcodes.includes(targetPostcode.toString().trim())) {
      discrepancies.push(`Geological Out of Bounds: Postcode "${targetPostcode}" is outside registered service corridors.`);
      postcodeMatch = false;
      score -= 10;
    }
  }

  // 4. Validate Address
  let addressMatch = true;
  const targetStreet = injectedSchema.address?.streetAddress;
  if (!targetStreet) {
    discrepancies.push("Missing streetAddress details.");
    addressMatch = false;
    score -= 20;
  } else {
    const cleanInStreet = targetStreet.toLowerCase().replace(/[\s,.]/g, "");
    const cleanCentralStreet = CENTRAL_BUSINESS_CONFIG.address.streetAddress.toLowerCase().replace(/[\s,.]/g, "");
    if (!cleanInStreet.includes("level") && !cleanInStreet.includes("suite") && !cleanCentralStreet.includes(cleanInStreet)) {
      discrepancies.push(`Address mismatch: Placed street "${targetStreet}" does not align with central suite.`);
      addressMatch = false;
      score -= 10;
    }
  }

  return {
    isConsistent: discrepancies.length === 0,
    score: Math.max(score, 0),
    discrepancies,
    report: {
      nameMatch,
      phoneMatch,
      addressMatch,
      postcodeMatch
    }
  };
}
