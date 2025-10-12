import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { useFinanceStore } from '../store/useFinanceStore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Account, AccountType, InvestmentAccountType } from '../types';

interface AccountFormData {
  name: string;
  type: AccountType;
  investmentType?: InvestmentAccountType;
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
  
  const investmentTypesList = [
    { value: 'roth-ira', label: 'Roth IRA' },
    { value: 'traditional-ira', label: 'Traditional IRA' },
    { value: '401k', label: '401(k)' },
    { value: '403b', label: '403(b)' },
    { value: '457', label: '457' },
    { value: 'sep-ira', label: 'SEP IRA' },
    { value: 'simple-ira', label: 'SIMPLE IRA' },
    { value: 'brokerage', label: 'Brokerage Account' },
    { value: 'hsa', label: 'Health Savings Account (HSA)' },
    { value: '529', label: '529 College Savings' },
    { value: 'other', label: 'Other Investment Account' }
  ] as const;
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
                investmentType: undefined 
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
              <Label htmlFor="investmentType">Investment Account Type</Label>
              <Select
                value={formData.investmentType}
                onValueChange={value => setFormData(prev => ({ ...prev, investmentType: value as InvestmentAccountType }))}
                required={formData.type === 'investment'}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select investment type" />
                </SelectTrigger>
                <SelectContent>
                  {investmentTypesList.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
            <Label htmlFor="bank">Financial Institution</Label>
            <Input
              id="bank"
              value={formData.bank}
              onChange={e => setFormData(prev => ({ ...prev, bank: e.target.value }))}
              placeholder="Enter bank or institution name"
              required
            />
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
              disabled={formData.type === 'investment' && !formData.investmentType}
            >
              Add Account
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}