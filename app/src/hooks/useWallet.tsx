import { useState, useCallback } from 'react';
import type { Wallet, Payment, Notification, FlexiblePaymentOption } from '@/types';
import { 
  getWalletByUserId, 
  getPaymentsByUserId,
  getNotificationsByUserId,
  getUnreadNotificationsCount,
  depositToWallet,
  processPaymentWithPenalty,
  makeFlexiblePayment,
  getFlexiblePaymentOptions,
  getRemainingBalance,
  markNotificationAsRead,
  createNotification,
  getUserById,
} from '@/lib/dataStore';
import { useAuth } from './useAuth';

interface UseWalletReturn {
  wallet: Wallet | null;
  payments: Payment[];
  notifications: Notification[];
  unreadCount: number;
  coordinatorName: string | null;
  remainingBalance: number;
  flexibleOptions: FlexiblePaymentOption[];
  deposit: (amount: number) => boolean;
  makePayment: () => { success: boolean; message: string };
  makeFlexiblePayment: (amount: number, weeksToCover?: number) => { success: boolean; message: string; weeksPaid?: number };
  refreshData: () => void;
  markAsRead: (notificationId: string) => void;
}

export function useWallet(): UseWalletReturn {
  const { user } = useAuth();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [coordinatorName, setCoordinatorName] = useState<string | null>(null);
  const [remainingBalance, setRemainingBalance] = useState(0);
  const [flexibleOptions, setFlexibleOptions] = useState<FlexiblePaymentOption[]>([]);

  const refreshData = useCallback(() => {
    if (user) {
      setWallet(getWalletByUserId(user.id) || null);
      setPayments(getPaymentsByUserId(user.id));
      setNotifications(getNotificationsByUserId(user.id));
      setUnreadCount(getUnreadNotificationsCount(user.id));
      setRemainingBalance(getRemainingBalance(user.id));
      setFlexibleOptions(getFlexiblePaymentOptions(user.id));
      
      // Get coordinator name if assigned
      if (user.coordinatorId) {
        const coordinator = getUserById(user.coordinatorId);
        setCoordinatorName(coordinator?.name || null);
      }
    }
  }, [user]);

  // Load data immediately
  if (user && !wallet) {
    const w = getWalletByUserId(user.id);
    const p = getPaymentsByUserId(user.id);
    const n = getNotificationsByUserId(user.id);
    const u = getUnreadNotificationsCount(user.id);
    const rb = getRemainingBalance(user.id);
    const fo = getFlexiblePaymentOptions(user.id);
    
    if (w) setWallet(w);
    setPayments(p);
    setNotifications(n);
    setUnreadCount(u);
    setRemainingBalance(rb);
    setFlexibleOptions(fo);
    
    if (user.coordinatorId) {
      const coordinator = getUserById(user.coordinatorId);
      setCoordinatorName(coordinator?.name || null);
    }
  }

  const deposit = (amount: number): boolean => {
    if (!user) return false;
    const success = depositToWallet(user.id, amount);
    if (success) {
      refreshData();
      
      const notification: Notification = {
        id: `notif-${Date.now()}`,
        userId: user.id,
        title: 'Deposit Successful',
        message: `₦${amount.toLocaleString()} has been added to your wallet.`,
        type: 'payment_success',
        read: false,
        createdAt: new Date().toISOString(),
      };
      createNotification(notification);
    }
    return success;
  };

  const makePayment = (): { success: boolean; message: string } => {
    if (!user) return { success: false, message: 'Not logged in' };
    const result = processPaymentWithPenalty(user.id);
    if (result.success) {
      refreshData();
    }
    return result;
  };

  const makeFlexiblePaymentWrapper = (amount: number, weeksToCover?: number): { success: boolean; message: string; weeksPaid?: number } => {
    if (!user) return { success: false, message: 'Not logged in' };
    const result = makeFlexiblePayment(user.id, amount, weeksToCover);
    if (result.success) {
      refreshData();
    }
    return result;
  };

  const markAsRead = (notificationId: string): void => {
    markNotificationAsRead(notificationId);
    refreshData();
  };

  return {
    wallet,
    payments,
    notifications,
    unreadCount,
    coordinatorName,
    remainingBalance,
    flexibleOptions,
    deposit,
    makePayment,
    makeFlexiblePayment: makeFlexiblePaymentWrapper,
    refreshData,
    markAsRead,
  };
}
