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
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { SchemaBuilder } from '@/components/SchemaBuilder';
import { apiQuery, buildParams } from '@/lib/api';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Eye } from 'lucide-react';
import { SecurityDataDetailType } from '@/types';

export default function SecurityDetailTypesPage() {
  const [detailTypes, setDetailTypes] = useState<SecurityDataDetailType[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<SecurityDataDetailType | null>(null);
  const [viewingType, setViewingType] = useState<SecurityDataDetailType | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    field_schema: '',
  });
  const [schemaError, setSchemaError] = useState('');

  useEffect(() => {
    loadDetailTypes();
  }, []);

  const loadDetailTypes = async () => {
    setLoading(true);
    const result = await apiQuery<SecurityDataDetailType>(
      'SELECT id, name, description, field_schema::text as field_schema, is_active, created_at FROM collation_storage.security_data_detail_types ORDER BY name'
    );
    if (result.success && result.data) {
      // Parse field_schema from JSON string if needed
      const parsedData = result.data.rows.map(dt => ({
        ...dt,
        field_schema: typeof dt.field_schema === 'string'
          ? JSON.parse(dt.field_schema)
          : dt.field_schema
      }));
      setDetailTypes(parsedData);
    }
    setLoading(false);
  };

  const validateSchema = (schemaStr: string): boolean => {
    if (!schemaStr.trim()) {
      setSchemaError('Schema is required');
      return false;
    }

    try {
      const schema = JSON.parse(schemaStr);

      // Validate schema structure
      if (!schema.sections || !Array.isArray(schema.sections)) {
        setSchemaError('Schema must have a "sections" array');
        return false;
      }

      for (const section of schema.sections) {
        if (!section.title || !section.fields || !Array.isArray(section.fields)) {
          setSchemaError('Each section must have "title" and "fields" array');
          return false;
        }

        for (const field of section.fields) {
          if (!field.key || !field.label || !field.type) {
            setSchemaError('Each field must have "key", "label", and "type"');
            return false;
          }
        }
      }

      setSchemaError('');
      return true;
    } catch (e) {
      setSchemaError('Invalid JSON format');
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('Name is required');
      return;
    }

    if (!validateSchema(formData.field_schema)) {
      toast.error(schemaError);
      return;
    }

    const sql = editingType
      ? `UPDATE collation_storage.security_data_detail_types
         SET name = $1, description = $2, field_schema = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id = $4`
      : `INSERT INTO collation_storage.security_data_detail_types (name, description, field_schema)
         VALUES ($1, $2, $3)`;

    const params = editingType
      ? buildParams(
          [formData.name, formData.description, formData.field_schema, editingType.id],
          ['string', 'string', 'json', 'integer']
        )
      : buildParams(
          [formData.name, formData.description, formData.field_schema],
          ['string', 'string', 'json']
        );

    const result = await apiQuery(sql, params);

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success(editingType ? 'Detail type updated' : 'Detail type created');
      setDialogOpen(false);
      resetForm();
      loadDetailTypes();
    }
  };

  const handleToggleActive = async (detailType: SecurityDataDetailType) => {
    const result = await apiQuery(
      'UPDATE collation_storage.security_data_detail_types SET is_active = $1 WHERE id = $2',
      buildParams([!detailType.is_active, detailType.id], ['boolean', 'integer'])
    );

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success(detailType.is_active ? 'Detail type deactivated' : 'Detail type activated');
      loadDetailTypes();
    }
  };

  const openEditDialog = (detailType: SecurityDataDetailType) => {
    setEditingType(detailType);

    // Handle field_schema - it might come as string or object from database
    let schemaStr = '';
    if (typeof detailType.field_schema === 'string') {
      schemaStr = detailType.field_schema;
    } else if (detailType.field_schema) {
      schemaStr = JSON.stringify(detailType.field_schema, null, 2);
    } else {
      // Default empty schema
      schemaStr = JSON.stringify({ sections: [] }, null, 2);
    }

    setFormData({
      name: detailType.name,
      description: detailType.description || '',
      field_schema: schemaStr,
    });
    setSchemaError('');
    setDialogOpen(true);
  };

  const openViewDialog = (detailType: SecurityDataDetailType) => {
    setViewingType(detailType);
    setViewDialogOpen(true);
  };

  const resetForm = () => {
    setEditingType(null);
    setFormData({
      name: '',
      description: '',
      field_schema: JSON.stringify({
        sections: [
          {
            title: "Section 1",
            fields: [
              {
                key: "field1",
                label: "Field Label",
                type: "text",
                required: false
              }
            ]
          }
        ]
      }, null, 2),
    });
    setSchemaError('');
  };

  const getSectionCount = (schema: any): number => {
    return schema?.sections?.length || 0;
  };

  const getFieldCount = (schema: any): number => {
    return schema?.sections?.reduce((total: number, section: any) =>
      total + (section.fields?.length || 0), 0) || 0;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Security Detail Types</h2>
            <p className="text-muted-foreground mt-1">
              Manage field schemas for different security types
            </p>
          </div>
          <Button onClick={() => {
            resetForm();
            setDialogOpen(true);
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Detail Type
          </Button>
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingType ? 'Edit Detail Type' : 'Add Detail Type'}
                </DialogTitle>
                <DialogDescription>
                  {editingType ? 'Update detail type information and field schema' : 'Create a new detail type with custom fields'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Private Equity Fund, Real Estate Property"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe what this detail type is used for"
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <SchemaBuilder
                    value={formData.field_schema}
                    onChange={(value) => {
                      setFormData({ ...formData, field_schema: value });
                      setSchemaError('');
                    }}
                  />
                  {schemaError && (
                    <p className="text-sm text-red-600 mt-2">{schemaError}</p>
                  )}
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    {editingType ? 'Update' : 'Create'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* View Schema Dialog */}
        <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Schema Preview: {viewingType?.name}</DialogTitle>
              <DialogDescription>
                {viewingType?.description || 'No description'}
              </DialogDescription>
            </DialogHeader>
            {viewingType && (
              <div className="space-y-4 px-6 pb-6">
                {viewingType.field_schema?.sections?.map((section: any, idx: number) => (
                  <div key={idx} className="border border-border rounded-lg p-4">
                    <h3 className="font-semibold text-lg mb-3">{section.title}</h3>
                    <div className="space-y-2">
                      {section.fields?.map((field: any, fieldIdx: number) => (
                        <div key={fieldIdx} className="flex items-center gap-4 text-sm">
                          <Badge variant="outline">{field.type}</Badge>
                          <span className="font-medium">{field.label}</span>
                          <span className="text-muted-foreground">({field.key})</span>
                          {field.required && <Badge variant="secondary">Required</Badge>}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                <div className="flex justify-end pt-4">
                  <Button onClick={() => setViewDialogOpen(false)}>
                    Close
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <div className="border border-border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Sections</TableHead>
                <TableHead>Fields</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : detailTypes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No detail types found. Add your first detail type to get started.
                  </TableCell>
                </TableRow>
              ) : (
                detailTypes.map((detailType) => (
                  <TableRow key={detailType.id}>
                    <TableCell className="font-medium">{detailType.name}</TableCell>
                    <TableCell className="max-w-xs truncate">
                      {detailType.description || '-'}
                    </TableCell>
                    <TableCell>{getSectionCount(detailType.field_schema)}</TableCell>
                    <TableCell>{getFieldCount(detailType.field_schema)}</TableCell>
                    <TableCell>
                      <Badge variant={detailType.is_active ? 'default' : 'secondary'}>
                        {detailType.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openViewDialog(detailType)}
                          title="View schema"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(detailType)}
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleActive(detailType)}
                          title={detailType.is_active ? 'Deactivate' : 'Activate'}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </DashboardLayout>
  );
}
