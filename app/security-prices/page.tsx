'use client';

import { useEffect, useState } from 'react';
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
import { SecurityPrice, Portfolio, Security } from '@/types';
import { toast } from 'sonner';
import { Trash2, Plus, AlertCircle } from 'lucide-react';

export default function SecurityPricesPage() {
  const [securityPrices, setSecurityPrices] = useState<SecurityPrice[]>([]);
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [securities, setSecurities] = useState<Security[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    security_id: '',
    portfolio_id: '',
    price_date: new Date().toISOString().split('T')[0],
    price: '',
    currency: 'USD',
    source: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pricesResult, portfoliosResult, securitiesResult] = await Promise.all([
        apiQuery<SecurityPrice>(`
          SELECT sp.*,
            p.name as portfolio_name,
            s.name as security_name
          FROM collation_storage.security_prices sp
          LEFT JOIN collation_storage.portfolios p ON sp.portfolio_id = p.id
          LEFT JOIN collation_storage.securities s ON sp.security_id = s.id
          ORDER BY sp.price_date DESC, sp.security_id, sp.portfolio_id
        `),
        apiQuery<Portfolio>(
          'SELECT id, name FROM collation_storage.portfolios WHERE is_active = true ORDER BY name'
        ),
        apiQuery<Security>(
          'SELECT id, name FROM collation_storage.securities WHERE is_active = true ORDER BY name'
        ),
      ]);

      if (pricesResult.success && pricesResult.data) {
        setSecurityPrices(pricesResult.data.rows);
      }
      if (portfoliosResult.success && portfoliosResult.data) {
        setPortfolios(portfoliosResult.data.rows);
      }
      if (securitiesResult.success && securitiesResult.data) {
        setSecurities(securitiesResult.data.rows);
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
      const query = `
        INSERT INTO collation_storage.security_prices
        (security_id, portfolio_id, price_date, price, currency, source)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (security_id, portfolio_id, price_date)
        DO UPDATE SET
          price = EXCLUDED.price,
          currency = EXCLUDED.currency,
          source = EXCLUDED.source,
          updated_at = CURRENT_TIMESTAMP
      `;
      const params = buildParams(
        [
          parseInt(formData.security_id),
          parseInt(formData.portfolio_id),
          formData.price_date,
          parseFloat(formData.price),
          formData.currency,
          formData.source || null,
        ],
        ['integer', 'integer', 'date', 'float', 'string', 'string']
      );
      const result = await apiQuery(query, params);

      if (result.success) {
        toast.success('Security price saved successfully');
        loadData();
        closeDialog();
      } else {
        toast.error('Failed to save security price');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleDelete = async (
    security_id: number,
    portfolio_id: number,
    price_date: string
  ) => {
    if (!confirm('Are you sure you want to delete this price record?')) return;

    try {
      const query = `
        DELETE FROM collation_storage.security_prices
        WHERE security_id = $1 AND portfolio_id = $2 AND price_date = $3
      `;
      const params = buildParams(
        [security_id, portfolio_id, price_date],
        ['integer', 'integer', 'date']
      );
      const result = await apiQuery(query, params);

      if (result.success) {
        toast.success('Security price deleted successfully');
        loadData();
      } else {
        toast.error('Failed to delete security price');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const openCreateDialog = () => {
    setFormData({
      security_id: '',
      portfolio_id: '',
      price_date: new Date().toISOString().split('T')[0],
      price: '',
      currency: 'USD',
      source: '',
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setFormData({
      security_id: '',
      portfolio_id: '',
      price_date: new Date().toISOString().split('T')[0],
      price: '',
      currency: 'USD',
      source: '',
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Security Prices</h1>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Add Price
          </Button>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-900">
            <p className="font-medium mb-1">Price Management</p>
            <p>
              Security prices track Net Asset Value (NAV) for each security in each
              portfolio. If you enter a price for an existing combination of
              security, portfolio, and date, the existing price will be updated.
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Security Prices</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center text-gray-500">Loading...</p>
            ) : securityPrices.length === 0 ? (
              <p className="text-center text-gray-500">No security prices found</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Date</th>
                      <th className="text-left p-2">Security</th>
                      <th className="text-left p-2">Portfolio</th>
                      <th className="text-right p-2">Price</th>
                      <th className="text-left p-2">Currency</th>
                      <th className="text-left p-2">Source</th>
                      <th className="text-right p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {securityPrices.map((price) => (
                      <tr
                        key={`${price.security_id}-${price.portfolio_id}-${price.price_date}`}
                        className="border-b hover:bg-gray-50"
                      >
                        <td className="p-2">
                          {price.price_date
                            ? new Date(price.price_date).toLocaleDateString()
                            : '-'}
                        </td>
                        <td className="p-2">{price.security_name || '-'}</td>
                        <td className="p-2">{price.portfolio_name || '-'}</td>
                        <td className="text-right p-2 font-medium">
                          {Number(price.price || 0).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="p-2">{price.currency}</td>
                        <td className="p-2">{price.source || '-'}</td>
                        <td className="p-2 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                handleDelete(
                                  price.security_id,
                                  price.portfolio_id,
                                  new Date(price.price_date).toISOString().split('T')[0]
                                )
                              }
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
              <DialogTitle>Add Security Price</DialogTitle>
              <DialogDescription>
                Enter the NAV price for a security in a portfolio on a specific date
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 p-6">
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
                <Label htmlFor="price_date">Price Date *</Label>
                <Input
                  id="price_date"
                  type="date"
                  value={formData.price_date}
                  onChange={(e) =>
                    setFormData({ ...formData, price_date: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="price">Price *</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({ ...formData, price: e.target.value })
                  }
                  placeholder="NAV price"
                  required
                />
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
                <Label htmlFor="source">Source</Label>
                <Input
                  id="source"
                  value={formData.source}
                  onChange={(e) =>
                    setFormData({ ...formData, source: e.target.value })
                  }
                  placeholder="e.g., Fund Administrator, Internal Valuation"
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit">Save Price</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
