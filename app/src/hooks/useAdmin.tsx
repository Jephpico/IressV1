import { useState, useCallback, useEffect } from 'react';
import type { User, SolarBackpack, Payment, RepaymentSchedule, DashboardStats, FlexiblePaymentOption } from '@/types';
import { 
  getUsers, 
  getBackpacks, 
  getPayments,
  getSchedules,
  getDashboardStats,
  getBarberStats,
  getCoordinators,
  getCoordinatorStats,
  createBackpack,
  assignBackpack,
  assignBackpackWithCustomPricing,
  adminCreateUser,
  assignBarberToCoordinator,
  coordinatorPaysForBarber,
  depositToWallet,
  processPaymentWithPenalty,
  makeFlexiblePayment,
  getFlexiblePaymentOptions,
  getRemainingBalance,
  deleteUser,
} from '@/lib/dataStore';

interface UseAdminReturn {
  barbers: User[];
  coordinators: User[];
  backpacks: SolarBackpack[];
  payments: Payment[];
  schedules: RepaymentSchedule[];
  stats: DashboardStats;
  refreshData: () => void;
  addBackpack: (serialNumber: string, model: string, price: number, weeklyPayment: number, totalWeeks: number) => boolean;
  assignBackpackToBarber: (backpackId: string, barberId: string) => boolean;
  assignBackpackWithPricing: (backpackId: string, barberId: string, options: {
    customPrice?: number;
    initialPayment?: number;
    paymentPlan: 'standard' | 'six_month' | 'custom';
    customWeeklyPayment?: number;
    customTotalWeeks?: number;
  }) => { success: boolean; message: string };
  getBarberStatistics: (barberId: string) => ReturnType<typeof getBarberStats>;
  getCoordinatorStatistics: (coordinatorId: string) => ReturnType<typeof getCoordinatorStats>;
  processPaymentForBarber: (barberId: string) => boolean;
  depositToBarberWallet: (barberId: string, amount: number) => boolean;
  createUser: (name: string, email: string, phone: string, password: string, role: 'barber' | 'coordinator', coordinatorId?: string) => { success: boolean; user?: User; message: string };
  assignToCoordinator: (barberId: string, coordinatorId: string) => boolean;
  coordinatorMakePayment: (coordinatorId: string, barberId: string, amount?: number) => { success: boolean; message: string };
  getBarberPaymentOptions: (barberId: string) => FlexiblePaymentOption[];
  makeLumpSumPayment: (barberId: string, amount: number, weeksToCover?: number) => { success: boolean; message: string; weeksPaid?: number };
  getBarberRemainingBalance: (barberId: string) => number;
  deleteUser: (userId: string) => { success: boolean; message: string };
}

export function useAdmin(): UseAdminReturn {
  const [barbers, setBarbers] = useState<User[]>([]);
  const [coordinators, setCoordinators] = useState<User[]>([]);
  const [backpacks, setBackpacks] = useState<SolarBackpack[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [schedules, setSchedules] = useState<RepaymentSchedule[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalBarbers: 0,
    totalCoordinators: 0,
    totalBackpacks: 0,
    totalRevenue: 0,
    pendingPayments: 0,
    overduePayments: 0,
    activeLoans: 0,
    totalPenalties: 0,
  });

  const refreshData = useCallback(() => {
    setBarbers(getUsers().filter(u => u.role === 'barber'));
    setCoordinators(getCoordinators());
    setBackpacks(getBackpacks());
    setPayments(getPayments());
    setSchedules(getSchedules());
    setStats(getDashboardStats());
  }, []);

  // Load data on mount
  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const addBackpack = (
    serialNumber: string, 
    model: string, 
    price: number, 
    weeklyPayment: number, 
    totalWeeks: number
  ): boolean => {
    const existing = backpacks.find(b => b.serialNumber === serialNumber);
    if (existing) return false;

    const newBackpack: SolarBackpack = {
      id: `pack-${Date.now()}`,
      serialNumber,
      model,
      price,
      weeklyPayment,
      totalWeeks,
      status: 'available',
      paymentPlan: 'standard',
    };

    createBackpack(newBackpack);
    refreshData();
    return true;
  };

  const assignBackpackToBarber = (backpackId: string, barberId: string): boolean => {
    const success = assignBackpack(backpackId, barberId);
    if (success) refreshData();
    return success;
  };

  const assignBackpackWithPricing = (
    backpackId: string, 
    barberId: string, 
    options: {
      customPrice?: number;
      initialPayment?: number;
      paymentPlan: 'standard' | 'six_month' | 'custom';
      customWeeklyPayment?: number;
      customTotalWeeks?: number;
    }
  ): { success: boolean; message: string } => {
    const result = assignBackpackWithCustomPricing(backpackId, barberId, options);
    if (result.success) refreshData();
    return result;
  };

  const getBarberStatistics = (barberId: string) => {
    return getBarberStats(barberId);
  };

  const getCoordinatorStatistics = (coordinatorId: string) => {
    return getCoordinatorStats(coordinatorId);
  };

  const processPaymentForBarber = (barberId: string): boolean => {
    const result = processPaymentWithPenalty(barberId);
    if (result.success) refreshData();
    return result.success;
  };

  const depositToBarberWallet = (barberId: string, amount: number): boolean => {
    const success = depositToWallet(barberId, amount);
    if (success) refreshData();
    return success;
  };

  const createUser = (
    name: string, 
    email: string, 
    phone: string, 
    password: string, 
    role: 'barber' | 'coordinator',
    coordinatorId?: string
  ): { success: boolean; user?: User; message: string } => {
    const result = adminCreateUser(name, email, phone, password, role, coordinatorId);
    if (result.success) refreshData();
    return result;
  };

  const assignToCoordinator = (barberId: string, coordinatorId: string): boolean => {
    const success = assignBarberToCoordinator(barberId, coordinatorId);
    if (success) refreshData();
    return success;
  };

  const coordinatorMakePayment = (
    coordinatorId: string, 
    barberId: string, 
    amount?: number
  ): { success: boolean; message: string } => {
    const result = coordinatorPaysForBarber(coordinatorId, barberId, amount);
    if (result.success) refreshData();
    return result;
  };

  const getBarberPaymentOptions = (barberId: string): FlexiblePaymentOption[] => {
    return getFlexiblePaymentOptions(barberId);
  };

  const makeLumpSumPayment = (
    barberId: string, 
    amount: number, 
    weeksToCover?: number
  ): { success: boolean; message: string; weeksPaid?: number } => {
    const result = makeFlexiblePayment(barberId, amount, weeksToCover);
    if (result.success) refreshData();
    return result;
  };

  const getBarberRemainingBalance = (barberId: string): number => {
    return getRemainingBalance(barberId);
  };

  const deleteUserHandler = (userId: string): { success: boolean; message: string } => {
    const success = deleteUser(userId);
    if (success) {
      refreshData();
      return { success: true, message: 'User deleted successfully' };
    }
    return { success: false, message: 'Failed to delete user' };
  };

  return {
    barbers,
    coordinators,
    backpacks,
    payments,
    schedules,
    stats,
    refreshData,
    addBackpack,
    assignBackpackToBarber,
    assignBackpackWithPricing,
    getBarberStatistics,
    getCoordinatorStatistics,
    processPaymentForBarber,
    depositToBarberWallet,
    createUser,
    assignToCoordinator,
    coordinatorMakePayment,
    getBarberPaymentOptions,
    makeLumpSumPayment,
    getBarberRemainingBalance,
    deleteUser: deleteUserHandler,
  };
}
