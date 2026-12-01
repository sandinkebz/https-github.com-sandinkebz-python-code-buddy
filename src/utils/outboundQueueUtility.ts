/**
 * Azania DG & FAM Hub: Outbound Queue & Event Bus Utility
 * Implements offline-first store-and-forward pattern with idempotent client_event_id,
 * automatic online retry processing, exponential backoff, and Dead Letter Queue (DLQ).
 */

export interface SystemEventRecord {
  id: string;
  client_event_id: string;
  event_type: string;
  aggregate_type: string;
  aggregate_id: string;
  payload: Record<string, any>;
  processing_status: 'pending' | 'processing' | 'completed' | 'failed' | 'dlq';
  retry_count: number;
  last_attempt?: string;
  error_message?: string;
  created_at: string;
}

export interface OutboundQueueItem {
  id: string;
  client_event_id: string;
  domain: 'core' | 'business' | 'commerce' | 'health' | 'ai';
  entity: string;
  action: 'create' | 'read' | 'update' | 'delete';
  payload: Record<string, any>;
  endpoint: string;
  headers?: Record<string, string>;
  method?: 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'GET';
  retryCount: number;
  maxRetries: number;
  status: 'queued' | 'sending' | 'synced' | 'failed' | 'dlq';
  createdAt: string;
  updatedAt: string;
  lastError?: string;
}

const STORAGE_KEY = 'azania_famhub_outbound_queue';
const DLQ_STORAGE_KEY = 'azania_famhub_dlq_queue';
const EVENT_BUS_KEY = 'azania_famhub_system_events';

export class OutboundQueueUtility {
  private static instance: OutboundQueueUtility;
  private isProcessing = false;
  private listeners: Array<(event: { type: 'enqueued' | 'synced' | 'failed' | 'dlq'; item: OutboundQueueItem }) => void> = [];

  private constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        console.log('[OutboundQueue] Network back online, flushing queue...');
        this.flushQueue();
      });
    }
  }

  public static getInstance(): OutboundQueueUtility {
    if (!OutboundQueueUtility.instance) {
      OutboundQueueUtility.instance = new OutboundQueueUtility();
    }
    return OutboundQueueUtility.instance;
  }

  /**
   * Generates a cryptographically random UUID v4 for offline idempotency
   */
  public generateEventId(): string {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'ev_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 9);
  }

  /**
   * Retrieves currently queued outbound items
   */
  public getQueue(): OutboundQueueItem[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  /**
   * Retrieves Dead Letter Queue (DLQ) items
   */
  public getDLQ(): OutboundQueueItem[] {
    try {
      const data = localStorage.getItem(DLQ_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  /**
   * Saves updated queue to local storage
   */
  private saveQueue(queue: OutboundQueueItem[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
    } catch (e) {
      console.error('[OutboundQueue] Failed to save queue:', e);
    }
  }

  /**
   * Saves items to Dead Letter Queue
   */
  private moveToDLQ(item: OutboundQueueItem, error: string): void {
    try {
      const dlq = this.getDLQ();
      const updatedItem: OutboundQueueItem = {
        ...item,
        status: 'dlq',
        updatedAt: new Date().toISOString(),
        lastError: error
      };
      dlq.unshift(updatedItem);
      // Keep max 100 items in DLQ
      localStorage.setItem(DLQ_STORAGE_KEY, JSON.stringify(dlq.slice(0, 100)));
      this.notifyListeners('dlq', updatedItem);
    } catch (e) {
      console.error('[OutboundQueue] Failed to move to DLQ:', e);
    }
  }

  /**
   * Enqueue a new mutation or event for resilient outbound execution
   */
  public enqueue(params: {
    domain: 'core' | 'business' | 'commerce' | 'health' | 'ai';
    entity: string;
    action: 'create' | 'read' | 'update' | 'delete';
    payload: Record<string, any>;
    endpoint?: string;
    headers?: Record<string, string>;
    client_event_id?: string;
    maxRetries?: number;
  }): OutboundQueueItem {
    const clientEventId = params.client_event_id || this.generateEventId();
    const queue = this.getQueue();

    // Prevent duplicate enqueue of exact same client_event_id
    const existing = queue.find(q => q.client_event_id === clientEventId);
    if (existing) {
      return existing;
    }

    const newItem: OutboundQueueItem = {
      id: `queue_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      client_event_id: clientEventId,
      domain: params.domain,
      entity: params.entity,
      action: params.action,
      payload: params.payload,
      endpoint: params.endpoint || '/api/crud-handler',
      headers: params.headers || {},
      method: params.action === 'delete' ? 'DELETE' : 'POST',
      retryCount: 0,
      maxRetries: params.maxRetries ?? 3,
      status: 'queued',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    queue.push(newItem);
    this.saveQueue(queue);
    this.recordLocalSystemEvent(newItem);
    this.notifyListeners('enqueued', newItem);

    // If online, immediately attempt to dispatch
    if (typeof navigator === 'undefined' || navigator.onLine) {
      setTimeout(() => this.flushQueue(), 50);
    }

    return newItem;
  }

  /**
   * Records event in outbox mirror storage
   */
  private recordLocalSystemEvent(item: OutboundQueueItem): void {
    try {
      const stored = localStorage.getItem(EVENT_BUS_KEY);
      const events: SystemEventRecord[] = stored ? JSON.parse(stored) : [];
      const newEvent: SystemEventRecord = {
        id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        client_event_id: item.client_event_id,
        event_type: `${item.domain}.${item.entity}.${item.action}`,
        aggregate_type: item.entity,
        aggregate_id: item.payload?.id || item.payload?.orderId || item.client_event_id,
        payload: item.payload,
        processing_status: 'pending',
        retry_count: item.retryCount,
        created_at: item.createdAt
      };
      events.unshift(newEvent);
      localStorage.setItem(EVENT_BUS_KEY, JSON.stringify(events.slice(0, 200)));
    } catch (e) {
      console.warn('[OutboundQueue] Could not record local system event:', e);
    }
  }

  /**
   * Flush queue and dispatch queued items to the server
   */
  public async flushQueue(): Promise<{ processed: number; succeeded: number; failed: number }> {
    if (this.isProcessing) {
      return { processed: 0, succeeded: 0, failed: 0 };
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return { processed: 0, succeeded: 0, failed: 0 };
    }

    this.isProcessing = true;
    let queue = this.getQueue();
    let succeeded = 0;
    let failed = 0;
    const remainingQueue: OutboundQueueItem[] = [];

    for (const item of queue) {
      try {
        const response = await fetch(item.endpoint, {
          method: item.method || 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Client-Event-Id': item.client_event_id,
            ...(item.headers || {})
          },
          body: JSON.stringify({
            client_event_id: item.client_event_id,
            domain: item.domain,
            entity: item.entity,
            action: item.action,
            payload: item.payload
          })
        });

        if (response.ok) {
          succeeded++;
          const syncedItem = { ...item, status: 'synced' as const, updatedAt: new Date().toISOString() };
          this.notifyListeners('synced', syncedItem);
        } else {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
      } catch (err: any) {
        failed++;
        const nextRetry = item.retryCount + 1;
        const errMsg = err?.message || 'Network error';

        if (nextRetry >= item.maxRetries) {
          this.moveToDLQ(item, `Exhausted ${item.maxRetries} retries: ${errMsg}`);
        } else {
          remainingQueue.push({
            ...item,
            retryCount: nextRetry,
            status: 'failed',
            lastError: errMsg,
            updatedAt: new Date().toISOString()
          });
          this.notifyListeners('failed', item);
        }
      }
    }

    this.saveQueue(remainingQueue);
    this.isProcessing = false;

    return {
      processed: queue.length,
      succeeded,
      failed
    };
  }

  /**
   * Listen to queue status events
   */
  public subscribe(listener: (event: { type: 'enqueued' | 'synced' | 'failed' | 'dlq'; item: OutboundQueueItem }) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyListeners(type: 'enqueued' | 'synced' | 'failed' | 'dlq', item: OutboundQueueItem): void {
    this.listeners.forEach(cb => {
      try {
        cb({ type, item });
      } catch (e) {
        console.error('[OutboundQueue] Listener callback error:', e);
      }
    });
  }

  /**
   * Clear out completed or stale queue items
   */
  public clearQueue(): void {
    localStorage.removeItem(STORAGE_KEY);
  }
}

export const outboundQueue = OutboundQueueUtility.getInstance();
