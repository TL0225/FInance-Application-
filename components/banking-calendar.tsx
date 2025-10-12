import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import { Account, Transaction } from "../App";

interface BankingCalendarProps {
  accounts: Account[];
  transactions: Transaction[];
}

export function BankingCalendar({ accounts, transactions }: BankingCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const filteredBills = transactions
    .filter(t => t.type === "bill")
    .sort((a, b) => new Date(a.dueDate || a.date).getTime() - new Date(b.dueDate || b.date).getTime());

  const generateCalendar = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const calendar = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      calendar.push(null);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      calendar.push(day);
    }
    
    return calendar;
  };

  const getBillsForDate = (date: Date, day: number) => {
    const targetDate = new Date(date.getFullYear(), date.getMonth(), day);
    const dateString = targetDate.toISOString().split('T')[0];
    
    return filteredBills.filter(bill => {
      const billDate = bill.dueDate || bill.date;
      const billDateTime = new Date(billDate);
      
      // Check if it's an exact match for the date
      if (billDate === dateString) {
        return true;
      }
      
      // Check if it's a recurring bill that should appear on this date
      if (bill.isRecurring && bill.recurringFrequency) {
        const dayOfMonth = billDateTime.getDate();
        const targetDay = targetDate.getDate();
        
        switch (bill.recurringFrequency) {
          case 'monthly':
            // Show if it's the same day of the month and the bill date is before or equal to target date
            return dayOfMonth === targetDay && billDateTime <= targetDate;
          case 'yearly':
            // Show if it's the same day and month, and the bill year is before or equal to target year
            return (
              billDateTime.getDate() === targetDay &&
              billDateTime.getMonth() === targetDate.getMonth() &&
              billDateTime.getFullYear() <= targetDate.getFullYear()
            );
          case 'weekly':
            // Calculate if this date falls on the same day of week and is within the recurring pattern
            const daysDiff = Math.floor((targetDate.getTime() - billDateTime.getTime()) / (1000 * 60 * 60 * 24));
            return daysDiff >= 0 && daysDiff % 7 === 0;
          default:
            return false;
        }
      }
      
      return false;
    });
  };

  const getBillStatus = (bill: Transaction) => {
    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    const dueDate = new Date(bill.dueDate || bill.date);
    dueDate.setHours(0, 0, 0, 0);
    
    if (bill.type === "bill" && dueDate < currentDate) {
      return "completed";
    }
    return bill.status;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-100 text-green-800";
      case "pending": return "bg-yellow-100 text-yellow-800";
      case "scheduled": return "bg-blue-100 text-blue-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1);
      } else {
        newDate.setMonth(prev.getMonth() + 1);
      }
      return newDate;
    });
  };

  const calendar = generateCalendar(currentDate);
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-500 to-blue-500 bg-clip-text text-transparent text-[24px]">Calendar</h1>
          <p className="text-muted-foreground mt-2">View and manage your upcoming bills</p>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Left Column - Upcoming Bills */}
        <div className="col-span-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarIcon className="w-5 h-5" />
                Upcoming Bills
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {filteredBills.slice(0, 10).map((bill) => {
                  const account = accounts.find(a => a.id === bill.accountId);
                  const status = getBillStatus(bill);
                  
                  return (
                    <TooltipProvider key={bill.id}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="p-3 rounded-lg border bg-card hover:shadow-sm transition-shadow cursor-pointer">
                            <div className="flex items-center justify-between mb-2">
                              <Badge className={`text-xs ${getStatusColor(status)}`}>
                                {status}
                              </Badge>
                              <span className="text-sm font-medium text-muted-foreground">
                                ${Math.abs(bill.amount).toFixed(2)}
                              </span>
                            </div>
                            <h4 className="font-medium">{bill.description}</h4>
                            <div className="text-sm text-muted-foreground space-y-1">
                              <div>Due: {bill.dueDate || bill.date}</div>
                              <div>Account: {account?.name}</div>
                              {bill.isRecurring && (
                                <div className="flex items-center gap-1">
                                  <span>Recurring: {bill.recurringFrequency}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <div className="space-y-1">
                            <div className="font-medium">{bill.description}</div>
                            <div>${Math.abs(bill.amount).toFixed(2)}</div>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  );
                })}
                
                {filteredBills.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No upcoming bills
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Calendar */}
        <div className="col-span-8">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5" />
                  {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                </CardTitle>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigateMonth('prev')}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentDate(new Date())}
                  >
                    Today
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigateMonth('next')}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-1">
                {/* Day headers */}
                {dayNames.map(day => (
                  <div key={day} className="p-3 text-center font-medium text-muted-foreground">
                    {day}
                  </div>
                ))}
                
                {/* Calendar days */}
                {calendar.map((day, index) => (
                  <div
                    key={index}
                    className={`min-h-[120px] p-2 border rounded-lg ${
                      day === null 
                        ? 'bg-muted/20' 
                        : 'bg-card hover:bg-muted/50 transition-colors'
                    }`}
                  >
                    {day && (
                      <>
                        <div className={`text-sm font-medium mb-2 ${
                          day === new Date().getDate() && 
                          currentDate.getMonth() === new Date().getMonth() && 
                          currentDate.getFullYear() === new Date().getFullYear()
                            ? 'text-primary' 
                            : 'text-foreground'
                        }`}>
                          {day}
                        </div>
                        <div className="space-y-1">
                          {getBillsForDate(currentDate, day).slice(0, 3).map((bill, billIndex) => {
                            const status = getBillStatus(bill);
                            return (
                              <TooltipProvider key={`${bill.id}-${billIndex}`}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <div className={`text-xs p-1 rounded cursor-pointer ${getStatusColor(status)}`}>
                                      <div className="truncate font-medium">
                                        {bill.description}
                                      </div>
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <div className="space-y-1">
                                      <div className="font-medium">{bill.description}</div>
                                      <div>${Math.abs(bill.amount).toFixed(2)}</div>
                                      <div>Due: {bill.dueDate || bill.date}</div>
                                      {bill.isRecurring && (
                                        <div>Recurring: {bill.recurringFrequency}</div>
                                      )}
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            );
                          })}
                          {getBillsForDate(currentDate, day).length > 3 && (
                            <div className="text-xs text-muted-foreground p-1">
                              +{getBillsForDate(currentDate, day).length - 3} more
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}