import { GoogleAuthProvider, signInWithPopup, User } from 'firebase/auth';
import { auth } from '../lib/firebase';

// Define required Google Workspace Scopes
export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file'
];

// Configure the dedicated Google Auth Provider for Workspace integrations
const workspaceProvider = new GoogleAuthProvider();
WORKSPACE_SCOPES.forEach(scope => {
  workspaceProvider.addScope(scope);
});

// Force Google Account select prompt
workspaceProvider.setCustomParameters({
  prompt: 'select_account'
});

// Module-level in-memory token cache
let cachedAccessToken: string | null = null;
let currentGoogleUser: User | null = null;
let authStateListeners: Array<(user: User | null, token: string | null) => void> = [];

// Subscribe to Google Workspace Auth state changes
export const subscribeToWorkspaceAuth = (listener: (user: User | null, token: string | null) => void) => {
  authStateListeners.push(listener);
  // Immediate invocation with current cache
  listener(currentGoogleUser, cachedAccessToken);
  return () => {
    authStateListeners = authStateListeners.filter(l => l !== listener);
  };
};

// Notify all observers
const notifyListeners = () => {
  authStateListeners.forEach(listener => {
    try {
      listener(currentGoogleUser, cachedAccessToken);
    } catch (err) {
      console.error('Error in workspace auth listener:', err);
    }
  });
};

// Automatically monitor global firebase auth changes to keep cached token in sync
auth.onAuthStateChanged((user) => {
  currentGoogleUser = user;
  if (!user) {
    cachedAccessToken = null;
  }
  notifyListeners();
});

/**
 * Triggers Google OAuth sign-in pop-up with Workspace scopes
 */
export const authorizeWorkspaceServices = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    const result = await signInWithPopup(auth, workspaceProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    
    if (!credential?.accessToken) {
      throw new Error('OAuth credential access token was not returned by Google.');
    }

    cachedAccessToken = credential.accessToken;
    currentGoogleUser = result.user;
    notifyListeners();
    
    return {
      user: result.user,
      accessToken: cachedAccessToken
    };
  } catch (err: any) {
    if (
      err?.code === 'auth/popup-closed-by-user' ||
      err?.code === 'auth/cancelled-popup-request' ||
      err?.code === 'auth/popup-blocked' ||
      (typeof err?.message === 'string' && err.message.includes('popup-closed-by-user'))
    ) {
      console.warn('Google Workspace authorization popup was closed or cancelled by user.');
      return null;
    }
    console.error('Google Workspace Authorization failed:', err);
    throw err;
  }
};

/**
 * Reset memory cache and sign out
 */
export const disconnectWorkspaceServices = async (): Promise<void> => {
  try {
    await auth.signOut();
    cachedAccessToken = null;
    currentGoogleUser = null;
    notifyListeners();
  } catch (err) {
    console.error('Google disconnect error:', err);
    throw err;
  }
};

/**
 * Accessor for the active in-memory token
 */
export const getWorkspaceAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const getWorkspaceUser = (): User | null => {
  return currentGoogleUser;
};

// ==========================================
// GMAIL SERVICE HANDLERS
// ==========================================

export interface GmailMessage {
  id: string;
  threadId: string;
  snippet: string;
  subject?: string;
  from?: string;
  date?: string;
}

/**
 * Fetch list of messages from User's Inbox
 */
export const fetchGmailMessages = async (maxResults = 10): Promise<GmailMessage[]> => {
  const token = getWorkspaceAccessToken();
  if (!token) {
    throw new Error('Google Workspace is not authorized. Token is empty.');
  }

  const response = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gmail fetch failed: ${response.statusText} - ${errorText}`);
  }

  const listData = await response.json();
  if (!listData.messages || listData.messages.length === 0) {
    return [];
  }

  // Hydrate each message item to fetch headers (subject, from, date)
  const hydratedMessages = await Promise.all(
    listData.messages.map(async (msg: { id: string; threadId: string }) => {
      try {
        const detailRes = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        if (!detailRes.ok) return { id: msg.id, threadId: msg.threadId, snippet: 'Details unavailable' };
        
        const detailData = await detailRes.json();
        const headers = detailData.payload?.headers || [];
        
        return {
          id: msg.id,
          threadId: msg.threadId,
          snippet: detailData.snippet || '',
          subject: headers.find((h: any) => h.name.toLowerCase() === 'subject')?.value || 'No Subject',
          from: headers.find((h: any) => h.name.toLowerCase() === 'from')?.value || 'Unknown Sender',
          date: headers.find((h: any) => h.name.toLowerCase() === 'date')?.value || ''
        };
      } catch {
        return { id: msg.id, threadId: msg.threadId, snippet: 'Connection timeout' };
      }
    })
  );

  return hydratedMessages;
};

/**
 * Send an email message via Gmail API
 */
export const sendGmailEmail = async (to: string, subject: string, bodyText: string): Promise<any> => {
  const token = getWorkspaceAccessToken();
  if (!token) {
    throw new Error('Google Workspace is not authorized. Token is empty.');
  }

  // Construct raw RFC 2822 email payload
  const utf8Subject = `=?utf-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`;
  const emailLines = [
    `To: ${to}`,
    'Content-Type: text/html; charset=utf-8',
    'MIME-Version: 1.0',
    `Subject: ${utf8Subject}`,
    '',
    bodyText
  ];

  const emailRaw = emailLines.join('\r\n');
  const base64SafeEmail = btoa(unescape(encodeURIComponent(emailRaw)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const response = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        raw: base64SafeEmail
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gmail send failed: ${response.statusText} - ${errorText}`);
  }

  return response.json();
};


// ==========================================
// GOOGLE SHEETS SERVICE HANDLERS
// ==========================================

export interface CreateSheetResponse {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
}

/**
 * Create a new spreadsheet with customized headers and initial row entries
 */
export const createGoogleSheet = async (
  title: string,
  headers: string[],
  initialRows: any[][] = []
): Promise<CreateSheetResponse> => {
  const token = getWorkspaceAccessToken();
  if (!token) {
    throw new Error('Google Workspace is not authorized. Token is empty.');
  }

  // 1. Create the spreadsheet
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: { title }
    })
  });

  if (!createRes.ok) {
    const errorText = await createRes.text();
    throw new Error(`Failed to create spreadsheet: ${createRes.statusText} - ${errorText}`);
  }

  const sheetData = await createRes.json();
  const spreadsheetId = sheetData.spreadsheetId;
  const spreadsheetUrl = sheetData.spreadsheetUrl;

  // 2. Populate header and data rows
  const values = [headers, ...initialRows];
  const updateRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A1?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        range: 'Sheet1!A1',
        majorDimension: 'ROWS',
        values
      })
    }
  );

  if (!updateRes.ok) {
    const errorText = await updateRes.text();
    throw new Error(`Failed to insert data grid rows: ${updateRes.statusText} - ${errorText}`);
  }

  return {
    spreadsheetId,
    spreadsheetUrl,
    title
  };
};

/**
 * Append row records to an existing Google Spreadsheet
 */
export const appendRowsToGoogleSheet = async (
  spreadsheetId: string,
  range: string,
  rows: any[][]
): Promise<any> => {
  const token = getWorkspaceAccessToken();
  if (!token) {
    throw new Error('Google Workspace is not authorized. Token is empty.');
  }

  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        range,
        majorDimension: 'ROWS',
        values: rows
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to append rows to spreadsheet: ${response.statusText} - ${errorText}`);
  }

  return response.json();
};

/**
 * Read table values from an existing sheet
 */
export const readGoogleSheetRows = async (
  spreadsheetId: string,
  range: string
): Promise<any[][]> => {
  const token = getWorkspaceAccessToken();
  if (!token) {
    throw new Error('Google Workspace is not authorized. Token is empty.');
  }

  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to read sheet rows: ${response.statusText} - ${errorText}`);
  }

  const data = await response.json();
  return data.values || [];
};

// ==========================================
// GOOGLE DRIVE SERVICE HANDLERS
// ==========================================

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
}

/**
 * Query files from Google Drive
 */
export const fetchDriveFiles = async (maxResults = 10): Promise<DriveFileItem[]> => {
  const token = getWorkspaceAccessToken();
  if (!token) {
    throw new Error('Google Workspace is not authorized. Token is empty.');
  }

  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files?pageSize=${maxResults}&fields=files(id,name,mimeType,webViewLink)`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch Drive items: ${response.statusText} - ${errorText}`);
  }

  const data = await response.json();
  return data.files || [];
};
