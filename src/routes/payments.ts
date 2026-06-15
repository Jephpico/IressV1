import { Router } from 'express';
import prisma from '../utils/prisma';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Get my payments
router.get('/my-payments', authenticate, async (req, res) => {
  try {
    const payments = await prisma.payment.findMany({
      where: { userId: req.user!.userId },
      include: {
        backpack: {
          select: {
            model: true,
            serialNumber: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ success: true, data: payments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch payments' });
  }
});

// Get all payments (admin only)
router.get('/', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const payments = await prisma.payment.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            coordinator: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        backpack: {
          select: {
            model: true,
            serialNumber: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ success: true, data: payments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch payments' });
  }
});

// Get payments by user ID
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

    const payments = await prisma.payment.findMany({
      where: { userId },
      include: {
        backpack: {
          select: {
            model: true,
            serialNumber: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ success: true, data: payments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch payments' });
  }
});

// Process weekly payment (auto-deduct from wallet)
router.post('/weekly-payment', authenticate, async (req, res) => {
  try {
    const { scheduleId } = req.body;
    const userId = req.user!.userId;

    const schedule = await prisma.schedule.findUnique({
      where: { id: scheduleId },
      include: {
        backpack: true
      }
    });

    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Schedule not found' });
    }

    if (schedule.userId !== userId && req.user!.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (schedule.status === 'PAID') {
      return res.status(400).json({ success: false, message: 'Payment already completed' });
    }

    const wallet = await prisma.wallet.findUnique({
      where: { userId: schedule.userId }
    });

    if (!wallet || wallet.balance < schedule.amount) {
      return res.status(400).json({ success: false, message: 'Insufficient wallet balance' });
    }

    // Start transaction
    const result = await prisma.$transaction(async (tx) => {
      // Deduct from wallet
      const updatedWallet = await tx.wallet.update({
        where: { userId: schedule.userId },
        data: { balance: { decrement: schedule.amount } }
      });

      // Create payment record
      const payment = await tx.payment.create({
        data: {
          userId: schedule.userId,
          backpackId: schedule.backpackId,
          amount: schedule.amount,
          type: 'WEEKLY_PAYMENT',
          weekNumber: schedule.weekNumber,
          status: 'COMPLETED',
          description: `Week ${schedule.weekNumber} payment for ${schedule.backpack.model}`,
          processedAt: new Date()
        }
      });

      // Update schedule
      await tx.schedule.update({
        where: { id: scheduleId },
        data: {
          status: 'PAID',
          paidAt: new Date(),
          paymentId: payment.id
        }
      });

      // Update backpack remaining balance
      await tx.backpack.update({
        where: { id: schedule.backpackId },
        data: {
          remainingBalance: { decrement: schedule.amount }
        }
      });

      return { wallet: updatedWallet, payment };
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: schedule.userId,
        title: 'Payment Successful',
        message: `Week ${schedule.weekNumber} payment of ₦${schedule.amount.toLocaleString()} completed.`,
        type: 'PAYMENT'
      }
    });

    res.json({
      success: true,
      message: 'Payment processed successfully',
      data: result
    });
  } catch (error) {
    console.error('Weekly payment error:', error);
    res.status(500).json({ success: false, message: 'Failed to process payment' });
  }
});

// Process lump sum payment
router.post('/lump-sum', authenticate, async (req, res) => {
  try {
    const { amount } = req.body;
    const userId = req.user!.userId;

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid amount' });
    }

    const wallet = await prisma.wallet.findUnique({
      where: { userId }
    });

    const backpack = await prisma.backpack.findUnique({
      where: { assignedTo: userId }
    });

    if (!backpack) {
      return res.status(404).json({ success: false, message: 'No backpack assigned' });
    }

    if (!wallet || wallet.balance < amount) {
      return res.status(400).json({ success: false, message: 'Insufficient wallet balance' });
    }

    // Start transaction
    const result = await prisma.$transaction(async (tx) => {
      // Deduct from wallet
      const updatedWallet = await tx.wallet.update({
        where: { userId },
        data: { balance: { decrement: amount } }
      });

      // Create payment record
      const payment = await tx.payment.create({
        data: {
          userId,
          backpackId: backpack.id,
          amount,
          type: 'LUMP_SUM',
          status: 'COMPLETED',
          description: `Lump sum payment for ${backpack.model}`,
          processedAt: new Date()
        }
      });

      // Update backpack remaining balance
      const updatedBackpack = await tx.backpack.update({
        where: { id: backpack.id },
        data: {
          remainingBalance: { decrement: amount }
        }
      });

      // Mark schedules as paid if fully paid
      if (updatedBackpack.remainingBalance <= 0) {
        await tx.schedule.updateMany({
          where: { userId, status: 'PENDING' },
          data: { status: 'PAID', paidAt: new Date() }
        });

        await tx.backpack.update({
          where: { id: backpack.id },
          data: { status: 'FULLY_PAID' }
        });
      }

      return { wallet: updatedWallet, payment, backpack: updatedBackpack };
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        title: 'Lump Sum Payment Successful',
        message: `₦${amount.toLocaleString()} lump sum payment completed.`,
        type: 'PAYMENT'
      }
    });

    res.json({
      success: true,
      message: 'Lump sum payment processed successfully',
      data: result
    });
  } catch (error) {
    console.error('Lump sum payment error:', error);
    res.status(500).json({ success: false, message: 'Failed to process payment' });
  }
});

// Coordinator pays on behalf of barber
router.post('/coordinator-pay', authenticate, authorize('COORDINATOR'), async (req, res) => {
  try {
    const { barberId, amount, scheduleId } = req.body;
    const coordinatorId = req.user!.userId;

    // Verify barber belongs to coordinator
    const barber = await prisma.user.findFirst({
      where: { id: barberId, coordinatorId }
    });

    if (!barber) {
      return res.status(404).json({ success: false, message: 'Barber not found or not assigned to you' });
    }

    const coordinatorWallet = await prisma.wallet.findUnique({
      where: { userId: coordinatorId }
    });

    if (!coordinatorWallet || coordinatorWallet.balance < amount) {
      return res.status(400).json({ success: false, message: 'Insufficient coordinator wallet balance' });
    }

    const backpack = await prisma.backpack.findUnique({
      where: { assignedTo: barberId }
    });

    if (!backpack) {
      return res.status(404).json({ success: false, message: 'No backpack assigned to barber' });
    }

    // Start transaction
    const result = await prisma.$transaction(async (tx) => {
      // Deduct from coordinator wallet
      const updatedWallet = await tx.wallet.update({
        where: { userId: coordinatorId },
        data: { balance: { decrement: amount } }
      });

      // Create payment record
      const payment = await tx.payment.create({
        data: {
          userId: barberId,
          backpackId: backpack.id,
          amount,
          type: scheduleId ? 'WEEKLY_PAYMENT' : 'LUMP_SUM',
          weekNumber: scheduleId ? undefined : undefined,
          status: 'COMPLETED',
          description: `Payment by coordinator for ${backpack.model}`,
          processedAt: new Date(),
          coordinatorId
        }
      });

      // Update schedule if provided
      if (scheduleId) {
        await tx.schedule.update({
          where: { id: scheduleId },
          data: {
            status: 'PAID',
            paidAt: new Date(),
            paymentId: payment.id
          }
        });
      }

      // Update backpack remaining balance
      await tx.backpack.update({
        where: { id: backpack.id },
        data: {
          remainingBalance: { decrement: amount }
        }
      });

      return { wallet: updatedWallet, payment };
    });

    // Create notifications
    await prisma.notification.create({
      data: {
        userId: barberId,
        title: 'Payment Made by Coordinator',
        message: `Your coordinator paid ₦${amount.toLocaleString()} on your behalf.`,
        type: 'PAYMENT'
      }
    });

    res.json({
      success: true,
      message: 'Payment processed successfully',
      data: result
    });
  } catch (error) {
    console.error('Coordinator payment error:', error);
    res.status(500).json({ success: false, message: 'Failed to process payment' });
  }
});

export default router;
