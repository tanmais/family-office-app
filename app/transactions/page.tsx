'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiQuery, buildParams } from '@/lib/api';
import { Transaction, Portfolio, Security, TransactionType } from '@/types';
import { toast } from 'sonner';
import { Pencil, Trash2, Plus, X } from 'lucide-react';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [securities, setSecurities] = useState<Security[]>([]);
  const [transactionTypes, setTransactionTypes] = useState<TransactionType[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  // Filters
  const [filters, setFilters] = useState({
    portfolio_id: '',
    security_id: '',
    transaction_type_id: '',
    start_date: '',
    end_date: '',
  });

  // Form data
  const [formData, setFormData] = useState({
    portfolio_id: '',
    security_id: '',
    transaction_type_id: '',
    transaction_date: new Date().toISOString().split('T')[0],
    quantity: '',
    price: '',
    amount: '',
    currency: 'USD',
    notes: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [filters]);

  const loadData = async () => {
    try {
      const [portfoliosResult, securitiesResult, typesResult] = await Promise.all([
        apiQuery<Portfolio>(
          'SELECT id, name FROM collation_storage.portfolios WHERE is_active = true ORDER BY name'
        ),
        apiQuery<Security>(
          'SELECT id, name FROM collation_storage.securities WHERE is_active = true ORDER BY name'
        ),
        apiQuery<TransactionType>(
          'SELECT id, code, name FROM collation_storage.transaction_types WHERE is_active = true ORDER BY code'
        ),
      ]);

      if (portfoliosResult.success && portfoliosResult.data) {
        setPortfolios(portfoliosResult.data.rows);
      }
      if (securitiesResult.success && securitiesResult.data) {
        setSecurities(securitiesResult.data.rows);
      }
      if (typesResult.success && typesResult.data) {
        setTransactionTypes(typesResult.data.rows);
      }
    } catch (error) {
      toast.error('Failed to load reference data');
    }
  };

  const loadTransactions = async () => {
    setLoading(true);
    try {
      // Build dynamic WHERE clause
      const whereClauses: string[] = [];
      const params: any[] = [];
      const types: ('integer' | 'date')[] = [];
      let paramIndex = 1;

      if (filters.portfolio_id) {
        whereClauses.push(`t.portfolio_id = $${paramIndex}`);
        params.push(parseInt(filters.portfolio_id));
        types.push('integer');
        paramIndex++;
      }
      if (filters.security_id) {
        whereClauses.push(`t.security_id = $${paramIndex}`);
        params.push(parseInt(filters.security_id));
        types.push('integer');
        paramIndex++;
      }
      if (filters.transaction_type_id) {
        whereClauses.push(`t.transaction_type_id = $${paramIndex}`);
        params.push(parseInt(filters.transaction_type_id));
        types.push('integer');
        paramIndex++;
      }
      if (filters.start_date) {
        whereClauses.push(`t.transaction_date >= $${paramIndex}`);
        params.push(filters.start_date);
        types.push('date');
        paramIndex++;
      }
      if (filters.end_date) {
        whereClauses.push(`t.transaction_date <= $${paramIndex}`);
        params.push(filters.end_date);
        types.push('date');
        paramIndex++;
      }

      const whereClause = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

      const query = `
        SELECT t.*,
          p.name as portfolio_name,
          s.name as security_name,
          tt.code as transaction_type_code,
          tt.name as transaction_type_name
        FROM collation_storage.transactions t
        LEFT JOIN collation_storage.portfolios p ON t.portfolio_id = p.id
        LEFT JOIN collation_storage.securities s ON t.security_id = s.id
        LEFT JOIN collation_storage.transaction_types tt ON t.transaction_type_id = tt.id
        ${whereClause}
        ORDER BY t.transaction_date DESC, t.id DESC
      `;

      const result = await apiQuery<Transaction>(query, buildParams(params, types));

      if (result.success && result.data) {
        setTransactions(result.data.rows);
      } else {
        toast.error('Failed to load transactions');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingTransaction) {
        const query = `
          UPDATE collation_storage.transactions
          SET portfolio_id = $1, security_id = $2, transaction_type_id = $3,
              transaction_date = $4, quantity = $5, price = $6, amount = $7,
              currency = $8, notes = $9, updated_at = CURRENT_TIMESTAMP
          WHERE id = $10
        `;
        const params = buildParams(
          [
            parseInt(formData.portfolio_id),
            parseInt(formData.security_id),
            parseInt(formData.transaction_type_id),
            formData.transaction_date,
            formData.quantity || null,
            formData.price || null,
            parseFloat(formData.amount),
            formData.currency,
            formData.notes || null,
            editingTransaction.id,
          ],
          [
            'integer',
            'integer',
            'integer',
            'date',
            'float',
            'float',
            'float',
            'string',
            'string',
            'integer',
          ]
        );
        const result = await apiQuery(query, params);

        if (result.success) {
          toast.success('Transaction updated successfully');
          loadTransactions();
          closeDialog();
        } else {
          toast.error('Failed to update transaction');
        }
      } else {
        const query = `
          INSERT INTO collation_storage.transactions
          (portfolio_id, security_id, transaction_type_id, transaction_date,
           quantity, price, amount, currency, notes, created_by)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 1)
        `;
        const params = buildParams(
          [
            parseInt(formData.portfolio_id),
            parseInt(formData.security_id),
            parseInt(formData.transaction_type_id),
            formData.transaction_date,
            formData.quantity || null,
            formData.price || null,
            parseFloat(formData.amount),
            formData.currency,
            formData.notes || null,
          ],
          [
            'integer',
            'integer',
            'integer',
            'date',
            'float',
            'float',
            'float',
            'string',
            'string',
          ]
        );
        const result = await apiQuery(query, params);

        if (result.success) {
          toast.success('Transaction created successfully');
          loadTransactions();
          closeDialog();
        } else {
          toast.error('Failed to create transaction');
        }
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this transaction?')) return;

    try {
      const query = 'UPDATE collation_storage.transactions SET is_active = false WHERE id = $1';
      const params = buildParams([id], ['integer']);
      const result = await apiQuery(query, params);

      if (result.success) {
        toast.success('Transaction deleted successfully');
        loadTransactions();
      } else {
        toast.error('Failed to delete transaction');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const openEditDialog = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setFormData({
      portfolio_id: transaction.portfolio_id?.toString() || '',
      security_id: transaction.security_id?.toString() || '',
      transaction_type_id: transaction.transaction_type_id?.toString() || '',
      transaction_date: transaction.transaction_date
        ? new Date(transaction.transaction_date).toISOString().split('T')[0]
        : '',
      quantity: transaction.quantity?.toString() || '',
      price: transaction.price?.toString() || '',
      amount: transaction.amount?.toString() || '',
      currency: transaction.currency || 'USD',
      notes: transaction.notes || '',
    });
    setDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingTransaction(null);
    setFormData({
      portfolio_id: '',
      security_id: '',
      transaction_type_id: '',
      transaction_date: new Date().toISOString().split('T')[0],
      quantity: '',
      price: '',
      amount: '',
      currency: 'USD',
      notes: '',
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingTransaction(null);
    setFormData({
      portfolio_id: '',
      security_id: '',
      transaction_type_id: '',
      transaction_date: new Date().toISOString().split('T')[0],
      quantity: '',
      price: '',
      amount: '',
      currency: 'USD',
      notes: '',
    });
  };

  const clearFilters = () => {
    setFilters({
      portfolio_id: '',
      security_id: '',
      transaction_type_id: '',
      start_date: '',
      end_date: '',
    });
  };

  const hasActiveFilters =
    filters.portfolio_id ||
    filters.security_id ||
    filters.transaction_type_id ||
    filters.start_date ||
    filters.end_date;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Transactions</h1>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Add Transaction
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Filters</CardTitle>
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="space-y-2">
                <Label htmlFor="filter-portfolio">Portfolio</Label>
                <Select
                  id="filter-portfolio"
                  value={filters.portfolio_id}
                  onChange={(e) =>
                    setFilters({ ...filters, portfolio_id: e.target.value })
                  }
                >
                  <option value="">All Portfolios</option>
                  {portfolios.map((portfolio) => (
                    <option key={portfolio.id} value={portfolio.id}>
                      {portfolio.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-security">Security</Label>
                <Select
                  id="filter-security"
                  value={filters.security_id}
                  onChange={(e) =>
                    setFilters({ ...filters, security_id: e.target.value })
                  }
                >
                  <option value="">All Securities</option>
                  {securities.map((security) => (
                    <option key={security.id} value={security.id}>
                      {security.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-type">Transaction Type</Label>
                <Select
                  id="filter-type"
                  value={filters.transaction_type_id}
                  onChange={(e) =>
                    setFilters({ ...filters, transaction_type_id: e.target.value })
                  }
                >
                  <option value="">All Types</option>
                  {transactionTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.code}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-start-date">Start Date</Label>
                <Input
                  id="filter-start-date"
                  type="date"
                  value={filters.start_date}
                  onChange={(e) =>
                    setFilters({ ...filters, start_date: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-end-date">End Date</Label>
                <Input
                  id="filter-end-date"
                  type="date"
                  value={filters.end_date}
                  onChange={(e) =>
                    setFilters({ ...filters, end_date: e.target.value })
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              All Transactions
              {hasActiveFilters && (
                <span className="text-sm font-normal text-gray-500 ml-2">
                  (Filtered)
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center text-gray-500">Loading...</p>
            ) : transactions.length === 0 ? (
              <p className="text-center text-gray-500">
                {hasActiveFilters
                  ? 'No transactions found matching the filters'
                  : 'No transactions found'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Date</th>
                      <th className="text-left p-2">Portfolio</th>
                      <th className="text-left p-2">Security</th>
                      <th className="text-left p-2">Type</th>
                      <th className="text-right p-2">Quantity</th>
                      <th className="text-right p-2">Price</th>
                      <th className="text-right p-2">Amount</th>
                      <th className="text-left p-2">Currency</th>
                      <th className="text-right p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction) => (
                      <tr key={transaction.id} className="border-b hover:bg-gray-50">
                        <td className="p-2">
                          {transaction.transaction_date
                            ? new Date(transaction.transaction_date).toLocaleDateString()
                            : '-'}
                        </td>
                        <td className="p-2">{transaction.portfolio_name || '-'}</td>
                        <td className="p-2">{transaction.security_name || '-'}</td>
                        <td className="p-2">
                          <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                            {transaction.transaction_type_code}
                          </span>
                        </td>
                        <td className="text-right p-2">
                          {transaction.quantity
                            ? Number(transaction.quantity).toLocaleString()
                            : '-'}
                        </td>
                        <td className="text-right p-2">
                          {transaction.price
                            ? Number(transaction.price).toFixed(2)
                            : '-'}
                        </td>
                        <td className="text-right p-2 font-medium">
                          {Number(transaction.amount || 0).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="p-2">{transaction.currency}</td>
                        <td className="p-2 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDialog(transaction)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(transaction.id)}
                            >
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent onClose={closeDialog}>
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>
                {editingTransaction ? 'Edit Transaction' : 'Create Transaction'}
              </DialogTitle>
              <DialogDescription>
                {editingTransaction
                  ? 'Update the transaction information below'
                  : 'Add a new transaction to the system'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 p-6">
              <div className="space-y-2">
                <Label htmlFor="portfolio_id">Portfolio *</Label>
                <Select
                  id="portfolio_id"
                  value={formData.portfolio_id}
                  onChange={(e) =>
                    setFormData({ ...formData, portfolio_id: e.target.value })
                  }
                  required
                >
                  <option value="">Select a portfolio...</option>
                  {portfolios.map((portfolio) => (
                    <option key={portfolio.id} value={portfolio.id}>
                      {portfolio.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="security_id">Security *</Label>
                <Select
                  id="security_id"
                  value={formData.security_id}
                  onChange={(e) =>
                    setFormData({ ...formData, security_id: e.target.value })
                  }
                  required
                >
                  <option value="">Select a security...</option>
                  {securities.map((security) => (
                    <option key={security.id} value={security.id}>
                      {security.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="transaction_type_id">Transaction Type *</Label>
                <Select
                  id="transaction_type_id"
                  value={formData.transaction_type_id}
                  onChange={(e) =>
                    setFormData({ ...formData, transaction_type_id: e.target.value })
                  }
                  required
                >
                  <option value="">Select a type...</option>
                  {transactionTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.code} - {type.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="transaction_date">Transaction Date *</Label>
                <Input
                  id="transaction_date"
                  type="date"
                  value={formData.transaction_date}
                  onChange={(e) =>
                    setFormData({ ...formData, transaction_date: e.target.value })
                  }
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input
                    id="quantity"
                    type="number"
                    step="0.01"
                    value={formData.quantity}
                    onChange={(e) =>
                      setFormData({ ...formData, quantity: e.target.value })
                    }
                    placeholder="Optional"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="price">Price</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({ ...formData, price: e.target.value })
                    }
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Amount *</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData({ ...formData, amount: e.target.value })
                  }
                  placeholder="Transaction amount"
                  required
                />
                <p className="text-xs text-gray-500">
                  Use positive for distributions, negative for calls/commitments
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <Select
                  id="currency"
                  value={formData.currency}
                  onChange={(e) =>
                    setFormData({ ...formData, currency: e.target.value })
                  }
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="JPY">JPY</option>
                  <option value="CHF">CHF</option>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  placeholder="Additional information..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit">
                {editingTransaction ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
