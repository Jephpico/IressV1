import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Wallet, 
  Users, 
  DollarSign, 
  TrendingUp,
  CheckCircle,
  AlertCircle,
  UserCog,
  History,
  Bell,
  ArrowDownRight,
  ArrowUpRight,
  CreditCard
} from 'lucide-react';
import { 
  getWalletByUserId, 
  getBarbersByCoordinator, 
  getPayments, 
  getNotificationsByUserId,
  getUnreadNotificationsCount,
  getCoordinatorStats,
  coordinatorPaysForBarber,
  depositToWallet,
  markNotificationAsRead,
  createNotification,
  getSchedulesByUserId,
} from '@/lib/dataStore';
import type { User, Wallet as WalletType, Payment, Notification, RepaymentSchedule } from '@/types';

export function CoordinatorDashboard() {
  const { user } = useAuth();
  const [wallet, setWallet] = useState<WalletType | null>(null);
  const [members, setMembers] = useState<User[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [depositAmount, setDepositAmount] = useState('');
  const [showDepositDialog, setShowDepositDialog] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedMember, setSelectedMember] = useState<User | null>(null);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [stats, setStats] = useState<{ totalMembers: number; totalPaidForMembers: number; totalWalletBalance: number } | null>(null);

  useEffect(() => {
    if (user) {
      refreshData();
    }
  }, [user]);

  const refreshData = () => {
    if (!user) return;
    
    const w = getWalletByUserId(user.id);
    const m = getBarbersByCoordinator(user.id);
    const allPayments = getPayments();
    const coordinatorPayments = allPayments.filter(p => p.paidByCoordinatorId === user.id);
    const n = getNotificationsByUserId(user.id);
    const u = getUnreadNotificationsCount(user.id);
    const s = getCoordinatorStats(user.id);
    
    setWallet(w || null);
    setMembers(m);
    setPayments(coordinatorPayments);
    setNotifications(n);
    setUnreadCount(u);
    setStats(s);
  };

  const handleDeposit = () => {
    const amount = parseInt(depositAmount);
    if (amount > 0 && user) {
      depositToWallet(user.id, amount);
      setDepositAmount('');
      setShowDepositDialog(false);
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
  };

  const handlePayForMember = () => {
    if (!user || !selectedMember) return;
    
    const result = coordinatorPaysForBarber(user.id, selectedMember.id);
    if (result.success) {
      setPaymentStatus({ type: 'success', message: result.message });
      setShowPaymentDialog(false);
      setSelectedMember(null);
      refreshData();
    } else {
      setPaymentStatus({ type: 'error', message: result.message });
    }
    setTimeout(() => setPaymentStatus(null), 5000);
  };

  const getMemberSchedules = (memberId: string): RepaymentSchedule[] => {
    return getSchedulesByUserId(memberId).filter(s => s.status === 'pending' || s.status === 'overdue');
  };

  const formatCurrency = (amount: number) => `₦${amount.toLocaleString()}`;
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-NG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const pendingPaymentsForMembers = members.reduce((total, member) => {
    const schedules = getMemberSchedules(member.id);
    return total + schedules.length;
  }, 0);

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome, {user?.name.split(' ')[0]}!</h1>
          <p className="text-gray-500">Manage your members and their payments</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={showNotifications} onOpenChange={setShowNotifications}>
            <DialogTrigger asChild>
              <Button variant="outline" className="relative border-indigo-200 hover:bg-indigo-50">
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
                        notif.read ? 'bg-gray-50 border-gray-100' : 'bg-indigo-50 border-indigo-200'
                      }`}
                      onClick={() => {
                        markNotificationAsRead(notif.id);
                        refreshData();
                      }}
                    >
                      <div className="flex items-start gap-3">
                        {notif.type === 'payment_success' && <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />}
                        {notif.type === 'payment_failed' && <AlertCircle className="h-5 w-5 text-red-500 mt-0.5" />}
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
        <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-indigo-100 text-sm">Wallet Balance</p>
                <p className="text-3xl font-bold">{formatCurrency(wallet?.balance || 0)}</p>
              </div>
              <div className="bg-white/20 p-3 rounded-lg">
                <Wallet className="h-6 w-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-indigo-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Members</p>
                <p className="text-3xl font-bold text-gray-900">{stats?.totalMembers || 0}</p>
              </div>
              <div className="bg-indigo-100 p-3 rounded-lg">
                <Users className="h-6 w-6 text-indigo-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-indigo-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Paid for Members</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(stats?.totalPaidForMembers || 0)}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-lg">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-indigo-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Pending Payments</p>
                <p className="text-3xl font-bold text-amber-600">{pendingPaymentsForMembers}</p>
              </div>
              <div className="bg-amber-100 p-3 rounded-lg">
                <CreditCard className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="members" className="space-y-4">
        <TabsList className="bg-white border border-indigo-100">
          <TabsTrigger value="members" className="data-[state=active]:bg-indigo-50">My Members</TabsTrigger>
          <TabsTrigger value="payments" className="data-[state=active]:bg-indigo-50">Payment History</TabsTrigger>
        </TabsList>

        <TabsContent value="members" className="space-y-4">
          <Card className="border-indigo-100">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <CardTitle>Assigned Members</CardTitle>
                <Dialog open={showDepositDialog} onOpenChange={setShowDepositDialog}>
                  <Button 
                    variant="outline" 
                    onClick={() => setShowDepositDialog(true)}
                    className="border-indigo-200"
                  >
                    <ArrowDownRight className="h-4 w-4 mr-2" />
                    Deposit to Wallet
                  </Button>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {members.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No members assigned yet</p>
                  <p className="text-sm">Contact admin to have members assigned to you</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {members.map((member) => {
                    const memberSchedules = getMemberSchedules(member.id);
                    const nextPayment = memberSchedules[0];
                    return (
                      <Card key={member.id} className="border-gray-200">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="bg-amber-100 p-2 rounded-lg">
                              <UserCog className="h-5 w-5 text-amber-600" />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{member.name}</p>
                              <p className="text-sm text-gray-500">{member.email}</p>
                            </div>
                          </div>
                          
                          <div className="space-y-2 mb-4">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-500">Pending Payments:</span>
                              <span className="font-medium">{memberSchedules.length}</span>
                            </div>
                            {nextPayment && (
                              <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Next Payment:</span>
                                <span className="font-medium text-amber-600">
                                  {formatCurrency(nextPayment.amount + (nextPayment.penaltyAmount || 0))}
                                </span>
                              </div>
                            )}
                          </div>
                          
                          <Button
                            onClick={() => {
                              setSelectedMember(member);
                              setShowPaymentDialog(true);
                            }}
                            disabled={memberSchedules.length === 0}
                            className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white"
                          >
                            <DollarSign className="h-4 w-4 mr-2" />
                            Pay for Member
                          </Button>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card className="border-indigo-100">
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
              <CardDescription>Payments you've made for your members</CardDescription>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <History className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No payment history yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {payments.map((payment) => {
                    const member = members.find(m => m.id === payment.userId);
                    return (
                      <div
                        key={payment.id}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className="bg-indigo-100 p-2 rounded-lg">
                            <ArrowUpRight className="h-5 w-5 text-indigo-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{payment.description}</p>
                            <p className="text-sm text-gray-500">
                              For: {member?.name} • {formatDate(payment.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-indigo-600">
                            -{formatCurrency(payment.amount)}
                          </p>
                          <Badge 
                            variant="secondary" 
                            className="text-xs bg-green-100 text-green-700"
                          >
                            {payment.status}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Deposit Dialog */}
      <Dialog open={showDepositDialog} onOpenChange={setShowDepositDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deposit to Wallet</DialogTitle>
            <DialogDescription>Add funds to your coordinator wallet</DialogDescription>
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
              />
            </div>
            <Button
              onClick={handleDeposit}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white"
              disabled={!depositAmount || parseInt(depositAmount) <= 0}
            >
              Deposit Funds
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Payment</DialogTitle>
            <DialogDescription>
              Pay on behalf of {selectedMember?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            {selectedMember && (
              <div className="bg-indigo-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Your Wallet Balance</p>
                <p className="text-2xl font-bold text-indigo-600">{formatCurrency(wallet?.balance || 0)}</p>
              </div>
            )}
            <p className="text-sm text-gray-500">
              This will deduct the next scheduled payment amount from your wallet and credit it to {selectedMember?.name}'s account.
            </p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowPaymentDialog(false);
                  setSelectedMember(null);
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handlePayForMember}
                className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 text-white"
              >
                Confirm Payment
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
