import { Router } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Get all users (admin only)
router.get('/', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        coordinatorId: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});

// Get all barbers
router.get('/barbers', authenticate, async (req, res) => {
  try {
    const barbers = await prisma.user.findMany({
      where: { role: 'BARBER' },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        coordinatorId: true,
        createdAt: true,
        wallet: {
          select: { balance: true }
        },
        backpack: {
          select: {
            id: true,
            serialNumber: true,
            model: true,
            status: true,
            price: true,
            customPrice: true,
            weeklyPayment: true,
            customWeeklyPayment: true,
            totalWeeks: true,
            customTotalWeeks: true,
            initialPayment: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ success: true, data: barbers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch barbers' });
  }
});

// Get all coordinators
router.get('/coordinators', authenticate, async (req, res) => {
  try {
    const coordinators = await prisma.user.findMany({
      where: { role: 'COORDINATOR' },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        createdAt: true,
        wallet: {
          select: { balance: true }
        },
        barbers: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ success: true, data: coordinators });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch coordinators' });
  }
});

// Get single user
router.get('/:id', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        coordinatorId: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
});

// Create user (admin only)
router.post('/', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const { name, email, phone, password, role, coordinatorId } = req.body;

    // Check if email exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        phone,
        password: hashedPassword,
        role,
        coordinatorId: role === 'BARBER' ? coordinatorId : null
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        coordinatorId: true,
        createdAt: true
      }
    });

    // Create wallet for user
    await prisma.wallet.create({
      data: {
        userId: user.id,
        balance: 0,
        totalDeposited: 0,
        totalDeducted: 0
      }
    });

    res.status(201).json({
      success: true,
      message: `${role === 'BARBER' ? 'Barber' : 'Coordinator'} created successfully`,
      data: user
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ success: false, message: 'Failed to create user' });
  }
});

// Update user
router.put('/:id', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const { name, phone, coordinatorId } = req.body;

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: {
        name,
        phone,
        coordinatorId
      },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        coordinatorId: true
      }
    });

    res.json({ success: true, message: 'User updated successfully', data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update user' });
  }
});

// Delete user
router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id }
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Cannot delete admin user' });
    }

    await prisma.user.delete({
      where: { id: req.params.id }
    });

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
});

// Assign coordinator to barber
router.post('/:id/assign-coordinator', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const { coordinatorId } = req.body;

    const barber = await prisma.user.findUnique({
      where: { id: req.params.id }
    });

    if (!barber || barber.role !== 'BARBER') {
      return res.status(404).json({ success: false, message: 'Barber not found' });
    }

    const coordinator = await prisma.user.findUnique({
      where: { id: coordinatorId }
    });

    if (!coordinator || coordinator.role !== 'COORDINATOR') {
      return res.status(404).json({ success: false, message: 'Coordinator not found' });
    }

    await prisma.user.update({
      where: { id: req.params.id },
      data: { coordinatorId }
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: req.params.id,
        title: 'Coordinator Assigned',
        message: `${coordinator.name} has been assigned as your coordinator.`,
        type: 'SYSTEM'
      }
    });

    res.json({ success: true, message: 'Coordinator assigned successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to assign coordinator' });
  }
});

export default router;
