import { useState, useEffect, useCallback } from 'react';
import { Eye, Plus, X, TrendingUp, TrendingDown, RefreshCw, Star, Bell, BellRing } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { toast } from 'sonner';
import { useWatchlist } from '@/hooks/useWatchlist';
import { usePriceAlerts } from '@/hooks/usePriceAlerts';
import { useSoundAlerts } from '@/hooks/useSoundAlerts';
import NotificationSettings from '@/components/NotificationSettings';

interface CoinPrice {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d_in_currency?: number;
  market_cap: number;
  total_volume: number;
  image: string;
  sparkline_in_7d?: { price: number[] };
}

const AVAILABLE_COINS = [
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
  { id: 'polygon', symbol: 'MATIC', name: 'Polygon' },
  { id: 'uniswap', symbol: 'UNI', name: 'Uniswap' },
  { id: 'litecoin', symbol: 'LTC', name: 'Litecoin' },
  { id: 'cosmos', symbol: 'ATOM', name: 'Cosmos' },
  { id: 'stellar', symbol: 'XLM', name: 'Stellar' },
];

interface WatchlistProps {
  currencySymbol: string;
  rate: number;
}

const Watchlist = ({ currencySymbol, rate }: WatchlistProps) => {
  const { watchlist, addToWatchlist, removeFromWatchlist, isInWatchlist } = useWatchlist();
  const { playAlertSound } = useSoundAlerts();
  const { alerts, activeAlerts, addAlert, removeAlert, checkAlerts, getAlertsForCoin } = usePriceAlerts(playAlertSound);
  const [prices, setPrices] = useState<Map<string, CoinPrice>>(new Map());
  const [selectedCoin, setSelectedCoin] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  
  // Alert form state
  const [alertCoinId, setAlertCoinId] = useState<string | null>(null);
  const [alertPrice, setAlertPrice] = useState('');
  const [alertDirection, setAlertDirection] = useState<'above' | 'below'>('above');

  const fetchPrices = useCallback(async () => {
    if (watchlist.length === 0) return;

    setIsLoading(true);
    try {
      const coinIds = watchlist.map(w => w.coinId).join(',');
      const response = await fetch(
        `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${coinIds}&order=market_cap_desc&sparkline=true&price_change_percentage=7d`
      );

      if (!response.ok) throw new Error('Failed to fetch prices');

      const data: CoinPrice[] = await response.json();
      const priceMap = new Map<string, CoinPrice>();
      data.forEach(coin => priceMap.set(coin.id, coin));
      setPrices(priceMap);
      setLastUpdated(new Date());
      
      // Check alerts with current prices
      checkAlerts(priceMap);
    } catch (error) {
      console.error('Error fetching watchlist prices:', error);
    } finally {
      setIsLoading(false);
    }
  }, [watchlist]);

  useEffect(() => {
    fetchPrices();
    const interval = setInterval(fetchPrices, 60000);
    return () => clearInterval(interval);
  }, [fetchPrices]);

  const handleAddCoin = () => {
    if (!selectedCoin) {
      toast.error('Please select a coin');
      return;
    }

    const coin = AVAILABLE_COINS.find(c => c.id === selectedCoin);
    if (!coin) return;

    if (isInWatchlist(coin.id)) {
      toast.error(`${coin.symbol} is already in your watchlist`);
      return;
    }

    addToWatchlist(coin.id, coin.symbol, coin.name);
    setSelectedCoin('');
    toast.success(`Added ${coin.symbol} to watchlist`);
  };

  const handleRemoveCoin = (coinId: string, symbol: string) => {
    removeFromWatchlist(coinId);
    toast.success(`Removed ${symbol} from watchlist`);
  };

  const handleAddAlert = (coinId: string, coinName: string, coinSymbol: string) => {
    if (!alertPrice || isNaN(parseFloat(alertPrice))) {
      toast.error('Please enter a valid price');
      return;
    }
    
    const threshold = parseFloat(alertPrice) / rate; // Convert to USD
    addAlert(coinId, coinName, coinSymbol, threshold, alertDirection);
    setAlertPrice('');
    setAlertCoinId(null);
  };

  const formatPrice = (price: number) => {
    const converted = price * rate;
    if (converted < 1) {
      return `${currencySymbol}${converted.toFixed(6)}`;
    }
    return `${currencySymbol}${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatLargeNumber = (num: number) => {
    const converted = num * rate;
    if (converted >= 1e12) return `${currencySymbol}${(converted / 1e12).toFixed(2)}T`;
    if (converted >= 1e9) return `${currencySymbol}${(converted / 1e9).toFixed(2)}B`;
    if (converted >= 1e6) return `${currencySymbol}${(converted / 1e6).toFixed(2)}M`;
    return `${currencySymbol}${converted.toLocaleString()}`;
  };

  // Mini sparkline component
  const Sparkline = ({ data }: { data: number[] }) => {
    if (!data || data.length === 0) return null;
    
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const height = 30;
    const width = 80;
    
    const points = data.map((value, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - ((value - min) / range) * height;
      return `${x},${y}`;
    }).join(' ');

    const isUp = data[data.length - 1] >= data[0];

    return (
      <svg width={width} height={height} className="overflow-visible">
        <polyline
          points={points}
          fill="none"
          stroke={isUp ? 'hsl(var(--chart-2))' : 'hsl(var(--destructive))'}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  };

  const availableToAdd = AVAILABLE_COINS.filter(c => !isInWatchlist(c.id));

  return (
    <section className="py-20 bg-gradient-card">
      <div className="container px-4 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-gradient-bitcoin">Watchlist</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Track your favorite cryptocurrencies without adding them to your portfolio.
          </p>
        </div>

        <div className="bg-card rounded-2xl p-6 border-glow">
          {/* Header with Add Form */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-primary/20">
                <Eye className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Your Watchlist</h3>
                <p className="text-sm text-muted-foreground">
                  {watchlist.length} coin{watchlist.length !== 1 ? 's' : ''} tracked
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <NotificationSettings />
              {lastUpdated && (
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  Updated: {lastUpdated.toLocaleTimeString()}
                </span>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={fetchPrices}
                disabled={isLoading || watchlist.length === 0}
                className="gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>

          {/* Add Coin Form */}
          <div className="flex flex-wrap gap-3 mb-6 p-4 bg-secondary/30 rounded-xl items-end">
            <div className="space-y-1 flex-1 min-w-[200px]">
              <label className="text-xs text-muted-foreground">Add to Watchlist</label>
              <Select value={selectedCoin} onValueChange={setSelectedCoin}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select coin to watch" />
                </SelectTrigger>
                <SelectContent>
                  {availableToAdd.map(coin => (
                    <SelectItem key={coin.id} value={coin.id}>
                      {coin.name} ({coin.symbol})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleAddCoin} className="gap-2" disabled={!selectedCoin}>
              <Plus className="w-4 h-4" />
              Add
            </Button>
          </div>

          {/* Watchlist Table */}
          {watchlist.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="pb-3 font-medium text-muted-foreground text-sm">Coin</th>
                    <th className="pb-3 font-medium text-muted-foreground text-sm text-right">Price</th>
                    <th className="pb-3 font-medium text-muted-foreground text-sm text-right">24h</th>
                    <th className="pb-3 font-medium text-muted-foreground text-sm text-right hidden md:table-cell">7d</th>
                    <th className="pb-3 font-medium text-muted-foreground text-sm text-right hidden lg:table-cell">Market Cap</th>
                    <th className="pb-3 font-medium text-muted-foreground text-sm text-center hidden sm:table-cell">7d Chart</th>
                    <th className="pb-3 font-medium text-muted-foreground text-sm text-center">Alerts</th>
                    <th className="pb-3 font-medium text-muted-foreground text-sm text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {watchlist.map((item) => {
                    const price = prices.get(item.coinId);
                    const change24h = price?.price_change_percentage_24h || 0;
                    const change7d = price?.price_change_percentage_7d_in_currency || 0;
                    const is24hPositive = change24h >= 0;
                    const is7dPositive = change7d >= 0;

                    return (
                      <tr key={item.coinId} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                        <td className="py-4">
                          <div className="flex items-center gap-3">
                            {price?.image && (
                              <img src={price.image} alt={item.name} className="w-8 h-8 rounded-full" />
                            )}
                            <div>
                              <p className="font-medium">{item.name}</p>
                              <p className="text-sm text-muted-foreground">{item.symbol}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 text-right font-mono font-medium text-primary">
                          {price ? formatPrice(price.current_price) : '—'}
                        </td>
                        <td className="py-4 text-right">
                          <span className={`flex items-center justify-end gap-1 ${is24hPositive ? 'text-chart-2' : 'text-destructive'}`}>
                            {is24hPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            {is24hPositive ? '+' : ''}{change24h.toFixed(2)}%
                          </span>
                        </td>
                        <td className="py-4 text-right hidden md:table-cell">
                          <span className={`flex items-center justify-end gap-1 ${is7dPositive ? 'text-chart-2' : 'text-destructive'}`}>
                            {is7dPositive ? '+' : ''}{change7d.toFixed(2)}%
                          </span>
                        </td>
                        <td className="py-4 text-right hidden lg:table-cell text-muted-foreground">
                          {price ? formatLargeNumber(price.market_cap) : '—'}
                        </td>
                        <td className="py-4 hidden sm:table-cell">
                          <div className="flex justify-center">
                            {price?.sparkline_in_7d?.price && (
                              <Sparkline data={price.sparkline_in_7d.price} />
                            )}
                          </div>
                        </td>
                        <td className="py-4">
                          <div className="flex justify-center">
                            <Popover open={alertCoinId === item.coinId} onOpenChange={(open) => {
                              if (open) {
                                setAlertCoinId(item.coinId);
                                setAlertPrice('');
                              } else {
                                setAlertCoinId(null);
                              }
                            }}>
                              <PopoverTrigger asChild>
                                <Button variant="ghost" size="sm" className="relative">
                                  {getAlertsForCoin(item.coinId).filter(a => !a.triggered).length > 0 ? (
                                    <>
                                      <BellRing className="w-4 h-4 text-primary" />
                                      <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full w-4 h-4 flex items-center justify-center">
                                        {getAlertsForCoin(item.coinId).filter(a => !a.triggered).length}
                                      </span>
                                    </>
                                  ) : (
                                    <Bell className="w-4 h-4 text-muted-foreground" />
                                  )}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-72" align="end">
                                <div className="space-y-3">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-medium">{item.symbol} Price Alert</h4>
                                    {price && (
                                      <span className="text-xs text-muted-foreground">
                                        Now: {formatPrice(price.current_price)}
                                      </span>
                                    )}
                                  </div>
                                  
                                  <div className="flex gap-2">
                                    <select
                                      value={alertDirection}
                                      onChange={(e) => setAlertDirection(e.target.value as 'above' | 'below')}
                                      className="px-2 py-1 rounded border border-input bg-background text-sm"
                                    >
                                      <option value="above">Above</option>
                                      <option value="below">Below</option>
                                    </select>
                                    <Input
                                      type="number"
                                      placeholder="Target price"
                                      value={alertPrice}
                                      onChange={(e) => setAlertPrice(e.target.value)}
                                      className="flex-1"
                                    />
                                    <Button 
                                      size="sm" 
                                      onClick={() => handleAddAlert(item.coinId, item.name, item.symbol)}
                                    >
                                      Set
                                    </Button>
                                  </div>
                                  
                                  {/* Existing alerts for this coin */}
                                  {getAlertsForCoin(item.coinId).filter(a => !a.triggered).length > 0 && (
                                    <div className="space-y-2 pt-2 border-t border-border">
                                      <p className="text-xs text-muted-foreground">Active Alerts</p>
                                      {getAlertsForCoin(item.coinId).filter(a => !a.triggered).map(alert => (
                                        <div key={alert.id} className="flex items-center justify-between text-sm bg-secondary/50 p-2 rounded">
                                          <span>
                                            {alert.direction === 'above' ? '↑' : '↓'} {currencySymbol}{(alert.threshold * rate).toLocaleString()}
                                          </span>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeAlert(alert.id)}
                                            className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                                          >
                                            <X className="w-3 h-3" />
                                          </Button>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </PopoverContent>
                            </Popover>
                          </div>
                        </td>
                        <td className="py-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveCoin(item.coinId, item.symbol)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Star className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Your watchlist is empty.</p>
              <p className="text-sm mt-1">Add coins above to start tracking!</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default Watchlist;
