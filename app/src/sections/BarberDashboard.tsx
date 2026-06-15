import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useWallet } from '@/hooks/useWallet';
import { PaystackPayment } from './PaystackPayment';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Wallet, 
  Calendar, 
  History, 
  Bell, 
  Sun, 
  CheckCircle, 
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  CreditCard,
  DollarSign,
  Package,
  UserCog,
  Calculator,
  TrendingUp,
  Sparkles
} from 'lucide-react';
import { getBackpacksByBarber, getSchedulesByUserId, getBarberStats } from '@/lib/dataStore';
import type { SolarBackpack, RepaymentSchedule } from '@/types';

export function BarberDashboard() {
  const { user } = useAuth();
  const { 
    wallet, 
    payments, 
    notifications, 
    unreadCount, 
    coordinatorName,
    remainingBalance,
    flexibleOptions,
    deposit, 
    makePayment, 
    makeFlexiblePayment,
    refreshData,
    markAsRead 
  } = useWallet();
  const [backpack, setBackpack] = useState<SolarBackpack | null>(null);
  const [schedules, setSchedules] = useState<RepaymentSchedule[]>([]);
  const [stats, setStats] = useState<ReturnType<typeof getBarberStats>>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [lumpSumAmount, setLumpSumAmount] = useState('');
  const [showDepositDialog, setShowDepositDialog] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (user) {
      const bp = getBackpacksByBarber(user.id)[0] || null;
      const sched = getSchedulesByUserId(user.id);
      const st = getBarberStats(user.id);
      setBackpack(bp);
      setSchedules(sched);
      setStats(st);
    }
  }, [user, wallet, payments]);

  const handleDeposit = () => {
    const amount = parseInt(depositAmount);
    if (amount > 0) {
      deposit(amount);
      setDepositAmount('');
      setShowDepositDialog(false);
    }
  };

  const handleMakePayment = () => {
    const result = makePayment();
    if (result.success) {
      setPaymentStatus({ type: 'success', message: result.message });
    } else {
      setPaymentStatus({ type: 'error', message: result.message });
    }
    setTimeout(() => setPaymentStatus(null), 5000);
  };

  const handleLumpSumPayment = () => {
    const amount = parseInt(lumpSumAmount);
    if (amount > 0) {
      const result = makeFlexiblePayment(amount);
      if (result.success) {
        setPaymentStatus({ type: 'success', message: result.message });
        setLumpSumAmount('');
      } else {
        setPaymentStatus({ type: 'error', message: result.message });
      }
    }
    setTimeout(() => setPaymentStatus(null), 5000);
  };

  const handleQuickPayment = (amount: number) => {
    const result = makeFlexiblePayment(amount);
    if (result.success) {
      setPaymentStatus({ type: 'success', message: result.message });
    } else {
      setPaymentStatus({ type: 'error', message: result.message });
    }
    setTimeout(() => setPaymentStatus(null), 5000);
  };

  const nextPayment = schedules.find(s => s.status === 'pending');
  const overduePayments = schedules.filter(s => s.status === 'overdue');
  const completedPayments = schedules.filter(s => s.status === 'paid').length;
  const progress = backpack ? (completedPayments / (backpack.customTotalWeeks || backpack.totalWeeks)) * 100 : 0;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-NG', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount: number) => {
    return `₦${amount.toLocaleString()}`;
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome, {user?.name.split(' ')[0]}!</h1>
          <p className="text-gray-500">Here's your payment overview</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={showNotifications} onOpenChange={setShowNotifications}>
            <DialogTrigger asChild>
              <Button variant="outline" className="relative border-amber-200 hover:bg-amber-50">
                <Bell className="h-4 w-4 mr-2" />
                Notifications
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Notifications</DialogTitle>
                <DialogDescription>Your recent notifications</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="text-center text-gray-500 py-4">No notifications</p>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`p-3 rounded-lg border ${
                        notif.read ? 'bg-gray-50 border-gray-100' : 'bg-amber-50 border-amber-200'
                      }`}
                      onClick={() => markAsRead(notif.id)}
                    >
                      <div className="flex items-start gap-3">
                        {notif.type === 'payment_success' && <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />}
                        {notif.type === 'payment_failed' && <AlertCircle className="h-5 w-5 text-red-500 mt-0.5" />}
                        {notif.type === 'payment_due' && <Calendar className="h-5 w-5 text-amber-500 mt-0.5" />}
                        {notif.type === 'coordinator_payment' && <UserCog className="h-5 w-5 text-indigo-500 mt-0.5" />}
                        {notif.type === 'system' && <Bell className="h-5 w-5 text-blue-500 mt-0.5" />}
                        <div className="flex-1">
                          <p className="font-medium text-sm text-gray-900">{notif.title}</p>
                          <p className="text-sm text-gray-600">{notif.message}</p>
                          <p className="text-xs text-gray-400 mt-1">
                            {new Date(notif.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Payment Status Alert */}
      {paymentStatus && (
        <Alert className={paymentStatus.type === 'success' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
          <AlertDescription className={paymentStatus.type === 'success' ? 'text-green-700' : 'text-red-700'}>
            {paymentStatus.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-amber-500 to-orange-600 text-white border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-amber-100 text-sm">Wallet Balance</p>
                <p className="text-3xl font-bold">{formatCurrency(wallet?.balance || 0)}</p>
              </div>
              <div className="bg-white/20 p-3 rounded-lg">
                <Wallet className="h-6 w-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Next Payment</p>
                <p className="text-2xl font-bold text-gray-900">
                  {nextPayment ? formatCurrency(nextPayment.amount + (nextPayment.penaltyAmount || 0)) : '₦0'}
                </p>
                {nextPayment && (
                  <p className="text-xs text-gray-500">Due: {formatDate(nextPayment.dueDate)}</p>
                )}
              </div>
              <div className="bg-amber-100 p-3 rounded-lg">
                <Calendar className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Paid</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats?.totalPaid || 0)}</p>
                <p className="text-xs text-gray-500">{completedPayments} weeks completed</p>
              </div>
              <div className="bg-green-100 p-3 rounded-lg">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Remaining</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(remainingBalance)}</p>
                <p className="text-xs text-gray-500">{stats?.weeksRemaining || 0} weeks left</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <DollarSign className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Coordinator Info */}
      {coordinatorName && (
        <Card className="bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-100">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="bg-indigo-100 p-2 rounded-lg">
                <UserCog className="h-5 w-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Your Coordinator</p>
                <p className="font-semibold text-gray-900">{coordinatorName}</p>
                <p className="text-xs text-indigo-600">Your coordinator can make payments on your behalf</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="bg-white border border-amber-100">
          <TabsTrigger value="overview" className="data-[state=active]:bg-amber-50">Overview</TabsTrigger>
          <TabsTrigger value="payments" className="data-[state=active]:bg-amber-50">Payment History</TabsTrigger>
          <TabsTrigger value="schedule" className="data-[state=active]:bg-amber-50">Repayment Schedule</TabsTrigger>
          <TabsTrigger value="flexible" className="data-[state=active]:bg-amber-50">Flexible Payment</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid lg:grid-cols-2 gap-4">
            {/* Backpack Info */}
            <Card className="border-amber-100">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-amber-600" />
                  Your Solar Backpack
                </CardTitle>
              </CardHeader>
              <CardContent>
                {backpack ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="bg-gradient-to-br from-amber-400 to-orange-500 p-4 rounded-xl">
                        <Sun className="h-8 w-8 text-white" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{backpack.model}</p>
                        <p className="text-sm text-gray-500">S/N: {backpack.serialNumber}</p>
                        <div className="flex gap-2 mt-1">
                          <Badge variant="secondary" className="bg-green-100 text-green-700">
                            Active
                          </Badge>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                            {backpack.paymentPlan === 'six_month' ? '6 Months' : 
                             backpack.paymentPlan === 'custom' ? 'Custom' : 'Standard'}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                      <div>
                        <p className="text-sm text-gray-500">Total Price</p>
                        <p className="font-semibold text-gray-900">
                          {backpack.customPrice ? (
                            <>
                              <span className="line-through text-gray-400 text-sm">{formatCurrency(backpack.price)}</span>
                              <span className="ml-2">{formatCurrency(backpack.customPrice)}</span>
                            </>
                          ) : (
                            formatCurrency(backpack.price)
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Weekly Payment</p>
                        <p className="font-semibold text-gray-900">
                          {formatCurrency(backpack.customWeeklyPayment || backpack.weeklyPayment)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Duration</p>
                        <p className="font-semibold text-gray-900">{backpack.customTotalWeeks || backpack.totalWeeks} weeks</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Assigned Date</p>
                        <p className="font-semibold text-gray-900">{formatDate(backpack.assignedDate!)}</p>
                      </div>
                      {backpack.initialPayment ? (
                        <div className="col-span-2">
                          <p className="text-sm text-gray-500">Initial Payment</p>
                          <p className="font-semibold text-green-600">{formatCurrency(backpack.initialPayment)}</p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Package className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>No backpack assigned yet</p>
                    <p className="text-sm">Contact admin to get your solar backpack</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Progress & Actions */}
            <Card className="border-amber-100">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-amber-600" />
                  Payment Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {backpack ? (
                  <>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Repayment Progress</span>
                        <span className="font-medium text-gray-900">{Math.round(progress)}%</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-3">
                        <div 
                          className="bg-gradient-to-r from-amber-500 to-orange-600 h-3 rounded-full transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <p className="text-sm text-gray-500">
                        {completedPayments} of {backpack.customTotalWeeks || backpack.totalWeeks} weeks completed
                      </p>
                    </div>

                    {overduePayments.length > 0 && (
                      <Alert className="bg-red-50 border-red-200">
                        <AlertCircle className="h-4 w-4 text-red-600" />
                        <AlertDescription className="text-red-700">
                          You have {overduePayments.length} overdue payment(s). Please pay immediately.
                        </AlertDescription>
                      </Alert>
                    )}

                    <div className="flex gap-3">
                      <Dialog open={showDepositDialog} onOpenChange={setShowDepositDialog}>
                        <DialogTrigger asChild>
                          <Button variant="outline" className="flex-1 border-amber-200 hover:bg-amber-50">
                            <ArrowDownRight className="h-4 w-4 mr-2" />
                            Deposit
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Deposit to Wallet</DialogTitle>
                            <DialogDescription>
                              Add funds to your wallet for automatic payments
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 pt-4">
                            <div className="space-y-2">
                              <Label htmlFor="amount">Amount (₦)</Label>
                              <Input
                                id="amount"
                                type="number"
                                placeholder="Enter amount"
                                value={depositAmount}
                                onChange={(e) => setDepositAmount(e.target.value)}
                                className="border-gray-200 focus:border-amber-500"
                              />
                            </div>
                            <Button
                              onClick={handleDeposit}
                              className="w-full bg-gradient-to-r from-amber-500 to-orange-600 text-white"
                              disabled={!depositAmount || parseInt(depositAmount) <= 0}
                            >
                              Deposit Funds
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>

                      <Button
                        onClick={handleMakePayment}
                        className="flex-1 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white"
                        disabled={!nextPayment || (wallet?.balance || 0) < (nextPayment.amount + (nextPayment.penaltyAmount || 0))}
                      >
                        <ArrowUpRight className="h-4 w-4 mr-2" />
                        Pay Now
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <p>Payment progress will appear here once you have a backpack assigned.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="payments">
          <Card className="border-amber-100">
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
              <CardDescription>All your wallet transactions</CardDescription>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <History className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No payment history yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {payments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${
                          payment.type === 'deposit' 
                            ? 'bg-green-100' 
                            : payment.type === 'lump_sum'
                            ? 'bg-purple-100'
                            : payment.type === 'initial_payment'
                            ? 'bg-blue-100'
                            : 'bg-amber-100'
                        }`}>
                          {payment.type === 'deposit' && <ArrowDownRight className="h-5 w-5 text-green-600" />}
                          {payment.type === 'lump_sum' && <Calculator className="h-5 w-5 text-purple-600" />}
                          {payment.type === 'initial_payment' && <DollarSign className="h-5 w-5 text-blue-600" />}
                          {payment.type === 'deduction' && <ArrowUpRight className="h-5 w-5 text-amber-600" />}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{payment.description}</p>
                          <p className="text-sm text-gray-500">
                            {formatDate(payment.createdAt)}
                          </p>
                          {payment.isCoordinatorPayment && (
                            <Badge variant="secondary" className="text-xs bg-indigo-100 text-indigo-700 mt-1">
                              Paid by Coordinator
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${
                          payment.type === 'deposit' 
                            ? 'text-green-600' 
                            : payment.type === 'lump_sum'
                            ? 'text-purple-600'
                            : payment.type === 'initial_payment'
                            ? 'text-blue-600'
                            : 'text-amber-600'
                        }`}>
                          {payment.type === 'deposit' ? '+' : '-'}{formatCurrency(payment.amount)}
                        </p>
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${
                            payment.status === 'completed' 
                              ? 'bg-green-100 text-green-700' 
                              : payment.status === 'failed'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {payment.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="schedule">
          <Card className="border-amber-100">
            <CardHeader>
              <CardTitle>Repayment Schedule</CardTitle>
              <CardDescription>Your weekly payment schedule</CardDescription>
            </CardHeader>
            <CardContent>
              {schedules.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No repayment schedule yet</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {schedules.map((schedule) => (
                    <div
                      key={schedule.id}
                      className={`flex items-center justify-between p-4 rounded-lg border ${
                        schedule.status === 'paid'
                          ? 'bg-green-50 border-green-200'
                          : schedule.status === 'overdue'
                          ? 'bg-red-50 border-red-200'
                          : 'bg-white border-gray-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                          schedule.status === 'paid'
                            ? 'bg-green-500 text-white'
                            : schedule.status === 'overdue'
                            ? 'bg-red-500 text-white'
                            : 'bg-gray-200 text-gray-600'
                        }`}>
                          {schedule.weekNumber}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Week {schedule.weekNumber}</p>
                          <p className="text-sm text-gray-500">Due: {formatDate(schedule.dueDate)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">
                            {formatCurrency(schedule.amount + (schedule.penaltyAmount || 0))}
                          </p>
                          {schedule.penaltyAmount ? (
                            <p className="text-xs text-red-600">Includes penalty</p>
                          ) : null}
                        </div>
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
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="flexible">
          <div className="grid lg:grid-cols-3 gap-4">
            {/* Quick Payment Options */}
            <Card className="border-purple-100">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-purple-600" />
                  Quick Payment Options
                </CardTitle>
                <CardDescription>Choose a preset payment amount</CardDescription>
              </CardHeader>
              <CardContent>
                {flexibleOptions.length > 0 ? (
                  <div className="space-y-3">
                    {flexibleOptions.map((option, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-4 bg-purple-50 rounded-lg border border-purple-100 hover:bg-purple-100 transition-colors cursor-pointer"
                        onClick={() => handleQuickPayment(option.amount)}
                      >
                        <div>
                          <p className="font-medium text-gray-900">{option.label}</p>
                          <p className="text-sm text-gray-500">Covers {option.weeksCovered} week{option.weeksCovered > 1 ? 's' : ''}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-bold text-purple-600">{formatCurrency(option.amount)}</p>
                          <Button size="sm" className="bg-purple-500 hover:bg-purple-600 text-white mt-1">
                            Pay Now
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <CheckCircle className="h-12 w-12 mx-auto mb-3 text-green-300" />
                    <p>All payments completed!</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Custom Lump Sum */}
            <Card className="border-purple-100">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-purple-600" />
                  Custom Lump Sum
                </CardTitle>
                <CardDescription>Pay any amount you choose</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-purple-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">Remaining Balance</p>
                  <p className="text-3xl font-bold text-purple-600">{formatCurrency(remainingBalance)}</p>
                </div>
                
                <div className="space-y-2">
                  <Label>Enter Amount (₦)</Label>
                  <Input
                    type="number"
                    placeholder="Enter amount to pay"
                    value={lumpSumAmount}
                    onChange={(e) => setLumpSumAmount(e.target.value)}
                  />
                </div>
                
                <Button
                  onClick={handleLumpSumPayment}
                  className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white"
                  disabled={!lumpSumAmount || parseInt(lumpSumAmount) <= 0 || (wallet?.balance || 0) < parseInt(lumpSumAmount || '0')}
                >
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Make Lump Sum Payment
                </Button>
                
                {(wallet?.balance || 0) < parseInt(lumpSumAmount || '0') && (
                  <p className="text-sm text-red-600 text-center">
                    Insufficient wallet balance. Please deposit first.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Paystack Payment */}
            <PaystackPayment onSuccess={refreshData} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
