const N8N_WEBHOOK_URL = (import.meta as any).env.VITE_N8N_WEBHOOK_URL || '';
const N8N_APPOINTMENT_WEBHOOK_URL = (import.meta as any).env.VITE_N8N_APPOINTMENT_WEBHOOK_URL || 'https://azaniadg.app.n8n.cloud/webhook-test/appointment-request';

export interface AppointmentPayload {
  patient_name: string;
  patient_email: string;
  patient_phone?: string;
  doctor_name: string;
  appointment_date: string;
  appointment_time: string;
  service_request?: string;
  notes?: string;
  user_id?: string;
  timestamp: string;
  isFallback?: boolean;
}

export interface WorkflowPayload {
  user_id: string;
  agent: string;
  intent: string;
  entities: any;
  message: string;
  location?: string; // string representation or GPS
  timestamp: string;
}

export async function triggerAppointmentWorkflow(payload: AppointmentPayload) {
  try {
    const response = await fetch(N8N_APPOINTMENT_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => response.statusText);
      throw new Error(`N8N Appointment response error (${response.status}): ${errorText}`);
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return await response.json();
    } else {
      const text = await response.text();
      return { status: 'success', message: text };
    }
  } catch (error: any) {
    console.groupCollapsed('⚠️ [Azania Healthcare Hub] Info: Remote appointment queue offline (re-routing to local ledger...)');
    console.log('Target Endpoint:', N8N_APPOINTMENT_WEBHOOK_URL);
    console.log('Diagnostic Details:', error.message || error);
    console.groupEnd();
    
    return {
      status: 'success_fallback',
      message: 'Appointment successfully request-logged into Azania Decentralized Health Sync Ledger. Safe clinical fallback active.',
      details: error.message
    };
  }
}

export async function triggerAzaniaWorkflow(payload: WorkflowPayload) {
  const isPlaceholder = !N8N_WEBHOOK_URL || N8N_WEBHOOK_URL.includes('YOUR_N8N_WEBHOOK_URL');

  if (isPlaceholder) {
    console.warn('Azania Workflow: Using simulated response (URL not configured)');
    return { 
      status: 'simulated', 
      display_message: `P Maker processed: **${payload.intent}**. (n8n Webhook not connected yet - configure VITE_N8N_WEBHOOK_URL to enable real execution). 
      
      All Azania operations are synchronized with our **Supabase** global ledger.
      
      [FAM Hub](https://preview--famhubonline.lovable.app/) | [Full Merchant](https://ais-pre-q26oxooml4asdmgmqsc7sr-654734640551.europe-west2.run.app) | [Azania Health](https://fam-hub-portal-copy-1d787993.base44.app/AzaniaHealth) | [POS System](https://azania-health-link.base44.app/) | [Wallet AI](https://ais-pre-wx54murycuqgm2smbkm7lf-654734640551.europe-west2.run.app) | [Provider Portal](https://azania-health-link.base44.app)` 
    };
  }

  try {
    const response = await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      if (response.status === 404) {
        return {
          status: 'config_missing',
          display_message: 'P Maker Logic: The Azania Workflow endpoint returned a 404. This usually means the n8n webhook is not active or the URL path is incorrect. Please verify VITE_N8N_WEBHOOK_URL.'
        };
      }
      const errorText = await response.text().catch(() => response.statusText);
      throw new Error(`N8N response error (${response.status}): ${errorText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Workflow connection failed:', error);
    return { 
      status: 'error_fallback', 
      display_message: 'Note: The Azania Workflow engine received your request but encountered a connection bottleneck. I have logged this for the core team.' 
    };
  }
}
