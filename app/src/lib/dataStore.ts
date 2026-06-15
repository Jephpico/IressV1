// Data Store Service - Manages all data using localStorage
import type { User, SolarBackpack, Wallet, Payment, RepaymentSchedule, Notification, DashboardStats, BarberStats, SystemSettings, CoordinatorStats, FlexiblePaymentOption } from '@/types';

const STORAGE_KEYS = {
  users: 'solarpay_users',
  backpacks: 'solarpay_backpacks',
  wallets: 'solarpay_wallets',
  payments: 'solarpay_payments',
  schedules: 'solarpay_schedules',
  notifications: 'solarpay_notifications',
  currentUser: 'solarpay_current_user',
  settings: 'solarpay_settings',
};

// Generic CRUD operations
const getItems = <T>(key: string): T[] => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

const setItems = <T>(key: string, items: T[]): void => {
  localStorage.setItem(key, JSON.stringify(items));
};

// Initialize with sample data
export const initializeData = (): void => {
  // Check if already initialized
  const existingUsers = getItems<User>(STORAGE_KEYS.users);
  
  // If data exists but coordinator doesn't, add the coordinator
  if (existingUsers.length > 0) {
    const hasCoordinator = existingUsers.some(u => u.role === 'coordinator');
    if (!hasCoordinator) {
      const coordinator: User = {
        id: 'coordinator-1',
        email: 'coordinator@solarpay.com',
        password: 'coord123',
        name: 'Adebayo Coordinator',
        phone: '+2348099988776',
        role: 'coordinator',
        createdAt: new Date().toISOString(),
      };
      existingUsers.push(coordinator);
      setItems(STORAGE_KEYS.users, existingUsers);
      
      // Also create wallet for coordinator
      const wallets = getItems<Wallet>(STORAGE_KEYS.wallets);
      wallets.push({
        id: 'wallet-coord-1',
        userId: 'coordinator-1',
        balance: 50000,
        totalDeposited: 50000,
        totalDeducted: 0,
        lastUpdated: new Date().toISOString(),
      });
      setItems(STORAGE_KEYS.wallets, wallets);
    }
    return;
  }

  // Create admin user
  const admin: User = {
    id: 'admin-1',
    email: 'admin@solarpay.com',
    password: 'admin123',
    name: 'System Admin',
    phone: '+2348000000000',
    role: 'admin',
    createdAt: new Date().toISOString(),
  };

  // Create sample coordinator
  const coordinator: User = {
    id: 'coordinator-1',
    email: 'coordinator@solarpay.com',
    password: 'coord123',
    name: 'Adebayo Coordinator',
    phone: '+2348099988776',
    role: 'coordinator',
    createdAt: new Date().toISOString(),
  };

  // Create sample barbers (some with coordinator)
  const barbers: User[] = [
    {
      id: 'barber-1',
      email: 'john@barber.com',
      password: 'password123',
      name: 'John Okonkwo',
      phone: '+2348012345678',
      role: 'barber',
      coordinatorId: 'coordinator-1', // Assigned to coordinator
      createdAt: new Date().toISOString(),
    },
    {
      id: 'barber-2',
      email: 'musa@barber.com',
      password: 'password123',
      name: 'Musa Ibrahim',
      phone: '+2348098765432',
      role: 'barber',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'barber-3',
      email: 'chioma@barber.com',
      password: 'password123',
      name: 'Chioma Nwosu',
      phone: '+2348056789012',
      role: 'barber',
      createdAt: new Date().toISOString(),
    },
  ];

  // Create sample solar backpacks
  const backpacks: SolarBackpack[] = [
    {
      id: 'pack-1',
      serialNumber: 'SPB-2024-001',
      model: 'SolarPro 50W',
      price: 50000,
      weeklyPayment: 2500,
      totalWeeks: 20,
      assignedTo: 'barber-1',
      assignedDate: new Date(Date.now() - 4 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'assigned',
      paymentPlan: 'standard',
    },
    {
      id: 'pack-2',
      serialNumber: 'SPB-2024-002',
      model: 'SolarPro 50W',
      price: 50000,
      weeklyPayment: 2500,
      totalWeeks: 20,
      assignedTo: 'barber-2',
      assignedDate: new Date(Date.now() - 8 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'assigned',
      paymentPlan: 'standard',
    },
    {
      id: 'pack-3',
      serialNumber: 'SPB-2024-003',
      model: 'SolarLite 30W',
      price: 35000,
      weeklyPayment: 1750,
      totalWeeks: 20,
      status: 'available',
      paymentPlan: 'standard',
    },
    {
      id: 'pack-4',
      serialNumber: 'SPB-2024-004',
      model: 'SolarPro 50W',
      price: 50000,
      weeklyPayment: 2500,
      totalWeeks: 20,
      status: 'available',
      paymentPlan: 'standard',
    },
  ];

  // Create wallets for barbers and coordinator
  const wallets: Wallet[] = [
    {
      id: 'wallet-1',
      userId: 'barber-1',
      balance: 15000,
      totalDeposited: 25000,
      totalDeducted: 10000,
      lastUpdated: new Date().toISOString(),
    },
    {
      id: 'wallet-2',
      userId: 'barber-2',
      balance: 8000,
      totalDeposited: 20000,
      totalDeducted: 12000,
      lastUpdated: new Date().toISOString(),
    },
    {
      id: 'wallet-3',
      userId: 'barber-3',
      balance: 0,
      totalDeposited: 0,
      totalDeducted: 0,
      lastUpdated: new Date().toISOString(),
    },
    {
      id: 'wallet-coord-1',
      userId: 'coordinator-1',
      balance: 50000,
      totalDeposited: 50000,
      totalDeducted: 0,
      lastUpdated: new Date().toISOString(),
    },
  ];

  // Create payment history
  const payments: Payment[] = [
    {
      id: 'pay-1',
      userId: 'barber-1',
      backpackId: 'pack-1',
      amount: 2500,
      type: 'deduction',
      weekNumber: 1,
      status: 'completed',
      description: 'Week 1 payment for SolarPro 50W',
      createdAt: new Date(Date.now() - 4 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      processedAt: new Date(Date.now() - 4 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      isCoordinatorPayment: false,
    },
    {
      id: 'pay-2',
      userId: 'barber-1',
      backpackId: 'pack-1',
      amount: 2500,
      type: 'deduction',
      weekNumber: 2,
      status: 'completed',
      description: 'Week 2 payment for SolarPro 50W',
      createdAt: new Date(Date.now() - 3 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      processedAt: new Date(Date.now() - 3 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      isCoordinatorPayment: false,
    },
    {
      id: 'pay-3',
      userId: 'barber-1',
      backpackId: 'pack-1',
      amount: 2500,
      type: 'deduction',
      weekNumber: 3,
      status: 'completed',
      description: 'Week 3 payment for SolarPro 50W',
      createdAt: new Date(Date.now() - 2 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      processedAt: new Date(Date.now() - 2 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      isCoordinatorPayment: false,
    },
    {
      id: 'pay-4',
      userId: 'barber-1',
      backpackId: 'pack-1',
      amount: 2500,
      type: 'deduction',
      weekNumber: 4,
      status: 'completed',
      description: 'Week 4 payment for SolarPro 50W',
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      processedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      isCoordinatorPayment: false,
    },
    {
      id: 'pay-5',
      userId: 'barber-2',
      backpackId: 'pack-2',
      amount: 2500,
      type: 'deduction',
      weekNumber: 1,
      status: 'completed',
      description: 'Week 1 payment for SolarPro 50W',
      createdAt: new Date(Date.now() - 8 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      processedAt: new Date(Date.now() - 8 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      isCoordinatorPayment: false,
    },
    {
      id: 'pay-6',
      userId: 'barber-2',
      backpackId: 'pack-2',
      amount: 2500,
      type: 'deduction',
      weekNumber: 2,
      status: 'completed',
      description: 'Week 2 payment for SolarPro 50W',
      createdAt: new Date(Date.now() - 7 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      processedAt: new Date(Date.now() - 7 * 7 * 24 * 60 * 60 * 1000).toISOString(),
      isCoordinatorPayment: false,
    },
  ];

  // Create repayment schedules
  const schedules: RepaymentSchedule[] = [];
  
  // Generate schedules for assigned backpacks
  backpacks.forEach(pack => {
    if (pack.assignedTo && pack.assignedDate) {
      const assignedDate = new Date(pack.assignedDate);
      for (let i = 1; i <= pack.totalWeeks; i++) {
        const dueDate = new Date(assignedDate);
        dueDate.setDate(dueDate.getDate() + (i * 7));
        
        const existingPayment = payments.find(p => 
          p.userId === pack.assignedTo && 
          p.backpackId === pack.id && 
          p.weekNumber === i
        );
        
        schedules.push({
          id: `sched-${pack.id}-${i}`,
          userId: pack.assignedTo,
          backpackId: pack.id,
          weekNumber: i,
          amount: pack.weeklyPayment,
          dueDate: dueDate.toISOString(),
          status: existingPayment ? 'paid' : dueDate < new Date() ? 'overdue' : 'pending',
          paymentId: existingPayment?.id,
        });
      }
    }
  });

  // Create notifications
  const notifications: Notification[] = [
    {
      id: 'notif-1',
      userId: 'barber-1',
      title: 'Payment Successful',
      message: 'Your Week 4 payment of ₦2,500 has been deducted successfully.',
      type: 'payment_success',
      read: false,
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'notif-2',
      userId: 'barber-1',
      title: 'Payment Due Soon',
      message: 'Your Week 5 payment of ₦2,500 is due in 3 days.',
      type: 'payment_due',
      read: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'notif-3',
      userId: 'barber-2',
      title: 'Payment Successful',
      message: 'Your Week 8 payment of ₦2,500 has been deducted successfully.',
      type: 'payment_success',
      read: true,
      createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    },
  ];

  // Save all data
  setItems(STORAGE_KEYS.users, [admin, coordinator, ...barbers]);
  setItems(STORAGE_KEYS.backpacks, backpacks);
  setItems(STORAGE_KEYS.wallets, wallets);
  setItems(STORAGE_KEYS.payments, payments);
  setItems(STORAGE_KEYS.schedules, schedules);
  setItems(STORAGE_KEYS.notifications, notifications);
};

// User operations
export const getUsers = (): User[] => getItems<User>(STORAGE_KEYS.users);
export const getUserById = (id: string): User | undefined => 
  getUsers().find(u => u.id === id);
export const getUserByEmail = (email: string): User | undefined =>
  getUsers().find(u => u.email === email);
export const createUser = (user: User): void => {
  const users = getUsers();
  users.push(user);
  setItems(STORAGE_KEYS.users, users);
};
export const updateUser = (user: User): void => {
  const users = getUsers();
  const index = users.findIndex(u => u.id === user.id);
  if (index !== -1) {
    users[index] = user;
    setItems(STORAGE_KEYS.users, users);
  }
};

export const deleteUser = (userId: string): boolean => {
  const users = getUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return false;
  
  // Cannot delete admin
  if (user.role === 'admin') return false;
  
  // Remove user
  const filteredUsers = users.filter(u => u.id !== userId);
  setItems(STORAGE_KEYS.users, filteredUsers);
  
  // Remove user's wallet
  const wallets = getWallets();
  const filteredWallets = wallets.filter(w => w.userId !== userId);
  setItems(STORAGE_KEYS.wallets, filteredWallets);
  
  // If coordinator is deleted, unassign their barbers
  if (user.role === 'coordinator') {
    const barbers = getUsers().filter(u => u.role === 'barber');
    barbers.forEach(barber => {
      if (barber.coordinatorId === userId) {
        barber.coordinatorId = undefined;
        updateUser(barber);
      }
    });
  }
  
  // If barber is deleted, make their backpack available
  if (user.role === 'barber') {
    const backpacks = getBackpacks();
    backpacks.forEach(bp => {
      if (bp.assignedTo === userId) {
        bp.assignedTo = undefined;
        bp.assignedDate = undefined;
        bp.status = 'available';
        updateBackpack(bp);
      }
    });
    
    // Remove their schedules
    const schedules = getSchedules();
    const filteredSchedules = schedules.filter(s => s.userId !== userId);
    setItems(STORAGE_KEYS.schedules, filteredSchedules);
    
    // Remove their payments
    const payments = getPayments();
    const filteredPayments = payments.filter(p => p.userId !== userId);
    setItems(STORAGE_KEYS.payments, filteredPayments);
    
    // Remove their notifications
    const notifications = getNotifications();
    const filteredNotifications = notifications.filter(n => n.userId !== userId);
    setItems(STORAGE_KEYS.notifications, filteredNotifications);
  }
  
  return true;
};

// Backpack operations
export const getBackpacks = (): SolarBackpack[] => getItems<SolarBackpack>(STORAGE_KEYS.backpacks);
export const getBackpackById = (id: string): SolarBackpack | undefined =>
  getBackpacks().find(b => b.id === id);
export const getBackpacksByBarber = (barberId: string): SolarBackpack[] =>
  getBackpacks().filter(b => b.assignedTo === barberId);
export const createBackpack = (backpack: SolarBackpack): void => {
  const backpacks = getBackpacks();
  backpacks.push(backpack);
  setItems(STORAGE_KEYS.backpacks, backpacks);
};
export const updateBackpack = (backpack: SolarBackpack): void => {
  const backpacks = getBackpacks();
  const index = backpacks.findIndex(b => b.id === backpack.id);
  if (index !== -1) {
    backpacks[index] = backpack;
    setItems(STORAGE_KEYS.backpacks, backpacks);
  }
};

// Wallet operations
export const getWallets = (): Wallet[] => getItems<Wallet>(STORAGE_KEYS.wallets);
export const getWalletByUserId = (userId: string): Wallet | undefined =>
  getWallets().find(w => w.userId === userId);
export const createWallet = (wallet: Wallet): void => {
  const wallets = getWallets();
  wallets.push(wallet);
  setItems(STORAGE_KEYS.wallets, wallets);
};
export const updateWallet = (wallet: Wallet): void => {
  const wallets = getWallets();
  const index = wallets.findIndex(w => w.id === wallet.id);
  if (index !== -1) {
    wallets[index] = wallet;
    setItems(STORAGE_KEYS.wallets, wallets);
  }
};

// Payment operations
export const getPayments = (): Payment[] => getItems<Payment>(STORAGE_KEYS.payments);
export const getPaymentsByUserId = (userId: string): Payment[] =>
  getPayments().filter(p => p.userId === userId).sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
export const createPayment = (payment: Payment): void => {
  const payments = getPayments();
  payments.push(payment);
  setItems(STORAGE_KEYS.payments, payments);
};
export const updatePayment = (payment: Payment): void => {
  const payments = getPayments();
  const index = payments.findIndex(p => p.id === payment.id);
  if (index !== -1) {
    payments[index] = payment;
    setItems(STORAGE_KEYS.payments, payments);
  }
};

// Schedule operations
export const getSchedules = (): RepaymentSchedule[] => getItems<RepaymentSchedule>(STORAGE_KEYS.schedules);
export const getSchedulesByUserId = (userId: string): RepaymentSchedule[] =>
  getSchedules().filter(s => s.userId === userId).sort((a, b) => a.weekNumber - b.weekNumber);
export const getPendingSchedules = (): RepaymentSchedule[] =>
  getSchedules().filter(s => s.status === 'pending' || s.status === 'overdue');
export const updateSchedule = (schedule: RepaymentSchedule): void => {
  const schedules = getSchedules();
  const index = schedules.findIndex(s => s.id === schedule.id);
  if (index !== -1) {
    schedules[index] = schedule;
    setItems(STORAGE_KEYS.schedules, schedules);
  }
};
export const createSchedule = (schedule: RepaymentSchedule): void => {
  const schedules = getSchedules();
  schedules.push(schedule);
  setItems(STORAGE_KEYS.schedules, schedules);
};

// Notification operations
export const getNotifications = (): Notification[] => getItems<Notification>(STORAGE_KEYS.notifications);
export const getNotificationsByUserId = (userId: string): Notification[] =>
  getNotifications()
    .filter(n => n.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
export const getUnreadNotificationsCount = (userId: string): number =>
  getNotificationsByUserId(userId).filter(n => !n.read).length;
export const createNotification = (notification: Notification): void => {
  const notifications = getNotifications();
  notifications.push(notification);
  setItems(STORAGE_KEYS.notifications, notifications);
};
export const markNotificationAsRead = (notificationId: string): void => {
  const notifications = getNotifications();
  const index = notifications.findIndex(n => n.id === notificationId);
  if (index !== -1) {
    notifications[index].read = true;
    setItems(STORAGE_KEYS.notifications, notifications);
  }
};

// Current user session
export const getCurrentUser = (): User | null => {
  const data = localStorage.getItem(STORAGE_KEYS.currentUser);
  return data ? JSON.parse(data) : null;
};
export const setCurrentUser = (user: User | null): void => {
  if (user) {
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEYS.currentUser);
  }
};

// Statistics
export const getDashboardStats = (): DashboardStats => {
  const barbers = getUsers().filter(u => u.role === 'barber');
  const coordinators = getUsers().filter(u => u.role === 'coordinator');
  const backpacks = getBackpacks();
  const payments = getPayments().filter(p => p.status === 'completed');
  const schedules = getSchedules();

  const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
  const pendingPayments = schedules.filter(s => s.status === 'pending').length;
  const overduePayments = schedules.filter(s => s.status === 'overdue').length;
  const activeLoans = backpacks.filter(b => b.status === 'assigned').length;
  const totalPenalties = schedules.reduce((sum, s) => sum + ((s as RepaymentSchedule & { penaltyAmount?: number }).penaltyAmount || 0), 0);

  return {
    totalBarbers: barbers.length,
    totalCoordinators: coordinators.length,
    totalBackpacks: backpacks.length,
    totalRevenue,
    pendingPayments,
    overduePayments,
    activeLoans,
    totalPenalties,
  };
};

export const getBarberStats = (barberId: string): BarberStats | null => {
  const backpack = getBackpacks().find(b => b.assignedTo === barberId);
  if (!backpack) return null;

  const barber = getUserById(barberId);
  const schedules = getSchedulesByUserId(barberId);
  const payments = getPaymentsByUserId(barberId).filter(p => p.status === 'completed');

  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const remainingBalance = backpack.price - totalPaid;
  const weeksCompleted = schedules.filter(s => s.status === 'paid').length;
  const weeksRemaining = (backpack.customTotalWeeks || backpack.totalWeeks) - weeksCompleted;

  const nextPendingSchedule = schedules.find(s => s.status === 'pending');
  const nextPaymentDate = nextPendingSchedule?.dueDate || '';
  const nextPaymentAmount = nextPendingSchedule?.amount || 0;
  
  const hasCoordinator = !!barber?.coordinatorId;
  const coordinator = hasCoordinator ? getUserById(barber!.coordinatorId!) : null;

  return {
    totalPaid,
    remainingBalance,
    weeksCompleted,
    weeksRemaining,
    nextPaymentDate,
    nextPaymentAmount,
    hasCoordinator,
    coordinatorName: coordinator?.name,
  };
};

// Payment processing
export const processWeeklyPayment = (barberId: string): boolean => {
  const wallet = getWalletByUserId(barberId);
  const backpack = getBackpacks().find(b => b.assignedTo === barberId);
  
  if (!wallet || !backpack) return false;

  const schedules = getSchedulesByUserId(barberId);
  const pendingSchedule = schedules.find(s => s.status === 'pending');
  
  if (!pendingSchedule) return false;

  if (wallet.balance < pendingSchedule.amount) {
    // Create failed payment record
    const failedPayment: Payment = {
      id: `pay-${Date.now()}`,
      userId: barberId,
      backpackId: backpack.id,
      amount: pendingSchedule.amount,
      type: 'deduction',
      weekNumber: pendingSchedule.weekNumber,
      status: 'failed',
      description: `Week ${pendingSchedule.weekNumber} payment failed - Insufficient balance`,
      createdAt: new Date().toISOString(),
      isCoordinatorPayment: false,
    };
    createPayment(failedPayment);
    
    // Create notification
    const notification: Notification = {
      id: `notif-${Date.now()}`,
      userId: barberId,
      title: 'Payment Failed',
      message: `Your Week ${pendingSchedule.weekNumber} payment of ₦${pendingSchedule.amount.toLocaleString()} failed due to insufficient balance. Please top up your wallet.`,
      type: 'payment_failed',
      read: false,
      createdAt: new Date().toISOString(),
    };
    createNotification(notification);
    
    return false;
  }

  // Deduct from wallet
  wallet.balance -= pendingSchedule.amount;
  wallet.totalDeducted += pendingSchedule.amount;
  wallet.lastUpdated = new Date().toISOString();
  updateWallet(wallet);

  // Create payment record
  const payment: Payment = {
    id: `pay-${Date.now()}`,
    userId: barberId,
    backpackId: backpack.id,
    amount: pendingSchedule.amount,
    type: 'deduction',
    weekNumber: pendingSchedule.weekNumber,
    status: 'completed',
    description: `Week ${pendingSchedule.weekNumber} payment for ${backpack.model}`,
    createdAt: new Date().toISOString(),
    processedAt: new Date().toISOString(),
    isCoordinatorPayment: false,
  };
  createPayment(payment);

  // Update schedule
  pendingSchedule.status = 'paid';
  pendingSchedule.paymentId = payment.id;
  updateSchedule(pendingSchedule);

  // Check if fully paid
  const remainingSchedules = schedules.filter(s => s.status !== 'paid');
  if (remainingSchedules.length === 1) {
    backpack.status = 'paid_off';
    updateBackpack(backpack);
  }

  // Create notification
  const notification: Notification = {
    id: `notif-${Date.now()}-success`,
    userId: barberId,
    title: 'Payment Successful',
    message: `Your Week ${pendingSchedule.weekNumber} payment of ₦${pendingSchedule.amount.toLocaleString()} has been deducted successfully.`,
    type: 'payment_success',
    read: false,
    createdAt: new Date().toISOString(),
  };
  createNotification(notification);

  return true;
};

export const depositToWallet = (barberId: string, amount: number): boolean => {
  const wallet = getWalletByUserId(barberId);
  if (!wallet) return false;

  wallet.balance += amount;
  wallet.totalDeposited += amount;
  wallet.lastUpdated = new Date().toISOString();
  updateWallet(wallet);

  // Create deposit payment record
  const payment: Payment = {
    id: `pay-${Date.now()}`,
    userId: barberId,
    backpackId: '',
    amount,
    type: 'deposit',
    weekNumber: 0,
    isCoordinatorPayment: false,
    status: 'completed',
    description: 'Wallet deposit',
    createdAt: new Date().toISOString(),
    processedAt: new Date().toISOString(),
  };
  createPayment(payment);

  return true;
};

// Assign backpack to barber
export const assignBackpack = (backpackId: string, barberId: string): boolean => {
  const backpack = getBackpackById(backpackId);
  if (!backpack || backpack.status !== 'available') return false;

  backpack.assignedTo = barberId;
  backpack.assignedDate = new Date().toISOString();
  backpack.status = 'assigned';
  updateBackpack(backpack);

  // Create repayment schedule
  for (let i = 1; i <= backpack.totalWeeks; i++) {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + (i * 7));
    
    const schedule: RepaymentSchedule = {
      id: `sched-${backpackId}-${i}`,
      userId: barberId,
      backpackId: backpack.id,
      weekNumber: i,
      amount: backpack.weeklyPayment,
      dueDate: dueDate.toISOString(),
      status: 'pending',
    };
    createSchedule(schedule);
  }

  // Create notification
  const notification: Notification = {
    id: `notif-${Date.now()}`,
    userId: barberId,
    title: 'New Solar Backpack Assigned',
    message: `You have been assigned a ${backpack.model}. Weekly payment: ₦${backpack.weeklyPayment.toLocaleString()} for ${backpack.totalWeeks} weeks.`,
    type: 'system',
    read: false,
    createdAt: new Date().toISOString(),
  };
  createNotification(notification);

  return true;
};

// ==================== SETTINGS & PENALTIES ====================

// Default settings
const DEFAULT_SETTINGS: SystemSettings = {
  penaltyRate: 5, // 5% penalty
  penaltyGraceDays: 3, // 3 days grace period
  autoDeductEnabled: true,
  reminderDaysBefore: 2, // Remind 2 days before due date
};

// Settings operations
export const getSettings = (): SystemSettings => {
  const data = localStorage.getItem(STORAGE_KEYS.settings);
  return data ? JSON.parse(data) : DEFAULT_SETTINGS;
};

export const updateSettings = (settings: SystemSettings): void => {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
};

// Calculate penalty for an overdue schedule
export const calculatePenalty = (schedule: RepaymentSchedule): number => {
  const settings = getSettings();
  const dueDate = new Date(schedule.dueDate);
  const now = new Date();
  const gracePeriodEnd = new Date(dueDate);
  gracePeriodEnd.setDate(gracePeriodEnd.getDate() + settings.penaltyGraceDays);
  
  // Only apply penalty if past grace period
  if (now <= gracePeriodEnd) return 0;
  
  const penaltyAmount = (schedule.amount * settings.penaltyRate) / 100;
  return Math.round(penaltyAmount);
};

// Apply penalties to all overdue schedules
export const applyPenalties = (): number => {
  const schedules = getSchedules();
  let totalPenalties = 0;
  
  schedules.forEach(schedule => {
    if (schedule.status === 'overdue' && !schedule.penaltyAmount) {
      const penalty = calculatePenalty(schedule);
      if (penalty > 0) {
        schedule.penaltyAmount = penalty;
        updateSchedule(schedule);
        totalPenalties += penalty;
        
        // Create penalty notification
        const notification: Notification = {
          id: `notif-penalty-${schedule.id}`,
          userId: schedule.userId,
          title: 'Late Payment Penalty Applied',
          message: `A penalty of ₦${penalty.toLocaleString()} has been added to your Week ${schedule.weekNumber} payment due to late payment.`,
          type: 'payment_failed',
          read: false,
          createdAt: new Date().toISOString(),
        };
        createNotification(notification);
      }
    }
  });
  
  return totalPenalties;
};

// Get total penalties for a barber
export const getBarberPenalties = (barberId: string): number => {
  const schedules = getSchedulesByUserId(barberId);
  return schedules.reduce((total, s) => total + (s.penaltyAmount || 0), 0);
};

// Process payment with penalty
export const processPaymentWithPenalty = (barberId: string): { success: boolean; message: string } => {
  const wallet = getWalletByUserId(barberId);
  const backpack = getBackpacks().find(b => b.assignedTo === barberId);
  
  if (!wallet || !backpack) {
    return { success: false, message: 'No wallet or backpack found' };
  }

  const schedules = getSchedulesByUserId(barberId);
  const pendingSchedule = schedules.find(s => s.status === 'pending' || s.status === 'overdue');
  
  if (!pendingSchedule) {
    return { success: false, message: 'No pending payments' };
  }

  // Calculate total amount (payment + penalty)
  const penaltyAmount = pendingSchedule.penaltyAmount || 0;
  const totalAmount = pendingSchedule.amount + penaltyAmount;

  if (wallet.balance < totalAmount) {
    return { 
      success: false, 
      message: `Insufficient balance. Required: ₦${totalAmount.toLocaleString()} (includes ₦${penaltyAmount.toLocaleString()} penalty)` 
    };
  }

  // Deduct from wallet
  wallet.balance -= totalAmount;
  wallet.totalDeducted += totalAmount;
  wallet.lastUpdated = new Date().toISOString();
  updateWallet(wallet);

  // Create payment record
  const payment: Payment = {
    id: `pay-${Date.now()}`,
    userId: barberId,
    backpackId: backpack.id,
    amount: totalAmount,
    type: 'deduction',
    weekNumber: pendingSchedule.weekNumber,
    status: 'completed',
    description: `Week ${pendingSchedule.weekNumber} payment${penaltyAmount > 0 ? ` (includes ₦${penaltyAmount.toLocaleString()} penalty)` : ''}`,
    createdAt: new Date().toISOString(),
    processedAt: new Date().toISOString(),
    isCoordinatorPayment: false,
  };
  createPayment(payment);

  // Update schedule
  pendingSchedule.status = 'paid';
  pendingSchedule.paymentId = payment.id;
  pendingSchedule.penaltyAmount = 0; // Clear penalty after payment
  updateSchedule(pendingSchedule);

  // Create notification
  const notification: Notification = {
    id: `notif-${Date.now()}-success`,
    userId: barberId,
    title: 'Payment Successful',
    message: `Your Week ${pendingSchedule.weekNumber} payment of ₦${totalAmount.toLocaleString()}${penaltyAmount > 0 ? ' (including penalty)' : ''} has been deducted successfully.`,
    type: 'payment_success',
    read: false,
    createdAt: new Date().toISOString(),
  };
  createNotification(notification);

  return { success: true, message: 'Payment processed successfully' };
};

// ==================== ADMIN USER MANAGEMENT ====================

// Admin creates a new user (barber or coordinator)
export const adminCreateUser = (
  name: string,
  email: string,
  phone: string,
  password: string,
  role: 'barber' | 'coordinator',
  coordinatorId?: string
): { success: boolean; user?: User; message: string } => {
  // Check if email already exists
  const existingUser = getUserByEmail(email);
  if (existingUser) {
    return { success: false, message: 'Email already exists' };
  }

  const newUser: User = {
    id: `${role}-${Date.now()}`,
    email,
    password,
    name,
    phone,
    role,
    coordinatorId: role === 'barber' ? coordinatorId : undefined,
    createdAt: new Date().toISOString(),
  };

  createUser(newUser);

  // Create wallet for new user
  const newWallet: Wallet = {
    id: `wallet-${Date.now()}`,
    userId: newUser.id,
    balance: 0,
    totalDeposited: 0,
    totalDeducted: 0,
    lastUpdated: new Date().toISOString(),
  };
  createWallet(newWallet);

  return { success: true, user: newUser, message: `${role === 'barber' ? 'Barber' : 'Coordinator'} created successfully` };
};

// Get all coordinators
export const getCoordinators = (): User[] => {
  return getUsers().filter(u => u.role === 'coordinator');
};

// Get barbers assigned to a coordinator
export const getBarbersByCoordinator = (coordinatorId: string): User[] => {
  return getUsers().filter(u => u.role === 'barber' && u.coordinatorId === coordinatorId);
};

// Assign barber to coordinator
export const assignBarberToCoordinator = (barberId: string, coordinatorId: string): boolean => {
  const barber = getUserById(barberId);
  const coordinator = getUserById(coordinatorId);
  
  if (!barber || barber.role !== 'barber') return false;
  if (!coordinator || coordinator.role !== 'coordinator') return false;
  
  barber.coordinatorId = coordinatorId;
  updateUser(barber);
  
  // Create notification
  const notification: Notification = {
    id: `notif-${Date.now()}`,
    userId: barberId,
    title: 'Coordinator Assigned',
    message: `${coordinator.name} has been assigned as your coordinator. They can now make payments on your behalf.`,
    type: 'system',
    read: false,
    createdAt: new Date().toISOString(),
  };
  createNotification(notification);
  
  return true;
};

// ==================== COORDINATOR PAYMENTS ====================

// Coordinator pays on behalf of a barber
export const coordinatorPaysForBarber = (
  coordinatorId: string,
  barberId: string,
  amount?: number // If not provided, pays the next scheduled payment
): { success: boolean; message: string } => {
  const coordinator = getUserById(coordinatorId);
  const coordinatorWallet = getWalletByUserId(coordinatorId);
  const barber = getUserById(barberId);
  const backpack = getBackpacks().find(b => b.assignedTo === barberId);
  
  if (!coordinator || coordinator.role !== 'coordinator') {
    return { success: false, message: 'Invalid coordinator' };
  }
  if (!coordinatorWallet) {
    return { success: false, message: 'Coordinator has no wallet' };
  }
  if (!barber || barber.role !== 'barber') {
    return { success: false, message: 'Invalid barber' };
  }
  if (barber.coordinatorId !== coordinatorId) {
    return { success: false, message: 'Barber is not assigned to this coordinator' };
  }
  if (!backpack) {
    return { success: false, message: 'Barber has no assigned backpack' };
  }

  const schedules = getSchedulesByUserId(barberId);
  const pendingSchedule = schedules.find(s => s.status === 'pending' || s.status === 'overdue');
  
  if (!pendingSchedule) {
    return { success: false, message: 'No pending payments for this barber' };
  }

  const penaltyAmount = pendingSchedule.penaltyAmount || 0;
  const paymentAmount = amount || (pendingSchedule.amount + penaltyAmount);

  if (coordinatorWallet.balance < paymentAmount) {
    return { 
      success: false, 
      message: `Insufficient coordinator balance. Required: ₦${paymentAmount.toLocaleString()}` 
    };
  }

  // Deduct from coordinator wallet
  coordinatorWallet.balance -= paymentAmount;
  coordinatorWallet.totalDeducted += paymentAmount;
  coordinatorWallet.lastUpdated = new Date().toISOString();
  updateWallet(coordinatorWallet);

  // Create payment record
  const payment: Payment = {
    id: `pay-${Date.now()}`,
    userId: barberId,
    backpackId: backpack.id,
    amount: paymentAmount,
    type: 'deduction',
    weekNumber: pendingSchedule.weekNumber,
    status: 'completed',
    description: `Week ${pendingSchedule.weekNumber} payment (paid by coordinator: ${coordinator.name})`,
    createdAt: new Date().toISOString(),
    processedAt: new Date().toISOString(),
    paidByCoordinatorId: coordinatorId,
    isCoordinatorPayment: true,
  };
  createPayment(payment);

  // Update schedule
  pendingSchedule.status = 'paid';
  pendingSchedule.paymentId = payment.id;
  pendingSchedule.penaltyAmount = 0;
  updateSchedule(pendingSchedule);

  // Notify barber
  const barberNotification: Notification = {
    id: `notif-${Date.now()}-barber`,
    userId: barberId,
    title: 'Payment Made by Coordinator',
    message: `Your coordinator ${coordinator.name} has paid ₦${paymentAmount.toLocaleString()} for Week ${pendingSchedule.weekNumber} on your behalf.`,
    type: 'coordinator_payment',
    read: false,
    createdAt: new Date().toISOString(),
  };
  createNotification(barberNotification);

  // Notify coordinator
  const coordNotification: Notification = {
    id: `notif-${Date.now()}-coord`,
    userId: coordinatorId,
    title: 'Payment Successful',
    message: `You have successfully paid ₦${paymentAmount.toLocaleString()} for ${barber.name}'s Week ${pendingSchedule.weekNumber}.`,
    type: 'payment_success',
    read: false,
    createdAt: new Date().toISOString(),
  };
  createNotification(coordNotification);

  return { success: true, message: 'Payment processed successfully' };
};

// Get coordinator stats
export const getCoordinatorStats = (coordinatorId: string): CoordinatorStats | null => {
  const coordinator = getUserById(coordinatorId);
  if (!coordinator || coordinator.role !== 'coordinator') return null;

  const members = getBarbersByCoordinator(coordinatorId);
  const wallet = getWalletByUserId(coordinatorId);
  
  const payments = getPayments().filter(
    p => p.paidByCoordinatorId === coordinatorId && p.status === 'completed'
  );
  const totalPaidForMembers = payments.reduce((sum, p) => sum + p.amount, 0);

  return {
    totalMembers: members.length,
    totalWalletBalance: wallet?.balance || 0,
    totalPaidForMembers,
    members,
  };
};

// ==================== INDIVIDUAL PRICING & INITIAL PAYMENT ====================

// Assign backpack with custom pricing and initial payment
export const assignBackpackWithCustomPricing = (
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
  const backpack = getBackpackById(backpackId);
  if (!backpack || backpack.status !== 'available') {
    return { success: false, message: 'Backpack not available' };
  }

  const barber = getUserById(barberId);
  if (!barber || barber.role !== 'barber') {
    return { success: false, message: 'Invalid barber' };
  }

  // Calculate pricing based on plan
  let finalPrice = options.customPrice || backpack.price;
  let weeklyPayment = options.customWeeklyPayment || backpack.weeklyPayment;
  let totalWeeks = options.customTotalWeeks || backpack.totalWeeks;

  // Apply initial payment if provided
  let remainingBalance = finalPrice;
  if (options.initialPayment && options.initialPayment > 0) {
    remainingBalance = finalPrice - options.initialPayment;
    
    // Create initial payment record
    const initialPaymentRecord: Payment = {
      id: `pay-initial-${Date.now()}`,
      userId: barberId,
      backpackId: backpack.id,
      amount: options.initialPayment,
      type: 'initial_payment',
      weekNumber: 0,
      status: 'completed',
      description: `Initial payment for ${backpack.model}`,
      createdAt: new Date().toISOString(),
      processedAt: new Date().toISOString(),
      isCoordinatorPayment: false,
    };
    createPayment(initialPaymentRecord);
  }

  // Adjust for 6-month plan (24 weeks)
  if (options.paymentPlan === 'six_month') {
    totalWeeks = 24;
    weeklyPayment = Math.ceil(remainingBalance / 24);
  }

  // Update backpack with custom pricing
  backpack.assignedTo = barberId;
  backpack.assignedDate = new Date().toISOString();
  backpack.status = 'assigned';
  backpack.paymentPlan = options.paymentPlan;
  backpack.customPrice = finalPrice;
  backpack.initialPayment = options.initialPayment || 0;
  backpack.remainingBalance = remainingBalance;
  backpack.customWeeklyPayment = weeklyPayment;
  backpack.customTotalWeeks = totalWeeks;
  updateBackpack(backpack);

  // Create repayment schedule
  for (let i = 1; i <= totalWeeks; i++) {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + (i * 7));
    
    const schedule: RepaymentSchedule = {
      id: `sched-${backpackId}-${i}`,
      userId: barberId,
      backpackId: backpack.id,
      weekNumber: i,
      amount: weeklyPayment,
      dueDate: dueDate.toISOString(),
      status: 'pending',
    };
    createSchedule(schedule);
  }

  // Create notification
  const notification: Notification = {
    id: `notif-${Date.now()}`,
    userId: barberId,
    title: 'New Solar Backpack Assigned',
    message: `You have been assigned a ${backpack.model}. ${options.initialPayment ? `Initial payment: ₦${options.initialPayment.toLocaleString()}. ` : ''}Weekly payment: ₦${weeklyPayment.toLocaleString()} for ${totalWeeks} weeks.`,
    type: 'system',
    read: false,
    createdAt: new Date().toISOString(),
  };
  createNotification(notification);

  return { success: true, message: 'Backpack assigned with custom pricing' };
};

// ==================== FLEXIBLE & LUMP SUM PAYMENTS ====================

// Get flexible payment options for a barber
export const getFlexiblePaymentOptions = (barberId: string): FlexiblePaymentOption[] => {
  const backpack = getBackpacks().find(b => b.assignedTo === barberId);
  if (!backpack) return [];

  const schedules = getSchedulesByUserId(barberId);
  const pendingSchedules = schedules.filter(s => s.status === 'pending');
  const overdueSchedules = schedules.filter(s => s.status === 'overdue');
  
  if (pendingSchedules.length === 0 && overdueSchedules.length === 0) return [];

  const totalPendingAmount = pendingSchedules.reduce((sum, s) => sum + s.amount + (s.penaltyAmount || 0), 0);
  const totalOverdueAmount = overdueSchedules.reduce((sum, s) => sum + s.amount + (s.penaltyAmount || 0), 0);

  const options: FlexiblePaymentOption[] = [];

  // Minimum payment (next week only)
  if (pendingSchedules.length > 0) {
    const nextPending = pendingSchedules[0];
    options.push({
      label: 'Minimum (Next Week Only)',
      amount: nextPending.amount + (nextPending.penaltyAmount || 0),
      weeksCovered: 1,
      type: 'minimum',
    });
  }

  // Recommended (next 4 weeks)
  const weeksToCover = Math.min(4, pendingSchedules.length);
  const recommendedAmount = pendingSchedules
    .slice(0, weeksToCover)
    .reduce((sum, s) => sum + s.amount + (s.penaltyAmount || 0), 0);
  options.push({
    label: `Recommended (${weeksToCover} Weeks)`,
    amount: recommendedAmount + totalOverdueAmount,
    weeksCovered: weeksToCover,
    type: 'recommended',
  });

  // Full settlement
  options.push({
    label: 'Full Settlement (All Remaining)',
    amount: totalPendingAmount + totalOverdueAmount,
    weeksCovered: pendingSchedules.length,
    type: 'full',
  });

  return options;
};

// Make flexible/lump sum payment
export const makeFlexiblePayment = (
  barberId: string,
  amount: number,
  weeksToCover?: number
): { success: boolean; message: string; weeksPaid?: number } => {
  const wallet = getWalletByUserId(barberId);
  const backpack = getBackpacks().find(b => b.assignedTo === barberId);
  
  if (!wallet || !backpack) {
    return { success: false, message: 'No wallet or backpack found' };
  }

  if (wallet.balance < amount) {
    return { success: false, message: 'Insufficient balance' };
  }

  const schedules = getSchedulesByUserId(barberId);
  const pendingAndOverdue = schedules.filter(s => s.status === 'pending' || s.status === 'overdue');
  
  if (pendingAndOverdue.length === 0) {
    return { success: false, message: 'No pending payments' };
  }

  // Calculate how many weeks can be covered
  let remainingAmount = amount;
  let weeksPaid = 0;
  const paidSchedules: RepaymentSchedule[] = [];

  for (const schedule of pendingAndOverdue) {
    const scheduleTotal = schedule.amount + (schedule.penaltyAmount || 0);
    
    if (remainingAmount >= scheduleTotal) {
      remainingAmount -= scheduleTotal;
      schedule.status = 'paid';
      schedule.penaltyAmount = 0;
      paidSchedules.push(schedule);
      weeksPaid++;
      
      if (weeksToCover && weeksPaid >= weeksToCover) break;
    } else {
      break;
    }
  }

  if (weeksPaid === 0) {
    return { success: false, message: 'Amount insufficient for any payment' };
  }

  const actualAmountPaid = amount - remainingAmount;

  // Deduct from wallet
  wallet.balance -= actualAmountPaid;
  wallet.totalDeducted += actualAmountPaid;
  wallet.lastUpdated = new Date().toISOString();
  updateWallet(wallet);

  // Create payment record
  const payment: Payment = {
    id: `pay-${Date.now()}`,
    userId: barberId,
    backpackId: backpack.id,
    amount: actualAmountPaid,
    type: weeksPaid > 1 ? 'lump_sum' : 'deduction',
    weekNumber: paidSchedules[0]?.weekNumber || 0,
    status: 'completed',
    description: weeksPaid > 1 
      ? `Lump sum payment covering ${weeksPaid} weeks` 
      : `Week ${paidSchedules[0]?.weekNumber} payment`,
    createdAt: new Date().toISOString(),
    processedAt: new Date().toISOString(),
    isCoordinatorPayment: false,
  };
  createPayment(payment);

  // Update all paid schedules
  paidSchedules.forEach(schedule => {
    schedule.paymentId = payment.id;
    updateSchedule(schedule);
  });

  // Check if fully paid
  const remainingSchedules = schedules.filter(s => s.status !== 'paid');
  if (remainingSchedules.length === 0) {
    backpack.status = 'paid_off';
    updateBackpack(backpack);
    
    // Create completion notification
    const completionNotification: Notification = {
      id: `notif-${Date.now()}-complete`,
      userId: barberId,
      title: 'Loan Fully Paid!',
      message: `Congratulations! You have fully paid off your ${backpack.model}. Thank you for your business!`,
      type: 'payment_success',
      read: false,
      createdAt: new Date().toISOString(),
    };
    createNotification(completionNotification);
  }

  // Create payment notification
  const notification: Notification = {
    id: `notif-${Date.now()}-success`,
    userId: barberId,
    title: weeksPaid > 1 ? 'Lump Sum Payment Successful' : 'Payment Successful',
    message: `Your payment of ₦${actualAmountPaid.toLocaleString()} covering ${weeksPaid} week${weeksPaid > 1 ? 's' : ''} has been processed successfully.`,
    type: 'payment_success',
    read: false,
    createdAt: new Date().toISOString(),
  };
  createNotification(notification);

  return { 
    success: true, 
    message: `Payment processed successfully. ${weeksPaid} week${weeksPaid > 1 ? 's' : ''} paid.`,
    weeksPaid 
  };
};

// Get remaining balance for a barber
export const getRemainingBalance = (barberId: string): number => {
  const backpack = getBackpacks().find(b => b.assignedTo === barberId);
  if (!backpack) return 0;

  const schedules = getSchedulesByUserId(barberId);
  const pendingAndOverdue = schedules.filter(s => s.status === 'pending' || s.status === 'overdue');
  
  return pendingAndOverdue.reduce((total, s) => total + s.amount + (s.penaltyAmount || 0), 0);
};
