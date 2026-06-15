import { Router } from 'express';
import prisma from '../utils/prisma';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Get my wallet
router.get('/my-wallet', authenticate, async (req, res) => {
  try {
    const wallet = await prisma.wallet.findUnique({
      where: { userId: req.user!.userId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            coordinator: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        }
      }
    });

    if (!wallet) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }

    res.json({ success: true, data: wallet });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch wallet' });
  }
});

// Get all wallets (admin only)
router.get('/', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const wallets = await prisma.wallet.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            coordinator: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    res.json({ success: true, data: wallets });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch wallets' });
  }
});

// Get wallet by user ID (admin/coordinator)
router.get('/user/:userId', authenticate, async (req, res) => {
  try {
    const { userId } = req.params;
    const requesterId = req.user!.userId;
    const requesterRole = req.user!.role;

    // Check permissions
    if (requesterRole === 'BARBER' && requesterId !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (requesterRole === 'COORDINATOR') {
      const barber = await prisma.user.findFirst({
        where: { id: userId, coordinatorId: requesterId }
      });
      if (!barber && requesterId !== userId) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    const wallet = await prisma.wallet.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        }
      }
    });

    if (!wallet) {
      return res.status(404).json({ success: false, message: 'Wallet not found' });
    }

    res.json({ success: true, data: wallet });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch wallet' });
  }
});

// Deposit to wallet (admin only - for manual top-ups)
router.post('/deposit', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const { userId, amount, description } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid amount' });
    }

    const wallet = await prisma.wallet.update({
      where: { userId },
      data: {
        balance: { increment: amount }
      }
    });

    // Create payment record for deposit
    await prisma.payment.create({
      data: {
        userId,
        amount,
        type: 'DEPOSIT',
        status: 'COMPLETED',
        description: description || 'Manual wallet deposit',
        processedAt: new Date()
      }
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        title: 'Wallet Deposit',
        message: `₦${amount.toLocaleString()} has been deposited to your wallet.`,
        type: 'PAYMENT'
      }
    });

    res.json({
      success: true,
      message: 'Deposit successful',
      data: wallet
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to deposit' });
  }
});

// Get coordinator's barbers wallets
router.get('/my-barbers', authenticate, authorize('COORDINATOR'), async (req, res) => {
  try {
    const barbers = await prisma.user.findMany({
      where: { coordinatorId: req.user!.userId },
      include: {
        wallet: true,
        backpack: true
      }
    });

    const wallets = barbers.map(barber => ({
      barberId: barber.id,
      barberName: barber.name,
      barberEmail: barber.email,
      wallet: barber.wallet,
      backpack: barber.backpack
    }));

    res.json({ success: true, data: wallets });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch barber wallets' });
  }
});

export default router;
