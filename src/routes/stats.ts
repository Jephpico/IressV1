import { Router } from 'express';
import prisma from '../utils/prisma';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Get admin dashboard stats
router.get('/admin', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());

    // Count users by role
    const [totalBarbers, totalCoordinators, totalAdmins] = await Promise.all([
      prisma.user.count({ where: { role: 'BARBER' } }),
      prisma.user.count({ where: { role: 'COORDINATOR' } }),
      prisma.user.count({ where: { role: 'ADMIN' } })
    ]);

    // Backpack stats
    const [totalBackpacks, assignedBackpacks, availableBackpacks, fullyPaidBackpacks] = await Promise.all([
      prisma.backpack.count(),
      prisma.backpack.count({ where: { status: 'ASSIGNED' } }),
      prisma.backpack.count({ where: { status: 'AVAILABLE' } }),
      prisma.backpack.count({ where: { status: 'FULLY_PAID' } })
    ]);

    // Payment stats
    const [totalPayments, monthlyPayments, weeklyPayments] = await Promise.all([
      prisma.payment.count(),
      prisma.payment.count({
        where: {
          createdAt: { gte: startOfMonth },
          status: 'COMPLETED'
        }
      }),
      prisma.payment.count({
        where: {
          createdAt: { gte: startOfWeek },
          status: 'COMPLETED'
        }
      })
    ]);

    // Revenue stats
    const [totalRevenue, monthlyRevenue, weeklyRevenue] = await Promise.all([
      prisma.payment.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { amount: true }
      }),
      prisma.payment.aggregate({
        where: {
          createdAt: { gte: startOfMonth },
          status: 'COMPLETED'
        },
        _sum: { amount: true }
      }),
      prisma.payment.aggregate({
        where: {
          createdAt: { gte: startOfWeek },
          status: 'COMPLETED'
        },
        _sum: { amount: true }
      })
    ]);

    // Outstanding balance
    const outstandingBalance = await prisma.backpack.aggregate({
      where: { status: 'ASSIGNED' },
      _sum: { remainingBalance: true }
    });

    // Overdue payments
    const overdueSchedules = await prisma.schedule.count({
      where: {
        status: 'PENDING',
        dueDate: { lt: today }
      }
    });

    // Recent payments
    const recentPayments = await prisma.payment.findMany({
      where: { status: 'COMPLETED' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    // Payment type breakdown
    const paymentTypeBreakdown = await prisma.payment.groupBy({
      by: ['type'],
      where: { status: 'COMPLETED' },
      _sum: { amount: true },
      _count: { id: true }
    });

    res.json({
      success: true,
      data: {
        users: {
          totalBarbers,
          totalCoordinators,
          totalAdmins,
          total: totalBarbers + totalCoordinators + totalAdmins
        },
        backpacks: {
          total: totalBackpacks,
          assigned: assignedBackpacks,
          available: availableBackpacks,
          fullyPaid: fullyPaidBackpacks
        },
        payments: {
          total: totalPayments,
          monthly: monthlyPayments,
          weekly: weeklyPayments
        },
        revenue: {
          total: totalRevenue._sum.amount || 0,
          monthly: monthlyRevenue._sum.amount || 0,
          weekly: weeklyRevenue._sum.amount || 0
        },
        outstandingBalance: outstandingBalance._sum.remainingBalance || 0,
        overduePayments: overdueSchedules,
        recentPayments,
        paymentTypeBreakdown
      }
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch stats' });
  }
});

// Get coordinator dashboard stats
router.get('/coordinator', authenticate, authorize('COORDINATOR'), async (req, res) => {
  try {
    const coordinatorId = req.user!.userId;
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());

    // Get coordinator's barbers
    const barbers = await prisma.user.findMany({
      where: { coordinatorId },
      select: { id: true }
    });

    const barberIds = barbers.map(b => b.id);

    // Stats for barbers
    const [totalBarbers, barbersWithBackpacks] = await Promise.all([
      prisma.user.count({ where: { coordinatorId } }),
      prisma.backpack.count({
        where: { assignedTo: { in: barberIds } }
      })
    ]);

    // Payment stats for barbers
    const barberPayments = await prisma.payment.aggregate({
      where: {
        userId: { in: barberIds },
        status: 'COMPLETED'
      },
      _sum: { amount: true },
      _count: { id: true }
    });

    const weeklyPayments = await prisma.payment.aggregate({
      where: {
        userId: { in: barberIds },
        createdAt: { gte: startOfWeek },
        status: 'COMPLETED'
      },
      _sum: { amount: true }
    });

    // Outstanding balance for barbers
    const outstandingBalance = await prisma.backpack.aggregate({
      where: { assignedTo: { in: barberIds } },
      _sum: { remainingBalance: true }
    });

    // Overdue schedules for barbers
    const overdueSchedules = await prisma.schedule.count({
      where: {
        userId: { in: barberIds },
        status: 'PENDING',
        dueDate: { lt: today }
      }
    });

    // Upcoming payments (next 7 days)
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);

    const upcomingPayments = await prisma.schedule.findMany({
      where: {
        userId: { in: barberIds },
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
            email: true
          }
        },
        backpack: {
          select: {
            model: true
          }
        }
      },
      orderBy: { dueDate: 'asc' }
    });

    // My wallet
    const myWallet = await prisma.wallet.findUnique({
      where: { userId: coordinatorId }
    });

    res.json({
      success: true,
      data: {
        barbers: {
          total: totalBarbers,
          withBackpacks: barbersWithBackpacks
        },
        payments: {
          total: barberPayments._count.id || 0,
          totalAmount: barberPayments._sum.amount || 0,
          weeklyAmount: weeklyPayments._sum.amount || 0
        },
        outstandingBalance: outstandingBalance._sum.remainingBalance || 0,
        overduePayments: overdueSchedules,
        upcomingPayments,
        myWallet: myWallet || { balance: 0 }
      }
    });
  } catch (error) {
    console.error('Coordinator stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch stats' });
  }
});

// Get barber dashboard stats
router.get('/barber', authenticate, authorize('BARBER'), async (req, res) => {
  try {
    const userId = req.user!.userId;
    const today = new Date();

    // Get backpack info
    const backpack = await prisma.backpack.findUnique({
      where: { assignedTo: userId },
      include: {
        schedules: {
          orderBy: { weekNumber: 'asc' }
        }
      }
    });

    // Get wallet
    const wallet = await prisma.wallet.findUnique({
      where: { userId }
    });

    // Payment history
    const payments = await prisma.payment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    // Payment summary
    const paymentSummary = await prisma.payment.aggregate({
      where: { userId, status: 'COMPLETED' },
      _sum: { amount: true },
      _count: { id: true }
    });

    // Next payment due
    const nextPayment = await prisma.schedule.findFirst({
      where: {
        userId,
        status: 'PENDING'
      },
      orderBy: { dueDate: 'asc' }
    });

    // Overdue payments
    const overdueCount = await prisma.schedule.count({
      where: {
        userId,
        status: 'PENDING',
        dueDate: { lt: today }
      }
    });

    // Unread notifications
    const unreadNotifications = await prisma.notification.count({
      where: {
        userId,
        isRead: false
      }
    });

    res.json({
      success: true,
      data: {
        backpack: backpack ? {
          id: backpack.id,
          model: backpack.model,
          serialNumber: backpack.serialNumber,
          price: backpack.customPrice || backpack.price,
          weeklyPayment: backpack.customWeeklyPayment || backpack.weeklyPayment,
          totalWeeks: backpack.customTotalWeeks || backpack.totalWeeks,
          remainingBalance: backpack.remainingBalance,
          status: backpack.status,
          assignedDate: backpack.assignedDate,
          paymentPlan: backpack.paymentPlan,
          initialPayment: backpack.initialPayment,
          progress: {
            totalWeeks: backpack.customTotalWeeks || backpack.totalWeeks,
            paidWeeks: backpack.schedules.filter(s => s.status === 'PAID').length,
            pendingWeeks: backpack.schedules.filter(s => s.status === 'PENDING').length
          }
        } : null,
        wallet: wallet || { balance: 0 },
        payments: {
          history: payments,
          totalPaid: paymentSummary._sum.amount || 0,
          totalCount: paymentSummary._count.id || 0
        },
        nextPayment,
        overdueCount,
        unreadNotifications
      }
    });
  } catch (error) {
    console.error('Barber stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch stats' });
  }
});

export default router;
