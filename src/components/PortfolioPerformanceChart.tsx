import { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PortfolioSnapshot } from '@/hooks/usePortfolioHistory';

interface PortfolioPerformanceChartProps {
  history: PortfolioSnapshot[];
  currencySymbol: string;
  rate: number;
  getHistoryForRange: (days: number) => PortfolioSnapshot[];
  getPerformanceMetrics: (days: number) => {
    startValue: number;
    endValue: number;
    change: number;
    changePercent: number;
    highValue: number;
    lowValue: number;
  };
}

const TIME_RANGES = [
  { label: '24H', days: 1 },
  { label: '7D', days: 7 },
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
  { label: 'All', days: 365 },
];

const PortfolioPerformanceChart = ({
  history,
  currencySymbol,
  rate,
  getHistoryForRange,
  getPerformanceMetrics,
}: PortfolioPerformanceChartProps) => {
  const [selectedRange, setSelectedRange] = useState(7);

  const chartData = useMemo(() => {
    const rangeHistory = getHistoryForRange(selectedRange);
    
    return rangeHistory.map(snapshot => ({
      timestamp: snapshot.timestamp,
      date: new Date(snapshot.timestamp).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: selectedRange <= 1 ? '2-digit' : undefined,
        minute: selectedRange <= 1 ? '2-digit' : undefined,
      }),
      value: snapshot.totalValue * rate,
      costBasis: snapshot.totalCostBasis * rate,
      profitLoss: (snapshot.totalValue - snapshot.totalCostBasis) * rate,
    }));
  }, [getHistoryForRange, selectedRange, rate]);

  const metrics = useMemo(() => {
    const raw = getPerformanceMetrics(selectedRange);
    return {
      ...raw,
      startValue: raw.startValue * rate,
      endValue: raw.endValue * rate,
      change: raw.change * rate,
      highValue: raw.highValue * rate,
      lowValue: raw.lowValue * rate,
    };
  }, [getPerformanceMetrics, selectedRange, rate]);

  const isPositive = metrics.change >= 0;
  const costBasis = chartData.length > 0 ? chartData[chartData.length - 1]?.costBasis : 0;

  const formatValue = (value: number) => {
    if (value >= 1000000) {
      return `${currencySymbol}${(value / 1000000).toFixed(2)}M`;
    }
    if (value >= 1000) {
      return `${currencySymbol}${(value / 1000).toFixed(1)}K`;
    }
    return `${currencySymbol}${value.toFixed(2)}`;
  };

  if (history.length < 2) {
    return (
      <div className="mt-8 p-6 bg-secondary/30 rounded-xl">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-primary" />
          <h4 className="text-sm font-medium">Portfolio Performance</h4>
        </div>
        <div className="text-center py-8 text-muted-foreground">
          <Activity className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p className="text-sm">
            Performance tracking will begin once price data is collected.
          </p>
          <p className="text-xs mt-1">
            Check back in a few minutes to see your portfolio chart.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 p-6 bg-secondary/30 rounded-xl">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-5 h-5 text-primary" />
            <h4 className="text-sm font-medium text-muted-foreground">Portfolio Performance</h4>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold text-primary">
              {formatValue(metrics.endValue)}
            </span>
            <span className={`flex items-center gap-1 text-sm font-medium ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
              {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              {isPositive ? '+' : ''}{formatValue(metrics.change)}
              <span className="text-xs">
                ({isPositive ? '+' : ''}{metrics.changePercent.toFixed(2)}%)
              </span>
            </span>
          </div>
        </div>

        {/* Time Range Selector */}
        <div className="flex gap-1 bg-secondary rounded-lg p-1">
          {TIME_RANGES.map(range => (
            <Button
              key={range.days}
              variant={selectedRange === range.days ? 'default' : 'ghost'}
              size="sm"
              className="h-7 px-3 text-xs"
              onClick={() => setSelectedRange(range.days)}
            >
              {range.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div className="h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="portfolioGradient" x1="0" y1="0" x2="0" y2="1">
                <stop 
                  offset="5%" 
                  stopColor={isPositive ? 'hsl(142, 76%, 36%)' : 'hsl(0, 84%, 60%)'} 
                  stopOpacity={0.3} 
                />
                <stop 
                  offset="95%" 
                  stopColor={isPositive ? 'hsl(142, 76%, 36%)' : 'hsl(0, 84%, 60%)'} 
                  stopOpacity={0} 
                />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
            <XAxis
              dataKey="date"
              stroke="hsl(var(--muted-foreground))"
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              stroke="hsl(var(--muted-foreground))"
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => formatValue(value)}
              width={70}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                color: 'hsl(var(--foreground))',
              }}
              formatter={(value: number, name: string) => [
                `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                name === 'value' ? 'Portfolio Value' : name === 'costBasis' ? 'Cost Basis' : 'P/L',
              ]}
              labelFormatter={(label) => label}
            />
            {costBasis > 0 && (
              <ReferenceLine
                y={costBasis}
                stroke="hsl(var(--muted-foreground))"
                strokeDasharray="5 5"
                strokeOpacity={0.5}
              />
            )}
            <Area
              type="monotone"
              dataKey="value"
              stroke={isPositive ? 'hsl(142, 76%, 36%)' : 'hsl(0, 84%, 60%)'}
              strokeWidth={2}
              fill="url(#portfolioGradient)"
              name="value"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
        <div className="bg-background/50 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground">Period High</p>
          <p className="text-sm font-semibold text-chart-2">{formatValue(metrics.highValue)}</p>
        </div>
        <div className="bg-background/50 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground">Period Low</p>
          <p className="text-sm font-semibold text-destructive">{formatValue(metrics.lowValue)}</p>
        </div>
        <div className="bg-background/50 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground">Cost Basis</p>
          <p className="text-sm font-semibold text-foreground">{formatValue(costBasis)}</p>
        </div>
        <div className="bg-background/50 rounded-lg p-3 text-center">
          <p className="text-xs text-muted-foreground">Data Points</p>
          <p className="text-sm font-semibold text-foreground">{chartData.length}</p>
        </div>
      </div>
    </div>
  );
};

export default PortfolioPerformanceChart;
