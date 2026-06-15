// Paystack Integration for BPNL

const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || 'pk_test_your_key_here';

export interface PaystackPaymentData {
  email: string;
  amount: number; // in kobo (multiply naira by 100)
  reference: string;
  callback_url?: string;
  metadata?: Record<string, unknown>;
}

export interface PaystackResponse {
  status: boolean;
  message: string;
  data?: {
    authorization_url: string;
    access_code: string;
    reference: string;
    status?: string;
    amount?: number;
  };
}

// Initialize Paystack payment
export const initializePaystackPayment = async (
  data: PaystackPaymentData
): Promise<PaystackResponse> => {
  try {
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PAYSTACK_PUBLIC_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: data.email,
        amount: data.amount,
        reference: data.reference,
        callback_url: data.callback_url || window.location.origin + '/payment/callback',
        metadata: data.metadata,
      }),
    });

    return await response.json();
  } catch (error) {
    return {
      status: false,
      message: error instanceof Error ? error.message : 'Payment initialization failed',
    };
  }
};

// Verify Paystack transaction
export const verifyPaystackTransaction = async (
  reference: string
): Promise<PaystackResponse> => {
  try {
    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${PAYSTACK_PUBLIC_KEY}`,
        },
      }
    );

    return await response.json();
  } catch (error) {
    return {
      status: false,
      message: error instanceof Error ? error.message : 'Transaction verification failed',
    };
  }
};

// Generate unique reference
export const generatePaymentReference = (userId: string): string => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return `BPNL_${userId}_${timestamp}_${random}`;
};

// Convert naira to kobo
export const nairaToKobo = (amount: number): number => {
  return amount * 100;
};
