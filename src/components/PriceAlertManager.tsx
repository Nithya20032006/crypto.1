import { useState } from 'react';
import { Bell, BellRing, X, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { PriceAlert } from '@/hooks/usePriceAlerts';
import { toast } from 'sonner';

interface Coin {
  id: string;
  symbol: string;
  name: string;
}

interface PriceAlertManagerProps {
  coins: Coin[];
  alerts: PriceAlert[];
  activeAlerts: PriceAlert[];
  onAddAlert: (
    coinId: string,
    coinName: string,
    coinSymbol: string,
    threshold: number,
    direction: 'above' | 'below'
  ) => void;
  onRemoveAlert: (id: string) => void;
  onClearTriggered: () => void;
  currentPrices: Map<string, { current_price: number }>;
  currencySymbol: string;
  rate: number;
}

const PriceAlertManager = ({
  coins,
  alerts,
  activeAlerts,
  onAddAlert,
  onRemoveAlert,
  onClearTriggered,
  currentPrices,
  currencySymbol,
  rate,
}: PriceAlertManagerProps) => {
  const [selectedCoin, setSelectedCoin] = useState<string>('');
  const [alertPrice, setAlertPrice] = useState('');
  const [alertDirection, setAlertDirection] = useState<'above' | 'below'>('above');

  const handleAddAlert = () => {
    const threshold = parseFloat(alertPrice);
    if (!selectedCoin) {
      toast.error('Please select a coin');
      return;
    }
    if (isNaN(threshold) || threshold <= 0) {
      toast.error('Please enter a valid price');
      return;
    }
    if (threshold > 10000000) {
      toast.error('Price too large');
      return;
    }

    const coin = coins.find(c => c.id === selectedCoin);
    if (!coin) return;

    // Convert to USD for storage (alerts are checked against USD prices)
    const thresholdUSD = threshold / rate;
    
    onAddAlert(coin.id, coin.name, coin.symbol, thresholdUSD, alertDirection);
    setAlertPrice('');
  };

  const triggeredAlerts = alerts.filter(a => a.triggered);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="relative gap-2">
          {activeAlerts.length > 0 ? (
            <BellRing className="w-4 h-4 text-primary" />
          ) : (
            <Bell className="w-4 h-4" />
          )}
          <span className="hidden sm:inline">Alerts</span>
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
            <h4 className="font-medium text-sm">Price Alerts</h4>
            <p className="text-xs text-muted-foreground">
              Get notified when coins cross your target price
            </p>
          </div>

          {/* Add Alert Form */}
          <div className="space-y-2 p-3 bg-secondary/30 rounded-lg">
            <Select value={selectedCoin} onValueChange={setSelectedCoin}>
              <SelectTrigger className="w-full h-8 text-sm">
                <SelectValue placeholder="Select coin" />
              </SelectTrigger>
              <SelectContent>
                {coins.map(coin => {
                  const price = currentPrices.get(coin.id);
                  return (
                    <SelectItem key={coin.id} value={coin.id}>
                      <span className="flex items-center justify-between gap-2">
                        <span>{coin.symbol}</span>
                        {price && (
                          <span className="text-muted-foreground text-xs">
                            {currencySymbol}{(price.current_price * rate).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </span>
                        )}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            
            <div className="flex gap-2">
              <select
                value={alertDirection}
                onChange={(e) => setAlertDirection(e.target.value as 'above' | 'below')}
                className="px-2 py-1 text-sm border border-border rounded-md bg-background h-8"
              >
                <option value="above">Above</option>
                <option value="below">Below</option>
              </select>
              <Input
                type="number"
                placeholder={`Price (${currencySymbol})`}
                value={alertPrice}
                onChange={(e) => setAlertPrice(e.target.value)}
                className="flex-1 h-8"
              />
              <Button size="sm" onClick={handleAddAlert} className="h-8 px-2">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Active Alerts */}
          {activeAlerts.length > 0 && (
            <div className="space-y-2">
              <h5 className="text-xs font-medium text-muted-foreground">
                Active ({activeAlerts.length})
              </h5>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {activeAlerts.map((alert) => {
                  const displayPrice = alert.threshold * rate;
                  return (
                    <div
                      key={alert.id}
                      className="flex items-center justify-between text-xs p-2 rounded-md bg-secondary"
                    >
                      <span className="flex items-center gap-2">
                        <span className="font-medium">{alert.coinSymbol}</span>
                        <span className="text-muted-foreground">
                          {alert.direction === 'above' ? '↑' : '↓'}{' '}
                          {currencySymbol}{displayPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </span>
                      </span>
                      <button
                        onClick={() => onRemoveAlert(alert.id)}
                        className="text-muted-foreground hover:text-foreground p-1"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Triggered Alerts */}
          {triggeredAlerts.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-medium text-muted-foreground">
                  Triggered ({triggeredAlerts.length})
                </h5>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClearTriggered}
                  className="h-6 text-xs px-2"
                >
                  <Trash2 className="w-3 h-3 mr-1" />
                  Clear
                </Button>
              </div>
              <div className="space-y-1 max-h-24 overflow-y-auto">
                {triggeredAlerts.map((alert) => {
                  const displayPrice = alert.threshold * rate;
                  return (
                    <div
                      key={alert.id}
                      className="flex items-center justify-between text-xs p-2 rounded-md bg-muted/50 text-muted-foreground line-through"
                    >
                      <span className="flex items-center gap-2">
                        <span>{alert.coinSymbol}</span>
                        <span>
                          {alert.direction === 'above' ? '↑' : '↓'}{' '}
                          {currencySymbol}{displayPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </span>
                      </span>
                      <button
                        onClick={() => onRemoveAlert(alert.id)}
                        className="text-muted-foreground hover:text-foreground p-1"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {alerts.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-2">
              No alerts set. Add your first alert above!
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default PriceAlertManager;
