import { Router } from 'express';
import axios from 'axios';
import prisma from '../utils/prisma';
import bcrypt from 'bcryptjs';

const router = Router();

// Generate random 6-digit OTP
const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP via SMS (using Termii)
const sendSMS = async (phone: string, message: string) => {
  try {
    const termiiKey = process.env.TERMII_API_KEY;
    const termiiSender = process.env.TERMII_SENDER_ID || 'BPNL';

    if (!termiiKey) {
      console.log('SMS would be sent:', { phone, message });
      return { success: true, mock: true };
    }

    const response = await axios.post('https://api.ng.termii.com/api/sms/send', {
      to: phone,
      from: termiiSender,
      sms: message,
      type: 'plain',
      channel: 'generic',
      api_key: termiiKey
    });

    return { success: true, data: response.data };
  } catch (error) {
    console.error('SMS send error:', error);
    return { success: false, error };
  }
};

// Request password reset OTP
router.post('/request-reset', async (req, res) => {
  try {
    const { email } = req.body;

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      // Don't reveal if user exists
      return res.json({
        success: true,
        message: 'If an account exists with this email, an OTP has been sent.'
      });
    }

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15); // 15 minutes expiry

    // Save OTP
    await prisma.oTP.upsert({
      where: { userId: user.id },
      update: {
        code: otp,
        expiresAt,
        isUsed: false
      },
      create: {
        userId: user.id,
        code: otp,
        expiresAt
      }
    });

    // Send OTP via SMS
    const message = `Your BPNL password reset code is: ${otp}. Valid for 15 minutes.`;
    await sendSMS(user.phone, message);

    res.json({
      success: true,
      message: 'OTP sent to your registered phone number',
      // Only include OTP in development
      ...(process.env.NODE_ENV === 'development' && { otp })
    });
  } catch (error) {
    console.error('Request reset error:', error);
    res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
});

// Verify OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const otpRecord = await prisma.oTP.findUnique({
      where: { userId: user.id }
    });

    if (!otpRecord) {
      return res.status(400).json({ success: false, message: 'No OTP found. Please request a new one.' });
    }

    if (otpRecord.isUsed) {
      return res.status(400).json({ success: false, message: 'OTP already used. Please request a new one.' });
    }

    if (new Date() > otpRecord.expiresAt) {
      return res.status(400).json({ success: false, message: 'OTP expired. Please request a new one.' });
    }

    if (otpRecord.code !== otp) {
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }

    res.json({
      success: true,
      message: 'OTP verified successfully',
      data: { userId: user.id }
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ success: false, message: 'Failed to verify OTP' });
  }
});

// Reset password with OTP
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const otpRecord = await prisma.oTP.findUnique({
      where: { userId: user.id }
    });

    if (!otpRecord || otpRecord.code !== otp || otpRecord.isUsed || new Date() > otpRecord.expiresAt) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password and mark OTP as used
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword }
      }),
      prisma.oTP.update({
        where: { userId: user.id },
        data: { isUsed: true }
      })
    ]);

    // Send confirmation SMS
    const message = 'Your BPNL password has been reset successfully.';
    await sendSMS(user.phone, message);

    res.json({
      success: true,
      message: 'Password reset successful. You can now login with your new password.'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: 'Failed to reset password' });
  }
});

// Resend OTP
router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.json({
        success: true,
        message: 'If an account exists with this email, an OTP has been sent.'
      });
    }

    // Generate new OTP
    const otp = generateOTP();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15);

    // Update OTP
    await prisma.oTP.upsert({
      where: { userId: user.id },
      update: {
        code: otp,
        expiresAt,
        isUsed: false
      },
      create: {
        userId: user.id,
        code: otp,
        expiresAt
      }
    });

    // Send OTP via SMS
    const message = `Your BPNL password reset code is: ${otp}. Valid for 15 minutes.`;
    await sendSMS(user.phone, message);

    res.json({
      success: true,
      message: 'New OTP sent to your registered phone number',
      ...(process.env.NODE_ENV === 'development' && { otp })
    });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ success: false, message: 'Failed to resend OTP' });
  }
});

export default router;
