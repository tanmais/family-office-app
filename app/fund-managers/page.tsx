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
import { FundManager } from '@/types';
import { toast } from 'sonner';
import { Pencil, Trash2, Plus } from 'lucide-react';

export default function FundManagersPage() {
  const [fundManagers, setFundManagers] = useState<FundManager[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingManager, setEditingManager] = useState<FundManager | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: '',
    sub_category: '',
    description: '',
    contact_email: '',
    contact_phone: '',
    address: '',
  });

  useEffect(() => {
    loadFundManagers();
  }, []);

  const loadFundManagers = async () => {
    setLoading(true);
    try {
      const result = await apiQuery<FundManager>(
        'SELECT * FROM collation_storage.fund_managers WHERE is_active = true ORDER BY name'
      );

      if (result.success && result.data) {
        setFundManagers(result.data.rows);
      } else {
        toast.error('Failed to load fund managers');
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
      if (editingManager) {
        const query = `
          UPDATE collation_storage.fund_managers
          SET name = $1, type = $2, sub_category = $3, description = $4,
              contact_email = $5, contact_phone = $6, address = $7, updated_at = CURRENT_TIMESTAMP
          WHERE id = $8
        `;
        const params = buildParams(
          [
            formData.name,
            formData.type,
            formData.sub_category,
            formData.description,
            formData.contact_email,
            formData.contact_phone,
            formData.address,
            editingManager.id,
          ],
          ['string', 'string', 'string', 'string', 'string', 'string', 'string', 'integer']
        );
        const result = await apiQuery(query, params);

        if (result.success) {
          toast.success('Fund manager updated successfully');
          loadFundManagers();
          closeDialog();
        } else {
          toast.error('Failed to update fund manager');
        }
      } else {
        const query = `
          INSERT INTO collation_storage.fund_managers
          (name, type, sub_category, description, contact_email, contact_phone, address)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `;
        const params = buildParams(
          [
            formData.name,
            formData.type,
            formData.sub_category,
            formData.description,
            formData.contact_email,
            formData.contact_phone,
            formData.address,
          ],
          ['string', 'string', 'string', 'string', 'string', 'string', 'string']
        );
        const result = await apiQuery(query, params);

        if (result.success) {
          toast.success('Fund manager created successfully');
          loadFundManagers();
          closeDialog();
        } else {
          toast.error('Failed to create fund manager');
        }
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this fund manager?')) return;

    try {
      const query = 'UPDATE collation_storage.fund_managers SET is_active = false WHERE id = $1';
      const params = buildParams([id], ['integer']);
      const result = await apiQuery(query, params);

      if (result.success) {
        toast.success('Fund manager deleted successfully');
        loadFundManagers();
      } else {
        toast.error('Failed to delete fund manager');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const openEditDialog = (manager: FundManager) => {
    setEditingManager(manager);
    setFormData({
      name: manager.name,
      type: manager.type || '',
      sub_category: manager.sub_category || '',
      description: manager.description || '',
      contact_email: manager.contact_email || '',
      contact_phone: manager.contact_phone || '',
      address: manager.address || '',
    });
    setDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingManager(null);
    setFormData({
      name: '',
      type: '',
      sub_category: '',
      description: '',
      contact_email: '',
      contact_phone: '',
      address: '',
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingManager(null);
    setFormData({
      name: '',
      type: '',
      sub_category: '',
      description: '',
      contact_email: '',
      contact_phone: '',
      address: '',
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Fund Managers</h1>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Add Fund Manager
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Fund Managers</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center text-gray-500">Loading...</p>
            ) : fundManagers.length === 0 ? (
              <p className="text-center text-gray-500">No fund managers found</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Name</th>
                      <th className="text-left p-2">Type</th>
                      <th className="text-left p-2">Sub Category</th>
                      <th className="text-left p-2">Contact</th>
                      <th className="text-right p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fundManagers.map((manager) => (
                      <tr key={manager.id} className="border-b hover:bg-gray-50">
                        <td className="p-2 font-medium">{manager.name}</td>
                        <td className="p-2">{manager.type || '-'}</td>
                        <td className="p-2">{manager.sub_category || '-'}</td>
                        <td className="p-2">{manager.contact_email || '-'}</td>
                        <td className="p-2 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDialog(manager)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(manager.id)}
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
                {editingManager ? 'Edit Fund Manager' : 'Create Fund Manager'}
              </DialogTitle>
              <DialogDescription>
                {editingManager
                  ? 'Update the fund manager information below'
                  : 'Add a new fund manager to the system'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 p-6">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Select
                  id="type"
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({ ...formData, type: e.target.value })
                  }
                >
                  <option value="">Select type...</option>
                  <option value="Hedge Fund">Hedge Fund</option>
                  <option value="Private Equity">Private Equity</option>
                  <option value="Venture Capital">Venture Capital</option>
                  <option value="Real Estate">Real Estate</option>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sub_category">Sub Category</Label>
                <Input
                  id="sub_category"
                  value={formData.sub_category}
                  onChange={(e) =>
                    setFormData({ ...formData, sub_category: e.target.value })
                  }
                  placeholder="e.g., Growth Equity, Buyout, etc."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact_email">Contact Email</Label>
                <Input
                  id="contact_email"
                  type="email"
                  value={formData.contact_email}
                  onChange={(e) =>
                    setFormData({ ...formData, contact_email: e.target.value })
                  }
                  placeholder="contact@fundmanager.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact_phone">Contact Phone</Label>
                <Input
                  id="contact_phone"
                  value={formData.contact_phone}
                  onChange={(e) =>
                    setFormData({ ...formData, contact_phone: e.target.value })
                  }
                  placeholder="+1 (555) 123-4567"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  placeholder="Office address"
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
                  placeholder="Additional information about the fund manager..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit">
                {editingManager ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
