import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CreditCard, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { 
  initializePaystackPayment, 
  verifyPaystackTransaction,
  generatePaymentReference,
  nairaToKobo 
} from '@/lib/paystack';
import { depositToWallet, createPayment, createNotification, getRemainingBalance } from '@/lib/dataStore';

interface PaystackPaymentProps {
  onSuccess?: () => void;
}

export function PaystackPayment({ onSuccess }: PaystackPaymentProps) {
  const { user } = useAuth();
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);

  const handleInitializePayment = async () => {
    if (!user || !amount) return;
    
    const paymentAmount = parseInt(amount);
    if (paymentAmount <= 0) {
      setStatus({ type: 'error', message: 'Please enter a valid amount' });
      return;
    }

    setIsLoading(true);
    setStatus({ type: 'info', message: 'Initializing payment...' });

    const reference = generatePaymentReference(user.id);
    
    const result = await initializePaystackPayment({
      email: user.email,
      amount: nairaToKobo(paymentAmount),
      reference,
      metadata: {
        userId: user.id,
        userName: user.name,
        paymentType: 'wallet_deposit',
      },
    });

    if (result.status && result.data?.authorization_url) {
      setPaymentUrl(result.data.authorization_url);
      setStatus({ 
        type: 'info', 
        message: 'Click the button below to complete payment on Paystack' 
      });
      
      // Store reference in localStorage for verification after redirect
      localStorage.setItem('pendingPaystackReference', reference);
      localStorage.setItem('pendingPaystackAmount', paymentAmount.toString());
    } else {
      setStatus({ 
        type: 'error', 
        message: result.message || 'Failed to initialize payment' 
      });
    }
    
    setIsLoading(false);
  };

  const handleVerifyPayment = async () => {
    const reference = localStorage.getItem('pendingPaystackReference');
    const amount = localStorage.getItem('pendingPaystackAmount');
    
    if (!reference || !amount || !user) {
      setStatus({ type: 'error', message: 'No pending payment found' });
      return;
    }

    setIsLoading(true);
    setStatus({ type: 'info', message: 'Verifying payment...' });

    const result = await verifyPaystackTransaction(reference);

    if (result.status && result.data?.status === 'success') {
      // Payment successful - add to wallet
      const paymentAmount = parseInt(amount);
      depositToWallet(user.id, paymentAmount);
      
      // Create payment record
      createPayment({
        id: `paystack_${reference}`,
        userId: user.id,
        backpackId: '',
        amount: paymentAmount,
        type: 'deposit',
        weekNumber: 0,
        status: 'completed',
        description: `Wallet deposit via Paystack (Ref: ${reference})`,
        createdAt: new Date().toISOString(),
        processedAt: new Date().toISOString(),
        isCoordinatorPayment: false,
      });

      // Create notification
      createNotification({
        id: `notif_${Date.now()}`,
        userId: user.id,
        title: 'Paystack Deposit Successful',
        message: `₦${paymentAmount.toLocaleString()} has been added to your wallet via Paystack.`,
        type: 'payment_success',
        read: false,
        createdAt: new Date().toISOString(),
      });

      // Clear pending payment
      localStorage.removeItem('pendingPaystackReference');
      localStorage.removeItem('pendingPaystackAmount');
      
      setStatus({ 
        type: 'success', 
        message: `Payment successful! ₦${paymentAmount.toLocaleString()} added to your wallet.` 
      });
      setAmount('');
      setPaymentUrl(null);
      
      onSuccess?.();
    } else {
      setStatus({ 
        type: 'error', 
        message: 'Payment verification failed. Please try again.' 
      });
    }
    
    setIsLoading(false);
  };

  // Check for pending payment on mount
  useState(() => {
    const pendingRef = localStorage.getItem('pendingPaystackReference');
    if (pendingRef) {
      setStatus({ 
        type: 'info', 
        message: 'You have a pending payment. Click "Verify Payment" to complete.' 
      });
    }
  });

  const remainingBalance = user ? getRemainingBalance(user.id) : 0;

  return (
    <Card className="border-green-100">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-green-600" />
          Pay with Card (Paystack)
        </CardTitle>
        <CardDescription>
          Deposit funds to your wallet using your debit/credit card
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {status && (
          <Alert className={
            status.type === 'success' ? 'bg-green-50 border-green-200' :
            status.type === 'error' ? 'bg-red-50 border-red-200' :
            'bg-blue-50 border-blue-200'
          }>
            <AlertDescription className={
              status.type === 'success' ? 'text-green-700' :
              status.type === 'error' ? 'text-red-700' :
              'text-blue-700'
            }>
              {status.message}
            </AlertDescription>
          </Alert>
        )}

        <div className="bg-green-50 p-4 rounded-lg">
          <p className="text-sm text-gray-600">Remaining Balance</p>
          <p className="text-2xl font-bold text-green-600">
            ₦{remainingBalance.toLocaleString()}
          </p>
        </div>

        {!paymentUrl ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="paystack-amount">Amount (₦)</Label>
              <Input
                id="paystack-amount"
                type="number"
                placeholder="Enter amount to deposit"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="100"
              />
              <p className="text-xs text-gray-500">Minimum: ₦100</p>
            </div>

            <Button
              onClick={handleInitializePayment}
              disabled={isLoading || !amount || parseInt(amount) < 100}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4 mr-2" />
                  Pay with Card
                </>
              )}
            </Button>
          </>
        ) : (
          <div className="space-y-3">
            <Badge className="bg-amber-100 text-amber-700">
              <AlertCircle className="h-3 w-3 mr-1" />
              Payment Pending
            </Badge>
            
            <a
              href={paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full"
            >
              <Button className="w-full bg-green-600 hover:bg-green-700 text-white">
                <CreditCard className="h-4 w-4 mr-2" />
                Complete Payment on Paystack
              </Button>
            </a>

            <Button
              onClick={handleVerifyPayment}
              variant="outline"
              disabled={isLoading}
              className="w-full border-green-200"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  I've Completed Payment - Verify
                </>
              )}
            </Button>

            <Button
              onClick={() => {
                setPaymentUrl(null);
                setStatus(null);
              }}
              variant="ghost"
              className="w-full"
            >
              Cancel
            </Button>
          </div>
        )}

        <div className="text-xs text-gray-500 text-center">
          <p>Powered by Paystack</p>
          <p>Your card details are secure and encrypted</p>
        </div>
      </CardContent>
    </Card>
  );
}
