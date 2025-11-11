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
import { Entity } from '@/types';
import { toast } from 'sonner';
import { Pencil, Trash2, Plus } from 'lucide-react';

export default function EntitiesPage() {
  const [entities, setEntities] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEntity, setEditingEntity] = useState<Entity | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: '',
    tax_id: '',
    description: '',
  });

  useEffect(() => {
    loadEntities();
  }, []);

  const loadEntities = async () => {
    setLoading(true);
    try {
      const result = await apiQuery<Entity>(
        'SELECT * FROM collation_storage.entities WHERE is_active = true ORDER BY name'
      );

      if (result.success && result.data) {
        setEntities(result.data.rows);
      } else {
        toast.error('Failed to load entities');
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
      if (editingEntity) {
        // Update
        const query = `
          UPDATE collation_storage.entities
          SET name = $1, type = $2, tax_id = $3, description = $4, updated_at = CURRENT_TIMESTAMP
          WHERE id = $5
        `;
        const params = buildParams(
          [formData.name, formData.type, formData.tax_id, formData.description, editingEntity.id],
          ['string', 'string', 'string', 'string', 'integer']
        );
        const result = await apiQuery(query, params);

        if (result.success) {
          toast.success('Entity updated successfully');
          loadEntities();
          closeDialog();
        } else {
          toast.error('Failed to update entity');
        }
      } else {
        // Create
        const query = `
          INSERT INTO collation_storage.entities (name, type, tax_id, description)
          VALUES ($1, $2, $3, $4)
        `;
        const params = buildParams(
          [formData.name, formData.type, formData.tax_id, formData.description],
          ['string', 'string', 'string', 'string']
        );
        const result = await apiQuery(query, params);

        if (result.success) {
          toast.success('Entity created successfully');
          loadEntities();
          closeDialog();
        } else {
          toast.error('Failed to create entity');
        }
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this entity?')) return;

    try {
      const query = 'UPDATE collation_storage.entities SET is_active = false WHERE id = $1';
      const params = buildParams([id], ['integer']);
      const result = await apiQuery(query, params);

      if (result.success) {
        toast.success('Entity deleted successfully');
        loadEntities();
      } else {
        toast.error('Failed to delete entity');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const openEditDialog = (entity: Entity) => {
    setEditingEntity(entity);
    setFormData({
      name: entity.name,
      type: entity.type || '',
      tax_id: entity.tax_id || '',
      description: entity.description || '',
    });
    setDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingEntity(null);
    setFormData({ name: '', type: '', tax_id: '', description: '' });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingEntity(null);
    setFormData({ name: '', type: '', tax_id: '', description: '' });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Entitys</h1>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Add Entity
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Entitys</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center text-gray-500">Loading...</p>
            ) : entities.length === 0 ? (
              <p className="text-center text-gray-500">No entities found</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Name</th>
                      <th className="text-left p-2">Type</th>
                      <th className="text-left p-2">Tax ID</th>
                      <th className="text-left p-2">Description</th>
                      <th className="text-right p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entities.map((entity) => (
                      <tr key={entity.id} className="border-b hover:bg-gray-50">
                        <td className="p-2 font-medium">{entity.name}</td>
                        <td className="p-2">{entity.type || '-'}</td>
                        <td className="p-2">{entity.tax_id || '-'}</td>
                        <td className="p-2">{entity.description || '-'}</td>
                        <td className="p-2 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDialog(entity)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(entity.id)}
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
                {editingEntity ? 'Edit Entity' : 'Create Entity'}
              </DialogTitle>
              <DialogDescription>
                {editingEntity
                  ? 'Update the entity information below'
                  : 'Add a new entity to the system'}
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
                <Input
                  id="type"
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({ ...formData, type: e.target.value })
                  }
                  placeholder="e.g., Individual, Trust, Company, LLC"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tax_id">Tax ID</Label>
                <Input
                  id="tax_id"
                  value={formData.tax_id}
                  onChange={(e) =>
                    setFormData({ ...formData, tax_id: e.target.value })
                  }
                  placeholder="EIN, SSN, etc."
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
                  placeholder="Additional notes..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit">
                {editingEntity ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
