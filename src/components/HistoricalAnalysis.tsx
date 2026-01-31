import { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

type TimeRange = '1D' | '1W' | '1M' | '1Y';

interface DataPoint {
  date: string;
  price: number;
  sma20: number;
  sma50: number;
  ema12: number;
  rsi: number;
}

// Generate realistic historical data based on time range
const generateHistoricalData = (range: TimeRange): DataPoint[] => {
  const data: DataPoint[] = [];
  let dataPoints: number;
  let interval: 'hour' | 'day' | 'week';
  
  switch (range) {
    case '1D':
      dataPoints = 24;
      interval = 'hour';
      break;
    case '1W':
      dataPoints = 7;
      interval = 'day';
      break;
    case '1M':
      dataPoints = 30;
      interval = 'day';
      break;
    case '1Y':
      dataPoints = 52;
      interval = 'week';
      break;
  }
  
  let price = 42000 + Math.random() * 8000;
  const prices: number[] = [];
  
  // Generate price data
  for (let i = 0; i < dataPoints; i++) {
    const volatility = range === '1D' ? 0.005 : range === '1W' ? 0.02 : range === '1M' ? 0.03 : 0.05;
    const trend = Math.sin(i / (dataPoints / 3)) * price * 0.1;
    price = price + (Math.random() - 0.48) * price * volatility + trend * 0.01;
    price = Math.max(20000, Math.min(75000, price));
    prices.push(price);
  }
  
  // Calculate indicators
  for (let i = 0; i < dataPoints; i++) {
    const date = new Date();
    
    if (interval === 'hour') {
      date.setHours(date.getHours() - (dataPoints - i));
    } else if (interval === 'day') {
      date.setDate(date.getDate() - (dataPoints - i));
    } else {
      date.setDate(date.getDate() - (dataPoints - i) * 7);
    }
    
    // SMA 20
    const sma20Start = Math.max(0, i - 19);
    const sma20Prices = prices.slice(sma20Start, i + 1);
    const sma20 = sma20Prices.reduce((a, b) => a + b, 0) / sma20Prices.length;
    
    // SMA 50
    const sma50Start = Math.max(0, i - 49);
    const sma50Prices = prices.slice(sma50Start, i + 1);
    const sma50 = sma50Prices.reduce((a, b) => a + b, 0) / sma50Prices.length;
    
    // EMA 12
    const ema12Multiplier = 2 / (12 + 1);
    let ema12 = prices[0];
    for (let j = 1; j <= i; j++) {
      ema12 = (prices[j] - ema12) * ema12Multiplier + ema12;
    }
    
    // RSI (14 period)
    let gains = 0;
    let losses = 0;
    const rsiPeriod = Math.min(14, i);
    for (let j = Math.max(1, i - 13); j <= i; j++) {
      const change = prices[j] - prices[j - 1];
      if (change > 0) gains += change;
      else losses += Math.abs(change);
    }
    const avgGain = gains / rsiPeriod;
    const avgLoss = losses / rsiPeriod || 0.001;
    const rs = avgGain / avgLoss;
    const rsi = 100 - (100 / (1 + rs));
    
    let dateLabel: string;
    if (interval === 'hour') {
      dateLabel = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } else if (interval === 'day') {
      dateLabel = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else {
      dateLabel = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    
    data.push({
      date: dateLabel,
      price: Math.round(prices[i]),
      sma20: Math.round(sma20),
      sma50: Math.round(sma50),
      ema12: Math.round(ema12),
      rsi: Math.round(rsi * 10) / 10,
    });
  }
  
  return data;
};

const HistoricalAnalysis = () => {
  const [timeRange, setTimeRange] = useState<TimeRange>('1M');
  const [showSMA20, setShowSMA20] = useState(true);
  const [showSMA50, setShowSMA50] = useState(true);
  const [showEMA12, setShowEMA12] = useState(false);
  
  const data = useMemo(() => generateHistoricalData(timeRange), [timeRange]);
  
  const currentPrice = data[data.length - 1]?.price || 0;
  const startPrice = data[0]?.price || 0;
  const priceChange = currentPrice - startPrice;
  const percentChange = ((priceChange / startPrice) * 100).toFixed(2);
  const isPositive = priceChange >= 0;
  
  const currentRSI = data[data.length - 1]?.rsi || 50;
  const rsiStatus = currentRSI > 70 ? 'Overbought' : currentRSI < 30 ? 'Oversold' : 'Neutral';
  const rsiColor = currentRSI > 70 ? 'text-red-500' : currentRSI < 30 ? 'text-green-500' : 'text-yellow-500';
  
  const currentSMA20 = data[data.length - 1]?.sma20 || 0;
  const currentSMA50 = data[data.length - 1]?.sma50 || 0;
  const trendSignal = currentSMA20 > currentSMA50 ? 'Bullish' : 'Bearish';
  
  return (
    <section className="py-20 bg-gradient-card">
      <div className="container px-4 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-gradient-bitcoin">Historical Analysis</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Analyze Bitcoin price trends with technical indicators including RSI, SMA, and EMA across different time periods.
          </p>
        </div>

        <div className="bg-card rounded-2xl p-6 border-glow">
          {/* Time Range Selector */}
          <div className="flex flex-wrap gap-4 mb-6 justify-between items-center">
            <div>
              <h3 className="text-xl font-semibold">BTC/USD Technical Analysis</h3>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-2xl font-bold">${currentPrice.toLocaleString()}</span>
                <span className={`flex items-center gap-1 text-sm ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
                  {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  {isPositive ? '+' : ''}{percentChange}%
                </span>
              </div>
            </div>
            
            <Tabs value={timeRange} onValueChange={(v) => setTimeRange(v as TimeRange)}>
              <TabsList className="bg-secondary">
                <TabsTrigger value="1D" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">1D</TabsTrigger>
                <TabsTrigger value="1W" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">1W</TabsTrigger>
                <TabsTrigger value="1M" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">1M</TabsTrigger>
                <TabsTrigger value="1Y" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">1Y</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Indicator Toggles */}
          <div className="flex flex-wrap gap-2 mb-6">
            <Button
              variant={showSMA20 ? "default" : "outline"}
              size="sm"
              onClick={() => setShowSMA20(!showSMA20)}
              className="gap-2"
            >
              <div className="w-3 h-0.5 bg-blue-500 rounded" />
              SMA 20
            </Button>
            <Button
              variant={showSMA50 ? "default" : "outline"}
              size="sm"
              onClick={() => setShowSMA50(!showSMA50)}
              className="gap-2"
            >
              <div className="w-3 h-0.5 bg-purple-500 rounded" />
              SMA 50
            </Button>
            <Button
              variant={showEMA12 ? "default" : "outline"}
              size="sm"
              onClick={() => setShowEMA12(!showEMA12)}
              className="gap-2"
            >
              <div className="w-3 h-0.5 bg-cyan-500 rounded" />
              EMA 12
            </Button>
          </div>

          {/* Price Chart with Moving Averages */}
          <div className="h-[350px] mb-8">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 15%, 18%)" />
                <XAxis 
                  dataKey="date" 
                  stroke="hsl(220, 10%, 55%)"
                  tick={{ fontSize: 11 }}
                  interval="preserveStartEnd"
                />
                <YAxis 
                  stroke="hsl(220, 10%, 55%)"
                  tick={{ fontSize: 11 }}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(220, 18%, 8%)',
                    border: '1px solid hsl(220, 15%, 18%)',
                    borderRadius: '8px',
                    color: 'hsl(40, 20%, 95%)',
                  }}
                  formatter={(value: number, name: string) => [
                    `$${value.toLocaleString()}`,
                    name === 'price' ? 'Price' : name.toUpperCase()
                  ]}
                />
                <Line
                  type="monotone"
                  dataKey="price"
                  stroke="hsl(33, 100%, 53%)"
                  strokeWidth={2}
                  dot={false}
                  name="price"
                />
                {showSMA20 && (
                  <Line
                    type="monotone"
                    dataKey="sma20"
                    stroke="#3b82f6"
                    strokeWidth={1.5}
                    dot={false}
                    strokeDasharray="5 5"
                    name="sma20"
                  />
                )}
                {showSMA50 && (
                  <Line
                    type="monotone"
                    dataKey="sma50"
                    stroke="#a855f7"
                    strokeWidth={1.5}
                    dot={false}
                    strokeDasharray="5 5"
                    name="sma50"
                  />
                )}
                {showEMA12 && (
                  <Line
                    type="monotone"
                    dataKey="ema12"
                    stroke="#06b6d4"
                    strokeWidth={1.5}
                    dot={false}
                    strokeDasharray="3 3"
                    name="ema12"
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* RSI Chart */}
          <div className="mb-6">
            <h4 className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Relative Strength Index (RSI)
            </h4>
            <div className="h-[120px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 15%, 18%)" />
                  <XAxis 
                    dataKey="date" 
                    stroke="hsl(220, 10%, 55%)"
                    tick={{ fontSize: 10 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis 
                    stroke="hsl(220, 10%, 55%)"
                    tick={{ fontSize: 10 }}
                    domain={[0, 100]}
                    ticks={[0, 30, 50, 70, 100]}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(220, 18%, 8%)',
                      border: '1px solid hsl(220, 15%, 18%)',
                      borderRadius: '8px',
                      color: 'hsl(40, 20%, 95%)',
                    }}
                    formatter={(value: number) => [value.toFixed(1), 'RSI']}
                  />
                  <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="3 3" />
                  <ReferenceLine y={30} stroke="#22c55e" strokeDasharray="3 3" />
                  <Line
                    type="monotone"
                    dataKey="rsi"
                    stroke="hsl(43, 96%, 56%)"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Indicator Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-secondary/50 rounded-lg p-4">
              <div className="text-sm text-muted-foreground">RSI (14)</div>
              <div className="text-xl font-bold">{currentRSI}</div>
              <div className={`text-xs ${rsiColor}`}>{rsiStatus}</div>
            </div>
            <div className="bg-secondary/50 rounded-lg p-4">
              <div className="text-sm text-muted-foreground">SMA 20</div>
              <div className="text-xl font-bold text-blue-500">${currentSMA20.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground">
                {currentPrice > currentSMA20 ? 'Above' : 'Below'} SMA
              </div>
            </div>
            <div className="bg-secondary/50 rounded-lg p-4">
              <div className="text-sm text-muted-foreground">SMA 50</div>
              <div className="text-xl font-bold text-purple-500">${currentSMA50.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground">
                {currentPrice > currentSMA50 ? 'Above' : 'Below'} SMA
              </div>
            </div>
            <div className="bg-secondary/50 rounded-lg p-4">
              <div className="text-sm text-muted-foreground">Trend Signal</div>
              <div className={`text-xl font-bold ${trendSignal === 'Bullish' ? 'text-green-500' : 'text-red-500'}`}>
                {trendSignal}
              </div>
              <div className="text-xs text-muted-foreground">SMA 20/50 Cross</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HistoricalAnalysis;
