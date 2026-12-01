/**
 * Role Escalation Client Service
 * 
 * Coordinates role escalation requests with Firestore and the Firebase Functions
 * automated email notification trigger.
 */

import { collection, doc, setDoc, getDocs, updateDoc, query, orderBy } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { RoleType } from '../components/CommerceOS/types';

export interface RoleEscalationRequest {
  requestId: string;
  userId: string;
  userEmail: string;
  userName: string;
  currentRole: RoleType | string;
  requestedRole: RoleType | string;
  reason: string;
  department?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewNotes?: string;
  notificationSent: boolean;
  notificationEmail: string;
  notificationSentAt?: string;
  notificationTriggerId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmailInboxItem {
  id: string;
  requestId: string;
  to: string;
  from: string;
  subject: string;
  html: string;
  text: string;
  status: string;
  timestamp: string;
  messageId: string;
  headers?: Record<string, string>;
}

export const roleEscalationService = {
  /**
   * Submit a new Role Escalation Request
   * Triggers the Firebase Cloud Function email notification to administrators
   */
  async submitRequest(params: {
    userId?: string;
    userEmail: string;
    userName: string;
    currentRole: RoleType | string;
    requestedRole: RoleType | string;
    reason: string;
    department?: string;
  }): Promise<{
    success: boolean;
    request: RoleEscalationRequest;
    triggerDetails?: any;
  }> {
    const requestId = `REQ-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();

    const requestPayload: RoleEscalationRequest = {
      requestId,
      userId: params.userId || auth.currentUser?.uid || `USR-${Math.floor(1000 + Math.random() * 9000)}`,
      userEmail: params.userEmail,
      userName: params.userName,
      currentRole: params.currentRole,
      requestedRole: params.requestedRole,
      reason: params.reason,
      department: params.department || 'Ecosystem Operations',
      status: 'pending',
      notificationSent: false,
      notificationEmail: 'sandinkebz@gmail.com',
      createdAt: now,
      updatedAt: now,
    };

    // 1. Attempt writing to Firestore collection role_escalation_requests
    try {
      if (db) {
        await setDoc(doc(db, 'role_escalation_requests', requestId), requestPayload);
      }
    } catch (fsErr) {
      console.warn('Direct Firestore write notice (will continue via backend trigger):', fsErr);
    }

    // 2. Dispatch via API to trigger immediate Firebase Function notification logic
    try {
      const response = await fetch('/api/role-escalation/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload),
      });
      const data = await response.json();
      if (data.success) {
        return {
          success: true,
          request: data.request || requestPayload,
          triggerDetails: data.triggerDetails,
        };
      }
    } catch (apiErr) {
      console.warn('API route call error:', apiErr);
    }

    return {
      success: true,
      request: requestPayload,
    };
  },

  /**
   * Fetch all escalation requests
   */
  async fetchRequests(statusFilter?: string): Promise<RoleEscalationRequest[]> {
    try {
      const url = statusFilter && statusFilter !== 'all' 
        ? `/api/role-escalation/requests?status=${statusFilter}`
        : '/api/role-escalation/requests';
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.requests)) {
        return data.requests;
      }
    } catch (err) {
      console.warn('API requests fetch failed, checking Firestore directly:', err);
    }

    // Fallback: direct Firestore query
    try {
      if (db) {
        const snap = await getDocs(collection(db, 'role_escalation_requests'));
        const list: RoleEscalationRequest[] = [];
        snap.forEach((d) => list.push(d.data() as RoleEscalationRequest));
        return list;
      }
    } catch (fsErr) {
      console.warn('Firestore fallback fetch failed:', fsErr);
    }

    return [];
  },

  /**
   * Administrator review action: Approve or Reject
   */
  async reviewRequest(params: {
    requestId: string;
    status: 'approved' | 'rejected';
    reviewedBy: string;
    reviewNotes?: string;
  }): Promise<{ success: boolean; request?: RoleEscalationRequest; error?: string }> {
    try {
      // Update via Firestore if doc exists
      if (db) {
        await updateDoc(doc(db, 'role_escalation_requests', params.requestId), {
          status: params.status,
          reviewedBy: params.reviewedBy,
          reviewNotes: params.reviewNotes || '',
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (fsErr) {
      console.warn('Firestore update warning:', fsErr);
    }

    // Update via backend
    const res = await fetch('/api/role-escalation/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    return await res.json();
  },

  /**
   * Test Firebase Function email trigger
   */
  async testTrigger(targetEmail: string = 'sandinkebz@gmail.com', role: string = 'manager') {
    const res = await fetch('/api/role-escalation/trigger-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetEmail, role }),
    });
    return await res.json();
  },

  /**
   * Fetch all dispatched email notifications for admin review
   */
  async fetchEmailInbox(): Promise<EmailInboxItem[]> {
    try {
      const res = await fetch('/api/role-escalation/inbox');
      const data = await res.json();
      if (data.success && Array.isArray(data.emails)) {
        return data.emails;
      }
    } catch (err) {
      console.error('Failed to fetch email inbox:', err);
    }
    return [];
  },
};
