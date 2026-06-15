// Types for BPNL Pay-As-You-Go System

export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  phone: string;
  role: 'barber' | 'admin' | 'coordinator';
  coordinatorId?: string; // For barbers - assigned coordinator
  createdAt: string;
}

export interface SolarBackpack {
  id: string;
  serialNumber: string;
  model: string;
  price: number;
  weeklyPayment: number;
  totalWeeks: number;
  assignedTo?: string; // barber ID
  assignedDate?: string;
  status: 'available' | 'assigned' | 'paid_off';
  // Individual pricing fields
  customPrice?: number;
  customWeeklyPayment?: number;
  customTotalWeeks?: number;
  initialPayment?: number;
  remainingBalance?: number;
  paymentPlan: 'standard' | 'six_month' | 'custom';
}

export interface Wallet {
  id: string;
  userId: string;
  balance: number;
  totalDeposited: number;
  totalDeducted: number;
  lastUpdated: string;
}

export interface Payment {
  id: string;
  userId: string;
  backpackId: string;
  amount: number;
  type: 'deposit' | 'deduction' | 'refund' | 'lump_sum' | 'initial_payment';
  weekNumber: number;
  status: 'pending' | 'completed' | 'failed';
  description: string;
  createdAt: string;
  processedAt?: string;
  // For coordinator payments
  paidByCoordinatorId?: string;
  isCoordinatorPayment: boolean;
}

export interface RepaymentSchedule {
  id: string;
  userId: string;
  backpackId: string;
  weekNumber: number;
  amount: number;
  dueDate: string;
  status: 'pending' | 'paid' | 'overdue';
  paymentId?: string;
  penaltyAmount?: number;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'payment_due' | 'payment_success' | 'payment_failed' | 'system' | 'coordinator_payment';
  read: boolean;
  createdAt: string;
}

export interface DashboardStats {
  totalBarbers: number;
  totalCoordinators: number;
  totalBackpacks: number;
  totalRevenue: number;
  pendingPayments: number;
  overduePayments: number;
  activeLoans: number;
  totalPenalties: number;
}

export interface SystemSettings {
  penaltyRate: number;
  penaltyGraceDays: number;
  autoDeductEnabled: boolean;
  reminderDaysBefore: number;
}

export interface BarberStats {
  totalPaid: number;
  remainingBalance: number;
  weeksCompleted: number;
  weeksRemaining: number;
  nextPaymentDate: string;
  nextPaymentAmount: number;
  coordinatorName?: string;
  hasCoordinator: boolean;
}

export interface CoordinatorStats {
  totalMembers: number;
  totalWalletBalance: number;
  totalPaidForMembers: number;
  members: User[];
}

export interface FlexiblePaymentOption {
  label: string;
  amount: number;
  weeksCovered: number;
  type: 'minimum' | 'recommended' | 'full' | 'custom';
}
