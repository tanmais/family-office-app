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
import { Portfolio, Entity } from '@/types';
import { toast } from 'sonner';
import { Pencil, Trash2, Plus } from 'lucide-react';

export default function PortfoliosPage() {
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [entities, setEntitys] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPortfolio, setEditingPortfolio] = useState<Portfolio | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    entity_id: '',
    description: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [portfoliosResult, entitiesResult] = await Promise.all([
        apiQuery<Portfolio>(`
          SELECT p.*, h.name as entity_name
          FROM collation_storage.portfolios p
          LEFT JOIN collation_storage.entities h ON p.entity_id = h.id
          WHERE p.is_active = true
          ORDER BY p.name
        `),
        apiQuery<Entity>(
          'SELECT id, name FROM collation_storage.entities WHERE is_active = true ORDER BY name'
        ),
      ]);

      if (portfoliosResult.success && portfoliosResult.data) {
        setPortfolios(portfoliosResult.data.rows);
      }
      if (entitiesResult.success && entitiesResult.data) {
        setEntitys(entitiesResult.data.rows);
      }
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.entity_id) {
      toast.error('Please select a holding');
      return;
    }

    try {
      if (editingPortfolio) {
        const query = `
          UPDATE collation_storage.portfolios
          SET name = $1, entity_id = $2, description = $3, updated_at = CURRENT_TIMESTAMP
          WHERE id = $4
        `;
        const params = buildParams(
          [formData.name, parseInt(formData.entity_id), formData.description, editingPortfolio.id],
          ['string', 'integer', 'string', 'integer']
        );
        const result = await apiQuery(query, params);

        if (result.success) {
          toast.success('Portfolio updated successfully');
          loadData();
          closeDialog();
        } else {
          toast.error('Failed to update portfolio');
        }
      } else {
        const query = `
          INSERT INTO collation_storage.portfolios (name, entity_id, description)
          VALUES ($1, $2, $3)
        `;
        const params = buildParams(
          [formData.name, parseInt(formData.entity_id), formData.description],
          ['string', 'integer', 'string']
        );
        const result = await apiQuery(query, params);

        if (result.success) {
          toast.success('Portfolio created successfully');
          loadData();
          closeDialog();
        } else {
          toast.error('Failed to create portfolio');
        }
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this portfolio?')) return;

    try {
      const query = 'UPDATE collation_storage.portfolios SET is_active = false WHERE id = $1';
      const params = buildParams([id], ['integer']);
      const result = await apiQuery(query, params);

      if (result.success) {
        toast.success('Portfolio deleted successfully');
        loadData();
      } else {
        toast.error('Failed to delete portfolio');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const openEditDialog = (portfolio: Portfolio) => {
    setEditingPortfolio(portfolio);
    setFormData({
      name: portfolio.name,
      entity_id: portfolio.entity_id.toString(),
      description: portfolio.description || '',
    });
    setDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingPortfolio(null);
    setFormData({ name: '', entity_id: '', description: '' });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingPortfolio(null);
    setFormData({ name: '', entity_id: '', description: '' });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Portfolios</h1>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Add Portfolio
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Portfolios</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center text-gray-500">Loading...</p>
            ) : portfolios.length === 0 ? (
              <p className="text-center text-gray-500">No portfolios found</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Name</th>
                      <th className="text-left p-2">Entity</th>
                      <th className="text-left p-2">Description</th>
                      <th className="text-right p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portfolios.map((portfolio) => (
                      <tr key={portfolio.id} className="border-b hover:bg-gray-50">
                        <td className="p-2 font-medium">{portfolio.name}</td>
                        <td className="p-2">{portfolio.entity_name || '-'}</td>
                        <td className="p-2">{portfolio.description || '-'}</td>
                        <td className="p-2 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDialog(portfolio)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(portfolio.id)}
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
                {editingPortfolio ? 'Edit Portfolio' : 'Create Portfolio'}
              </DialogTitle>
              <DialogDescription>
                {editingPortfolio
                  ? 'Update the portfolio information below'
                  : 'Add a new portfolio to the system'}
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
                <Label htmlFor="entity_id">Entity *</Label>
                <Select
                  id="entity_id"
                  value={formData.entity_id}
                  onChange={(e) =>
                    setFormData({ ...formData, entity_id: e.target.value })
                  }
                  required
                >
                  <option value="">Select a holding...</option>
                  {entities.map((holding) => (
                    <option key={holding.id} value={holding.id}>
                      {holding.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Additional notes..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit">
                {editingPortfolio ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
