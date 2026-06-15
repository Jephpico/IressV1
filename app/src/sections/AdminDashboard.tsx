import { useState, useEffect } from 'react';
import { useAdmin } from '@/hooks/useAdmin';
import { SettingsPanel } from './SettingsPanel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Users, 
  Package, 
  DollarSign, 
  TrendingUp, 
  AlertCircle,
  CheckCircle,
  Plus,
  Search,
  BarChart3,
  Settings,
  UserPlus,
  UserCog,
  Calculator,
  X,
  Trash2
} from 'lucide-react';
import { getUserById } from '@/lib/dataStore';

// Modal Component - defined outside to prevent re-renders
function Modal({ isOpen, onClose, title, children }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-4">
          {children}
        </div>
      </div>
    </div>
  );
}

export function AdminDashboard() {
  const { 
    barbers, 
    coordinators,
    backpacks, 
    payments, 
    schedules, 
    stats, 
    addBackpack, 
    assignBackpackToBarber, 
    assignBackpackWithPricing,
    getCoordinatorStatistics,
    processPaymentForBarber,
    createUser,
    assignToCoordinator,
    coordinatorMakePayment,
    makeLumpSumPayment,
    getBarberRemainingBalance,
    deleteUser,
    refreshData,
  } = useAdmin();

  const [activeTab, setActiveTab] = useState('overview');
  const [showAddBackpack, setShowAddBackpack] = useState(false);
  const [showAssignBackpack, setShowAssignBackpack] = useState(false);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [showAssignCoordinator, setShowAssignCoordinator] = useState(false);
  const [showCoordinatorPayment, setShowCoordinatorPayment] = useState(false);
  const [showLumpSumPayment, setShowLumpSumPayment] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [userToDelete, setUserToDelete] = useState<{ id: string; name: string; type: 'barber' | 'coordinator' } | null>(null);
  const [selectedBarber, setSelectedBarber] = useState('');
  const [selectedBackpack, setSelectedBackpack] = useState('');
  const [selectedCoordinator, setSelectedCoordinator] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [actionStatus, setActionStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form states
  const [newBackpack, setNewBackpack] = useState({
    serialNumber: '',
    model: 'SolarPro 50W',
    price: 50000,
    weeklyPayment: 2500,
    totalWeeks: 20,
  });

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'barber' as 'barber' | 'coordinator',
    coordinatorId: '',
  });

  const [customPricing, setCustomPricing] = useState({
    customPrice: '',
    initialPayment: '',
    paymentPlan: 'standard' as 'standard' | 'six_month' | 'custom',
    customWeeklyPayment: '',
    customTotalWeeks: '20',
  });

  const [lumpSumAmount, setLumpSumAmount] = useState('');

  // Force refresh when dialogs open
  useEffect(() => {
    if (showCreateUser || showAssignBackpack || showAssignCoordinator) {
      refreshData();
    }
  }, [showCreateUser, showAssignBackpack, showAssignCoordinator, refreshData]);

  const handleAddBackpack = () => {
    const success = addBackpack(
      newBackpack.serialNumber,
      newBackpack.model,
      newBackpack.price,
      newBackpack.weeklyPayment,
      newBackpack.totalWeeks
    );
    if (success) {
      setActionStatus({ type: 'success', message: 'Backpack added successfully!' });
      setShowAddBackpack(false);
      setNewBackpack({
        serialNumber: '',
        model: 'SolarPro 50W',
        price: 50000,
        weeklyPayment: 2500,
        totalWeeks: 20,
      });
    } else {
      setActionStatus({ type: 'error', message: 'Serial number already exists!' });
    }
    setTimeout(() => setActionStatus(null), 5000);
  };

  const handleCreateUser = () => {
    const result = createUser(
      newUser.name,
      newUser.email,
      newUser.phone,
      newUser.password,
      newUser.role,
      newUser.role === 'barber' ? newUser.coordinatorId || undefined : undefined
    );
    if (result.success) {
      setActionStatus({ type: 'success', message: `${newUser.role === 'barber' ? 'Barber' : 'Coordinator'} created successfully!` });
      setShowCreateUser(false);
      setNewUser({
        name: '',
        email: '',
        phone: '',
        password: '',
        role: 'barber',
        coordinatorId: '',
      });
    } else {
      setActionStatus({ type: 'error', message: result.message });
    }
    setTimeout(() => setActionStatus(null), 5000);
  };

  const handleAssignBackpack = () => {
    if (!selectedBackpack || !selectedBarber) return;
    
    if (customPricing.paymentPlan !== 'standard' || customPricing.initialPayment) {
      const result = assignBackpackWithPricing(selectedBackpack, selectedBarber, {
        customPrice: customPricing.customPrice ? parseInt(customPricing.customPrice) : undefined,
        initialPayment: customPricing.initialPayment ? parseInt(customPricing.initialPayment) : undefined,
        paymentPlan: customPricing.paymentPlan,
        customWeeklyPayment: customPricing.customWeeklyPayment ? parseInt(customPricing.customWeeklyPayment) : undefined,
        customTotalWeeks: customPricing.customTotalWeeks ? parseInt(customPricing.customTotalWeeks) : undefined,
      });
      if (result.success) {
        setActionStatus({ type: 'success', message: result.message });
        setShowAssignBackpack(false);
        setSelectedBackpack('');
        setSelectedBarber('');
        setCustomPricing({
          customPrice: '',
          initialPayment: '',
          paymentPlan: 'standard',
          customWeeklyPayment: '',
          customTotalWeeks: '20',
        });
      } else {
        setActionStatus({ type: 'error', message: result.message });
      }
    } else {
      const success = assignBackpackToBarber(selectedBackpack, selectedBarber);
      if (success) {
        setActionStatus({ type: 'success', message: 'Backpack assigned successfully!' });
        setShowAssignBackpack(false);
        setSelectedBackpack('');
        setSelectedBarber('');
      }
    }
    setTimeout(() => setActionStatus(null), 5000);
  };

  const handleAssignCoordinator = () => {
    if (!selectedBarber || !selectedCoordinator) return;
    const success = assignToCoordinator(selectedBarber, selectedCoordinator);
    if (success) {
      setActionStatus({ type: 'success', message: 'Coordinator assigned successfully!' });
      setShowAssignCoordinator(false);
      setSelectedBarber('');
      setSelectedCoordinator('');
    }
    setTimeout(() => setActionStatus(null), 5000);
  };

  const handleCoordinatorPayment = () => {
    if (!selectedCoordinator || !selectedBarber) return;
    const result = coordinatorMakePayment(selectedCoordinator, selectedBarber);
    if (result.success) {
      setActionStatus({ type: 'success', message: result.message });
      setShowCoordinatorPayment(false);
      setSelectedCoordinator('');
      setSelectedBarber('');
    } else {
      setActionStatus({ type: 'error', message: result.message });
    }
    setTimeout(() => setActionStatus(null), 5000);
  };

  const handleLumpSumPayment = () => {
    if (!selectedBarber || !lumpSumAmount) return;
    const result = makeLumpSumPayment(selectedBarber, parseInt(lumpSumAmount));
    if (result.success) {
      setActionStatus({ type: 'success', message: result.message });
      setShowLumpSumPayment(false);
      setSelectedBarber('');
      setLumpSumAmount('');
    } else {
      setActionStatus({ type: 'error', message: result.message });
    }
    setTimeout(() => setActionStatus(null), 5000);
  };

  const handleProcessPayment = (barberId: string) => {
    const success = processPaymentForBarber(barberId);
    if (success) {
      setActionStatus({ type: 'success', message: 'Payment processed successfully!' });
    } else {
      setActionStatus({ type: 'error', message: 'Payment failed - insufficient balance!' });
    }
    setTimeout(() => setActionStatus(null), 5000);
  };

  const handleDeleteUser = () => {
    if (!userToDelete) return;
    const result = deleteUser(userToDelete.id);
    if (result.success) {
      setActionStatus({ type: 'success', message: `${userToDelete.type === 'barber' ? 'Barber' : 'Coordinator'} deleted successfully!` });
      setShowDeleteConfirm(false);
      setUserToDelete(null);
    } else {
      setActionStatus({ type: 'error', message: 'Failed to delete user' });
    }
    setTimeout(() => setActionStatus(null), 5000);
  };

  const confirmDelete = (id: string, name: string, type: 'barber' | 'coordinator') => {
    setUserToDelete({ id, name, type });
    setShowDeleteConfirm(true);
  };

  const formatCurrency = (amount: number) => `₦${amount.toLocaleString()}`;
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-NG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const filteredBarbers = barbers.filter(b => 
    b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const availableBackpacks = backpacks.filter(b => b.status === 'available');
  const overdueSchedules = schedules.filter(s => s.status === 'overdue');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500">Manage barbers, coordinators, backpacks, and payments</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setShowCreateUser(true)}
            variant="outline"
            className="border-amber-200 hover:bg-amber-50"
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Add User
          </Button>
          <Button
            onClick={() => setShowAddBackpack(true)}
            className="bg-gradient-to-r from-amber-500 to-orange-600 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Backpack
          </Button>
        </div>
      </div>

      {/* Action Status */}
      {actionStatus && (
        <Alert className={actionStatus.type === 'success' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
          <AlertDescription className={actionStatus.type === 'success' ? 'text-green-700' : 'text-red-700'}>
            {actionStatus.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <Card className="bg-gradient-to-br from-amber-500 to-orange-600 text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-amber-100 text-xs">Barbers</p>
                <p className="text-2xl font-bold">{stats.totalBarbers}</p>
              </div>
              <div className="bg-white/20 p-2 rounded-lg">
                <Users className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-indigo-100 text-xs">Coordinators</p>
                <p className="text-2xl font-bold">{stats.totalCoordinators}</p>
              </div>
              <div className="bg-white/20 p-2 rounded-lg">
                <UserCog className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-xs">Active Loans</p>
                <p className="text-2xl font-bold">{stats.activeLoans}</p>
              </div>
              <div className="bg-white/20 p-2 rounded-lg">
                <Package className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-xs">Revenue</p>
                <p className="text-xl font-bold">{formatCurrency(stats.totalRevenue)}</p>
              </div>
              <div className="bg-white/20 p-2 rounded-lg">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-100 text-xs">Overdue</p>
                <p className="text-2xl font-bold">{stats.overduePayments}</p>
              </div>
              <div className="bg-white/20 p-2 rounded-lg">
                <AlertCircle className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-xs">Penalties</p>
                <p className="text-xl font-bold">{formatCurrency(stats.totalPenalties || 0)}</p>
              </div>
              <div className="bg-white/20 p-2 rounded-lg">
                <DollarSign className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-white border border-amber-100 flex-wrap h-auto">
          <TabsTrigger value="overview" className="data-[state=active]:bg-amber-50">Overview</TabsTrigger>
          <TabsTrigger value="barbers" className="data-[state=active]:bg-amber-50">Barbers</TabsTrigger>
          <TabsTrigger value="coordinators" className="data-[state=active]:bg-amber-50">Coordinators</TabsTrigger>
          <TabsTrigger value="backpacks" className="data-[state=active]:bg-amber-50">Backpacks</TabsTrigger>
          <TabsTrigger value="payments" className="data-[state=active]:bg-amber-50">Payments</TabsTrigger>
          <TabsTrigger value="schedules" className="data-[state=active]:bg-amber-50">Schedules</TabsTrigger>
          <TabsTrigger value="settings" className="data-[state=active]:bg-amber-50">
            <Settings className="h-4 w-4 mr-1" />
            Settings
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid lg:grid-cols-2 gap-4">
            <Card className="border-amber-100">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-amber-600" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {payments.slice(0, 5).map((payment) => {
                    const barber = getUserById(payment.userId);
                    return (
                      <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${
                            payment.type === 'deposit' ? 'bg-green-100' : 
                            payment.type === 'lump_sum' ? 'bg-purple-100' :
                            payment.type === 'initial_payment' ? 'bg-blue-100' :
                            'bg-amber-100'
                          }`}>
                            {payment.type === 'deposit' && <span className="text-green-600">+</span>}
                            {payment.type === 'lump_sum' && <Calculator className="h-4 w-4 text-purple-600" />}
                            {payment.type === 'initial_payment' && <DollarSign className="h-4 w-4 text-blue-600" />}
                            {payment.type === 'deduction' && <span className="text-amber-600">-</span>}
                          </div>
                          <div>
                            <p className="font-medium text-sm text-gray-900">{barber?.name}</p>
                            <p className="text-xs text-gray-500">{payment.description}</p>
                            {payment.isCoordinatorPayment && (
                              <Badge variant="secondary" className="text-xs bg-indigo-100 text-indigo-700">
                                Coordinator Payment
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-semibold text-sm ${
                            payment.type === 'deposit' || payment.type === 'refund' ? 'text-green-600' : 'text-amber-600'
                          }`}>
                            {payment.type === 'deposit' || payment.type === 'refund' ? '+' : '-'}{formatCurrency(payment.amount)}
                          </p>
                          <p className="text-xs text-gray-400">{formatDate(payment.createdAt)}</p>
                        </div>
                      </div>
                    );
                  })}
                  {payments.length === 0 && (
                    <p className="text-center text-gray-500 py-4">No recent activity</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-amber-100">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  Overdue Payments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {overdueSchedules.slice(0, 5).map((schedule) => {
                    const barber = getUserById(schedule.userId);
                    return (
                      <div key={schedule.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-100">
                        <div>
                          <p className="font-medium text-sm text-gray-900">{barber?.name}</p>
                          <p className="text-xs text-gray-500">Week {schedule.weekNumber} - Due: {formatDate(schedule.dueDate)}</p>
                          {schedule.penaltyAmount ? (
                            <p className="text-xs text-red-600">Penalty: {formatCurrency(schedule.penaltyAmount)}</p>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-sm text-gray-900">{formatCurrency(schedule.amount + (schedule.penaltyAmount || 0))}</p>
                          <Button
                            size="sm"
                            onClick={() => handleProcessPayment(schedule.userId)}
                            className="bg-red-600 hover:bg-red-700 text-white"
                          >
                            Collect
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                  {overdueSchedules.length === 0 && (
                    <p className="text-center text-gray-500 py-4">No overdue payments</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Barbers Tab */}
        <TabsContent value="barbers">
          <Card className="border-amber-100">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <CardTitle>All Barbers</CardTitle>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search barbers..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Coordinator</TableHead>
                    <TableHead>Backpack</TableHead>
                    <TableHead>Balance</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBarbers.map((barber) => {
                    const barberBackpack = backpacks.find(b => b.assignedTo === barber.id);
                    const coordinator = barber.coordinatorId ? getUserById(barber.coordinatorId) : null;
                    const remainingBalance = getBarberRemainingBalance(barber.id);
                    return (
                      <TableRow key={barber.id}>
                        <TableCell className="font-medium">{barber.name}</TableCell>
                        <TableCell>{barber.email}</TableCell>
                        <TableCell>{barber.phone}</TableCell>
                        <TableCell>
                          {coordinator ? (
                            <Badge variant="secondary" className="bg-indigo-100 text-indigo-700">
                              {coordinator.name}
                            </Badge>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedBarber(barber.id);
                                setShowAssignCoordinator(true);
                              }}
                              className="text-amber-600"
                            >
                              Assign
                            </Button>
                          )}
                        </TableCell>
                        <TableCell>
                          {barberBackpack ? (
                            <Badge variant="secondary" className="bg-green-100 text-green-700">
                              {barberBackpack.model}
                            </Badge>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedBarber(barber.id);
                                setShowAssignBackpack(true);
                              }}
                              className="text-amber-600"
                            >
                              Assign
                            </Button>
                          )}
                        </TableCell>
                        <TableCell>
                          {remainingBalance > 0 ? (
                            <span className="text-amber-600 font-medium">{formatCurrency(remainingBalance)}</span>
                          ) : (
                            <span className="text-green-600">Paid Off</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedBarber(barber.id);
                                setShowLumpSumPayment(true);
                              }}
                              className="border-purple-200 text-purple-600"
                            >
                              <Calculator className="h-3 w-3 mr-1" />
                              Lump Sum
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleProcessPayment(barber.id)}
                              className="bg-amber-500 hover:bg-amber-600 text-white"
                            >
                              <DollarSign className="h-3 w-3 mr-1" />
                              Pay
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => confirmDelete(barber.id, barber.name, 'barber')}
                              className="border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Coordinators Tab */}
        <TabsContent value="coordinators">
          <Card className="border-amber-100">
            <CardHeader>
              <CardTitle>Coordinators</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {coordinators.map((coordinator) => {
                  const stats = getCoordinatorStatistics(coordinator.id);
                  const members = stats?.members || [];
                  return (
                    <Card key={coordinator.id} className="border-indigo-100">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="bg-indigo-100 p-2 rounded-lg">
                            <UserCog className="h-5 w-5 text-indigo-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{coordinator.name}</p>
                            <p className="text-sm text-gray-500">{coordinator.email}</p>
                            <p className="text-xs text-indigo-600">{coordinator.phone}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 mb-4">
                          <div className="bg-gray-50 p-2 rounded">
                            <p className="text-xs text-gray-500">Members</p>
                            <p className="font-semibold">{stats?.totalMembers || 0}</p>
                          </div>
                          <div className="bg-gray-50 p-2 rounded">
                            <p className="text-xs text-gray-500">Wallet</p>
                            <p className="font-semibold">{formatCurrency(stats?.totalWalletBalance || 0)}</p>
                          </div>
                          <div className="bg-gray-50 p-2 rounded col-span-2">
                            <p className="text-xs text-gray-500">Total Paid for Members</p>
                            <p className="font-semibold text-green-600">{formatCurrency(stats?.totalPaidForMembers || 0)}</p>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-gray-500">Assigned Members:</p>
                          {members.length > 0 ? (
                            members.map(member => (
                              <div key={member.id} className="flex items-center justify-between text-sm">
                                <span>{member.name}</span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setSelectedCoordinator(coordinator.id);
                                    setSelectedBarber(member.id);
                                    setShowCoordinatorPayment(true);
                                  }}
                                  className="text-indigo-600 h-6"
                                >
                                  Pay
                                </Button>
                              </div>
                            ))
                          ) : (
                            <p className="text-sm text-gray-400">No members assigned</p>
                          )}
                        </div>
                        <div className="mt-4 pt-3 border-t border-gray-100">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => confirmDelete(coordinator.id, coordinator.name, 'coordinator')}
                            className="w-full border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete Coordinator
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
                {coordinators.length === 0 && (
                  <p className="text-center text-gray-500 py-8 col-span-3">No coordinators yet. Create one using the &quot;Add User&quot; button.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Backpacks Tab */}
        <TabsContent value="backpacks">
          <Card className="border-amber-100">
            <CardHeader>
              <CardTitle>All Backpacks</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Serial Number</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Assigned To</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {backpacks.map((backpack) => {
                    const assignedBarber = barbers.find(b => b.id === backpack.assignedTo);
                    return (
                      <TableRow key={backpack.id}>
                        <TableCell className="font-medium">{backpack.serialNumber}</TableCell>
                        <TableCell>{backpack.model}</TableCell>
                        <TableCell>
                          {backpack.customPrice ? (
                            <div>
                              <span className="line-through text-gray-400">{formatCurrency(backpack.price)}</span>
                              <span className="ml-2 text-green-600">{formatCurrency(backpack.customPrice)}</span>
                            </div>
                          ) : (
                            formatCurrency(backpack.price)
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">
                            {backpack.paymentPlan === 'six_month' ? '6 Months' : 
                             backpack.paymentPlan === 'custom' ? 'Custom' : 'Standard'}
                          </Badge>
                          {backpack.initialPayment ? (
                            <p className="text-xs text-blue-600 mt-1">
                              Initial: {formatCurrency(backpack.initialPayment)}
                            </p>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={`${
                              backpack.status === 'available'
                                ? 'bg-green-100 text-green-700'
                                : backpack.status === 'assigned'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {backpack.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{assignedBarber?.name || '-'}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments">
          <Card className="border-amber-100">
            <CardHeader>
              <CardTitle>All Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Barber</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.slice().reverse().map((payment) => {
                    const barber = getUserById(payment.userId);
                    const coordinator = payment.paidByCoordinatorId ? getUserById(payment.paidByCoordinatorId) : null;
                    return (
                      <TableRow key={payment.id}>
                        <TableCell>{formatDate(payment.createdAt)}</TableCell>
                        <TableCell className="font-medium">{barber?.name}</TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge
                              variant="secondary"
                              className={`text-xs ${
                                payment.type === 'deposit'
                                  ? 'bg-green-100 text-green-700'
                                  : payment.type === 'lump_sum'
                                  ? 'bg-purple-100 text-purple-700'
                                  : payment.type === 'initial_payment'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {payment.type.replace('_', ' ')}
                            </Badge>
                            {coordinator && (
                              <span className="text-xs text-indigo-600">by {coordinator.name}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className={payment.type === 'deposit' || payment.type === 'refund' ? 'text-green-600' : 'text-amber-600'}>
                          {payment.type === 'deposit' || payment.type === 'refund' ? '+' : '-'}{formatCurrency(payment.amount)}
                        </TableCell>
                        <TableCell>{payment.description}</TableCell>
                        <TableCell>
                          <Badge
                            className={`${
                              payment.status === 'completed'
                                ? 'bg-green-100 text-green-700'
                                : payment.status === 'failed'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {payment.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Schedules Tab */}
        <TabsContent value="schedules">
          <Card className="border-amber-100">
            <CardHeader>
              <CardTitle>Repayment Schedules</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Barber</TableHead>
                    <TableHead>Week</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schedules.slice(0, 50).map((schedule) => {
                    const barber = getUserById(schedule.userId);
                    return (
                      <TableRow key={schedule.id}>
                        <TableCell className="font-medium">{barber?.name}</TableCell>
                        <TableCell>Week {schedule.weekNumber}</TableCell>
                        <TableCell>
                          {formatCurrency(schedule.amount + (schedule.penaltyAmount || 0))}
                          {schedule.penaltyAmount ? (
                            <span className="text-xs text-red-600 ml-2">(includes penalty)</span>
                          ) : null}
                        </TableCell>
                        <TableCell>{formatDate(schedule.dueDate)}</TableCell>
                        <TableCell>
                          <Badge
                            className={`${
                              schedule.status === 'paid'
                                ? 'bg-green-100 text-green-700'
                                : schedule.status === 'overdue'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {schedule.status === 'paid' && <CheckCircle className="h-3 w-3 mr-1" />}
                            {schedule.status === 'overdue' && <AlertCircle className="h-3 w-3 mr-1" />}
                            {schedule.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings">
          <SettingsPanel />
        </TabsContent>
      </Tabs>

      {/* Create User Modal */}
      <Modal isOpen={showCreateUser} onClose={() => setShowCreateUser(false)} title="Create New User">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>User Type</Label>
            <select 
              value={newUser.role} 
              onChange={(e) => setNewUser({ ...newUser, role: e.target.value as 'barber' | 'coordinator' })}
              className="w-full p-2 border rounded-lg"
            >
              <option value="barber">Barber</option>
              <option value="coordinator">Coordinator</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Full Name</Label>
            <Input
              placeholder="Enter full name"
              value={newUser.name}
              onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              type="email"
              placeholder="Enter email"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Phone</Label>
            <Input
              placeholder="Enter phone number"
              value={newUser.phone}
              onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Password</Label>
            <Input
              type="password"
              placeholder="Create password"
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            />
          </div>
          {newUser.role === 'barber' && coordinators.length > 0 && (
            <div className="space-y-2">
              <Label>Assign Coordinator (Optional)</Label>
              <select 
                value={newUser.coordinatorId} 
                onChange={(e) => setNewUser({ ...newUser, coordinatorId: e.target.value })}
                className="w-full p-2 border rounded-lg"
              >
                <option value="">None</option>
                {coordinators.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}
          <Button
            onClick={handleCreateUser}
            className="w-full bg-gradient-to-r from-amber-500 to-orange-600 text-white"
            disabled={!newUser.name || !newUser.email || !newUser.phone || !newUser.password}
          >
            Create {newUser.role === 'barber' ? 'Barber' : 'Coordinator'}
          </Button>
        </div>
      </Modal>

      {/* Add Backpack Modal */}
      <Modal isOpen={showAddBackpack} onClose={() => setShowAddBackpack(false)} title="Add New Backpack">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Serial Number</Label>
            <Input
              placeholder="e.g., SPB-2024-005"
              value={newBackpack.serialNumber}
              onChange={(e) => setNewBackpack({ ...newBackpack, serialNumber: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Model</Label>
            <select
              value={newBackpack.model}
              onChange={(e) => {
                const value = e.target.value;
                const price = value === 'SolarPro 50W' ? 50000 : 35000;
                const weekly = value === 'SolarPro 50W' ? 2500 : 1750;
                setNewBackpack({ ...newBackpack, model: value, price, weeklyPayment: weekly });
              }}
              className="w-full p-2 border rounded-lg"
            >
              <option value="SolarPro 50W">SolarPro 50W (₦50,000)</option>
              <option value="SolarLite 30W">SolarLite 30W (₦35,000)</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Price (₦)</Label>
            <Input type="number" value={newBackpack.price} disabled />
          </div>
          <div className="space-y-2">
            <Label>Weekly Payment (₦)</Label>
            <Input type="number" value={newBackpack.weeklyPayment} disabled />
          </div>
          <div className="space-y-2">
            <Label>Total Weeks</Label>
            <Input type="number" value={newBackpack.totalWeeks} disabled />
          </div>
          <Button
            onClick={handleAddBackpack}
            className="w-full bg-gradient-to-r from-amber-500 to-orange-600 text-white"
            disabled={!newBackpack.serialNumber}
          >
            Add Backpack
          </Button>
        </div>
      </Modal>

      {/* Assign Backpack Modal */}
      <Modal isOpen={showAssignBackpack} onClose={() => setShowAssignBackpack(false)} title="Assign Backpack with Pricing">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Select Backpack</Label>
            <select 
              value={selectedBackpack} 
              onChange={(e) => setSelectedBackpack(e.target.value)}
              className="w-full p-2 border rounded-lg"
            >
              <option value="">Select a backpack</option>
              {availableBackpacks.map((backpack) => (
                <option key={backpack.id} value={backpack.id}>
                  {backpack.serialNumber} - {backpack.model} ({formatCurrency(backpack.price)})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Payment Plan</Label>
            <select 
              value={customPricing.paymentPlan} 
              onChange={(e) => setCustomPricing({ ...customPricing, paymentPlan: e.target.value as 'standard' | 'six_month' | 'custom' })}
              className="w-full p-2 border rounded-lg"
            >
              <option value="standard">Standard (20 weeks)</option>
              <option value="six_month">6 Months (24 weeks)</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Initial Payment (₦) - Optional</Label>
            <Input
              type="number"
              placeholder="e.g., 10000"
              value={customPricing.initialPayment}
              onChange={(e) => setCustomPricing({ ...customPricing, initialPayment: e.target.value })}
            />
            <p className="text-xs text-gray-500">This will be deducted from the total price</p>
          </div>
          {customPricing.paymentPlan === 'custom' && (
            <>
              <div className="space-y-2">
                <Label>Custom Price (₦)</Label>
                <Input
                  type="number"
                  placeholder="Enter custom price"
                  value={customPricing.customPrice}
                  onChange={(e) => setCustomPricing({ ...customPricing, customPrice: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Custom Weekly Payment (₦)</Label>
                <Input
                  type="number"
                  placeholder="Enter weekly amount"
                  value={customPricing.customWeeklyPayment}
                  onChange={(e) => setCustomPricing({ ...customPricing, customWeeklyPayment: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Custom Total Weeks</Label>
                <Input
                  type="number"
                  placeholder="Enter number of weeks"
                  value={customPricing.customTotalWeeks}
                  onChange={(e) => setCustomPricing({ ...customPricing, customTotalWeeks: e.target.value })}
                />
              </div>
            </>
          )}
          <Button
            onClick={handleAssignBackpack}
            className="w-full bg-gradient-to-r from-amber-500 to-orange-600 text-white"
            disabled={!selectedBackpack || !selectedBarber}
          >
            Assign Backpack
          </Button>
        </div>
      </Modal>

      {/* Assign Coordinator Modal */}
      <Modal isOpen={showAssignCoordinator} onClose={() => setShowAssignCoordinator(false)} title="Assign Coordinator">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Select Coordinator</Label>
            <select 
              value={selectedCoordinator} 
              onChange={(e) => setSelectedCoordinator(e.target.value)}
              className="w-full p-2 border rounded-lg"
            >
              <option value="">Select a coordinator</option>
              {coordinators.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <Button
            onClick={handleAssignCoordinator}
            className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 text-white"
            disabled={!selectedCoordinator || !selectedBarber}
          >
            Assign Coordinator
          </Button>
        </div>
      </Modal>

      {/* Coordinator Payment Modal */}
      <Modal isOpen={showCoordinatorPayment} onClose={() => setShowCoordinatorPayment(false)} title="Coordinator Payment">
        <div className="space-y-4">
          <div className="bg-indigo-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600">Coordinator will pay from their wallet balance</p>
          </div>
          <Button
            onClick={handleCoordinatorPayment}
            className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 text-white"
            disabled={!selectedCoordinator || !selectedBarber}
          >
            Process Payment
          </Button>
        </div>
      </Modal>

      {/* Lump Sum Payment Modal */}
      <Modal isOpen={showLumpSumPayment} onClose={() => setShowLumpSumPayment(false)} title="Lump Sum Payment">
        <div className="space-y-4">
          {selectedBarber && (
            <div className="bg-purple-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600">Remaining Balance</p>
              <p className="text-2xl font-bold text-purple-600">{formatCurrency(getBarberRemainingBalance(selectedBarber))}</p>
            </div>
          )}
          <div className="space-y-2">
            <Label>Payment Amount (₦)</Label>
            <Input
              type="number"
              placeholder="Enter amount"
              value={lumpSumAmount}
              onChange={(e) => setLumpSumAmount(e.target.value)}
            />
          </div>
          <Button
            onClick={handleLumpSumPayment}
            className="w-full bg-gradient-to-r from-purple-500 to-purple-600 text-white"
            disabled={!selectedBarber || !lumpSumAmount || parseInt(lumpSumAmount) <= 0}
          >
            Process Lump Sum Payment
          </Button>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)} title="Confirm Delete">
        <div className="space-y-4">
          <div className="bg-red-50 p-4 rounded-lg border border-red-200">
            <AlertCircle className="h-8 w-8 text-red-500 mb-2" />
            <p className="text-gray-700">
              Are you sure you want to delete <strong>{userToDelete?.name}</strong>?
            </p>
            <p className="text-sm text-gray-500 mt-2">
              {userToDelete?.type === 'barber' 
                ? 'This will remove the barber, their wallet, payment history, and make their backpack available again.'
                : 'This will remove the coordinator and unassign all their barbers.'}
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteConfirm(false);
                setUserToDelete(null);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteUser}
              className="flex-1 bg-red-500 hover:bg-red-600 text-white"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete {userToDelete?.type === 'barber' ? 'Barber' : 'Coordinator'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
