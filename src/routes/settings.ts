import { Router } from 'express';
import prisma from '../utils/prisma';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Get system settings
router.get('/', authenticate, async (req, res) => {
  try {
    let settings = await prisma.settings.findFirst();

    if (!settings) {
      // Create default settings
      settings = await prisma.settings.create({
        data: {
          defaultBackpackPrice: 150000,
          defaultWeeklyPayment: 6250,
          defaultTotalWeeks: 24,
          latePenaltyEnabled: true,
          latePenaltyAmount: 500,
          latePenaltyGraceDays: 3,
          autoDeductEnabled: true,
          paystackEnabled: false,
          smsNotificationsEnabled: true
        }
      });
    }

    res.json({ success: true, data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch settings' });
  }
});

// Update settings (admin only)
router.put('/', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    const {
      defaultBackpackPrice,
      defaultWeeklyPayment,
      defaultTotalWeeks,
      latePenaltyEnabled,
      latePenaltyAmount,
      latePenaltyGraceDays,
      autoDeductEnabled,
      paystackEnabled,
      paystackPublicKey,
      paystackSecretKey,
      termiiApiKey,
      termiiSenderId,
      smsNotificationsEnabled,
      companyName,
      companyEmail,
      companyPhone,
      companyAddress
    } = req.body;

    let settings = await prisma.settings.findFirst();

    const updateData: any = {};

    if (defaultBackpackPrice !== undefined) updateData.defaultBackpackPrice = defaultBackpackPrice;
    if (defaultWeeklyPayment !== undefined) updateData.defaultWeeklyPayment = defaultWeeklyPayment;
    if (defaultTotalWeeks !== undefined) updateData.defaultTotalWeeks = defaultTotalWeeks;
    if (latePenaltyEnabled !== undefined) updateData.latePenaltyEnabled = latePenaltyEnabled;
    if (latePenaltyAmount !== undefined) updateData.latePenaltyAmount = latePenaltyAmount;
    if (latePenaltyGraceDays !== undefined) updateData.latePenaltyGraceDays = latePenaltyGraceDays;
    if (autoDeductEnabled !== undefined) updateData.autoDeductEnabled = autoDeductEnabled;
    if (paystackEnabled !== undefined) updateData.paystackEnabled = paystackEnabled;
    if (paystackPublicKey !== undefined) updateData.paystackPublicKey = paystackPublicKey;
    if (paystackSecretKey !== undefined) updateData.paystackSecretKey = paystackSecretKey;
    if (termiiApiKey !== undefined) updateData.termiiApiKey = termiiApiKey;
    if (termiiSenderId !== undefined) updateData.termiiSenderId = termiiSenderId;
    if (smsNotificationsEnabled !== undefined) updateData.smsNotificationsEnabled = smsNotificationsEnabled;
    if (companyName !== undefined) updateData.companyName = companyName;
    if (companyEmail !== undefined) updateData.companyEmail = companyEmail;
    if (companyPhone !== undefined) updateData.companyPhone = companyPhone;
    if (companyAddress !== undefined) updateData.companyAddress = companyAddress;

    if (settings) {
      settings = await prisma.settings.update({
        where: { id: settings.id },
        data: updateData
      });
    } else {
      settings = await prisma.settings.create({
        data: {
          defaultBackpackPrice: defaultBackpackPrice || 150000,
          defaultWeeklyPayment: defaultWeeklyPayment || 6250,
          defaultTotalWeeks: defaultTotalWeeks || 24,
          ...updateData
        }
      });
    }

    res.json({
      success: true,
      message: 'Settings updated successfully',
      data: settings
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ success: false, message: 'Failed to update settings' });
  }
});

// Get public settings (no auth required)
router.get('/public', async (req, res) => {
  try {
    const settings = await prisma.settings.findFirst({
      select: {
        companyName: true,
        companyEmail: true,
        companyPhone: true,
        companyAddress: true,
        paystackEnabled: true,
        paystackPublicKey: true
      }
    });

    res.json({
      success: true,
      data: settings || {
        companyName: 'BPNL',
        companyEmail: '',
        companyPhone: '',
        companyAddress: '',
        paystackEnabled: false,
        paystackPublicKey: ''
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch settings' });
  }
});

export default router;
