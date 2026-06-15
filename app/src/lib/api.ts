// API Service - Connects to BPNL Backend
// Falls back to localStorage when backend is unavailable

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Token management
const getToken = () => localStorage.getItem('bpnl_token');
const setToken = (token: string) => localStorage.setItem('bpnl_token', token);
const removeToken = () => localStorage.removeItem('bpnl_token');

// Check if we're in local mode
let isLocalMode = false;

// Default users for localStorage mode
const DEFAULT_USERS = [
  { id: 'admin-1', email: 'admin@bpnl.com', password: 'admin123', name: 'System Administrator', phone: '+2348000000000', role: 'admin', createdAt: new Date().toISOString() },
  { id: 'coordinator-1', email: 'coordinator@bpnl.com', password: 'coord123', name: 'Sample Coordinator', phone: '+2348099988776', role: 'coordinator', createdAt: new Date().toISOString() },
  { id: 'barber-1', email: 'barber@bpnl.com', password: 'barber123', name: 'Sample Barber', phone: '+2348034567890', role: 'barber', coordinatorId: 'coordinator-1', createdAt: new Date().toISOString() },
];

// Initialize localStorage data
const initLocalData = () => {
  if (!localStorage.getItem('bpnl_users')) {
    localStorage.setItem('bpnl_users', JSON.stringify(DEFAULT_USERS));
  }
  if (!localStorage.getItem('bpnl_wallets')) {
    const wallets = [
      { id: 'wallet-admin', userId: 'admin-1', balance: 0, totalDeposited: 0, totalDeducted: 0, lastUpdated: new Date().toISOString() },
      { id: 'wallet-coord', userId: 'coordinator-1', balance: 50000, totalDeposited: 50000, totalDeducted: 0, lastUpdated: new Date().toISOString() },
      { id: 'wallet-barber', userId: 'barber-1', balance: 25000, totalDeposited: 25000, totalDeducted: 0, lastUpdated: new Date().toISOString() },
    ];
    localStorage.setItem('bpnl_wallets', JSON.stringify(wallets));
  }
  if (!localStorage.getItem('bpnl_backpacks')) {
    const backpacks = [
      { id: 'bp-1', serialNumber: 'BPNL001', model: 'BPNL Pro 200W', price: 150000, weeklyPayment: 6250, totalWeeks: 24, status: 'available', paymentPlan: 'standard' },
      { id: 'bp-2', serialNumber: 'BPNL002', model: 'BPNL Lite 150W', price: 120000, weeklyPayment: 5000, totalWeeks: 24, status: 'available', paymentPlan: 'standard' },
    ];
    localStorage.setItem('bpnl_backpacks', JSON.stringify(backpacks));
  }
  if (!localStorage.getItem('bpnl_payments')) {
    localStorage.setItem('bpnl_payments', JSON.stringify([]));
  }
  if (!localStorage.getItem('bpnl_schedules')) {
    localStorage.setItem('bpnl_schedules', JSON.stringify([]));
  }
  if (!localStorage.getItem('bpnl_notifications')) {
    localStorage.setItem('bpnl_notifications', JSON.stringify([]));
  }
};

// API request helper
async function apiRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
  if (isLocalMode) {
    throw new Error('Local mode - API not available');
  }

  const url = `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, { ...options, headers });
    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        removeToken();
      }
      throw new Error(data.message || 'Request failed');
    }

    return data;
  } catch (error: any) {
    console.error('API Error:', error);
    throw error;
  }
}

// ==================== AUTH API ====================
export const authApi = {
  login: async (email: string, password: string) => {
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (data.success && data.data.token) {
        setToken(data.data.token);
      }
      return data;
    } catch (error) {
      // Fallback to localStorage
      isLocalMode = true;
      initLocalData();
      const users = JSON.parse(localStorage.getItem('bpnl_users') || '[]');
      const user = users.find((u: any) => u.email === email && u.password === password);
      if (user) {
        const { password: _, ...userWithoutPassword } = user;
        return { success: true, data: { user: userWithoutPassword, token: 'local-token' } };
      }
      return { success: false, message: 'Invalid email or password' };
    }
  },

  getMe: async () => {
    try {
      return await apiRequest('/auth/me');
    } catch (error) {
      isLocalMode = true;
      const currentUser = localStorage.getItem('bpnl_current_user');
      if (currentUser) {
        return { success: true, data: JSON.parse(currentUser) };
      }
      throw error;
    }
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    if (isLocalMode) {
      return { success: true, message: 'Password changed (local mode)' };
    }
    return apiRequest('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  logout: () => {
    removeToken();
    localStorage.removeItem('bpnl_current_user');
  },

  requestPasswordReset: async (email: string) => {
    if (isLocalMode) {
      return { success: true, message: 'OTP sent (local mode - check console)' };
    }
    return apiRequest('/otp/request-reset', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  verifyOTP: async (email: string, otp: string) => {
    if (isLocalMode) {
      return { success: true, message: 'OTP verified (local mode)' };
    }
    return apiRequest('/otp/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
  },

  resetPassword: async (email: string, otp: string, newPassword: string) => {
    if (isLocalMode) {
      return { success: true, message: 'Password reset (local mode)' };
    }
    return apiRequest('/otp/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, otp, newPassword }),
    });
  },
};

// ==================== USERS API ====================
export const usersApi = {
  getAll: async () => {
    if (isLocalMode) {
      const users = JSON.parse(localStorage.getItem('bpnl_users') || '[]');
      return { success: true, data: users.map((u: any) => { const { password, ...rest } = u; return rest; }) };
    }
    return apiRequest('/users');
  },

  getBarbers: async () => {
    if (isLocalMode) {
      const users = JSON.parse(localStorage.getItem('bpnl_users') || '[]');
      const barbers = users.filter((u: any) => u.role === 'barber');
      return { success: true, data: barbers.map((u: any) => { const { password, ...rest } = u; return rest; }) };
    }
    return apiRequest('/users/barbers');
  },

  getCoordinators: async () => {
    if (isLocalMode) {
      const users = JSON.parse(localStorage.getItem('bpnl_users') || '[]');
      const coordinators = users.filter((u: any) => u.role === 'coordinator');
      return { success: true, data: coordinators.map((u: any) => { const { password, ...rest } = u; return rest; }) };
    }
    return apiRequest('/users/coordinators');
  },

  create: async (userData: any) => {
    if (isLocalMode) {
      const users = JSON.parse(localStorage.getItem('bpnl_users') || '[]');
      const newUser = { ...userData, id: `user-${Date.now()}`, createdAt: new Date().toISOString() };
      users.push(newUser);
      localStorage.setItem('bpnl_users', JSON.stringify(users));
      
      // Create wallet
      const wallets = JSON.parse(localStorage.getItem('bpnl_wallets') || '[]');
      wallets.push({ id: `wallet-${Date.now()}`, userId: newUser.id, balance: 0, totalDeposited: 0, totalDeducted: 0, lastUpdated: new Date().toISOString() });
      localStorage.setItem('bpnl_wallets', JSON.stringify(wallets));
      
      const { password, ...userWithoutPassword } = newUser;
      return { success: true, data: userWithoutPassword };
    }
    return apiRequest('/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  delete: async (id: string) => {
    if (isLocalMode) {
      const users = JSON.parse(localStorage.getItem('bpnl_users') || '[]');
      const filtered = users.filter((u: any) => u.id !== id);
      localStorage.setItem('bpnl_users', JSON.stringify(filtered));
      return { success: true };
    }
    return apiRequest(`/users/${id}`, { method: 'DELETE' });
  },

  assignCoordinator: async (barberId: string, coordinatorId: string) => {
    if (isLocalMode) {
      const users = JSON.parse(localStorage.getItem('bpnl_users') || '[]');
      const barber = users.find((u: any) => u.id === barberId);
      if (barber) {
        barber.coordinatorId = coordinatorId;
        localStorage.setItem('bpnl_users', JSON.stringify(users));
      }
      return { success: true };
    }
    return apiRequest(`/users/${barberId}/assign-coordinator`, {
      method: 'POST',
      body: JSON.stringify({ coordinatorId }),
    });
  },
};

// ==================== BACKPACKS API ====================
export const backpacksApi = {
  getAll: async () => {
    if (isLocalMode) {
      const backpacks = JSON.parse(localStorage.getItem('bpnl_backpacks') || '[]');
      return { success: true, data: backpacks };
    }
    return apiRequest('/backpacks');
  },

  getAvailable: async () => {
    if (isLocalMode) {
      const backpacks = JSON.parse(localStorage.getItem('bpnl_backpacks') || '[]');
      return { success: true, data: backpacks.filter((b: any) => b.status === 'available') };
    }
    return apiRequest('/backpacks/available');
  },

  create: async (backpackData: any) => {
    if (isLocalMode) {
      const backpacks = JSON.parse(localStorage.getItem('bpnl_backpacks') || '[]');
      const newBackpack = { ...backpackData, id: `bp-${Date.now()}`, status: 'available', paymentPlan: 'standard' };
      backpacks.push(newBackpack);
      localStorage.setItem('bpnl_backpacks', JSON.stringify(backpacks));
      return { success: true, data: newBackpack };
    }
    return apiRequest('/backpacks', {
      method: 'POST',
      body: JSON.stringify(backpackData),
    });
  },

  assign: async (backpackId: string, data: any) => {
    if (isLocalMode) {
      const backpacks = JSON.parse(localStorage.getItem('bpnl_backpacks') || '[]');
      const backpack = backpacks.find((b: any) => b.id === backpackId);
      if (backpack) {
        backpack.assignedTo = data.barberId;
        backpack.assignedDate = new Date().toISOString();
        backpack.status = 'assigned';
        backpack.remainingBalance = data.customPrice || backpack.price;
        if (data.initialPayment) {
          backpack.initialPayment = data.initialPayment;
          backpack.remainingBalance -= data.initialPayment;
        }
        localStorage.setItem('bpnl_backpacks', JSON.stringify(backpacks));
        
        // Create schedules
        const schedules = JSON.parse(localStorage.getItem('bpnl_schedules') || '[]');
        const weeks = data.customTotalWeeks || backpack.totalWeeks;
        const weeklyAmount = data.customWeeklyPayment || backpack.weeklyPayment;
        for (let i = 1; i <= weeks; i++) {
          const dueDate = new Date();
          dueDate.setDate(dueDate.getDate() + (i * 7));
          schedules.push({
            id: `sched-${Date.now()}-${i}`,
            userId: data.barberId,
            backpackId,
            weekNumber: i,
            amount: weeklyAmount,
            dueDate: dueDate.toISOString(),
            status: 'pending',
          });
        }
        localStorage.setItem('bpnl_schedules', JSON.stringify(schedules));
      }
      return { success: true, data: backpack };
    }
    return apiRequest(`/backpacks/${backpackId}/assign`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  delete: async (id: string) => {
    if (isLocalMode) {
      const backpacks = JSON.parse(localStorage.getItem('bpnl_backpacks') || '[]');
      const filtered = backpacks.filter((b: any) => b.id !== id);
      localStorage.setItem('bpnl_backpacks', JSON.stringify(filtered));
      return { success: true };
    }
    return apiRequest(`/backpacks/${id}`, { method: 'DELETE' });
  },
};

// ==================== WALLETS API ====================
export const walletsApi = {
  getMyWallet: async () => {
    if (isLocalMode) {
      const currentUser = JSON.parse(localStorage.getItem('bpnl_current_user') || '{}');
      const wallets = JSON.parse(localStorage.getItem('bpnl_wallets') || '[]');
      const wallet = wallets.find((w: any) => w.userId === currentUser.id);
      return { success: true, data: wallet || { balance: 0 } };
    }
    return apiRequest('/wallets/my-wallet');
  },

  getAll: async () => {
    if (isLocalMode) {
      const wallets = JSON.parse(localStorage.getItem('bpnl_wallets') || '[]');
      return { success: true, data: wallets };
    }
    return apiRequest('/wallets');
  },

  deposit: async (userId: string, amount: number, description?: string) => {
    if (isLocalMode) {
      const wallets = JSON.parse(localStorage.getItem('bpnl_wallets') || '[]');
      const wallet = wallets.find((w: any) => w.userId === userId);
      if (wallet) {
        wallet.balance += amount;
        wallet.totalDeposited += amount;
        wallet.lastUpdated = new Date().toISOString();
        localStorage.setItem('bpnl_wallets', JSON.stringify(wallets));
      }
      return { success: true, data: wallet };
    }
    return apiRequest('/wallets/deposit', {
      method: 'POST',
      body: JSON.stringify({ userId, amount, description }),
    });
  },
};

// ==================== PAYMENTS API ====================
export const paymentsApi = {
  getMyPayments: async () => {
    if (isLocalMode) {
      const currentUser = JSON.parse(localStorage.getItem('bpnl_current_user') || '{}');
      const payments = JSON.parse(localStorage.getItem('bpnl_payments') || '[]');
      return { success: true, data: payments.filter((p: any) => p.userId === currentUser.id) };
    }
    return apiRequest('/payments/my-payments');
  },

  getAll: async () => {
    if (isLocalMode) {
      const payments = JSON.parse(localStorage.getItem('bpnl_payments') || '[]');
      return { success: true, data: payments };
    }
    return apiRequest('/payments');
  },

  processWeekly: async (scheduleId: string) => {
    if (isLocalMode) {
      const currentUser = JSON.parse(localStorage.getItem('bpnl_current_user') || '{}');
      const schedules = JSON.parse(localStorage.getItem('bpnl_schedules') || '[]');
      const wallets = JSON.parse(localStorage.getItem('bpnl_wallets') || '[]');
      const payments = JSON.parse(localStorage.getItem('bpnl_payments') || '[]');
      
      const schedule = schedules.find((s: any) => s.id === scheduleId);
      const wallet = wallets.find((w: any) => w.userId === currentUser.id);
      
      if (schedule && wallet && wallet.balance >= schedule.amount) {
        // Deduct from wallet
        wallet.balance -= schedule.amount;
        wallet.totalDeducted += schedule.amount;
        wallet.lastUpdated = new Date().toISOString();
        
        // Create payment
        const payment = {
          id: `pay-${Date.now()}`,
          userId: currentUser.id,
          backpackId: schedule.backpackId,
          amount: schedule.amount,
          type: 'deduction',
          weekNumber: schedule.weekNumber,
          status: 'completed',
          description: `Week ${schedule.weekNumber} payment`,
          createdAt: new Date().toISOString(),
          processedAt: new Date().toISOString(),
        };
        payments.push(payment);
        
        // Update schedule
        schedule.status = 'paid';
        schedule.paidAt = new Date().toISOString();
        schedule.paymentId = payment.id;
        
        // Update backpack remaining balance
        const backpacks = JSON.parse(localStorage.getItem('bpnl_backpacks') || '[]');
        const backpack = backpacks.find((b: any) => b.id === schedule.backpackId);
        if (backpack) {
          backpack.remainingBalance = (backpack.remainingBalance || 0) - schedule.amount;
          localStorage.setItem('bpnl_backpacks', JSON.stringify(backpacks));
        }
        
        localStorage.setItem('bpnl_wallets', JSON.stringify(wallets));
        localStorage.setItem('bpnl_payments', JSON.stringify(payments));
        localStorage.setItem('bpnl_schedules', JSON.stringify(schedules));
        
        return { success: true, data: { payment, wallet } };
      }
      return { success: false, message: 'Insufficient balance' };
    }
    return apiRequest('/payments/weekly-payment', {
      method: 'POST',
      body: JSON.stringify({ scheduleId }),
    });
  },

  processLumpSum: async (amount: number) => {
    if (isLocalMode) {
      return { success: true, message: 'Lump sum payment processed (local mode)' };
    }
    return apiRequest('/payments/lump-sum', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
  },
};

// ==================== SCHEDULES API ====================
export const schedulesApi = {
  getMySchedules: async () => {
    if (isLocalMode) {
      const currentUser = JSON.parse(localStorage.getItem('bpnl_current_user') || '{}');
      const schedules = JSON.parse(localStorage.getItem('bpnl_schedules') || '[]');
      return { success: true, data: schedules.filter((s: any) => s.userId === currentUser.id) };
    }
    return apiRequest('/schedules/my-schedules');
  },

  getAll: async () => {
    if (isLocalMode) {
      const schedules = JSON.parse(localStorage.getItem('bpnl_schedules') || '[]');
      return { success: true, data: schedules };
    }
    return apiRequest('/schedules');
  },

  getOverdue: async () => {
    if (isLocalMode) {
      const schedules = JSON.parse(localStorage.getItem('bpnl_schedules') || '[]');
      const overdue = schedules.filter((s: any) => s.status === 'pending' && new Date(s.dueDate) < new Date());
      return { success: true, data: overdue };
    }
    return apiRequest('/schedules/overdue/all');
  },
};

// ==================== NOTIFICATIONS API ====================
export const notificationsApi = {
  getMyNotifications: async () => {
    if (isLocalMode) {
      const currentUser = JSON.parse(localStorage.getItem('bpnl_current_user') || '{}');
      const notifications = JSON.parse(localStorage.getItem('bpnl_notifications') || '[]');
      return { success: true, data: notifications.filter((n: any) => n.userId === currentUser.id) };
    }
    return apiRequest('/notifications/my-notifications');
  },

  getUnreadCount: async () => {
    if (isLocalMode) {
      const currentUser = JSON.parse(localStorage.getItem('bpnl_current_user') || '{}');
      const notifications = JSON.parse(localStorage.getItem('bpnl_notifications') || '[]');
      const count = notifications.filter((n: any) => n.userId === currentUser.id && !n.read).length;
      return { success: true, data: { count } };
    }
    return apiRequest('/notifications/unread-count');
  },

  markAsRead: async (id: string) => {
    if (isLocalMode) {
      const notifications = JSON.parse(localStorage.getItem('bpnl_notifications') || '[]');
      const notif = notifications.find((n: any) => n.id === id);
      if (notif) notif.read = true;
      localStorage.setItem('bpnl_notifications', JSON.stringify(notifications));
      return { success: true };
    }
    return apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
  },

  markAllAsRead: async () => {
    if (isLocalMode) {
      const currentUser = JSON.parse(localStorage.getItem('bpnl_current_user') || '{}');
      const notifications = JSON.parse(localStorage.getItem('bpnl_notifications') || '[]');
      notifications.forEach((n: any) => { if (n.userId === currentUser.id) n.read = true; });
      localStorage.setItem('bpnl_notifications', JSON.stringify(notifications));
      return { success: true };
    }
    return apiRequest('/notifications/mark-all-read', { method: 'PATCH' });
  },
};

// ==================== STATS API ====================
export const statsApi = {
  getAdmin: async () => {
    if (isLocalMode) {
      const users = JSON.parse(localStorage.getItem('bpnl_users') || '[]');
      const backpacks = JSON.parse(localStorage.getItem('bpnl_backpacks') || '[]');
      const payments = JSON.parse(localStorage.getItem('bpnl_payments') || '[]');
      const schedules = JSON.parse(localStorage.getItem('bpnl_schedules') || '[]');
      
      return {
        success: true,
        data: {
          users: {
            totalBarbers: users.filter((u: any) => u.role === 'barber').length,
            totalCoordinators: users.filter((u: any) => u.role === 'coordinator').length,
            total: users.length,
          },
          backpacks: {
            total: backpacks.length,
            assigned: backpacks.filter((b: any) => b.status === 'assigned').length,
            available: backpacks.filter((b: any) => b.status === 'available').length,
          },
          payments: {
            total: payments.length,
            totalAmount: payments.reduce((sum: number, p: any) => sum + p.amount, 0),
          },
          overduePayments: schedules.filter((s: any) => s.status === 'pending' && new Date(s.dueDate) < new Date()).length,
        },
      };
    }
    return apiRequest('/stats/admin');
  },

  getCoordinator: async () => {
    if (isLocalMode) {
      return { success: true, data: { barbers: { total: 1 }, myWallet: { balance: 50000 } } };
    }
    return apiRequest('/stats/coordinator');
  },

  getBarber: async () => {
    if (isLocalMode) {
      const currentUser = JSON.parse(localStorage.getItem('bpnl_current_user') || '{}');
      const wallets = JSON.parse(localStorage.getItem('bpnl_wallets') || '[]');
      const schedules = JSON.parse(localStorage.getItem('bpnl_schedules') || '[]');
      const backpacks = JSON.parse(localStorage.getItem('bpnl_backpacks') || '[]');
      
      const wallet = wallets.find((w: any) => w.userId === currentUser.id);
      const mySchedules = schedules.filter((s: any) => s.userId === currentUser.id);
      const backpack = backpacks.find((b: any) => b.assignedTo === currentUser.id);
      
      return {
        success: true,
        data: {
          wallet: wallet || { balance: 0 },
          backpack: backpack || null,
          nextPayment: mySchedules.find((s: any) => s.status === 'pending') || null,
          overdueCount: mySchedules.filter((s: any) => s.status === 'pending' && new Date(s.dueDate) < new Date()).length,
          unreadNotifications: 0,
        },
      };
    }
    return apiRequest('/stats/barber');
  },
};

// Export token utilities
export { getToken, setToken, removeToken };
