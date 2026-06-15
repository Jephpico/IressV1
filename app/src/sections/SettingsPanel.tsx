import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Settings, Percent, Clock, Bell, DollarSign, CheckCircle } from 'lucide-react';
import { getSettings, updateSettings, applyPenalties } from '@/lib/dataStore';
import type { SystemSettings } from '@/types';

export function SettingsPanel() {
  const [settings, setSettings] = useState<SystemSettings>({
    penaltyRate: 5,
    penaltyGraceDays: 3,
    autoDeductEnabled: true,
    reminderDaysBefore: 2,
  });
  const [hasChanges, setHasChanges] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [penaltiesApplied, setPenaltiesApplied] = useState(0);

  useEffect(() => {
    const savedSettings = getSettings();
    setSettings(savedSettings);
  }, []);

  const handleChange = (field: keyof SystemSettings, value: number | boolean) => {
    setSettings((prev: SystemSettings) => ({ ...prev, [field]: value }));
    setHasChanges(true);
    setSaveStatus('idle');
  };

  const handleSave = () => {
    updateSettings(settings);
    setHasChanges(false);
    setSaveStatus('success');
    setTimeout(() => setSaveStatus('idle'), 3000);
  };

  const handleApplyPenalties = () => {
    const total = applyPenalties();
    setPenaltiesApplied(total);
    setTimeout(() => setPenaltiesApplied(0), 5000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">System Settings</h2>
          <p className="text-gray-500">Configure payment rules and penalties</p>
        </div>
        <div className="bg-amber-100 p-3 rounded-lg">
          <Settings className="h-6 w-6 text-amber-600" />
        </div>
      </div>

      {saveStatus === 'success' && (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-700">
            Settings saved successfully!
          </AlertDescription>
        </Alert>
      )}

      {penaltiesApplied > 0 && (
        <Alert className="bg-amber-50 border-amber-200">
          <DollarSign className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-700">
            Applied ₦{penaltiesApplied.toLocaleString()} in penalties to overdue payments.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Penalty Settings */}
        <Card className="border-amber-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Percent className="h-5 w-5 text-amber-600" />
              Late Payment Penalties
            </CardTitle>
            <CardDescription>Configure penalties for overdue payments</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="penaltyRate">Penalty Rate (%)</Label>
              <div className="flex items-center gap-3">
                <Input
                  id="penaltyRate"
                  type="number"
                  min={0}
                  max={100}
                  value={settings.penaltyRate}
                  onChange={(e) => handleChange('penaltyRate', parseInt(e.target.value) || 0)}
                  className="w-24"
                />
                <span className="text-gray-500">% of weekly payment</span>
              </div>
              <p className="text-xs text-gray-500">
                Example: 5% on ₦2,500 = ₦125 penalty
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="graceDays">Grace Period (Days)</Label>
              <div className="flex items-center gap-3">
                <Input
                  id="graceDays"
                  type="number"
                  min={0}
                  max={14}
                  value={settings.penaltyGraceDays}
                  onChange={(e) => handleChange('penaltyGraceDays', parseInt(e.target.value) || 0)}
                  className="w-24"
                />
                <span className="text-gray-500">days after due date</span>
              </div>
              <p className="text-xs text-gray-500">
                Penalty applies after this grace period
              </p>
            </div>

            <Button
              onClick={handleApplyPenalties}
              variant="outline"
              className="w-full border-amber-200 hover:bg-amber-50"
            >
              <DollarSign className="h-4 w-4 mr-2" />
              Apply Penalties to Overdue Payments
            </Button>
          </CardContent>
        </Card>

        {/* Auto-Deduction Settings */}
        <Card className="border-amber-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-600" />
              Auto-Deduction
            </CardTitle>
            <CardDescription>Configure automatic payment processing</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900">Enable Auto-Deduction</p>
                <p className="text-sm text-gray-500">Automatically deduct payments on due date</p>
              </div>
              <Switch
                checked={settings.autoDeductEnabled}
                onCheckedChange={(checked) => handleChange('autoDeductEnabled', checked)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reminderDays">Reminder Before Due Date</Label>
              <div className="flex items-center gap-3">
                <Input
                  id="reminderDays"
                  type="number"
                  min={1}
                  max={7}
                  value={settings.reminderDaysBefore}
                  onChange={(e) => handleChange('reminderDaysBefore', parseInt(e.target.value) || 1)}
                  className="w-24"
                />
                <span className="text-gray-500">days before</span>
              </div>
              <p className="text-xs text-gray-500">
                Send reminder notifications before payment is due
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card className="border-amber-100 md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-amber-600" />
              Current Configuration Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Penalty Rate</p>
                <p className="text-2xl font-bold text-gray-900">{settings.penaltyRate}%</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Grace Period</p>
                <p className="text-2xl font-bold text-gray-900">{settings.penaltyGraceDays} days</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Auto-Deduction</p>
                <p className="text-lg font-bold text-gray-900">
                  {settings.autoDeductEnabled ? 'Enabled' : 'Disabled'}
                </p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Reminder</p>
                <p className="text-2xl font-bold text-gray-900">{settings.reminderDaysBefore} days</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={!hasChanges}
          className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white"
        >
          <CheckCircle className="h-4 w-4 mr-2" />
          Save Changes
        </Button>
      </div>
    </div>
  );
}
