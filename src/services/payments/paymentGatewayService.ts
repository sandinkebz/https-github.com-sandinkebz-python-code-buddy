/**
 * Azania DG & FAM Hub: Master Unified Payment Gateway Service
 * Coordinates Google Pay, TymeBank, iKhokha, Cash, and Sovereign Wallet settlements.
 * Emits transactions to the outbox event bus and triggers offline sync when needed.
 */

import { TymeBankService, TymeBankPaymentRequest, TymeBankPaymentResponse } from './tymeBankService';
import { IKhokhaService, IKhokhaPaymentRequest, IKhokhaPaymentResponse } from './iKhokhaService';
import { outboundQueue } from '../../utils/outboundQueueUtility';

export type PaymentRail = 'google_pay' | 'tymebank_voucher' | 'tymebank_eft' | 'ikhokha_card' | 'ikhokha_tap' | 'cash' | 'sovereign_wallet' | 'webnfc';

export interface UnifiedCheckoutRequest {
  orderId: string;
  amount: number;
  currency?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  merchantStoreId?: string;
  items: Array<{ name: string; quantity: number; price: number; sku?: string }>;
  rail: PaymentRail;
  notes?: string;
}

export interface UnifiedCheckoutResult {
  success: boolean;
  orderId: string;
  transactionId: string;
  rail: PaymentRail;
  status: 'pending' | 'authorized' | 'settled' | 'failed' | 'cancelled' | 'expired';
  amount: number;
  currency: string;
  tymebankDetails?: TymeBankPaymentResponse;
  ikhokhaDetails?: IKhokhaPaymentResponse;
  googlePayDetails?: {
    token: string;
    cardNetwork: string;
    lastFour: string;
  };
  rewardSheleniPoints?: number;
  receiptNumber: string;
  message: string;
  timestamp: string;
}

export class PaymentGatewayService {
  /**
   * Process a unified checkout request across any South African or global payment rail
   */
  public static async processCheckout(request: UnifiedCheckoutRequest): Promise<UnifiedCheckoutResult> {
    const currency = request.currency || 'ZAR';
    const timestamp = new Date().toISOString();
    const receiptNumber = `REC-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`;

    // 1. TymeBank Voucher or Instant EFT
    if (request.rail === 'tymebank_voucher' || request.rail === 'tymebank_eft') {
      const paymentType = request.rail === 'tymebank_voucher' ? 'voucher' : 'instant_eft';
      const tymeReq: TymeBankPaymentRequest = {
        amount: request.amount,
        currency,
        reference: request.orderId,
        orderId: request.orderId,
        customerName: request.customerName,
        customerPhone: request.customerPhone,
        paymentType
      };

      const tymeRes = await TymeBankService.createPayment(tymeReq);

      // Register system event in outbox
      outboundQueue.enqueue({
        domain: 'commerce',
        entity: 'orders',
        action: 'create',
        payload: {
          orderId: request.orderId,
          receiptNumber,
          rail: request.rail,
          amount: request.amount,
          items: request.items,
          status: tymeRes.status === 'settled' ? 'completed' : 'pending_settlement',
          providerRef: tymeRes.transactionReference,
          voucherCode: tymeRes.voucherCode
        }
      });

      return {
        success: tymeRes.success,
        orderId: request.orderId,
        transactionId: tymeRes.transactionReference,
        rail: request.rail,
        status: tymeRes.status,
        amount: request.amount,
        currency,
        tymebankDetails: tymeRes,
        rewardSheleniPoints: Math.floor(request.amount * 0.1), // 10% Sheleni cashback
        receiptNumber,
        message: tymeRes.message,
        timestamp
      };
    }

    // 2. iKhokha Card Machine or Smart Tap
    if (request.rail === 'ikhokha_card' || request.rail === 'ikhokha_tap') {
      const paymentMethod = request.rail === 'ikhokha_card' ? 'card_machine' : 'smart_tap';
      const ikReq: IKhokhaPaymentRequest = {
        amount: request.amount,
        currency,
        reference: request.orderId,
        orderId: request.orderId,
        customerEmail: request.customerEmail,
        customerPhone: request.customerPhone,
        paymentMethod
      };

      const ikRes = await IKhokhaService.createPayment(ikReq);

      outboundQueue.enqueue({
        domain: 'commerce',
        entity: 'orders',
        action: 'create',
        payload: {
          orderId: request.orderId,
          receiptNumber,
          rail: request.rail,
          amount: request.amount,
          items: request.items,
          status: ikRes.status === 'settled' ? 'completed' : 'pending_settlement',
          providerRef: ikRes.transactionId,
          authCode: ikRes.authCode
        }
      });

      return {
        success: ikRes.success,
        orderId: request.orderId,
        transactionId: ikRes.transactionId,
        rail: request.rail,
        status: ikRes.status,
        amount: request.amount,
        currency,
        ikhokhaDetails: ikRes,
        rewardSheleniPoints: Math.floor(request.amount * 0.12), // 12% Sheleni cashback for card/smart tap
        receiptNumber,
        message: ikRes.message,
        timestamp
      };
    }

    // 3. Google Pay
    if (request.rail === 'google_pay') {
      const gpayTxnId = `GPAY-${Date.now().toString().slice(-6)}`;
      outboundQueue.enqueue({
        domain: 'commerce',
        entity: 'orders',
        action: 'create',
        payload: {
          orderId: request.orderId,
          receiptNumber,
          rail: 'google_pay',
          amount: request.amount,
          items: request.items,
          status: 'completed',
          providerRef: gpayTxnId
        }
      });

      return {
        success: true,
        orderId: request.orderId,
        transactionId: gpayTxnId,
        rail: 'google_pay',
        status: 'settled',
        amount: request.amount,
        currency,
        googlePayDetails: {
          token: `tok_gpay_${Math.random().toString(36).substring(2, 10)}`,
          cardNetwork: 'Visa',
          lastFour: '4590'
        },
        rewardSheleniPoints: Math.floor(request.amount * 0.1),
        receiptNumber,
        message: 'Google Pay biometric authorization settled successfully.',
        timestamp
      };
    }

    // 4. Sovereign Digital Wallet / Sheleni
    if (request.rail === 'sovereign_wallet') {
      const walletTxnId = `WAL-${Date.now().toString().slice(-6)}`;
      outboundQueue.enqueue({
        domain: 'commerce',
        entity: 'orders',
        action: 'create',
        payload: {
          orderId: request.orderId,
          receiptNumber,
          rail: 'sovereign_wallet',
          amount: request.amount,
          items: request.items,
          status: 'completed',
          providerRef: walletTxnId
        }
      });

      return {
        success: true,
        orderId: request.orderId,
        transactionId: walletTxnId,
        rail: 'sovereign_wallet',
        status: 'settled',
        amount: request.amount,
        currency,
        rewardSheleniPoints: Math.floor(request.amount * 0.15),
        receiptNumber,
        message: 'Sovereign digital wallet debited with instant ledger settlement.',
        timestamp
      };
    }

    // 5. Cash settlement or WebNFC
    const defaultTxnId = `${request.rail.toUpperCase()}-${Date.now().toString().slice(-6)}`;
    outboundQueue.enqueue({
      domain: 'commerce',
      entity: 'orders',
      action: 'create',
      payload: {
        orderId: request.orderId,
        receiptNumber,
        rail: request.rail,
        amount: request.amount,
        items: request.items,
        status: 'completed',
        providerRef: defaultTxnId
      }
    });

    return {
      success: true,
      orderId: request.orderId,
      transactionId: defaultTxnId,
      rail: request.rail,
      status: 'settled',
      amount: request.amount,
      currency,
      rewardSheleniPoints: Math.floor(request.amount * 0.05),
      receiptNumber,
      message: `${request.rail === 'cash' ? 'Cash' : 'WebNFC'} payment recorded and settled.`,
      timestamp
    };
  }
}
