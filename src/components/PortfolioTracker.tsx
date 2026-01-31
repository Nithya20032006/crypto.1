import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Wallet, RefreshCw, TrendingUp, TrendingDown, FileJson, FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { usePriceAlerts } from '@/hooks/usePriceAlerts';
import { useSoundAlerts } from '@/hooks/useSoundAlerts';
import { usePortfolioHistory } from '@/hooks/usePortfolioHistory';
import PriceAlertManager from '@/components/PriceAlertManager';
import PortfolioPerformanceChart from '@/components/PortfolioPerformanceChart';
import PortfolioRebalancer from '@/components/PortfolioRebalancer';

interface Holding {
  id: string;
  coinId: string;
  symbol: string;
  name: string;
  amount: number;
  purchasePrice: number;
  purchaseDate: string;
}

interface CoinPrice {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
  image: string;
}

const SUPPORTED_COINS = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB' },
  { id: 'solana', symbol: 'SOL', name: 'Solana' },
  { id: 'ripple', symbol: 'XRP', name: 'XRP' },
  { id: 'cardano', symbol: 'ADA', name: 'Cardano' },
  { id: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin' },
  { id: 'polkadot', symbol: 'DOT', name: 'Polkadot' },
  { id: 'avalanche-2', symbol: 'AVAX', name: 'Avalanche' },
  { id: 'chainlink', symbol: 'LINK', name: 'Chainlink' },
];

const CURRENCIES = [
  { code: 'usd', symbol: '$', name: 'USD' },
  { code: 'eur', symbol: '€', name: 'EUR' },
  { code: 'gbp', symbol: '£', name: 'GBP' },
] as const;

type CurrencyCode = typeof CURRENCIES[number]['code'];

const PortfolioTracker = () => {
  const [holdings, setHoldings] = useState<Holding[]>(() => {
    const saved = localStorage.getItem('crypto-portfolio');
    return saved ? JSON.parse(saved) : [];
  });
  const [prices, setPrices] = useState<Map<string, CoinPrice>>(new Map());
  const [selectedCoin, setSelectedCoin] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [purchasePrice, setPurchasePrice] = useState<string>('');
  const [currency, setCurrency] = useState<CurrencyCode>('usd');
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({ usd: 1, eur: 1, gbp: 1 });
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const { playAlertSound } = useSoundAlerts();

  const {
    alerts,
    activeAlerts,
    addAlert,
    removeAlert,
    clearTriggeredAlerts,
    checkAlerts,
  } = usePriceAlerts(playAlertSound);

  const {
    history: portfolioHistory,
    addSnapshot,
    getHistoryForRange,
    getPerformanceMetrics,
  } = usePortfolioHistory();

  const currencySymbol = CURRENCIES.find(c => c.code === currency)?.symbol || '$';
  const rate = exchangeRates[currency] || 1;

  // Save holdings to localStorage
  useEffect(() => {
    localStorage.setItem('crypto-portfolio', JSON.stringify(holdings));
  }, [holdings]);

  // Fetch prices from CoinGecko
  const fetchPrices = useCallback(async () => {
    if (holdings.length === 0) return;
    
    setIsLoading(true);
    try {
      const coinIds = [...new Set(holdings.map(h => h.coinId))].join(',');
      const response = await fetch(
        `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${coinIds}&order=market_cap_desc&sparkline=false`
      );
      
      if (!response.ok) throw new Error('Failed to fetch prices');
      
      const data: CoinPrice[] = await response.json();
      const priceMap = new Map<string, CoinPrice>();
      data.forEach(coin => priceMap.set(coin.id, coin));
      setPrices(priceMap);
      setLastUpdated(new Date());
      
      // Check price alerts
      checkAlerts(priceMap);
      
      // Record portfolio snapshot for historical tracking
      const holdingsSnapshot = holdings.map(h => {
        const price = priceMap.get(h.coinId);
        return {
          coinId: h.coinId,
          symbol: h.symbol,
          value: price ? h.amount * price.current_price : 0,
        };
      });
      const currentTotal = holdingsSnapshot.reduce((sum, h) => sum + h.value, 0);
      const currentCostBasis = holdings.reduce((sum, h) => sum + h.amount * h.purchasePrice, 0);
      addSnapshot(currentTotal, currentCostBasis, holdingsSnapshot);
    } catch (error) {
      console.error('Error fetching prices:', error);
    } finally {
      setIsLoading(false);
    }
  }, [holdings]);

  // Fetch exchange rates
  const fetchExchangeRates = useCallback(async () => {
    try {
      const response = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=usd&vs_currencies=eur,gbp'
      );
      if (!response.ok) {
        // Fallback: use bitcoin to get conversion rates
        const btcResponse = await fetch(
          'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd,eur,gbp'
        );
        if (btcResponse.ok) {
          const btcData = await btcResponse.json();
          const usdPrice = btcData.bitcoin.usd;
          setExchangeRates({
            usd: 1,
            eur: btcData.bitcoin.eur / usdPrice,
            gbp: btcData.bitcoin.gbp / usdPrice,
          });
        }
        return;
      }
    } catch (error) {
      console.error('Error fetching exchange rates:', error);
      // Use approximate fallback rates
      setExchangeRates({ usd: 1, eur: 0.92, gbp: 0.79 });
    }
  }, []);

  // Fetch prices and exchange rates on mount and every 60 seconds
  useEffect(() => {
    fetchPrices();
    fetchExchangeRates();
    const interval = setInterval(() => {
      fetchPrices();
      fetchExchangeRates();
    }, 60000);
    return () => clearInterval(interval);
  }, [fetchPrices, fetchExchangeRates]);

  const addHolding = () => {
    if (!selectedCoin || !amount || !purchasePrice) {
      toast.error('Please fill in all fields');
      return;
    }

    const parsedAmount = parseFloat(amount);
    const parsedPrice = parseFloat(purchasePrice);
    
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      toast.error('Please enter a valid purchase price');
      return;
    }

    if (parsedAmount > 1000000000 || parsedPrice > 10000000) {
      toast.error('Value too large');
      return;
    }

    const coin = SUPPORTED_COINS.find(c => c.id === selectedCoin);
    if (!coin) return;

    const newHolding: Holding = {
      id: crypto.randomUUID(),
      coinId: coin.id,
      symbol: coin.symbol,
      name: coin.name,
      amount: parsedAmount,
      purchasePrice: parsedPrice,
      purchaseDate: new Date().toISOString(),
    };

    setHoldings(prev => [...prev, newHolding]);
    setSelectedCoin('');
    setAmount('');
    setPurchasePrice('');
    toast.success(`Added ${parsedAmount} ${coin.symbol} @ $${parsedPrice} to portfolio`);
  };

  const removeHolding = (id: string) => {
    setHoldings(prev => prev.filter(h => h.id !== id));
    toast.success('Removed from portfolio');
  };

  const getHoldingValue = (holding: Holding): number => {
    const price = prices.get(holding.coinId);
    return price ? holding.amount * price.current_price * rate : 0;
  };

  const getCostBasis = (holding: Holding): number => {
    return holding.amount * holding.purchasePrice * rate;
  };

  const getProfitLoss = (holding: Holding): { amount: number; percentage: number } => {
    const currentValue = getHoldingValue(holding);
    const costBasis = getCostBasis(holding);
    const plAmount = currentValue - costBasis;
    const plPercentage = costBasis > 0 ? (plAmount / costBasis) * 100 : 0;
    return { amount: plAmount, percentage: plPercentage };
  };

  const formatCurrency = (value: number): string => {
    return `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const totalValue = holdings.reduce((sum, h) => sum + getHoldingValue(h), 0);
  const totalCostBasis = holdings.reduce((sum, h) => sum + getCostBasis(h), 0);
  const totalPL = totalValue - totalCostBasis;
  const totalPLPercentage = totalCostBasis > 0 ? (totalPL / totalCostBasis) * 100 : 0;

  const exportAsJSON = () => {
    const data = aggregatedHoldings.map(h => {
      const price = prices.get(h.coinId);
      const pl = getProfitLoss(h);
      return {
        coin: h.name,
        symbol: h.symbol,
        amount: h.amount,
        avgPurchasePrice: h.avgPurchasePrice * rate,
        currentPrice: (price?.current_price || 0) * rate,
        costBasis: getCostBasis(h),
        value: getHoldingValue(h),
        profitLoss: pl.amount,
        profitLossPercent: pl.percentage,
        change24h: price?.price_change_percentage_24h || 0,
      };
    });
    const blob = new Blob([JSON.stringify({ currency: currency.toUpperCase(), portfolio: data, totalValue, totalCostBasis, totalPL, totalPLPercentage, exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-${currency}-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Portfolio exported as JSON');
  };

  const exportAsCSV = () => {
    const headers = ['Coin', 'Symbol', 'Amount', `Avg Purchase Price (${currency.toUpperCase()})`, `Current Price (${currency.toUpperCase()})`, 'Cost Basis', 'Value', 'P/L', 'P/L (%)', '24h Change (%)'];
    const rows = aggregatedHoldings.map(h => {
      const price = prices.get(h.coinId);
      const pl = getProfitLoss(h);
      return [
        h.name,
        h.symbol,
        h.amount,
        (h.avgPurchasePrice * rate).toFixed(2),
        ((price?.current_price || 0) * rate).toFixed(2),
        getCostBasis(h).toFixed(2),
        getHoldingValue(h).toFixed(2),
        pl.amount.toFixed(2),
        pl.percentage.toFixed(2),
        (price?.price_change_percentage_24h || 0).toFixed(2),
      ].join(',');
    });
    const csv = [headers.join(','), ...rows, '', `Total,,,,,${currencySymbol}${totalCostBasis.toFixed(2)},${currencySymbol}${totalValue.toFixed(2)},${currencySymbol}${totalPL.toFixed(2)},${totalPLPercentage.toFixed(2)}%`].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-${currency}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Portfolio exported as CSV');
  };

  // Aggregate holdings by coin for display with weighted average purchase price
  const aggregatedHoldings = holdings.reduce((acc, holding) => {
    const existing = acc.find(h => h.coinId === holding.coinId);
    if (existing) {
      const totalCost = existing.amount * existing.avgPurchasePrice + holding.amount * holding.purchasePrice;
      existing.amount += holding.amount;
      existing.avgPurchasePrice = totalCost / existing.amount;
      existing.ids.push(holding.id);
    } else {
      acc.push({ ...holding, avgPurchasePrice: holding.purchasePrice, ids: [holding.id] });
    }
    return acc;
  }, [] as (Holding & { ids: string[]; avgPurchasePrice: number })[]);

  return (
    <section className="py-20 bg-background">
      <div className="container px-4 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-gradient-bitcoin">Portfolio Tracker</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Track your cryptocurrency holdings in real-time. Add your coins and see your portfolio value update live.
          </p>
        </div>

        <div className="bg-card rounded-2xl p-6 border-glow">
          {/* Portfolio Summary */}
          <div className="flex flex-wrap gap-6 mb-8 justify-between items-start">
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-full bg-primary/20">
                  <Wallet className="w-6 h-6 text-primary" />
                </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Value</p>
                <p className="text-2xl font-bold text-primary">{formatCurrency(totalValue)}</p>
              </div>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Cost Basis</p>
              <p className="text-xl font-semibold text-foreground">{formatCurrency(totalCostBasis)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total P/L</p>
              <p className={`text-xl font-bold flex items-center gap-1 ${totalPL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {totalPL >= 0 ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                {totalPL >= 0 ? '+' : ''}{formatCurrency(totalPL)}
                <span className="text-sm">({totalPL >= 0 ? '+' : ''}{totalPLPercentage.toFixed(2)}%)</span>
              </p>
            </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Select value={currency} onValueChange={(v) => setCurrency(v as CurrencyCode)}>
                <SelectTrigger className="w-[90px] h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map(c => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.symbol} {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {lastUpdated && (
                <span className="hidden sm:inline">Updated: {lastUpdated.toLocaleTimeString()}</span>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={fetchPrices}
                disabled={isLoading}
                className="gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              {holdings.length > 0 && (
                <>
                  <Button variant="outline" size="sm" onClick={exportAsJSON} className="gap-2">
                    <FileJson className="w-4 h-4" />
                    <span className="hidden sm:inline">JSON</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={exportAsCSV} className="gap-2">
                    <FileSpreadsheet className="w-4 h-4" />
                    <span className="hidden sm:inline">CSV</span>
                  </Button>
                </>
              )}
              <PriceAlertManager
                coins={SUPPORTED_COINS}
                alerts={alerts}
                activeAlerts={activeAlerts}
                onAddAlert={addAlert}
                onRemoveAlert={removeAlert}
                onClearTriggered={clearTriggeredAlerts}
                currentPrices={prices}
                currencySymbol={currencySymbol}
                rate={rate}
              />
            </div>
          </div>

          {/* Add Holding Form */}
          <div className="flex flex-wrap gap-3 mb-8 p-4 bg-secondary/30 rounded-xl items-end">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Coin</label>
              <Select value={selectedCoin} onValueChange={setSelectedCoin}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select coin" />
                </SelectTrigger>
                <SelectContent>
                  {SUPPORTED_COINS.map(coin => (
                    <SelectItem key={coin.id} value={coin.id}>
                      {coin.name} ({coin.symbol})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Amount</label>
              <Input
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-[120px]"
                min="0"
                step="any"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Purchase Price ({currencySymbol})</label>
              <Input
                type="number"
                placeholder="0.00"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                className="w-[130px]"
                min="0"
                step="any"
              />
            </div>
            <Button onClick={addHolding} className="gap-2">
              <Plus className="w-4 h-4" />
              Add
            </Button>
          </div>

          {/* Holdings Table */}
          {aggregatedHoldings.length > 0 ? (
            <div className="rounded-xl overflow-hidden border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-secondary/50">
                    <TableHead>Coin</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Avg Cost</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Value</TableHead>
                    <TableHead className="text-right">P/L</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {aggregatedHoldings.map((holding) => {
                    const price = prices.get(holding.coinId);
                    const value = getHoldingValue(holding);
                    const pl = getProfitLoss(holding);
                    const isPLPositive = pl.amount >= 0;

                    return (
                      <TableRow key={holding.coinId}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {price?.image && (
                              <img src={price.image} alt={holding.name} className="w-8 h-8 rounded-full" />
                            )}
                            <div>
                              <p className="font-medium">{holding.name}</p>
                              <p className="text-sm text-muted-foreground">{holding.symbol}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {holding.amount.toLocaleString(undefined, { maximumFractionDigits: 8 })}
                        </TableCell>
                        <TableCell className="text-right font-mono text-muted-foreground">
                          {formatCurrency(holding.avgPurchasePrice * rate)}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {price ? formatCurrency(price.current_price * rate) : '—'}
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium text-primary">
                          {formatCurrency(value)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className={`flex flex-col items-end ${isPLPositive ? 'text-green-500' : 'text-red-500'}`}>
                            <span className="flex items-center gap-1 font-mono font-medium">
                              {isPLPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                              {isPLPositive ? '+' : ''}{formatCurrency(pl.amount)}
                            </span>
                            <span className="text-xs">
                              {isPLPositive ? '+' : ''}{pl.percentage.toFixed(2)}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => holding.ids.forEach(id => removeHolding(id))}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Wallet className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No holdings yet. Add your first cryptocurrency above!</p>
            </div>
          )}

          {/* Portfolio Allocation */}
          {aggregatedHoldings.length > 1 && totalValue > 0 && (
            <div className="mt-8">
              <h4 className="text-sm font-medium text-muted-foreground mb-4">Portfolio Allocation</h4>
              <div className="flex rounded-full overflow-hidden h-4">
                {aggregatedHoldings.map((holding, index) => {
                  const value = getHoldingValue(holding);
                  const percentage = (value / totalValue) * 100;
                  const colors = [
                    'bg-primary',
                    'bg-blue-500',
                    'bg-purple-500',
                    'bg-cyan-500',
                    'bg-green-500',
                    'bg-yellow-500',
                    'bg-pink-500',
                    'bg-orange-500',
                  ];
                  return (
                    <div
                      key={holding.coinId}
                      className={`${colors[index % colors.length]} transition-all duration-300`}
                      style={{ width: `${percentage}%` }}
                      title={`${holding.symbol}: ${percentage.toFixed(1)}%`}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-4 mt-3">
                {aggregatedHoldings.map((holding, index) => {
                  const value = getHoldingValue(holding);
                  const percentage = (value / totalValue) * 100;
                  const colors = [
                    'bg-primary',
                    'bg-blue-500',
                    'bg-purple-500',
                    'bg-cyan-500',
                    'bg-green-500',
                    'bg-yellow-500',
                    'bg-pink-500',
                    'bg-orange-500',
                  ];
                  return (
                    <div key={holding.coinId} className="flex items-center gap-2 text-sm">
                      <div className={`w-3 h-3 rounded-full ${colors[index % colors.length]}`} />
                      <span className="text-muted-foreground">{holding.symbol}: {percentage.toFixed(1)}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Portfolio Rebalancer */}
          {aggregatedHoldings.length > 0 && (
            <PortfolioRebalancer
              aggregatedHoldings={aggregatedHoldings}
              prices={prices}
              totalValue={totalValue}
              currencySymbol={currencySymbol}
              rate={rate}
              getHoldingValue={getHoldingValue}
            />
          )}

          {/* Portfolio Performance Chart */}
          {holdings.length > 0 && (
            <PortfolioPerformanceChart
              history={portfolioHistory}
              currencySymbol={currencySymbol}
              rate={rate}
              getHistoryForRange={getHistoryForRange}
              getPerformanceMetrics={getPerformanceMetrics}
            />
          )}
        </div>
      </div>
    </section>
  );
};

export default PortfolioTracker;
