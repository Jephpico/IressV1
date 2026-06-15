import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { LoginForm } from '@/sections/LoginForm';
import { BarberDashboard } from '@/sections/BarberDashboard';
import { AdminDashboard } from '@/sections/AdminDashboard';
import { CoordinatorDashboard } from '@/sections/CoordinatorDashboard';
import { Button } from '@/components/ui/button';
import { LogOut, User } from 'lucide-react';

function AppContent() {
  const { user, logout, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 to-orange-100">
        <div className="flex items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div>
          <span className="text-amber-800 font-medium">Loading...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100">
        <nav className="bg-white/80 backdrop-blur-md border-b border-amber-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <div className="flex items-center gap-2">
                <img src="/logo.png" alt="BPNL Logo" className="h-10 w-auto" />
                <span className="text-xl font-bold text-green-700">
                  BPNL
                </span>
              </div>
            </div>
          </div>
        </nav>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 leading-tight">
                Power Your Business with{' '}
                <span className="bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
                  Solar Energy
                </span>
              </h1>
              <p className="text-lg text-gray-600">
                Get a solar backpack today and pay in easy weekly installments. 
                Track your payments, manage your wallet, and power your barbershop 
                with clean energy.
              </p>
              <div className="flex gap-4">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-amber-100">
                  <div className="text-2xl font-bold text-amber-600">₦2,500</div>
                  <div className="text-sm text-gray-500">Weekly Payment</div>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-amber-100">
                  <div className="text-2xl font-bold text-amber-600">20</div>
                  <div className="text-sm text-gray-500">Weeks</div>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-amber-100">
                  <div className="text-2xl font-bold text-amber-600">50W</div>
                  <div className="text-sm text-gray-500">Solar Power</div>
                </div>
              </div>
            </div>
            <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-amber-100">
              <LoginForm />
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100">
      <nav className="bg-white/80 backdrop-blur-md border-b border-amber-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <img src="/logo.png" alt="BPNL Logo" className="h-10 w-auto" />
              <span className="text-xl font-bold text-green-700">
                BPNL
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-gray-600">
                <User className="h-5 w-5" />
                <span className="hidden sm:inline">{user.name}</span>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  user.role === 'admin' ? 'bg-amber-100 text-amber-700' :
                  user.role === 'coordinator' ? 'bg-indigo-100 text-indigo-700' :
                  'bg-green-100 text-green-700'
                }`}>
                  {user.role === 'admin' ? 'Admin' : user.role === 'coordinator' ? 'Coordinator' : 'Barber'}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className="text-gray-600 hover:text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {user.role === 'admin' ? <AdminDashboard /> : 
         user.role === 'coordinator' ? <CoordinatorDashboard /> : 
         <BarberDashboard />}
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
