import { Router } from 'express';
import prisma from '../utils/prisma';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Get my schedules
router.get('/my-schedules', authenticate, async (req, res) => {
  try {
    const schedules = await prisma.schedule.findMany({
      where: { userId: req.user!.userId },
      include: {
        backpack: {
          select: {
            model: true,
            serialNumber: true
          }
        },
        payment: {
          select: {
            id: true,
            amount: true,
            processedAt: true
          }
        }
      },
      orderBy: { weekNumber: 'asc' }
    });

    res.json({ success: true, data: schedules });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch schedules' });
  }
});

// Get all schedules (admin only)
router.get('/', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const schedules = await prisma.schedule.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        backpack: {
          select: {
            model: true,
            serialNumber: true
          }
        },
        payment: {
          select: {
            id: true,
            amount: true,
            processedAt: true
          }
        }
      },
      orderBy: { dueDate: 'asc' }
    });

    res.json({ success: true, data: schedules });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch schedules' });
  }
});

// Get schedules by user ID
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

    const schedules = await prisma.schedule.findMany({
      where: { userId },
      include: {
        backpack: {
          select: {
            model: true,
            serialNumber: true
          }
        },
        payment: {
          select: {
            id: true,
            amount: true,
            processedAt: true
          }
        }
      },
      orderBy: { weekNumber: 'asc' }
    });

    res.json({ success: true, data: schedules });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch schedules' });
  }
});

// Get overdue schedules
router.get('/overdue/all', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const today = new Date();

    const schedules = await prisma.schedule.findMany({
      where: {
        status: 'PENDING',
        dueDate: { lt: today }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            coordinator: {
              select: {
                id: true,
                name: true,
                email: true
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
      orderBy: { dueDate: 'asc' }
    });

    res.json({ success: true, data: schedules });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch overdue schedules' });
  }
});

// Get upcoming schedules (next 7 days)
router.get('/upcoming/all', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);

    const schedules = await prisma.schedule.findMany({
      where: {
        status: 'PENDING',
        dueDate: {
          gte: today,
          lte: nextWeek
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        backpack: {
          select: {
            model: true,
            serialNumber: true
          }
        }
      },
      orderBy: { dueDate: 'asc' }
    });

    res.json({ success: true, data: schedules });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch upcoming schedules' });
  }
});

// Get single schedule
router.get('/:id', authenticate, async (req, res) => {
  try {
    const schedule = await prisma.schedule.findUnique({
      where: { id: req.params.id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        backpack: {
          select: {
            model: true,
            serialNumber: true
          }
        },
        payment: true
      }
    });

    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Schedule not found' });
    }

    // Check permissions
    const requesterId = req.user!.userId;
    const requesterRole = req.user!.role;

    if (requesterRole === 'BARBER' && schedule.userId !== requesterId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (requesterRole === 'COORDINATOR') {
      const barber = await prisma.user.findFirst({
        where: { id: schedule.userId, coordinatorId: requesterId }
      });
      if (!barber) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    res.json({ success: true, data: schedule });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch schedule' });
  }
});

// Apply late penalty to schedule
router.post('/:id/apply-penalty', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const { penaltyAmount } = req.body;

    const schedule = await prisma.schedule.findUnique({
      where: { id: req.params.id }
    });

    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Schedule not found' });
    }

    if (schedule.status === 'PAID') {
      return res.status(400).json({ success: false, message: 'Cannot apply penalty to paid schedule' });
    }

    const updatedSchedule = await prisma.schedule.update({
      where: { id: req.params.id },
      data: {
        amount: { increment: penaltyAmount },
        penaltyApplied: true,
        penaltyAmount: { increment: penaltyAmount }
      }
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: schedule.userId,
        title: 'Late Payment Penalty Applied',
        message: `A penalty of ₦${penaltyAmount.toLocaleString()} has been applied to your Week ${schedule.weekNumber} payment.`,
        type: 'SYSTEM'
      }
    });

    res.json({
      success: true,
      message: 'Penalty applied successfully',
      data: updatedSchedule
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to apply penalty' });
  }
});

export default router;
