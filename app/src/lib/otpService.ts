// OTP Service for Password Reset
import type { User } from '@/types';
import { getUserByEmail, updateUser, getUsers } from './dataStore';

// Store OTPs temporarily (in production, use Redis or database)
const otpStore: Record<string, { otp: string; expiresAt: number; userId: string }> = {};

// Generate 6-digit OTP
export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP to user's phone (simulated - in production, use SMS gateway)
export const sendOTP = async (email: string): Promise<{ success: boolean; message: string; otp?: string }> => {
  const user = getUserByEmail(email);
  
  if (!user) {
    return { success: false, message: 'User not found' };
  }
  
  if (user.role === 'admin') {
    return { success: false, message: 'Admin cannot reset password via OTP' };
  }
  
  const otp = generateOTP();
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes expiry
  
  // Store OTP
  otpStore[email] = { otp, expiresAt, userId: user.id };
  
  // In production, send SMS here
  // For demo, we'll return the OTP so it can be displayed
  console.log(`OTP for ${user.name} (${user.phone}): ${otp}`);
  
  return { 
    success: true, 
    message: `OTP sent to registered phone number ending in ${user.phone.slice(-4)}`,
    otp // Remove this in production - only for demo
  };
};

// Verify OTP
export const verifyOTP = (email: string, otp: string): { success: boolean; message: string } => {
  const stored = otpStore[email];
  
  if (!stored) {
    return { success: false, message: 'OTP not found. Please request a new one.' };
  }
  
  if (Date.now() > stored.expiresAt) {
    delete otpStore[email];
    return { success: false, message: 'OTP has expired. Please request a new one.' };
  }
  
  if (stored.otp !== otp) {
    return { success: false, message: 'Invalid OTP. Please try again.' };
  }
  
  return { success: true, message: 'OTP verified successfully' };
};

// Reset password
export const resetPassword = (email: string, otp: string, newPassword: string): { success: boolean; message: string } => {
  // Verify OTP first
  const verifyResult = verifyOTP(email, otp);
  if (!verifyResult.success) {
    return verifyResult;
  }
  
  const user = getUserByEmail(email);
  if (!user) {
    return { success: false, message: 'User not found' };
  }
  
  // Update password
  user.password = newPassword;
  updateUser(user);
  
  // Clear OTP
  delete otpStore[email];
  
  return { success: true, message: 'Password reset successfully' };
};

// Check if user exists by email
export const checkUserExists = (email: string): User | null => {
  return getUserByEmail(email) || null;
};

// Get all barbers and coordinators (for admin to see phone numbers)
export const getUsersWithPhone = (): { name: string; email: string; phone: string; role: string }[] => {
  return getUsers()
    .filter(u => u.role !== 'admin')
    .map(u => ({ name: u.name, email: u.email, phone: u.phone, role: u.role }));
};
