'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { TransactionType } from '@/types';
import { toast } from 'sonner';
import { Pencil, Plus } from 'lucide-react';

export default function TransactionTypesPage() {
  const [transactionTypes, setTransactionTypes] = useState<TransactionType[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<TransactionType | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
  });

  useEffect(() => {
    loadTransactionTypes();
  }, []);

  const loadTransactionTypes = async () => {
    setLoading(true);
    try {
      const result = await apiQuery<TransactionType>(
        'SELECT * FROM collation_storage.transaction_types WHERE is_active = true ORDER BY code'
      );

      if (result.success && result.data) {
        setTransactionTypes(result.data.rows);
      } else {
        toast.error('Failed to load transaction types');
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
      if (editingType) {
        const query = `
          UPDATE collation_storage.transaction_types
          SET code = $1, name = $2, description = $3
          WHERE id = $4
        `;
        const params = buildParams(
          [formData.code.toUpperCase(), formData.name, formData.description, editingType.id],
          ['string', 'string', 'string', 'integer']
        );
        const result = await apiQuery(query, params);

        if (result.success) {
          toast.success('Transaction type updated successfully');
          loadTransactionTypes();
          closeDialog();
        } else {
          toast.error('Failed to update transaction type');
        }
      } else {
        const query = `
          INSERT INTO collation_storage.transaction_types (code, name, description)
          VALUES ($1, $2, $3)
        `;
        const params = buildParams(
          [formData.code.toUpperCase(), formData.name, formData.description],
          ['string', 'string', 'string']
        );
        const result = await apiQuery(query, params);

        if (result.success) {
          toast.success('Transaction type created successfully');
          loadTransactionTypes();
          closeDialog();
        } else {
          toast.error('Failed to create transaction type');
        }
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const openEditDialog = (type: TransactionType) => {
    setEditingType(type);
    setFormData({
      code: type.code,
      name: type.name,
      description: type.description || '',
    });
    setDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingType(null);
    setFormData({ code: '', name: '', description: '' });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingType(null);
    setFormData({ code: '', name: '', description: '' });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Transaction Types</h1>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Add Transaction Type
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Transaction Types</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center text-gray-500">Loading...</p>
            ) : transactionTypes.length === 0 ? (
              <p className="text-center text-gray-500">No transaction types found</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Code</th>
                      <th className="text-left p-2">Name</th>
                      <th className="text-left p-2">Description</th>
                      <th className="text-right p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactionTypes.map((type) => (
                      <tr key={type.id} className="border-b hover:bg-gray-50">
                        <td className="p-2 font-medium font-mono">{type.code}</td>
                        <td className="p-2">{type.name}</td>
                        <td className="p-2">{type.description || '-'}</td>
                        <td className="p-2 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDialog(type)}
                            >
                              <Pencil className="h-4 w-4" />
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
                {editingType ? 'Edit Transaction Type' : 'Create Transaction Type'}
              </DialogTitle>
              <DialogDescription>
                {editingType
                  ? 'Update the transaction type information below'
                  : 'Add a new transaction type to the system'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 p-6">
              <div className="space-y-2">
                <Label htmlFor="code">Code *</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) =>
                    setFormData({ ...formData, code: e.target.value.toUpperCase() })
                  }
                  placeholder="e.g., COMMITMENT, CAPITAL CALL"
                  className="font-mono"
                  required
                />
                <p className="text-xs text-gray-500">
                  Auto-converted to uppercase
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Full name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Explanation of this transaction type..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit">
                {editingType ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
