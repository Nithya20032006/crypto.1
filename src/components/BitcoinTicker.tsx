import { useEffect, useState, useRef } from "react";
import { TrendingUp, TrendingDown, Activity, Bell, BellRing, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ThemeToggle } from "@/components/ThemeToggle";

interface PriceData {
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  marketCap: number;
  volume: number;
  lastUpdated: Date;
}

interface PriceAlert {
  id: string;
  threshold: number;
  direction: "above" | "below";
  triggered: boolean;
}

const BitcoinTicker = () => {
  const [priceData, setPriceData] = useState<PriceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [newAlertPrice, setNewAlertPrice] = useState("");
  const [alertDirection, setAlertDirection] = useState<"above" | "below">("above");
  const previousPrice = useRef<number | null>(null);

  const fetchPrice = async () => {
    try {
      const response = await fetch(
        "https://api.coingecko.com/api/v3/coins/bitcoin?localization=false&tickers=false&community_data=false&developer_data=false"
      );
      
      if (!response.ok) throw new Error("Failed to fetch");
      
      const data = await response.json();
      
      const newPrice = data.market_data.current_price.usd;
      
      setPriceData({
        price: newPrice,
        change24h: data.market_data.price_change_percentage_24h,
        high24h: data.market_data.high_24h.usd,
        low24h: data.market_data.low_24h.usd,
        marketCap: data.market_data.market_cap.usd,
        volume: data.market_data.total_volume.usd,
        lastUpdated: new Date(),
      });
      
      // Check alerts
      if (previousPrice.current !== null) {
        checkAlerts(newPrice, previousPrice.current);
      }
      previousPrice.current = newPrice;
      
      setError(null);
    } catch (err) {
      setError("Unable to fetch live data");
    } finally {
      setLoading(false);
    }
  };

  const checkAlerts = (currentPrice: number, prevPrice: number) => {
    setAlerts((prevAlerts) => {
      const updatedAlerts = prevAlerts.map((alert) => {
        if (alert.triggered) return alert;

        const crossedAbove = alert.direction === "above" && 
          prevPrice < alert.threshold && currentPrice >= alert.threshold;
        const crossedBelow = alert.direction === "below" && 
          prevPrice > alert.threshold && currentPrice <= alert.threshold;

        if (crossedAbove || crossedBelow) {
          toast.success(
            `🚨 Price Alert Triggered!`,
            {
              description: `Bitcoin ${alert.direction === "above" ? "rose above" : "fell below"} $${alert.threshold.toLocaleString()}! Current: $${currentPrice.toLocaleString()}`,
              duration: 10000,
            }
          );
          return { ...alert, triggered: true };
        }
        return alert;
      });
      return updatedAlerts;
    });
  };

  const addAlert = () => {
    const threshold = parseFloat(newAlertPrice);
    if (isNaN(threshold) || threshold <= 0) {
      toast.error("Please enter a valid price");
      return;
    }

    const newAlert: PriceAlert = {
      id: crypto.randomUUID(),
      threshold,
      direction: alertDirection,
      triggered: false,
    };

    setAlerts((prev) => [...prev, newAlert]);
    setNewAlertPrice("");
    toast.success(`Alert set for BTC ${alertDirection} $${threshold.toLocaleString()}`);
  };

  const removeAlert = (id: string) => {
    setAlerts((prev) => prev.filter((alert) => alert.id !== id));
  };

  useEffect(() => {
    fetchPrice();
    const interval = setInterval(fetchPrice, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatPrice = (price: number) => {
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
    return formatPrice(num);
  };

  const activeAlerts = alerts.filter((a) => !a.triggered);

  if (loading) {
    return (
      <div className="bg-card/80 backdrop-blur-sm border-b border-border py-2">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <Activity className="w-4 h-4 animate-pulse" />
            <span className="text-sm">Loading live Bitcoin data...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !priceData) {
    return (
      <div className="bg-card/80 backdrop-blur-sm border-b border-border py-2">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <Activity className="w-4 h-4" />
            <span className="text-sm">{error || "Unable to load data"}</span>
          </div>
        </div>
      </div>
    );
  }

  const isPositive = priceData.change24h >= 0;

  return (
    <div className="bg-card/80 backdrop-blur-sm border-b border-border py-2 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between w-full gap-4 text-sm">
          {/* Theme Toggle - Left side */}
          <div className="flex-shrink-0">
            <ThemeToggle />
          </div>

          {/* Center content */}
          <div className="flex flex-wrap items-center justify-center gap-4 md:gap-8 flex-1">
            {/* Live indicator */}
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary/60 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              <span className="text-muted-foreground text-xs">LIVE</span>
            </div>

          {/* Price */}
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">BTC/USD</span>
            <span className="font-bold text-primary text-lg">
              {formatPrice(priceData.price)}
            </span>
          </div>

          {/* 24h Change */}
          <div className="flex items-center gap-1">
            {isPositive ? (
              <TrendingUp className="w-4 h-4 text-chart-2" />
            ) : (
              <TrendingDown className="w-4 h-4 text-destructive" />
            )}
            <span className={isPositive ? "text-chart-2" : "text-destructive"}>
              {isPositive ? "+" : ""}
              {priceData.change24h.toFixed(2)}%
            </span>
          </div>

          {/* 24h High/Low - hidden on mobile */}
          <div className="hidden md:flex items-center gap-4 text-xs">
            <div>
              <span className="text-muted-foreground">24h High: </span>
              <span className="text-chart-2">{formatPrice(priceData.high24h)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">24h Low: </span>
              <span className="text-destructive">{formatPrice(priceData.low24h)}</span>
            </div>
          </div>

          {/* Market Cap & Volume - hidden on smaller screens */}
          <div className="hidden lg:flex items-center gap-4 text-xs">
            <div>
              <span className="text-muted-foreground">Market Cap: </span>
              <span className="text-foreground">{formatLargeNumber(priceData.marketCap)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">24h Vol: </span>
              <span className="text-foreground">{formatLargeNumber(priceData.volume)}</span>
            </div>
          </div>

          {/* Price Alert Button */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className="relative">
                {activeAlerts.length > 0 ? (
                  <BellRing className="w-4 h-4 text-primary" />
                ) : (
                  <Bell className="w-4 h-4" />
                )}
                {activeAlerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full w-4 h-4 flex items-center justify-center">
                    {activeAlerts.length}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="end">
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Set Price Alert</h4>
                  <p className="text-xs text-muted-foreground">
                    Get notified when BTC crosses your target price
                  </p>
                </div>

                <div className="flex gap-2">
                  <select
                    value={alertDirection}
                    onChange={(e) => setAlertDirection(e.target.value as "above" | "below")}
                    className="px-2 py-1 text-sm border border-border rounded-md bg-background"
                  >
                    <option value="above">Above</option>
                    <option value="below">Below</option>
                  </select>
                  <Input
                    type="number"
                    placeholder="e.g., 100000"
                    value={newAlertPrice}
                    onChange={(e) => setNewAlertPrice(e.target.value)}
                    className="flex-1"
                  />
                  <Button size="sm" onClick={addAlert}>
                    Set
                  </Button>
                </div>

                {alerts.length > 0 && (
                  <div className="space-y-2">
                    <h5 className="text-xs font-medium text-muted-foreground">Active Alerts</h5>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {alerts.map((alert) => (
                        <div
                          key={alert.id}
                          className={`flex items-center justify-between text-xs p-2 rounded-md ${
                            alert.triggered
                              ? "bg-muted/50 text-muted-foreground line-through"
                              : "bg-secondary"
                          }`}
                        >
                          <span>
                            {alert.direction === "above" ? "↑" : "↓"} $
                            {alert.threshold.toLocaleString()}
                            {alert.triggered && " (triggered)"}
                          </span>
                          <button
                            onClick={() => removeAlert(alert.id)}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BitcoinTicker;
