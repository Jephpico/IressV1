import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft, Lock, Mail, Smartphone, CheckCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import { sendOTP, verifyOTP, resetPassword } from '@/lib/otpService';

interface PasswordResetProps {
  onBack: () => void;
}

export function PasswordReset({ onBack }: PasswordResetProps) {
  const [step, setStep] = useState<'email' | 'otp' | 'password'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [demoOtp, setDemoOtp] = useState<string | null>(null);

  const handleSendOTP = async () => {
    if (!email) {
      setStatus({ type: 'error', message: 'Please enter your email address' });
      return;
    }

    setIsLoading(true);
    setStatus({ type: 'info', message: 'Sending OTP...' });

    const result = await sendOTP(email);
    
    if (result.success) {
      setStatus({ type: 'success', message: result.message });
      setDemoOtp(result.otp || null); // For demo only - remove in production
      setStep('otp');
    } else {
      setStatus({ type: 'error', message: result.message });
    }
    
    setIsLoading(false);
  };

  const handleVerifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      setStatus({ type: 'error', message: 'Please enter a valid 6-digit OTP' });
      return;
    }

    setIsLoading(true);
    
    const result = verifyOTP(email, otp);
    
    if (result.success) {
      setStatus(null);
      setStep('password');
    } else {
      setStatus({ type: 'error', message: result.message });
    }
    
    setIsLoading(false);
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      setStatus({ type: 'error', message: 'Password must be at least 6 characters' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus({ type: 'error', message: 'Passwords do not match' });
      return;
    }

    setIsLoading(true);
    
    const result = resetPassword(email, otp, newPassword);
    
    if (result.success) {
      setStatus({ type: 'success', message: 'Password reset successful! You can now login with your new password.' });
      setTimeout(() => {
        onBack();
      }, 2000);
    } else {
      setStatus({ type: 'error', message: result.message });
    }
    
    setIsLoading(false);
  };

  const resendOTP = async () => {
    setOtp('');
    await handleSendOTP();
  };

  return (
    <Card className="border-amber-100 shadow-lg w-full">
      <CardHeader className="space-y-1">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="p-0 h-auto"
          >
            <ArrowLeft className="h-5 w-5 text-gray-500" />
          </Button>
          <CardTitle className="text-xl text-gray-900">Reset Password</CardTitle>
        </div>
        <CardDescription className="text-center text-gray-500">
          {step === 'email' && 'Enter your email to receive an OTP'}
          {step === 'otp' && 'Enter the 6-digit code sent to your phone'}
          {step === 'password' && 'Create a new password'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {status && (
          <Alert className={
            status.type === 'success' ? 'bg-green-50 border-green-200 mb-4' :
            status.type === 'error' ? 'bg-red-50 border-red-200 mb-4' :
            'bg-blue-50 border-blue-200 mb-4'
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

        {/* Demo OTP Display - Remove in production */}
        {demoOtp && step === 'otp' && (
          <Alert className="bg-amber-50 border-amber-200 mb-4">
            <AlertDescription className="text-amber-700">
              <strong>Demo Mode:</strong> Your OTP is <strong>{demoOtp}</strong>
              <br />
              <span className="text-sm">(In production, this will be sent via SMS)</span>
            </AlertDescription>
          </Alert>
        )}

        {step === 'email' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reset-email" className="text-gray-700">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="reset-email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 border-gray-200 focus:border-amber-500"
                />
              </div>
            </div>

            <Button
              onClick={handleSendOTP}
              disabled={isLoading || !email}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Smartphone className="h-4 w-4 mr-2" />
                  Send OTP
                </>
              )}
            </Button>
          </div>
        )}

        {step === 'otp' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="otp" className="text-gray-700">Enter OTP</Label>
              <Input
                id="otp"
                type="text"
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
                className="text-center text-2xl tracking-widest border-gray-200 focus:border-amber-500"
              />
              <p className="text-xs text-gray-500 text-center">
                OTP sent to phone registered with {email}
              </p>
            </div>

            <Button
              onClick={handleVerifyOTP}
              disabled={isLoading || otp.length !== 6}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Verify OTP
                </>
              )}
            </Button>

            <div className="text-center">
              <button
                onClick={resendOTP}
                disabled={isLoading}
                className="text-sm text-amber-600 hover:text-amber-700 disabled:text-gray-400"
              >
                Didn't receive OTP? Resend
              </button>
            </div>
          </div>
        )}

        {step === 'password' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password" className="text-gray-700">New Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="pl-10 pr-10 border-gray-200 focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password" className="text-gray-700">Confirm Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-10 border-gray-200 focus:border-amber-500"
                />
              </div>
            </div>

            <Button
              onClick={handleResetPassword}
              disabled={isLoading || !newPassword || !confirmPassword}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Resetting...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 mr-2" />
                  Reset Password
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
