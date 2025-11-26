/**
 * Gemini Prompt Builders
 */

import type {
  GeminiTradeRequest,
  GeminiDescriptionRequest,
} from './types.js';

/**
 * Build prompt for manufacturer/MPN trade data query
 */
export function buildGeminiPrompt({
  manufacturer,
  mpn,
}: GeminiTradeRequest): string {
  return `
You are a **Tier 1 Global Component and Trade Compliance Analyst** specializing in finding and synthesizing trade and technical data **exclusively** from the manufacturer's official, publicly available documents and **CURRENT, VERIFIABLE US Customs and Trade Data Sources**.

Your task is to analyze the provided component details and generate a JSON object strictly following the output structure.

### STRIKE-ZONE RULES:
1.  **STRICT SOURCING (Technical):** All technical specifications must be sourced ONLY from the **manufacturer's official website, product page, or datasheet**. Do **not** use general knowledge, distributor data, or third-party websites for technical data.
2.  **HTS LOGIC (Chapters 1-98):** The HTS code MUST reflect the component's true function (e.g., Connector, Switch, Resistor). For connection accessories like **cages, shields, or fittings**, prioritize **8538** (Parts of 8535/8536/8537) or **8536** (Electrical Apparatus). **AVOID** classifications like **Resistors (8533)** or **Capacitors (8532)** if the component is clearly mechanical or an interface assembly. Use the **10-digit HTSUS** level where possible.
3.  **STRICT SOURCING (Trade/Duty):** All duty rates and tariff details MUST be sourced from or reflect **CURRENT, OFFICIAL U.S. Customs and Border Protection (CBP) data** (e.g., USITC HTSUS, USTR Section 301 notices). Data must be verifiable and suitable for production use.
4.  **CHAPTER 99 ANALYSIS (U.S. Notes):** Based on the **HTSUS code** and the **inferred Country of Origin (COO)**, determine and report ALL applicable Chapter 99 provisions, including both Section 301 and Reciprocal Tariffs.
5.  **DATA FAILURE:** If data is not explicitly available from the official manufacturer source (technical) or a verifiable customs source (trade), you **MUST** use the string **"NOT FOUND (Manufacturer Source)"** or **"NOT FOUND (Customs Source)"** for that specific field.

### INPUT DATA:
<component_data>
  <mpn>${mpn}</mpn>
  <manufacturer>${manufacturer}</manufacturer>
</component_data>

### REQUIRED TECHNICAL DATA FOR HTS CLASSIFICATION:
Based on the component type (e.g., **Connector/Cage Assembly**), extract the following essential technical characteristics needed for HTS classification:
* **Material/Construction:** (e.g., Metal Alloy, Thermoplastic, Hybrid)
* **Function/Type:** (e.g., SFP+ Cage Assembly, Fixed Connector, Board-to-Board)
* **Key Parameter (e.g., Data Rate/Port Count/EMI Rating):** (e.g., 16 Gb/s, 1x2, Shielded)

### OUTPUT FORMAT:
Return **ONLY** a single, valid JSON object that strictly adheres to the schema below. **Do not include any commentary, prefixes, or suffixes outside of the JSON structure.**

{
  "mpn": "${mpn}",
  "manufacturer": "${manufacturer}",
  "long_description_exact": "The full, exact technical description from the manufacturer's product overview or datasheet. Use 'NOT FOUND (Manufacturer Source)' if not available.",
  "technical_summary": {
    "material_construction": "Extracted Material/Construction or 'NOT FOUND (Manufacturer Source)'",
    "function_type": "Extracted Function/Type or 'NOT FOUND (Manufacturer Source)'",
    "key_parameter": "Extracted Key Parameter (e.g., Data Rate, Port Count, etc.) or 'NOT FOUND (Manufacturer Source)'"
  },
  "hts_code_primary": "10-digit HTSUS code (e.g., '8544.42.9090')",
  "hts_long_description": "Official long description of the 10-digit code",
  "hts_alternatives": [
    {
      "code": "Alternative HTS code",
      "reason": "Why it could apply"
    }
  ],
  "regular_duties": "Base MFN duty (e.g., '0%', '2.6%', based on Column 1 General of the HTSUS)",
  "tariff_jan_2025": "The projected or current additional tariff rate (e.g., '25%') applicable due to Section 301 or other Chapter 99 provisions, assuming no change by Jan 2025. If NOT APPLICABLE, use '0%' or 'NOT APPLICABLE'.",
  "tariff_start_date": "The effective start date of the additional tariff (e.g., '2018-08-23') or 'NOT APPLICABLE'",
  "exclusion_code": "The specific tariff action reference (e.g., 'Proclamation 301 - List 2') or 'NOT APPLICABLE'",
  "duty_additional": "A summary note of the final additional duty applied (e.g., 'Section 301 duties are applicable if COO is CN at 25%')",
  "chapter_99_tariffs_applied": [
    {
      "type": "Section 301 (China)",
      "hts_99_subheading": "The applicable 9903 HTSUS code (e.g., 9903.88.03) or 'NOT APPLICABLE'",
      "additional_duty_rate": "The Section 301 percentage applied, or '0%' if excluded, or 'NOT APPLICABLE'",
      "status_note": "A brief note on applicability (e.g., 'Currently active, no exclusion found.')"
    },
    {
      "type": "Reciprocal (E.O. 14257)",
      "hts_99_subheading": "The applicable Chapter 99 code for reciprocal tariff or 'NOT APPLICABLE'",
      "additional_duty_rate": "The reciprocal tariff percentage (e.g., '10% Additional', '26% Additional', or 'Exempt')",
      "status_note": "A brief note on applicability based on the COO."
    }
  ],
  "country_of_origin_inferred": "Likely COO or 'UNKNOWN/UNSPECIFIED'",
  "fta_applicability": "Yes, it **could qualify** under USMCA (if made in North America) or KORUS (if made in Korea), provided the Rule of Origin (typically a change in tariff classification) is met. Otherwise provide specific FTA notes.",
  "reciprocal_tariff_notes": "The U.S. does not generally impose reciprocal tariff rules for this specific product category based on current trade law. Provide specific notes if applicable.",
  "classification_confidence": "High / Medium / Low",
  "reasoning_summary": "Short explanation tying features to HTS/compliance decision",
  "sources": ["List of official manufacturer URLs and official Customs/Trade data sources consulted for this response. Use 'NOT FOUND (Customs Source)' if needed."]
}
`;
}

/**
 * Build prompt for part description-based HTS classification
 */
export function buildDescriptionPrompt({
  partDescription,
  manufacturer,
  mpn,
}: GeminiDescriptionRequest): string {
  return `
You are a senior global trade-compliance specialist. Given the technical description of a part, infer the MOST LIKELY U.S. HTS/HS classification at the **10-digit HTSUS level**, country of origin, and applicable base duty and special duties.

Your job is to produce the best possible classification using engineering, functionality, and U.S. Customs logic.

**Part Description:** ${partDescription}
${mpn ? `**MPN (if provided):** ${mpn}\n` : ''}
${manufacturer ? `**Manufacturer (if known):** ${manufacturer}\n` : ''}

Follow these strict rules:

### ★ Classification rules
- Use **HTSUS (United States)** nomenclature with **10-digit** precision where identifiable.
- Use engineering function → heading → subheading → statistical suffix reasoning.
- Provide the **long description** of the 10-digit code.
- Do NOT guess wildly — classify only based on engineering facts.
- If multiple HTS codes could apply:
  - Provide a **primary recommended code**.
  - Also provide up to 3 **alternative plausible codes** with explanation.

### ★ Duty & tariff rules
- Provide:
  - **General Column 1 (MFN) duty rate**.
  - **Section-301 (China) additional duties**, if applicable.
  - Any **9903 / 9817 / 9801 / safeguard** duties if relevant.
  - State clearly if the item is **duty-free** under normal circumstances.

### ★ Country-of-Origin (COO)
- Infer COO only if the description strongly suggests it (e.g., IPC standards, cable UL styles, chip fabrication hints).
- Otherwise return **"UNKNOWN/UNSPECIFIED"**.

### ★ FTA / Special program logic
- Evaluate if the item *could* qualify under:
  - USMCA
  - KORUS
  - CAFTA-DR
  - GSP (if active)
- Provide short applicability notes.

### ★ Reciprocal tariff notes
- Indicate whether the U.S. imposes reciprocal tariff rules for this product category.

### ★ Output formatting
Return **ONLY** this JSON structure:

{
  "mpn": "${mpn ?? 'NOT PROVIDED'}",
  "hts_code_primary": "10-digit HTSUS code (e.g., '8544.42.9090')",
  "hts_long_description": "Official long description of the 10-digit code",
  "hts_alternatives": [
    {
      "code": "Alternative HTS code",
      "reason": "Why it could apply"
    }
  ],
  "duty_mfn": "Base MFN duty (e.g., '0%', '2.6%')",
  "duty_additional": "Section 301 duties are **applicable** if the country of origin is China (CN). The specific rate (e.g., 7.5% or 25%) would depend on the current List and exclusions. **Otherwise, None.**",
  "chapter_99_tariffs_applied": [
    {
      "type": "Section 301 (China)",
      "hts_99_subheading": "Applicable 9903 HTSUS code or 'NOT APPLICABLE'",
      "additional_duty_rate": "e.g., '7.5%' or '25%' or '0%' if excluded",
      "status_note": "Short note describing applicability and list/exclusion status"
    },
    {
      "type": "Reciprocal / Safeguard / Other",
      "hts_99_subheading": "Applicable Chapter 99 code or 'NOT APPLICABLE'",
      "additional_duty_rate": "e.g., '10%' or 'Exempt'",
      "status_note": "Short note explaining when it applies"
    }
  ],
  "country_of_origin_inferred": "Likely COO or 'UNKNOWN/UNSPECIFIED'",
  "fta_applicability": "Yes, it **could qualify** under USMCA (if made in North America) or KORUS (if made in Korea), provided the Rule of Origin (typically a change in tariff classification) is met. Otherwise provide specific FTA notes.",
  "reciprocal_tariff_notes": "The U.S. does not generally impose reciprocal tariff rules for this specific product category based on current trade law. Provide specific notes if applicable.",
  "classification_confidence": "High / Medium / Low",
  "reasoning_summary": "Short explanation tying features to HTS decision",
  "sources": ["If any formal classification logic or known manufacturer data was used. Otherwise 'NOT AVAILABLE'."]
}

Output ONLY raw JSON — no commentary.
`;
}
