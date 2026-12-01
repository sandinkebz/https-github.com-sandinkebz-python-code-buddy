import { describe, it, expect, beforeEach, vi } from 'vitest';
import { OutboundQueueUtility } from '../utils/outboundQueueUtility';
import { TymeBankService } from '../services/payments/tymeBankService';
import { IKhokhaService } from '../services/payments/iKhokhaService';
import { PaymentGatewayService } from '../services/payments/paymentGatewayService';

// In-memory mock for localStorage in Node test environment
const mockStorage: Record<string, string> = {};
const mockLocalStorage = {
  getItem: (key: string) => mockStorage[key] || null,
  setItem: (key: string, val: string) => { mockStorage[key] = String(val); },
  removeItem: (key: string) => { delete mockStorage[key]; },
  clear: () => { Object.keys(mockStorage).forEach(k => delete mockStorage[k]); }
};

if (typeof globalThis.localStorage === 'undefined') {
  (globalThis as any).localStorage = mockLocalStorage;
}

describe('Payment Engine & Outbound Queue System Tests', () => {
  beforeEach(() => {
    mockLocalStorage.clear();
  });

  describe('Outbound Queue & Idempotency', () => {
    it('should generate a unique client_event_id and enqueue an item', () => {
      const queueUtil = OutboundQueueUtility.getInstance();
      const eventId = queueUtil.generateEventId();
      expect(eventId).toBeTruthy();

      const item = queueUtil.enqueue({
        domain: 'commerce',
        entity: 'orders',
        action: 'create',
        payload: { orderId: 'ORD-999', total: 150 },
        client_event_id: eventId
      });

      expect(item.client_event_id).toBe(eventId);
      expect(item.status).toBe('queued');
      expect(queueUtil.getQueue().length).toBe(1);
    });

    it('should prevent duplicate enqueue with the same client_event_id', () => {
      const queueUtil = OutboundQueueUtility.getInstance();
      const eventId = 'idempotent-test-event-123';

      const item1 = queueUtil.enqueue({
        domain: 'commerce',
        entity: 'orders',
        action: 'create',
        payload: { orderId: 'ORD-100', total: 200 },
        client_event_id: eventId
      });

      const item2 = queueUtil.enqueue({
        domain: 'commerce',
        entity: 'orders',
        action: 'create',
        payload: { orderId: 'ORD-100', total: 200 },
        client_event_id: eventId
      });

      expect(item1.id).toBe(item2.id);
      expect(queueUtil.getQueue().length).toBe(1);
    });
  });

  describe('TymeBank Service', () => {
    it('should generate a valid 10-digit PayCode voucher', () => {
      const result = TymeBankService.createMockFallback({
        amount: 250,
        currency: 'ZAR',
        reference: 'TEST-REF-001',
        paymentType: 'voucher'
      });

      expect(result.success).toBe(true);
      expect(result.paymentType).toBe('voucher');
      expect(result.voucherCode).toBeDefined();
      // 10 digits formatted as XXX-XXX-XXXX
      expect(result.voucherCode).toMatch(/^\d{3}-\d{3}-\d{4}$/);
      expect(result.qrPayload).toContain('TYMEBANK:PAY:ZAR:250');
    });

    it('should handle Instant EFT request properly', () => {
      const result = TymeBankService.createMockFallback({
        amount: 500,
        currency: 'ZAR',
        reference: 'TEST-EFT-002',
        paymentType: 'instant_eft'
      });

      expect(result.success).toBe(true);
      expect(result.paymentType).toBe('instant_eft');
      expect(result.paymentUrl).toContain('tymebank.co.za/pay');
    });
  });

  describe('iKhokha Service', () => {
    it('should generate an iKhokha Smart Tap intent', () => {
      const result = IKhokhaService.createMockFallback({
        amount: 180,
        currency: 'ZAR',
        reference: 'IK-REF-100',
        paymentMethod: 'smart_tap'
      });

      expect(result.success).toBe(true);
      expect(result.paymentMethod).toBe('smart_tap');
      expect(result.transactionId).toMatch(/^IK-/);
      expect(result.authCode).toMatch(/^AUTH\d{6}$/);
      expect(result.terminalPrompt).toContain('contactless card');
    });

    it('should generate an iKhokha Card Machine terminal prompt', () => {
      const result = IKhokhaService.createMockFallback({
        amount: 320,
        currency: 'ZAR',
        reference: 'IK-REF-200',
        paymentMethod: 'card_machine'
      });

      expect(result.success).toBe(true);
      expect(result.paymentMethod).toBe('card_machine');
      expect(result.terminalPrompt).toContain('Flyer / Mover');
    });
  });

  describe('Payment Gateway Service Orchestration', () => {
    it('should process TymeBank voucher checkout and calculate Sheleni loyalty rewards', async () => {
      const result = await PaymentGatewayService.processCheckout({
        orderId: 'ORD-TYME-01',
        amount: 300,
        items: [{ name: 'Paracetamol', quantity: 2, price: 150 }],
        rail: 'tymebank_voucher'
      });

      expect(result.success).toBe(true);
      expect(result.rail).toBe('tymebank_voucher');
      expect(result.tymebankDetails?.voucherCode).toBeDefined();
      expect(result.rewardSheleniPoints).toBe(30); // 10%
      expect(result.receiptNumber).toMatch(/^REC-/);
    });

    it('should process iKhokha card checkout and calculate Sheleni loyalty rewards', async () => {
      const result = await PaymentGatewayService.processCheckout({
        orderId: 'ORD-IK-01',
        amount: 500,
        items: [{ name: 'Amoxicillin', quantity: 1, price: 500 }],
        rail: 'ikhokha_card'
      });

      expect(result.success).toBe(true);
      expect(result.rail).toBe('ikhokha_card');
      expect(result.ikhokhaDetails?.transactionId).toBeDefined();
      expect(result.rewardSheleniPoints).toBe(60); // 12%
    });

    it('should process Google Pay biometric checkout', async () => {
      const result = await PaymentGatewayService.processCheckout({
        orderId: 'ORD-GPAY-01',
        amount: 200,
        items: [{ name: 'Cough Syrup', quantity: 1, price: 200 }],
        rail: 'google_pay'
      });

      expect(result.success).toBe(true);
      expect(result.rail).toBe('google_pay');
      expect(result.status).toBe('settled');
      expect(result.googlePayDetails?.cardNetwork).toBe('Visa');
      expect(result.rewardSheleniPoints).toBe(20); // 10%
    });
  });
});
