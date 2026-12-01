export interface GeminiChatOptions {
  message: string;
  history?: Array<{ role: 'user' | 'assistant' | 'model'; content?: string; message?: string }>;
  model?: 'gemini-3.5-flash' | 'gemini-3.1-flash-lite' | 'gemini-3.1-pro-preview';
  role?: 'pmaker_gatekeeper' | 'famhub_assistant' | 'merchant_advisor' | 'system_architect';
  useSearchGrounding?: boolean;
  useMapsGrounding?: boolean;
  location?: { latitude: number; longitude: number };
}

export interface GeminiChatResponse {
  text: string;
  model: string;
  role: string;
  citations: Array<{ id: number; title: string; uri: string }>;
  places: Array<{ id: number; title: string; uri: string; reviewSnippet?: string | null }>;
  searchQueries?: string[];
  actionRequest?: any;
  error?: string;
}

export async function sendGeminiChatMessage(options: GeminiChatOptions): Promise<GeminiChatResponse> {
  try {
    const response = await fetch('/api/gemini/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(options)
    });

    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }

    return await response.json();
  } catch (error: any) {
    console.error('Client Gemini chat error:', error);
    return {
      text: "Azania Assistant encountered an issue. Please retry with standard connectivity.",
      model: options.model || 'gemini-3.5-flash',
      role: options.role || 'pmaker_gatekeeper',
      citations: [],
      places: [],
      error: error.message || String(error)
    };
  }
}

/**
 * Dedicated Google Maps Grounding fetcher with location coordinates support
 */
export async function fetchGoogleMapsGrounding(query: string, location?: { latitude: number; longitude: number }) {
  try {
    const response = await fetch('/api/gemini/maps-grounding', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query, location })
    });

    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Client Google Maps Grounding error:', error);
    return {
      message: `Failed to retrieve live Google Maps data for "${query}". Using local township regional registry coordinates.`,
      places: [
        {
          id: 1,
          title: "Soweto Central Retail & Health Hub",
          uri: "https://maps.google.com/?q=8049+Vilakazi+St+Soweto",
          reviewSnippet: "Prominent community retail and primary health access point."
        }
      ],
      query
    };
  }
}

/**
 * Validates and executes an action requested by Gemini through the P Maker Gatekeeper
 */
export async function validateAndExecutePMakerAction(actionType: string, payload: any, actor?: any, actorRole?: string) {
  try {
    const response = await fetch('/api/gemini/p-maker-action-gate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ actionType, payload, actor, actorRole })
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || `HTTP Error: ${response.status}`);
    }

    return await response.json();
  } catch (error: any) {
    console.error('P Maker Gate validation error:', error);
    return {
      success: false,
      error: error.message || String(error)
    };
  }
}

export async function processUserMessage(message: string, history: any[] = []) {
  try {
    const response = await fetch('/api/gemini/process-message', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message, history })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Client Gemini process-message error:', error);
    return { 
      message: "Azania Assistant is currently experiencing high load. Please try again.",
      intent: 'error',
      agent: 'P Maker',
      behavior: 'chat'
    };
  }
}

/**
 * Executes a search grounding request proxying safely to the server-side endpoint.
 */
export async function searchWebGoogleGrounding(query: string) {
  try {
    const response = await fetch('/api/gemini/search-grounding', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Client search grounding error:', error);
    return {
      message: `Failed to fetch a live search grounded response for "${query}". Falling back to generative context. \n\n${query} relates to our connected Azania ecosystem nodes.`,
      citations: [],
      searchQueries: [query]
    };
  }
}

/**
 * SEO / AEO Page bio and structured JSON-LD Schema auto-generator proxying safely to server-side.
 */
export async function generateMerchantSEOBio(businessName: string, services: string, category: string, location: string) {
  try {
    const response = await fetch('/api/gemini/generate-seo-bio', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ businessName, services, category, location })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Client SEO generation error:', error);
    
    // Fallback template matching the server-side logic
    return {
      seoTitle: `${businessName} - Premium ${category} in ${location}`,
      seoDescription: `Discover professional ${category} services at ${businessName} in ${location}. Contact us for premium services and digital booking scheduling.`,
      businessIntro: `${businessName} is a premiere local provider in ${location}, offering quality ${services}. Our establishment is fully synced with the Azania Ecosystem to support digital bookings, secure split commission payouts, and convenient e-Prescription pickup.`,
      uniqueSellingPoints: [
        "Fully licensed local specialist provider",
        "Secure wallet integration with split payouts",
        "Direct e-prescription queue synchronization"
      ],
      schemaJsonLd: JSON.stringify({
        "@context": "https://schema.org",
        "@type": category.toLowerCase().includes("clinic") || category.toLowerCase().includes("health") ? "MedicalClinic" : "LocalBusiness",
        "name": businessName,
        "description": `Premium ${category} services in ${location}`,
        "address": {
          "@type": "PostalAddress",
          "streetAddress": location,
          "addressLocality": "Johannesburg",
          "addressCountry": "ZA"
        }
      }, null, 2)
    };
  }
}
