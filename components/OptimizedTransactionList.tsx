import React, { useMemo, useState, useCallback } from 'react';
import { VirtualScrollContainer, useVirtualScrollState } from './VirtualScrollContainer';
import { LazyLoadWrapper } from './LazyLoadWrapper';
import { usePagination, useDebounce } from '../utils/lightweightPerformanceUtils';
import { Card, CardContent } from './ui/card';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Calendar, Search, Filter, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Transaction, Account } from '../types';

interface OptimizedTransactionListProps {
  transactions: Transaction[];
  accounts: Account[];
  onUpdateTransaction?: (transactionId: string, updates: Partial<Transaction>) => void;
  onDeleteTransaction?: (transactionId: string) => void;
  className?: string;
  itemHeight?: number;
  containerHeight?: number;
  enableVirtualScrolling?: boolean;
  enablePagination?: boolean;
  pageSize?: number;
}

const ITEM_HEIGHT = 80;
const CONTAINER_HEIGHT = 600;

export const OptimizedTransactionList: React.FC<OptimizedTransactionListProps> = ({
  transactions = [],
  accounts = [],
  onUpdateTransaction,
  onDeleteTransaction,
  className = '',
  itemHeight = ITEM_HEIGHT,
  containerHeight = CONTAINER_HEIGHT,
  enableVirtualScrolling = true,
  enablePagination = false,
  pageSize = 50
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAccount, setFilterAccount] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'description'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Debounced search to improve performance
  const debouncedSearch = useDebounce((term: string) => {
    setSearchTerm(term);
  }, 300);

  // Memoized filtered and sorted transactions
  const processedTransactions = useMemo(() => {
    let filtered = transactions;

    // Apply search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(transaction =>
        transaction.description.toLowerCase().includes(searchLower) ||
        transaction.category.toLowerCase().includes(searchLower) ||
        transaction.amount.toString().includes(searchTerm)
      );
    }

    // Apply account filter
    if (filterAccount !== 'all') {
      filtered = filtered.filter(transaction => transaction.accountId === filterAccount);
    }

    // Apply category filter
    if (filterCategory !== 'all') {
      filtered = filtered.filter(transaction => transaction.category === filterCategory);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortBy) {
        case 'date':
          aValue = new Date(a.date).getTime();
          bValue = new Date(b.date).getTime();
          break;
        case 'amount':
          aValue = Math.abs(a.amount);
          bValue = Math.abs(b.amount);
          break;
        case 'description':
          aValue = a.description.toLowerCase();
          bValue = b.description.toLowerCase();
          break;
        default:
          aValue = new Date(a.date).getTime();
          bValue = new Date(b.date).getTime();
      }

      if (sortOrder === 'desc') {
        return bValue > aValue ? 1 : bValue < aValue ? -1 : 0;
      } else {
        return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      }
    });

    return filtered;
  }, [transactions, searchTerm, filterAccount, filterCategory, sortBy, sortOrder]);

  // Get unique categories for filter
  const categories = useMemo(() => {
    const uniqueCategories = [...new Set(transactions.map(t => t.category))];
    return uniqueCategories.sort();
  }, [transactions]);

  // Pagination or virtual scrolling
  const pagination = usePagination(processedTransactions, pageSize);
  const virtualScrollState = useVirtualScrollState(processedTransactions, pageSize);

  const displayedTransactions = enablePagination 
    ? pagination.items 
    : (enableVirtualScrolling ? virtualScrollState.items : processedTransactions);

  // Get account name helper
  const getAccountName = useCallback((accountId: string) => {
    const account = accounts.find(a => a.id === accountId);
    return account?.name || 'Unknown Account';
  }, [accounts]);

  // Transaction item renderer
  const renderTransactionItem = useCallback((transaction: Transaction, index: number) => {
    const account = accounts.find(a => a.id === transaction.accountId);
    const isIncome = transaction.amount > 0;
    
    return (
      <LazyLoadWrapper key={transaction.id} className="w-full">
        <Card className="mb-2 hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <h4 className="font-medium truncate">{transaction.description}</h4>
                  <Badge variant={isIncome ? "default" : "secondary"} className="shrink-0">
                    {transaction.category}
                  </Badge>
                </div>
                
                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <span>{getAccountName(transaction.accountId)}</span>
                  <span className="flex items-center">
                    <Calendar className="w-3 h-3 mr-1" />
                    {new Date(transaction.date).toLocaleDateString()}
                  </span>
                </div>
              </div>
              
              <div className="text-right">
                <div className={`font-semibold ${isIncome ? 'text-green-600' : 'text-red-600'}`}>
                  {isIncome ? '+' : '-'}${Math.abs(transaction.amount).toLocaleString()}
                </div>
                
                {/* Action buttons */}
                <div className="flex space-x-1 mt-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onUpdateTransaction?.(transaction.id, {})}
                    className="h-6 px-2 text-xs"
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDeleteTransaction?.(transaction.id)}
                    className="h-6 px-2 text-xs text-red-600"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </LazyLoadWrapper>
    );
  }, [accounts, getAccountName, onUpdateTransaction, onDeleteTransaction]);

  // Key extractor for virtual scrolling
  const keyExtractor = useCallback((transaction: Transaction, index: number) => {
    return transaction.id;
  }, []);

  const handleSortToggle = useCallback(() => {
    setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
  }, []);

  const EmptyState = () => (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="text-4xl mb-4">📝</div>
      <h3 className="text-lg font-medium mb-2">No transactions found</h3>
      <p className="text-muted-foreground text-center">
        {searchTerm || filterAccount !== 'all' || filterCategory !== 'all'
          ? 'Try adjusting your filters to see more results.'
          : 'Start by adding your first transaction.'
        }
      </p>
    </div>
  );

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Filters and Search */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search transactions..."
                onChange={(e) => debouncedSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {/* Account Filter */}
          <Select value={filterAccount} onValueChange={setFilterAccount}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="All Accounts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Accounts</SelectItem>
              {accounts.map(account => (
                <SelectItem key={account.id} value={account.id}>
                  {account.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Category Filter */}
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map(category => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Sort and Stats */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Date</SelectItem>
                <SelectItem value="amount">Amount</SelectItem>
                <SelectItem value="description">Description</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" size="sm" onClick={handleSortToggle}>
              <ArrowUpDown className="w-4 h-4 mr-1" />
              {sortOrder === 'desc' ? 'Desc' : 'Asc'}
            </Button>
          </div>

          <div className="text-sm text-muted-foreground">
            {processedTransactions.length} transaction{processedTransactions.length !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {/* Transaction List */}
      {processedTransactions.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {enableVirtualScrolling && !enablePagination ? (
            <VirtualScrollContainer
              items={processedTransactions}
              itemHeight={itemHeight}
              containerHeight={containerHeight}
              renderItem={renderTransactionItem}
              keyExtractor={keyExtractor}
              className="border rounded-lg"
              onLoadMore={virtualScrollState.loadMore}
              hasMore={virtualScrollState.hasMore}
              loading={virtualScrollState.loading}
              emptyState={<EmptyState />}
            />
          ) : (
            <div className="space-y-2">
              {displayedTransactions.map((transaction, index) => 
                renderTransactionItem(transaction, index)
              )}
            </div>
          )}

          {/* Pagination Controls */}
          {enablePagination && !enableVirtualScrolling && (
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Showing {((pagination.currentPage - 1) * pageSize) + 1} to{' '}
                {Math.min(pagination.currentPage * pageSize, processedTransactions.length)} of{' '}
                {processedTransactions.length} transactions
              </div>

              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={pagination.prevPage}
                  disabled={!pagination.hasPrev}
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </Button>

                <span className="text-sm">
                  Page {pagination.currentPage} of {pagination.totalPages}
                </span>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={pagination.nextPage}
                  disabled={!pagination.hasNext}
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default OptimizedTransactionList;