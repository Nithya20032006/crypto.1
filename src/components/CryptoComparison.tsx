import { useEffect, useState } from "react";
import { TrendingUp, TrendingDown, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CoinData {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d_in_currency: number;
  market_cap: number;
  total_volume: number;
  sparkline_in_7d: { price: number[] };
}

const CryptoComparison = () => {
  const [coins, setCoins] = useState<CoinData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchCoins = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,binancecoin,solana,ripple,cardano,dogecoin,polkadot&order=market_cap_desc&sparkline=true&price_change_percentage=7d"
      );

      if (!response.ok) throw new Error("Failed to fetch");

      const data = await response.json();
      setCoins(data);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      setError("Unable to fetch cryptocurrency data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoins();
    const interval = setInterval(fetchCoins, 60000); // Update every minute
    return () => clearInterval(interval);
  }, []);

  const formatPrice = (price: number) => {
    if (price < 1) {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 4,
        maximumFractionDigits: 6,
      }).format(price);
    }
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price);
  };

  const formatLargeNumber = (num: number) => {
    if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    return `$${num.toLocaleString()}`;
  };

  const MiniSparkline = ({ data, isPositive }: { data: number[]; isPositive: boolean }) => {
    if (!data || data.length === 0) return null;
    
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    
    const points = data
      .filter((_, i) => i % 4 === 0) // Sample every 4th point for performance
      .map((price, i, arr) => {
        const x = (i / (arr.length - 1)) * 60;
        const y = 20 - ((price - min) / range) * 18;
        return `${x},${y}`;
      })
      .join(" ");

    return (
      <svg width="60" height="24" className="inline-block">
        <polyline
          points={points}
          fill="none"
          stroke={isPositive ? "hsl(var(--chart-2))" : "hsl(var(--destructive))"}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  };

  if (loading && coins.length === 0) {
    return (
      <section id="crypto-comparison" className="py-20 px-4 bg-secondary/30">
        <div className="container mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="text-gradient-bitcoin">Cryptocurrency</span> Comparison
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Loading live market data...
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-card rounded-xl p-4 animate-pulse">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-muted rounded-full" />
                  <div className="space-y-2">
                    <div className="h-4 w-20 bg-muted rounded" />
                    <div className="h-3 w-12 bg-muted rounded" />
                  </div>
                </div>
                <div className="h-6 w-24 bg-muted rounded mb-2" />
                <div className="h-4 w-16 bg-muted rounded" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section id="crypto-comparison" className="py-20 px-4 bg-secondary/30">
        <div className="container mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            <span className="text-gradient-bitcoin">Cryptocurrency</span> Comparison
          </h2>
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button onClick={fetchCoins} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section id="crypto-comparison" className="py-20 px-4 bg-secondary/30">
      <div className="container mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            <span className="text-gradient-bitcoin">Cryptocurrency</span> Comparison
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto mb-4">
            Compare Bitcoin with other top cryptocurrencies. Live market data updated every minute.
          </p>
          <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
            {lastUpdated && (
              <span>Last updated: {lastUpdated.toLocaleTimeString()}</span>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={fetchCoins}
              disabled={loading}
              className="h-6 px-2"
            >
              <RefreshCw className={`w-3 h-3 mr-1 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {coins.map((coin, index) => {
            const isPositive24h = coin.price_change_percentage_24h >= 0;
            const isPositive7d = (coin.price_change_percentage_7d_in_currency ?? 0) >= 0;

            return (
              <div
                key={coin.id}
                className={`bg-card rounded-xl p-4 border transition-all hover:scale-[1.02] ${
                  index === 0 ? "border-primary/50 ring-1 ring-primary/20" : "border-border"
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={coin.image}
                      alt={coin.name}
                      className="w-10 h-10 rounded-full"
                    />
                    <div>
                      <h3 className="font-semibold text-foreground">{coin.name}</h3>
                      <span className="text-xs text-muted-foreground uppercase">
                        {coin.symbol}
                      </span>
                    </div>
                  </div>
                  {index === 0 && (
                    <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">
                      #1
                    </span>
                  )}
                </div>

                <div className="mb-3">
                  <div className="text-xl font-bold text-foreground">
                    {formatPrice(coin.current_price)}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex items-center gap-1">
                      {isPositive24h ? (
                        <TrendingUp className="w-3 h-3 text-chart-2" />
                      ) : (
                        <TrendingDown className="w-3 h-3 text-destructive" />
                      )}
                      <span
                        className={`text-sm ${
                          isPositive24h ? "text-chart-2" : "text-destructive"
                        }`}
                      >
                        {isPositive24h ? "+" : ""}
                        {coin.price_change_percentage_24h?.toFixed(2) ?? "0.00"}%
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">24h</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-xs text-muted-foreground">
                    <div>MCap: {formatLargeNumber(coin.market_cap)}</div>
                  </div>
                  <MiniSparkline
                    data={coin.sparkline_in_7d?.price || []}
                    isPositive={isPositive7d}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Comparison Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left p-4 font-medium text-muted-foreground">#</th>
                  <th className="text-left p-4 font-medium text-muted-foreground">Coin</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">Price</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">24h %</th>
                  <th className="text-right p-4 font-medium text-muted-foreground hidden md:table-cell">7d %</th>
                  <th className="text-right p-4 font-medium text-muted-foreground hidden lg:table-cell">Market Cap</th>
                  <th className="text-right p-4 font-medium text-muted-foreground hidden lg:table-cell">Volume (24h)</th>
                  <th className="text-right p-4 font-medium text-muted-foreground hidden md:table-cell">7d Chart</th>
                </tr>
              </thead>
              <tbody>
                {coins.map((coin, index) => {
                  const isPositive24h = coin.price_change_percentage_24h >= 0;
                  const change7d = coin.price_change_percentage_7d_in_currency ?? 0;
                  const isPositive7d = change7d >= 0;

                  return (
                    <tr
                      key={coin.id}
                      className="border-b border-border/50 hover:bg-muted/30 transition-colors"
                    >
                      <td className="p-4 text-muted-foreground">{index + 1}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <img
                            src={coin.image}
                            alt={coin.name}
                            className="w-6 h-6 rounded-full"
                          />
                          <span className="font-medium text-foreground">{coin.name}</span>
                          <span className="text-muted-foreground uppercase text-xs">
                            {coin.symbol}
                          </span>
                        </div>
                      </td>
                      <td className="p-4 text-right font-medium text-foreground">
                        {formatPrice(coin.current_price)}
                      </td>
                      <td className="p-4 text-right">
                        <span
                          className={`flex items-center justify-end gap-1 ${
                            isPositive24h ? "text-chart-2" : "text-destructive"
                          }`}
                        >
                          {isPositive24h ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : (
                            <TrendingDown className="w-3 h-3" />
                          )}
                          {isPositive24h ? "+" : ""}
                          {coin.price_change_percentage_24h?.toFixed(2) ?? "0.00"}%
                        </span>
                      </td>
                      <td className="p-4 text-right hidden md:table-cell">
                        <span
                          className={isPositive7d ? "text-chart-2" : "text-destructive"}
                        >
                          {isPositive7d ? "+" : ""}
                          {change7d.toFixed(2)}%
                        </span>
                      </td>
                      <td className="p-4 text-right text-muted-foreground hidden lg:table-cell">
                        {formatLargeNumber(coin.market_cap)}
                      </td>
                      <td className="p-4 text-right text-muted-foreground hidden lg:table-cell">
                        {formatLargeNumber(coin.total_volume)}
                      </td>
                      <td className="p-4 text-right hidden md:table-cell">
                        <MiniSparkline
                          data={coin.sparkline_in_7d?.price || []}
                          isPositive={isPositive7d}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          Data provided by CoinGecko API. Prices in USD.
        </p>
      </div>
    </section>
  );
};

export default CryptoComparison;
