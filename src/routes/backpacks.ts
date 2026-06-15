import { Router } from 'express';
import prisma from '../utils/prisma';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Get all backpacks
router.get('/', authenticate, async (req, res) => {
  try {
    const backpacks = await prisma.backpack.findMany({
      include: {
        barber: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ success: true, data: backpacks });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch backpacks' });
  }
});

// Get available backpacks
router.get('/available', authenticate, async (req, res) => {
  try {
    const backpacks = await prisma.backpack.findMany({
      where: { status: 'AVAILABLE' },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ success: true, data: backpacks });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch available backpacks' });
  }
});

// Get single backpack
router.get('/:id', authenticate, async (req, res) => {
  try {
    const backpack = await prisma.backpack.findUnique({
      where: { id: req.params.id },
      include: {
        barber: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    if (!backpack) {
      return res.status(404).json({ success: false, message: 'Backpack not found' });
    }

    res.json({ success: true, data: backpack });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch backpack' });
  }
});

// Create backpack (admin only)
router.post('/', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const { serialNumber, model, price, weeklyPayment, totalWeeks } = req.body;

    // Check if serial number exists
    const existing = await prisma.backpack.findUnique({
      where: { serialNumber }
    });

    if (existing) {
      return res.status(400).json({ success: false, message: 'Serial number already exists' });
    }

    const backpack = await prisma.backpack.create({
      data: {
        serialNumber,
        model,
        price,
        weeklyPayment,
        totalWeeks,
        status: 'AVAILABLE',
        paymentPlan: 'STANDARD'
      }
    });

    res.status(201).json({
      success: true,
      message: 'Backpack created successfully',
      data: backpack
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create backpack' });
  }
});

// Assign backpack to barber (admin only)
router.post('/:id/assign', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const { barberId, initialPayment, paymentPlan, customPrice, customWeeklyPayment, customTotalWeeks } = req.body;

    const backpack = await prisma.backpack.findUnique({
      where: { id: req.params.id }
    });

    if (!backpack || backpack.status !== 'AVAILABLE') {
      return res.status(400).json({ success: false, message: 'Backpack not available' });
    }

    const barber = await prisma.user.findUnique({
      where: { id: barberId }
    });

    if (!barber || barber.role !== 'BARBER') {
      return res.status(404).json({ success: false, message: 'Barber not found' });
    }

    // Check if barber already has a backpack
    const existingAssignment = await prisma.backpack.findUnique({
      where: { assignedTo: barberId }
    });

    if (existingAssignment) {
      return res.status(400).json({ success: false, message: 'Barber already has a backpack assigned' });
    }

    // Calculate pricing
    let finalPrice = customPrice || backpack.price;
    let weeklyPayment = customWeeklyPayment || backpack.weeklyPayment;
    let totalWeeks = customTotalWeeks || backpack.totalWeeks;
    let remainingBalance = finalPrice;

    // Apply initial payment
    if (initialPayment && initialPayment > 0) {
      remainingBalance = finalPrice - initialPayment;

      // Create initial payment record
      await prisma.payment.create({
        data: {
          userId: barberId,
          backpackId: backpack.id,
          amount: initialPayment,
          type: 'INITIAL_PAYMENT',
          weekNumber: 0,
          status: 'COMPLETED',
          description: `Initial payment for ${backpack.model}`,
          processedAt: new Date()
        }
      });
    }

    // Adjust for 6-month plan
    if (paymentPlan === 'SIX_MONTH') {
      totalWeeks = 24;
      weeklyPayment = Math.ceil(remainingBalance / 24);
    }

    // Update backpack
    await prisma.backpack.update({
      where: { id: req.params.id },
      data: {
        assignedTo: barberId,
        assignedDate: new Date(),
        status: 'ASSIGNED',
        paymentPlan,
        customPrice: customPrice || null,
        customWeeklyPayment: weeklyPayment,
        customTotalWeeks: totalWeeks,
        initialPayment: initialPayment || null,
        remainingBalance
      }
    });

    // Create repayment schedules
    const schedules = [];
    for (let i = 1; i <= totalWeeks; i++) {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (i * 7));

      schedules.push({
        userId: barberId,
        backpackId: backpack.id,
        weekNumber: i,
        amount: weeklyPayment,
        dueDate,
        status: 'PENDING'
      });
    }

    await prisma.schedule.createMany({ data: schedules });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: barberId,
        title: 'New Solar Backpack Assigned',
        message: `You have been assigned a ${backpack.model}. ${initialPayment ? `Initial payment: ₦${initialPayment.toLocaleString()}. ` : ''}Weekly payment: ₦${weeklyPayment.toLocaleString()} for ${totalWeeks} weeks.`,
        type: 'SYSTEM'
      }
    });

    res.json({
      success: true,
      message: 'Backpack assigned successfully',
      data: { weeklyPayment, totalWeeks, remainingBalance }
    });
  } catch (error) {
    console.error('Assign backpack error:', error);
    res.status(500).json({ success: false, message: 'Failed to assign backpack' });
  }
});

// Update backpack
router.put('/:id', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const { model, price, weeklyPayment, totalWeeks } = req.body;

    const backpack = await prisma.backpack.update({
      where: { id: req.params.id },
      data: {
        model,
        price,
        weeklyPayment,
        totalWeeks
      }
    });

    res.json({ success: true, message: 'Backpack updated successfully', data: backpack });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update backpack' });
  }
});

// Delete backpack
router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    await prisma.backpack.delete({
      where: { id: req.params.id }
    });

    res.json({ success: true, message: 'Backpack deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete backpack' });
  }
});

export default router;
