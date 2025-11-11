'use client';

import { useEffect, useState, useMemo } from 'react';
import DashboardLayout from '@/components/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiQuery, buildParams } from '@/lib/api';
import { FundMetrics } from '@/types';
import { formatCurrency, formatPercent } from '@/lib/utils';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChevronDown, X } from 'lucide-react';

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<FundMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Filter states
  const [selectedEntities, setSelectedEntities] = useState<string[]>([]);
  const [selectedPortfolios, setSelectedPortfolios] = useState<string[]>([]);
  const [selectedFundManagers, setSelectedFundManagers] = useState<string[]>([]);
  const [selectedFunds, setSelectedFunds] = useState<string[]>([]);

  // Dropdown states
  const [entityDropdownOpen, setEntityDropdownOpen] = useState(false);
  const [portfolioDropdownOpen, setPortfolioDropdownOpen] = useState(false);
  const [fundManagerDropdownOpen, setFundManagerDropdownOpen] = useState(false);
  const [fundDropdownOpen, setFundDropdownOpen] = useState(false);

  // Search states
  const [entitySearch, setEntitySearch] = useState('');
  const [portfolioSearch, setPortfolioSearch] = useState('');
  const [fundManagerSearch, setFundManagerSearch] = useState('');
  const [fundSearch, setFundSearch] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, [selectedDate]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setEntityDropdownOpen(false);
      setPortfolioDropdownOpen(false);
      setFundManagerDropdownOpen(false);
      setFundDropdownOpen(false);
    };

    if (entityDropdownOpen || portfolioDropdownOpen || fundManagerDropdownOpen || fundDropdownOpen) {
      document.addEventListener('click', handleClickOutside);
    }

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [entityDropdownOpen, portfolioDropdownOpen, fundManagerDropdownOpen, fundDropdownOpen]);

  // Extract unique values for filters
  const uniqueEntities = useMemo(() => {
    return Array.from(new Set(metrics.map(m => m.entity_name).filter(Boolean))).sort();
  }, [metrics]);

  const uniquePortfolios = useMemo(() => {
    return Array.from(new Set(metrics.map(m => m.portfolio_name).filter(Boolean))).sort();
  }, [metrics]);

  const uniqueFundManagers = useMemo(() => {
    return Array.from(new Set(metrics.map(m => m.fund_manager).filter(Boolean))).sort();
  }, [metrics]);

  const uniqueFunds = useMemo(() => {
    return Array.from(new Set(metrics.map(m => m.fund_name).filter(Boolean))).sort();
  }, [metrics]);

  // Filter metrics based on selections
  const filteredMetrics = useMemo(() => {
    return metrics.filter(m => {
      if (selectedEntities.length > 0 && !selectedEntities.includes(m.entity_name)) return false;
      if (selectedPortfolios.length > 0 && !selectedPortfolios.includes(m.portfolio_name)) return false;
      if (selectedFundManagers.length > 0 && !selectedFundManagers.includes(m.fund_manager)) return false;
      if (selectedFunds.length > 0 && !selectedFunds.includes(m.fund_name)) return false;
      return true;
    });
  }, [metrics, selectedEntities, selectedPortfolios, selectedFundManagers, selectedFunds]);

  // Multi-select helper functions
  const toggleSelection = (item: string, selected: string[], setSelected: (items: string[]) => void) => {
    if (selected.includes(item)) {
      setSelected(selected.filter(i => i !== item));
    } else {
      setSelected([...selected, item]);
    }
  };

  const selectAll = (items: string[], setSelected: (items: string[]) => void) => {
    setSelected([...items]);
  };

  const clearAll = (setSelected: (items: string[]) => void) => {
    setSelected([]);
  };

  // Multi-select filter component
  const MultiSelectFilter = ({
    label,
    items,
    selected,
    setSelected,
    isOpen,
    setIsOpen,
    search,
    setSearch
  }: {
    label: string;
    items: string[];
    selected: string[];
    setSelected: (items: string[]) => void;
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    search: string;
    setSearch: (search: string) => void;
  }) => {
    const filteredItems = items.filter(item =>
      item.toLowerCase().includes(search.toLowerCase())
    );

    return (
      <div className="relative" onClick={(e) => e.stopPropagation()}>
        <Button
          variant="outline"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full justify-between"
        >
          <span className="truncate">
            {selected.length > 0 ? `${label} (${selected.length})` : label}
          </span>
          <ChevronDown className="h-4 w-4 ml-2" />
        </Button>
        {isOpen && (
          <div className="absolute z-50 mt-1 w-full bg-white border rounded-md shadow-lg max-h-80 overflow-auto">
            <div className="p-2 border-b sticky top-0 bg-white">
              <Input
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="mb-2"
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => selectAll(items, setSelected)}
                  className="flex-1 text-xs"
                >
                  Select All
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => clearAll(setSelected)}
                  className="flex-1 text-xs"
                >
                  Clear All
                </Button>
              </div>
            </div>
            <div className="p-2">
              {filteredItems.length === 0 ? (
                <div className="text-sm text-gray-500 text-center py-2">No items found</div>
              ) : (
                filteredItems.map((item) => (
                  <label
                    key={item}
                    className="flex items-center p-2 hover:bg-gray-100 rounded cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(item)}
                      onChange={() => toggleSelection(item, selected, setSelected)}
                      className="mr-2"
                    />
                    <span className="text-sm">{item}</span>
                  </label>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const query = `
        select entity_name, portfolio_name, fund_manager, fund_name, security_id, portfolio_id,
          total_commitment, contributions, unfunded_commitments, distributions, valuation, dpi, tvpi, null as pme, xirr as irr
        from
        (
          select entity_name, portfolio_name, fund_manager, fund_name, fooy.security_id, fooy.portfolio_id,
            total_commitment, contributions, total_commitment + contributions as unfunded_commitments,
            distributions, price as valuation,
            -1 * distributions/contributions as dpi,
            (coalesce(price,0) + distributions) / (-1*contributions) as tvpi,
            null as pme, null as irr
          from
          (
            select *
            from
            (
              select entity_name, portfolio_name, fund_manager, fund_name, security_id, portfolio_id,
                sum(commitment_amount) as total_commitment,
                sum(capital_calls) as contributions,
                sum(distributions) as distributions
              from
              (
                select fm.name as fund_manager, s.name as fund_name,
                  p.name as portfolio_name,
                  e.name as entity_name,
                  case when tt.code = 'COMMITMENT' then amount else 0 end as commitment_amount,
                  case when tt.code = 'CAPITAL CALL' then amount else 0 end as capital_calls,
                  case when tt.code = 'DISTRIBUTION' then amount else 0 end as distributions,
                  *
                from (
                  select * from collation_storage.transactions where transaction_date <= $1
                ) as t
                left join collation_storage.securities s on t.security_id = s.id
                left join collation_storage.portfolios p on t.portfolio_id = p.id
                left join collation_storage.entities e ON p.entity_id = e.id
                left join collation_storage.fund_managers fm on s.fund_manager_id = fm.id
                left join collation_storage.transaction_types tt on t.transaction_type_id = tt.id
              ) as foo
              group by entity_name, portfolio_name, fund_manager, fund_name, security_id, portfolio_id
            ) as foox
          ) as fooy
          left join
          (
            SELECT DISTINCT ON (security_id, portfolio_id)
              security_id, portfolio_id, price_date, price
            FROM collation_storage.security_prices sp
            WHERE price_date <= $2
            ORDER BY security_id, portfolio_id, price_date DESC
          ) price on price.security_id = fooy.security_id and price.portfolio_id = fooy.portfolio_id
        ) as foo1
        left join
        (
          SELECT sec_id, p_id, collation_storage.xirr(
            ARRAY_AGG(transaction_date ORDER BY transaction_date),
            ARRAY_AGG(amount ORDER BY transaction_date),
            -0.15, 0.95
          )
          FROM
          (
            select * from
            (
              select security_id as sec_id, portfolio_id as p_id, transaction_date, amount
              from collation_storage.transactions t
              where transaction_type_id <> 3
              union all
              SELECT DISTINCT ON (security_id, portfolio_id)
                security_id, portfolio_id, price_date, price
              FROM collation_storage.security_prices sp
              WHERE price_date <= $3
            ) as foo2
            order by p_id, sec_id
          ) as foox
          group by sec_id, p_id
        ) as foo2
        on foo1.security_id = foo2.sec_id and foo1.portfolio_id = foo2.p_id
      `;

      const params = buildParams([selectedDate, selectedDate, selectedDate], ['date', 'date', 'date']);
      const result = await apiQuery<FundMetrics>(query, params);

      if (result.success && result.data) {
        setMetrics(result.data.rows);
      } else {
        toast.error('Failed to load dashboard data');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <div className="flex items-center gap-4">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <MultiSelectFilter
                label="Entity"
                items={uniqueEntities}
                selected={selectedEntities}
                setSelected={setSelectedEntities}
                isOpen={entityDropdownOpen}
                setIsOpen={setEntityDropdownOpen}
                search={entitySearch}
                setSearch={setEntitySearch}
              />
              <MultiSelectFilter
                label="Portfolio"
                items={uniquePortfolios}
                selected={selectedPortfolios}
                setSelected={setSelectedPortfolios}
                isOpen={portfolioDropdownOpen}
                setIsOpen={setPortfolioDropdownOpen}
                search={portfolioSearch}
                setSearch={setPortfolioSearch}
              />
              <MultiSelectFilter
                label="Fund Manager"
                items={uniqueFundManagers}
                selected={selectedFundManagers}
                setSelected={setSelectedFundManagers}
                isOpen={fundManagerDropdownOpen}
                setIsOpen={setFundManagerDropdownOpen}
                search={fundManagerSearch}
                setSearch={setFundManagerSearch}
              />
              <MultiSelectFilter
                label="Fund"
                items={uniqueFunds}
                selected={selectedFunds}
                setSelected={setSelectedFunds}
                isOpen={fundDropdownOpen}
                setIsOpen={setFundDropdownOpen}
                search={fundSearch}
                setSearch={setFundSearch}
              />
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <Card>
            <CardContent className="p-6">
              <p className="text-center text-muted-foreground">Loading data...</p>
            </CardContent>
          </Card>
        ) : filteredMetrics.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <p className="text-center text-muted-foreground">
                No data available. Please add transactions and prices to see metrics.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Total Commitment</CardDescription>
                  <CardTitle className="text-2xl">
                    {formatCurrency(
                      filteredMetrics.reduce((sum, m) => sum + (Number(m.total_commitment) || 0), 0)
                    )}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Contributions</CardDescription>
                  <CardTitle className="text-2xl">
                    {formatCurrency(
                      Math.abs(filteredMetrics.reduce((sum, m) => sum + (Number(m.contributions) || 0), 0))
                    )}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Distributions</CardDescription>
                  <CardTitle className="text-2xl">
                    {formatCurrency(
                      filteredMetrics.reduce((sum, m) => sum + (Number(m.distributions) || 0), 0)
                    )}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Current Value</CardDescription>
                  <CardTitle className="text-2xl">
                    {formatCurrency(
                      filteredMetrics.reduce((sum, m) => sum + (Number(m.valuation) || 0), 0)
                    )}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Fund Valuations</CardTitle>
                <CardDescription>Current valuation by fund</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={filteredMetrics} margin={{ top: 20, right: 30, left: 20, bottom: 100 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="fund_name"
                      angle={-45}
                      textAnchor="end"
                      height={120}
                      interval={0}
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis
                      tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(value: any) => formatCurrency(Number(value))}
                      labelStyle={{ color: '#000' }}
                    />
                    <Legend wrapperStyle={{ paddingTop: '20px' }} />
                    <Bar dataKey="valuation" fill="#8884d8" name="Valuation" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Fund Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">Entity</th>
                        <th className="text-left p-2">Portfolio</th>
                        <th className="text-left p-2">Fund Manager</th>
                        <th className="text-left p-2">Fund</th>
                        <th className="text-right p-2">Commitment</th>
                        <th className="text-right p-2">Contributions</th>
                        <th className="text-right p-2">Distributions</th>
                        <th className="text-right p-2">Valuation</th>
                        <th className="text-right p-2">DPI</th>
                        <th className="text-right p-2">TVPI</th>
                        <th className="text-right p-2">IRR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMetrics.map((metric, idx) => (
                        <tr key={idx} className="border-b hover:bg-gray-50">
                          <td className="p-2">{metric.entity_name}</td>
                          <td className="p-2">{metric.portfolio_name}</td>
                          <td className="p-2">{metric.fund_manager}</td>
                          <td className="p-2">{metric.fund_name}</td>
                          <td className="text-right p-2">
                            {formatCurrency(metric.total_commitment || 0)}
                          </td>
                          <td className="text-right p-2">
                            {formatCurrency(Math.abs(metric.contributions || 0))}
                          </td>
                          <td className="text-right p-2">
                            {formatCurrency(metric.distributions || 0)}
                          </td>
                          <td className="text-right p-2">
                            {formatCurrency(metric.valuation || 0)}
                          </td>
                          <td className="text-right p-2">
                            {metric.dpi && !isNaN(metric.dpi) ? formatPercent(metric.dpi) : '-'}
                          </td>
                          <td className="text-right p-2">
                            {metric.tvpi && !isNaN(metric.tvpi) ? Number(metric.tvpi).toFixed(2) + 'x' : '-'}
                          </td>
                          <td className="text-right p-2">
                            {metric.irr && !isNaN(metric.irr) ? formatPercent(metric.irr) : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
