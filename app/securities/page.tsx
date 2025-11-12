'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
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
import { Security, FundManager, SecurityDataDetailType } from '@/types';
import { toast } from 'sonner';
import { Pencil, Trash2, Plus, ExternalLink } from 'lucide-react';

export default function SecuritiesPage() {
  const router = useRouter();
  const [securities, setSecurities] = useState<Security[]>([]);
  const [fundManagers, setFundManagers] = useState<FundManager[]>([]);
  const [detailTypes, setDetailTypes] = useState<SecurityDataDetailType[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSecurity, setEditingSecurity] = useState<Security | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    ticker: '',
    fund_manager_id: '',
    strategy: '',
    asset_class: '',
    currency: 'USD',
    inception_date: '',
    security_data_detail_type_id: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [securitiesResult, managersResult, detailTypesResult] = await Promise.all([
        apiQuery<Security>(`
          SELECT s.*,
                 fm.name as fund_manager_name,
                 sdt.name as detail_type_name
          FROM collation_storage.securities s
          LEFT JOIN collation_storage.fund_managers fm ON s.fund_manager_id = fm.id
          LEFT JOIN collation_storage.security_data_detail_types sdt ON s.security_data_detail_type_id = sdt.id
          WHERE s.is_active = true
          ORDER BY s.name
        `),
        apiQuery<FundManager>(
          'SELECT id, name FROM collation_storage.fund_managers WHERE is_active = true ORDER BY name'
        ),
        apiQuery<SecurityDataDetailType>(
          'SELECT id, name FROM collation_storage.security_data_detail_types WHERE is_active = true ORDER BY name'
        ),
      ]);

      if (securitiesResult.success && securitiesResult.data) {
        setSecurities(securitiesResult.data.rows);
      }
      if (managersResult.success && managersResult.data) {
        setFundManagers(managersResult.data.rows);
      }
      if (detailTypesResult.success && detailTypesResult.data) {
        setDetailTypes(detailTypesResult.data.rows);
      }
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingSecurity) {
        const query = `
          UPDATE collation_storage.securities
          SET name = $1, ticker = $2, fund_manager_id = $3, strategy = $4,
              asset_class = $5, currency = $6, inception_date = $7,
              security_data_detail_type_id = $8, updated_at = CURRENT_TIMESTAMP
          WHERE id = $9
        `;
        const params = buildParams(
          [
            formData.name,
            formData.ticker,
            formData.fund_manager_id ? parseInt(formData.fund_manager_id) : null,
            formData.strategy,
            formData.asset_class,
            formData.currency,
            formData.inception_date || null,
            formData.security_data_detail_type_id ? parseInt(formData.security_data_detail_type_id) : null,
            editingSecurity.id,
          ],
          ['string', 'string', 'integer', 'string', 'string', 'string', 'date', 'integer', 'integer']
        );
        const result = await apiQuery(query, params);

        if (result.success) {
          toast.success('Security updated successfully');
          loadData();
          closeDialog();
        } else {
          toast.error('Failed to update security');
        }
      } else {
        const query = `
          INSERT INTO collation_storage.securities
          (name, ticker, fund_manager_id, strategy, asset_class, currency, inception_date, security_data_detail_type_id)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `;
        const params = buildParams(
          [
            formData.name,
            formData.ticker,
            formData.fund_manager_id ? parseInt(formData.fund_manager_id) : null,
            formData.strategy,
            formData.asset_class,
            formData.currency,
            formData.inception_date || null,
            formData.security_data_detail_type_id ? parseInt(formData.security_data_detail_type_id) : null,
          ],
          ['string', 'string', 'integer', 'string', 'string', 'string', 'date', 'integer']
        );
        const result = await apiQuery(query, params);

        if (result.success) {
          toast.success('Security created successfully');
          loadData();
          closeDialog();
        } else {
          toast.error('Failed to create security');
        }
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this security?')) return;

    try {
      const query = 'UPDATE collation_storage.securities SET is_active = false WHERE id = $1';
      const params = buildParams([id], ['integer']);
      const result = await apiQuery(query, params);

      if (result.success) {
        toast.success('Security deleted successfully');
        loadData();
      } else {
        toast.error('Failed to delete security');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const openEditDialog = (security: Security) => {
    setEditingSecurity(security);
    setFormData({
      name: security.name,
      ticker: security.ticker || '',
      fund_manager_id: security.fund_manager_id?.toString() || '',
      strategy: security.strategy || '',
      asset_class: security.asset_class || '',
      currency: security.currency || 'USD',
      inception_date: security.inception_date
        ? new Date(security.inception_date).toISOString().split('T')[0]
        : '',
      security_data_detail_type_id: security.security_data_detail_type_id?.toString() || '',
    });
    setDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingSecurity(null);
    setFormData({
      name: '',
      ticker: '',
      fund_manager_id: '',
      strategy: '',
      asset_class: '',
      currency: 'USD',
      inception_date: '',
      security_data_detail_type_id: '',
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingSecurity(null);
    setFormData({
      name: '',
      ticker: '',
      fund_manager_id: '',
      strategy: '',
      asset_class: '',
      currency: 'USD',
      inception_date: '',
      security_data_detail_type_id: '',
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Securities</h1>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Add Security
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Securities</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center text-gray-500">Loading...</p>
            ) : securities.length === 0 ? (
              <p className="text-center text-gray-500">No securities found</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Name</th>
                      <th className="text-left p-2">Ticker</th>
                      <th className="text-left p-2">Fund Manager</th>
                      <th className="text-left p-2">Detail Type</th>
                      <th className="text-left p-2">Asset Class</th>
                      <th className="text-left p-2">Currency</th>
                      <th className="text-right p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {securities.map((security) => (
                      <tr key={security.id} className="border-b hover:bg-gray-50">
                        <td className="p-2 font-medium">{security.name}</td>
                        <td className="p-2">{security.ticker || '-'}</td>
                        <td className="p-2">{security.fund_manager_name || '-'}</td>
                        <td className="p-2">{security.detail_type_name || '-'}</td>
                        <td className="p-2">{security.asset_class || '-'}</td>
                        <td className="p-2">{security.currency}</td>
                        <td className="p-2 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/securities/${security.id}`)}
                              title="View Details"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDialog(security)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(security.id)}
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
                {editingSecurity ? 'Edit Security' : 'Create Security'}
              </DialogTitle>
              <DialogDescription>
                {editingSecurity
                  ? 'Update the security information below'
                  : 'Add a new security to the system'}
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
                <Label htmlFor="ticker">Ticker</Label>
                <Input
                  id="ticker"
                  value={formData.ticker}
                  onChange={(e) =>
                    setFormData({ ...formData, ticker: e.target.value })
                  }
                  placeholder="Symbol or identifier"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fund_manager_id">Fund Manager</Label>
                <Select
                  id="fund_manager_id"
                  value={formData.fund_manager_id}
                  onChange={(e) =>
                    setFormData({ ...formData, fund_manager_id: e.target.value })
                  }
                >
                  <option value="">Select a fund manager...</option>
                  {fundManagers.map((manager) => (
                    <option key={manager.id} value={manager.id}>
                      {manager.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="security_data_detail_type_id">Detail Type</Label>
                <Select
                  id="security_data_detail_type_id"
                  value={formData.security_data_detail_type_id}
                  onChange={(e) =>
                    setFormData({ ...formData, security_data_detail_type_id: e.target.value })
                  }
                >
                  <option value="">Select a detail type...</option>
                  {detailTypes.map((detailType) => (
                    <option key={detailType.id} value={detailType.id}>
                      {detailType.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="strategy">Strategy</Label>
                <Input
                  id="strategy"
                  value={formData.strategy}
                  onChange={(e) =>
                    setFormData({ ...formData, strategy: e.target.value })
                  }
                  placeholder="Investment strategy"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="asset_class">Asset Class</Label>
                <Select
                  id="asset_class"
                  value={formData.asset_class}
                  onChange={(e) =>
                    setFormData({ ...formData, asset_class: e.target.value })
                  }
                >
                  <option value="">Select asset class...</option>
                  <option value="Private Equity">Private Equity</option>
                  <option value="Venture Capital">Venture Capital</option>
                  <option value="Hedge Fund">Hedge Fund</option>
                  <option value="Real Estate">Real Estate</option>
                  <option value="Fixed Income">Fixed Income</option>
                  <option value="Other">Other</option>
                </Select>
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
                <Label htmlFor="inception_date">Inception Date</Label>
                <Input
                  id="inception_date"
                  type="date"
                  value={formData.inception_date}
                  onChange={(e) =>
                    setFormData({ ...formData, inception_date: e.target.value })
                  }
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit">
                {editingSecurity ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
