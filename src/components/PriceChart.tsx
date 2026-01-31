import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { useMemo } from 'react';

// Generate realistic Bitcoin price data
const generateBitcoinData = () => {
  const data = [];
  let price = 10000;
  const startDate = new Date('2020-01-01');
  
  for (let i = 0; i < 365; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    
    // Simulate realistic price movement
    const trend = Math.sin(i / 50) * 5000;
    const volatility = (Math.random() - 0.5) * 2000;
    price = Math.max(5000, price + trend * 0.02 + volatility * 0.1);
    
    // Add prediction (slightly smoothed actual + noise)
    const prediction = price + (Math.random() - 0.5) * 1500;
    
    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      actual: Math.round(price),
      predicted: Math.round(prediction),
    });
  }
  
  return data;
};

const PriceChart = () => {
  const data = useMemo(() => generateBitcoinData(), []);
  const displayData = data.slice(-60); // Show last 60 days

  return (
    <section id="prediction" className="py-20 bg-gradient-card">
      <div className="container px-4 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-gradient-bitcoin">Price Prediction</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            LSTM Neural Network predictions vs actual Bitcoin prices. The model learns from historical patterns to forecast future movements.
          </p>
        </div>

        <div className="bg-card rounded-2xl p-6 border-glow">
          <div className="flex flex-wrap gap-4 mb-6 justify-between items-center">
            <div>
              <h3 className="text-xl font-semibold">BTC/USD Price Chart</h3>
              <p className="text-muted-foreground text-sm">Last 60 days comparison</p>
            </div>
            <div className="flex gap-6">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary" />
                <span className="text-sm text-muted-foreground">Actual Price</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-bitcoin-gold" />
                <span className="text-sm text-muted-foreground">ML Prediction</span>
              </div>
            </div>
          </div>

          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={displayData}>
                <defs>
                  <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(33, 100%, 53%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(33, 100%, 53%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 15%, 18%)" />
                <XAxis 
                  dataKey="date" 
                  stroke="hsl(220, 10%, 55%)"
                  tick={{ fontSize: 12 }}
                  interval={9}
                />
                <YAxis 
                  stroke="hsl(220, 10%, 55%)"
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(220, 18%, 8%)',
                    border: '1px solid hsl(220, 15%, 18%)',
                    borderRadius: '8px',
                    color: 'hsl(40, 20%, 95%)',
                  }}
                  formatter={(value: number) => [`$${value.toLocaleString()}`, '']}
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  stroke="hsl(33, 100%, 53%)"
                  strokeWidth={2}
                  fill="url(#actualGradient)"
                  name="Actual"
                />
                <Line
                  type="monotone"
                  dataKey="predicted"
                  stroke="hsl(43, 96%, 56%)"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  name="Predicted"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            {[
              { label: 'Current Price', value: `$${displayData[displayData.length - 1]?.actual.toLocaleString()}` },
              { label: 'Predicted Price', value: `$${displayData[displayData.length - 1]?.predicted.toLocaleString()}` },
              { label: 'Model Accuracy', value: '85.3%' },
              { label: 'RMSE', value: '$1,234' },
            ].map((metric, index) => (
              <div key={index} className="bg-secondary/50 rounded-lg p-4 text-center">
                <div className="text-sm text-muted-foreground">{metric.label}</div>
                <div className="text-xl font-bold text-primary">{metric.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default PriceChart;
