'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/components/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { DynamicFormGenerator } from '@/components/DynamicFormGenerator';
import { apiQuery, buildParams } from '@/lib/api';
import { Security, FundManager, SecurityDataDetailType } from '@/types';
import { toast } from 'sonner';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';

export default function SecurityDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [security, setSecurity] = useState<Security | null>(null);
  const [fundManagers, setFundManagers] = useState<FundManager[]>([]);
  const [detailTypes, setDetailTypes] = useState<SecurityDataDetailType[]>([]);
  const [selectedDetailType, setSelectedDetailType] = useState<SecurityDataDetailType | null>(null);

  const [basicData, setBasicData] = useState({
    name: '',
    ticker: '',
    fund_manager_id: '',
    strategy: '',
    asset_class: '',
    currency: 'USD',
    inception_date: '',
    security_data_detail_type_id: '',
  });

  const [detailData, setDetailData] = useState<Record<string, string>>({});
  const [hasExistingDetailData, setHasExistingDetailData] = useState(false);
  const [showDetailTypeWarning, setShowDetailTypeWarning] = useState(false);
  const [pendingDetailTypeId, setPendingDetailTypeId] = useState<string>('');

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  useEffect(() => {
    if (basicData.security_data_detail_type_id) {
      const detailType = detailTypes.find(
        dt => dt.id.toString() === basicData.security_data_detail_type_id
      );
      setSelectedDetailType(detailType || null);
    } else {
      setSelectedDetailType(null);
    }
  }, [basicData.security_data_detail_type_id, detailTypes]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [securityResult, managersResult, detailTypesResult, detailDataResult] = await Promise.all([
        apiQuery<Security>(
          'SELECT s.* FROM collation_storage.securities s WHERE s.id = $1',
          buildParams([parseInt(id)], ['integer'])
        ),
        apiQuery<FundManager>(
          'SELECT id, name FROM collation_storage.fund_managers WHERE is_active = true ORDER BY name'
        ),
        apiQuery<SecurityDataDetailType>(
          'SELECT id, name, field_schema::text as field_schema FROM collation_storage.security_data_detail_types WHERE is_active = true ORDER BY name'
        ),
        apiQuery<{ field_key: string; field_value: string }>(
          'SELECT field_key, field_value FROM collation_storage.security_detail_data WHERE security_id = $1 AND is_current = true',
          buildParams([parseInt(id)], ['integer'])
        ),
      ]);

      if (securityResult.success && securityResult.data && securityResult.data.rows[0]) {
        const sec = securityResult.data.rows[0];
        setSecurity(sec);
        setBasicData({
          name: sec.name,
          ticker: sec.ticker || '',
          fund_manager_id: sec.fund_manager_id?.toString() || '',
          strategy: sec.strategy || '',
          asset_class: sec.asset_class || '',
          currency: sec.currency,
          inception_date: sec.inception_date ? new Date(sec.inception_date).toISOString().split('T')[0] : '',
          security_data_detail_type_id: sec.security_data_detail_type_id?.toString() || '',
        });
      }

      if (managersResult.success && managersResult.data) {
        setFundManagers(managersResult.data.rows);
      }

      if (detailTypesResult.success && detailTypesResult.data) {
        // Parse field_schema from JSON string
        const parsedDetailTypes = detailTypesResult.data.rows.map(dt => ({
          ...dt,
          field_schema: typeof dt.field_schema === 'string'
            ? JSON.parse(dt.field_schema)
            : dt.field_schema
        }));
        setDetailTypes(parsedDetailTypes);
      }

      if (detailDataResult.success && detailDataResult.data) {
        const dataMap: Record<string, string> = {};
        detailDataResult.data.rows.forEach(item => {
          dataMap[item.field_key] = item.field_value;
        });
        setDetailData(dataMap);
        setHasExistingDetailData(detailDataResult.data.rows.length > 0);
      }
    } catch (error) {
      toast.error('Failed to load security details');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDetailTypeChange = (newDetailTypeId: string) => {
    if (hasExistingDetailData && newDetailTypeId !== basicData.security_data_detail_type_id) {
      setPendingDetailTypeId(newDetailTypeId);
      setShowDetailTypeWarning(true);
    } else {
      setBasicData({ ...basicData, security_data_detail_type_id: newDetailTypeId });
      setDetailData({});
    }
  };

  const confirmDetailTypeChange = () => {
    setBasicData({ ...basicData, security_data_detail_type_id: pendingDetailTypeId });
    setDetailData({});
    setHasExistingDetailData(false);
    setShowDetailTypeWarning(false);
  };

  const handleSave = async () => {
    if (!basicData.name.trim()) {
      toast.error('Name is required');
      return;
    }

    setSaving(true);
    try {
      // 1. Update basic security info
      const updateSql = `
        UPDATE collation_storage.securities
        SET name = $1, ticker = $2, fund_manager_id = $3, strategy = $4,
            asset_class = $5, currency = $6, inception_date = $7,
            security_data_detail_type_id = $8, updated_at = CURRENT_TIMESTAMP
        WHERE id = $9
      `;

      const params = buildParams(
        [
          basicData.name,
          basicData.ticker || null,
          basicData.fund_manager_id ? parseInt(basicData.fund_manager_id) : null,
          basicData.strategy || null,
          basicData.asset_class || null,
          basicData.currency,
          basicData.inception_date || null,
          basicData.security_data_detail_type_id ? parseInt(basicData.security_data_detail_type_id) : null,
          parseInt(id),
        ],
        ['string', 'string', 'integer', 'string', 'string', 'string', 'date', 'integer', 'integer']
      );

      const result = await apiQuery(updateSql, params);
      if (result.error) throw new Error(result.error);

      // 2. Save detail data (mark old as not current, insert new)
      if (Object.keys(detailData).length > 0) {
        // Mark all current data as not current
        await apiQuery(
          'UPDATE collation_storage.security_detail_data SET is_current = false WHERE security_id = $1 AND is_current = true',
          buildParams([parseInt(id)], ['integer'])
        );

        // Insert new version of detail data
        for (const [key, value] of Object.entries(detailData)) {
          if (value) { // Only save non-empty values
            // Get max version for this field
            const versionResult = await apiQuery<{ max_version: number }>(
              'SELECT COALESCE(MAX(version), 0) as max_version FROM collation_storage.security_detail_data WHERE security_id = $1 AND field_key = $2',
              buildParams([parseInt(id), key], ['integer', 'string'])
            );

            const newVersion = (versionResult.data?.rows[0]?.max_version || 0) + 1;

            await apiQuery(
              'INSERT INTO collation_storage.security_detail_data (security_id, field_key, field_value, version, is_current, data_date) VALUES ($1, $2, $3, $4, $5, CURRENT_DATE)',
              buildParams([parseInt(id), key, value, newVersion, true], ['integer', 'string', 'string', 'integer', 'boolean'])
            );
          }
        }
      }

      toast.success('Security saved successfully');
      await loadData();
    } catch (error) {
      toast.error('Failed to save security');
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!security) {
    return (
      <DashboardLayout>
        <div className="text-center py-8">
          <p className="text-muted-foreground">Security not found</p>
          <Button onClick={() => router.push('/securities')} className="mt-4">
            Back to Securities
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push('/securities')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{security.name}</h1>
              <p className="text-muted-foreground mt-1">
                {security.ticker || 'No ticker'}
              </p>
            </div>
          </div>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>

        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic">Basic Info</TabsTrigger>
            <TabsTrigger value="detail">Detail Data</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Security Information</CardTitle>
                <CardDescription>
                  Manage the basic information for this security
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name *</Label>
                    <Input
                      id="name"
                      value={basicData.name}
                      onChange={(e) =>
                        setBasicData({ ...basicData, name: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ticker">Ticker</Label>
                    <Input
                      id="ticker"
                      value={basicData.ticker}
                      onChange={(e) =>
                        setBasicData({ ...basicData, ticker: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fund_manager_id">Fund Manager</Label>
                    <Select
                      id="fund_manager_id"
                      value={basicData.fund_manager_id}
                      onChange={(e) =>
                        setBasicData({ ...basicData, fund_manager_id: e.target.value })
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
                      value={basicData.security_data_detail_type_id}
                      onChange={(e) => handleDetailTypeChange(e.target.value)}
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
                      value={basicData.strategy}
                      onChange={(e) =>
                        setBasicData({ ...basicData, strategy: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="asset_class">Asset Class</Label>
                    <Select
                      id="asset_class"
                      value={basicData.asset_class}
                      onChange={(e) =>
                        setBasicData({ ...basicData, asset_class: e.target.value })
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
                      value={basicData.currency}
                      onChange={(e) =>
                        setBasicData({ ...basicData, currency: e.target.value })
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
                      value={basicData.inception_date}
                      onChange={(e) =>
                        setBasicData({ ...basicData, inception_date: e.target.value })
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="detail" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Detail Data</CardTitle>
                <CardDescription>
                  {selectedDetailType
                    ? `Custom fields for ${selectedDetailType.name}`
                    : 'Select a detail type to enter custom fields'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {selectedDetailType ? (
                  <DynamicFormGenerator
                    schema={selectedDetailType.field_schema}
                    values={detailData}
                    onChange={setDetailData}
                  />
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>
                      Please select a detail type in the Basic Info tab to enter custom data.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Warning Dialog for changing detail type */}
        <AlertDialog open={showDetailTypeWarning} onOpenChange={setShowDetailTypeWarning}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Change Detail Type?</AlertDialogTitle>
              <AlertDialogDescription>
                This security has existing detail data. Changing the detail type will clear all
                existing custom field data. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDetailTypeChange}>
                Change Type
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
