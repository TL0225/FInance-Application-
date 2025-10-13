import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { useFinanceStore } from '../store/useFinanceStore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { AccountType, INVESTMENT_SUBTYPES } from '../types';
import { SUPPORTED_BROKERAGES } from '../types';

interface AccountFormData {
  name: string;
  type: AccountType;
  investmentSubtype?: string;
  balance: string;
  currency: string;
  description: string;
  bank: string;
}

export function AddAccountDialog({ 
  isOpen, 
  onClose 
}: { 
  isOpen: boolean; 
  onClose: () => void;
}) {
  const { addAccount } = useFinanceStore();
  
  const [formData, setFormData] = useState<AccountFormData>({
    name: '',
    type: 'checking',
    balance: '',
    currency: 'USD',
    description: '',
    bank: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const accountData = {
      ...formData,
      balance: parseFloat(formData.balance) || 0,
      createdDate: new Date().toISOString()
    };
    addAccount(accountData);
    onClose();
    // Reset form
    setFormData({
      name: '',
      type: 'checking',
      balance: '',
      currency: 'USD',
      description: '',
      bank: ''
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Account</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Account Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Main Checking"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="type">Account Type</Label>
            <Select 
              value={formData.type}
              onValueChange={value => setFormData(prev => ({ 
                ...prev, 
                type: value as AccountType, 
                investmentSubtype: undefined 
              }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select account type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="checking">Checking</SelectItem>
                <SelectItem value="savings">Savings</SelectItem>
                <SelectItem value="credit">Credit Card</SelectItem>
                <SelectItem value="investment">Investment</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {formData.type === 'investment' && (
            <div className="space-y-2">
              <Label htmlFor="investmentSubtype">Investment Account Type *</Label>
              <Select
                value={formData.investmentSubtype}
                onValueChange={value => setFormData(prev => ({ ...prev, investmentSubtype: value }))}
                required={formData.type === 'investment'}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select investment type" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {INVESTMENT_SUBTYPES.map(type => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Select the specific type of investment account
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="balance">Initial Balance</Label>
            <Input
              id="balance"
              type="number"
              step="0.01"
              value={formData.balance}
              onChange={e => setFormData(prev => ({ ...prev, balance: e.target.value }))}
              placeholder="0.00"
              required
            />
          </div>

          <div className="space-y-2">
  <Label htmlFor="bank">
    {formData.type === 'investment' ? 'Brokerage Institution' : 'Financial Institution'}
  </Label>
  
  {formData.type === 'investment' ? (
    <Select
      value={formData.bank}
      onValueChange={(value) => setFormData(prev => ({ ...prev, bank: value }))}
    >
      <SelectTrigger>
        <SelectValue placeholder="Select brokerage" />
      </SelectTrigger>
      <SelectContent>
        {SUPPORTED_BROKERAGES.map((brokerage) => (
          <SelectItem key={brokerage} value={brokerage}>
            {brokerage}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ) : (
    <Input
      id="bank"
      value={formData.bank}
      onChange={e => setFormData(prev => ({ ...prev, bank: e.target.value }))}
      placeholder="Enter bank or institution name"
      required
    />
  )}
</div>





          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Input
              id="description"
              value={formData.description}
              onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Account description..."
            />
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              type="submit"
              disabled={formData.type === 'investment' && !formData.investmentSubtype}
            >
              Add Account
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}