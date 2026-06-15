import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { User } from '@/types';
import { authApi, getToken, removeToken } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  isLoading: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Initialize localStorage with default data
const initLocalData = () => {
  // Default users
  const defaultUsers = [
    { id: 'admin-1', email: 'admin@bpnl.com', password: 'admin123', name: 'System Administrator', phone: '+2348000000000', role: 'admin', createdAt: new Date().toISOString() },
    { id: 'coordinator-1', email: 'coordinator@bpnl.com', password: 'coord123', name: 'Sample Coordinator', phone: '+2348099988776', role: 'coordinator', createdAt: new Date().toISOString() },
    { id: 'barber-1', email: 'barber@bpnl.com', password: 'barber123', name: 'Sample Barber', phone: '+2348034567890', role: 'barber', coordinatorId: 'coordinator-1', createdAt: new Date().toISOString() },
  ];

  if (!localStorage.getItem('bpnl_users')) {
    localStorage.setItem('bpnl_users', JSON.stringify(defaultUsers));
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize data on mount
  useEffect(() => {
    initLocalData();
    
    // Check for existing session
    const checkAuth = async () => {
      const token = getToken();
      const localUser = localStorage.getItem('bpnl_current_user');
      
      if (localUser) {
        setUser(JSON.parse(localUser));
      } else if (token) {
        try {
          const response = await authApi.getMe();
          if (response.success) {
            setUser(response.data);
            localStorage.setItem('bpnl_current_user', JSON.stringify(response.data));
          } else {
            removeToken();
          }
        } catch (error) {
          console.log('API not available, using local mode');
        }
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; message?: string }> => {
    try {
      const response = await authApi.login(email, password);
      if (response.success && response.data.user) {
        const userWithoutPassword = { ...response.data.user };
        delete (userWithoutPassword as any).password;
        setUser(userWithoutPassword);
        localStorage.setItem('bpnl_current_user', JSON.stringify(userWithoutPassword));
        return { success: true };
      }
      return { success: false, message: response.message || 'Login failed' };
    } catch (error: any) {
      console.error('Login error:', error);
      return { success: false, message: error.message || 'Invalid email or password' };
    }
  };

  const logout = () => {
    authApi.logout();
    removeToken();
    localStorage.removeItem('bpnl_current_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      login, 
      logout, 
      isLoading,
      isAuthenticated: !!user 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
