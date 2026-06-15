import { Router } from 'express';
import axios from 'axios';
import prisma from '../utils/prisma';
import { authenticate } from '../middleware/auth';

const router = Router();

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY || '';
const PAYSTACK_BASE_URL = 'https://api.paystack.co';

// Initialize Paystack transaction
router.post('/initialize', authenticate, async (req, res) => {
  try {
    const { amount, metadata = {} } = req.body;
    const userId = req.user!.userId;

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const response = await axios.post(
      `${PAYSTACK_BASE_URL}/transaction/initialize`,
      {
        email: user.email,
        amount: amount * 100, // Paystack expects amount in kobo
        metadata: {
          userId,
          ...metadata
        },
        callback_url: `${process.env.FRONTEND_URL}/payment/callback`
      },
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (response.data.status) {
      res.json({
        success: true,
        data: {
          authorization_url: response.data.data.authorization_url,
          reference: response.data.data.reference,
          access_code: response.data.data.access_code
        }
      });
    } else {
      res.status(400).json({ success: false, message: 'Failed to initialize payment' });
    }
  } catch (error: any) {
    console.error('Paystack initialize error:', error.response?.data || error.message);
    res.status(500).json({ success: false, message: 'Failed to initialize payment' });
  }
});

// Verify Paystack transaction
router.get('/verify/:reference', authenticate, async (req, res) => {
  try {
    const { reference } = req.params;

    const response = await axios.get(
      `${PAYSTACK_BASE_URL}/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET}`
        }
      }
    );

    if (response.data.status && response.data.data.status === 'success') {
      const { metadata, amount, customer } = response.data.data;
      const userId = metadata?.userId;

      if (userId) {
        // Credit user's wallet
        const amountInNaira = amount / 100;

        await prisma.$transaction(async (tx) => {
          // Update wallet balance
          await tx.wallet.update({
            where: { userId },
            data: { balance: { increment: amountInNaira } }
          });

          // Create payment record
          await tx.payment.create({
            data: {
              userId,
              amount: amountInNaira,
              type: 'DEPOSIT',
              status: 'COMPLETED',
              description: 'Wallet funding via Paystack',
              paystackReference: reference,
              processedAt: new Date()
            }
          });
        });

        // Create notification
        await prisma.notification.create({
          data: {
            userId,
            title: 'Wallet Funded',
            message: `₦${amountInNaira.toLocaleString()} has been added to your wallet via Paystack.`,
            type: 'PAYMENT'
          }
        });
      }

      res.json({
        success: true,
        message: 'Payment verified and wallet credited',
        data: response.data.data
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Payment verification failed',
        data: response.data.data
      });
    }
  } catch (error: any) {
    console.error('Paystack verify error:', error.response?.data || error.message);
    res.status(500).json({ success: false, message: 'Failed to verify payment' });
  }
});

// Paystack webhook handler
router.post('/webhook', async (req, res) => {
  try {
    // Verify webhook signature (recommended for production)
    // const signature = req.headers['x-paystack-signature'];
    // Verify signature using crypto...

    const event = req.body;

    if (event.event === 'charge.success') {
      const { reference, metadata, amount, customer } = event.data;
      const userId = metadata?.userId;

      if (userId) {
        // Check if payment already processed
        const existingPayment = await prisma.payment.findFirst({
          where: { paystackReference: reference }
        });

        if (!existingPayment) {
          const amountInNaira = amount / 100;

          await prisma.$transaction(async (tx) => {
            // Update wallet balance
            await tx.wallet.update({
              where: { userId },
              data: { balance: { increment: amountInNaira } }
            });

            // Create payment record
            await tx.payment.create({
              data: {
                userId,
                amount: amountInNaira,
                type: 'DEPOSIT',
                status: 'COMPLETED',
                description: 'Wallet funding via Paystack',
                paystackReference: reference,
                processedAt: new Date()
              }
            });
          });

          // Create notification
          await prisma.notification.create({
            data: {
              userId,
              title: 'Wallet Funded',
              message: `₦${amountInNaira.toLocaleString()} has been added to your wallet via Paystack.`,
              type: 'PAYMENT'
            }
          });
        }
      }
    }

    res.status(200).send('OK');
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).send('Error');
  }
});

// Get Paystack banks
router.get('/banks', authenticate, async (req, res) => {
  try {
    const response = await axios.get(`${PAYSTACK_BASE_URL}/bank`, {
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET}`
      }
    });

    if (response.data.status) {
      res.json({ success: true, data: response.data.data });
    } else {
      res.status(400).json({ success: false, message: 'Failed to fetch banks' });
    }
  } catch (error: any) {
    console.error('Paystack banks error:', error.response?.data || error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch banks' });
  }
});

// Resolve bank account
router.get('/resolve-account', authenticate, async (req, res) => {
  try {
    const { account_number, bank_code } = req.query;

    const response = await axios.get(
      `${PAYSTACK_BASE_URL}/bank/resolve?account_number=${account_number}&bank_code=${bank_code}`,
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET}`
        }
      }
    );

    if (response.data.status) {
      res.json({ success: true, data: response.data.data });
    } else {
      res.status(400).json({ success: false, message: 'Failed to resolve account' });
    }
  } catch (error: any) {
    console.error('Paystack resolve error:', error.response?.data || error.message);
    res.status(500).json({ success: false, message: 'Failed to resolve account' });
  }
});

export default router;
