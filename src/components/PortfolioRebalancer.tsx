import { useState, useEffect, useMemo } from 'react';
import { Scale, Target, TrendingUp, TrendingDown, ArrowRight, Settings2, Check, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { toast } from 'sonner';

interface AggregatedHolding {
  id: string;
  coinId: string;
  symbol: string;
  name: string;
  amount: number;
  purchasePrice: number;
  purchaseDate: string;
  avgPurchasePrice: number;
  ids: string[];
}

interface CoinPrice {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
  image: string;
}

interface TargetAllocation {
  coinId: string;
  target: number; // percentage 0-100
}

interface RebalanceSuggestion {
  coinId: string;
  symbol: string;
  name: string;
  currentAllocation: number;
  targetAllocation: number;
  difference: number;
  action: 'buy' | 'sell' | 'hold';
  amountUSD: number;
  amountCoin: number;
  currentPrice: number;
}

interface PortfolioRebalancerProps {
  aggregatedHoldings: AggregatedHolding[];
  prices: Map<string, CoinPrice>;
  totalValue: number;
  currencySymbol: string;
  rate: number;
  getHoldingValue: (holding: AggregatedHolding) => number;
}

const STORAGE_KEY = 'crypto-target-allocations';
const REBALANCE_THRESHOLD = 1; // Minimum % difference to suggest rebalancing

const PortfolioRebalancer = ({
  aggregatedHoldings,
  prices,
  totalValue,
  currencySymbol,
  rate,
  getHoldingValue,
}: PortfolioRebalancerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [targetAllocations, setTargetAllocations] = useState<TargetAllocation[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });
  const [tempAllocations, setTempAllocations] = useState<Map<string, string>>(new Map());

  // Initialize temp allocations when entering edit mode
  useEffect(() => {
    if (isEditing) {
      const temp = new Map<string, string>();
      aggregatedHoldings.forEach(h => {
        const existing = targetAllocations.find(t => t.coinId === h.coinId);
        temp.set(h.coinId, existing ? existing.target.toString() : '');
      });
      setTempAllocations(temp);
    }
  }, [isEditing, aggregatedHoldings, targetAllocations]);

  // Save target allocations to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(targetAllocations));
  }, [targetAllocations]);

  const handleAllocationChange = (coinId: string, value: string) => {
    setTempAllocations(prev => {
      const next = new Map(prev);
      next.set(coinId, value);
      return next;
    });
  };

  const saveAllocations = () => {
    const newAllocations: TargetAllocation[] = [];
    let total = 0;

    tempAllocations.forEach((value, coinId) => {
      const parsed = parseFloat(value);
      if (!isNaN(parsed) && parsed > 0) {
        newAllocations.push({ coinId, target: parsed });
        total += parsed;
      }
    });

    if (total > 100) {
      toast.error('Total allocation cannot exceed 100%');
      return;
    }

    setTargetAllocations(newAllocations);
    setIsEditing(false);
    toast.success('Target allocations saved');
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setTempAllocations(new Map());
  };

  const totalTargetAllocation = useMemo(() => {
    return targetAllocations.reduce((sum, t) => sum + t.target, 0);
  }, [targetAllocations]);

  const suggestions: RebalanceSuggestion[] = useMemo(() => {
    if (targetAllocations.length === 0 || totalValue === 0) return [];

    return aggregatedHoldings.map(holding => {
      const price = prices.get(holding.coinId);
      const currentValue = getHoldingValue(holding);
      const currentAllocation = (currentValue / totalValue) * 100;
      const target = targetAllocations.find(t => t.coinId === holding.coinId);
      const targetAllocation = target?.target || 0;
      const difference = targetAllocation - currentAllocation;
      
      // Calculate how much to buy/sell in USD
      const targetValueUSD = (targetAllocation / 100) * totalValue;
      const amountUSD = Math.abs(targetValueUSD - currentValue);
      const currentPrice = price?.current_price || 0;
      const amountCoin = currentPrice > 0 ? amountUSD / (currentPrice * rate) : 0;

      let action: 'buy' | 'sell' | 'hold' = 'hold';
      if (difference > REBALANCE_THRESHOLD) {
        action = 'buy';
      } else if (difference < -REBALANCE_THRESHOLD) {
        action = 'sell';
      }

      return {
        coinId: holding.coinId,
        symbol: holding.symbol,
        name: holding.name,
        currentAllocation,
        targetAllocation,
        difference,
        action,
        amountUSD: amountUSD * rate,
        amountCoin,
        currentPrice: currentPrice * rate,
      };
    }).filter(s => s.targetAllocation > 0 || s.currentAllocation > 0)
      .sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference));
  }, [aggregatedHoldings, prices, totalValue, targetAllocations, getHoldingValue, rate]);

  const hasTargets = targetAllocations.length > 0;
  const needsRebalancing = suggestions.some(s => s.action !== 'hold');

  const formatCurrency = (value: number): string => {
    return `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  if (aggregatedHoldings.length === 0) {
    return null;
  }

  return (
    <div className="mt-8">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="w-full justify-between gap-2 h-auto py-3">
            <div className="flex items-center gap-3">
              <Scale className="w-5 h-5 text-primary" />
              <div className="text-left">
                <p className="font-medium">Portfolio Rebalancing</p>
                <p className="text-xs text-muted-foreground">
                  {hasTargets 
                    ? needsRebalancing 
                      ? 'Rebalancing suggestions available'
                      : 'Portfolio is balanced'
                    : 'Set target allocations to get suggestions'
                  }
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {hasTargets && needsRebalancing && (
                <Badge variant="secondary" className="bg-amber-500/20 text-amber-600 border-amber-500/30">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Needs Rebalancing
                </Badge>
              )}
              {hasTargets && !needsRebalancing && (
                <Badge variant="secondary" className="bg-green-500/20 text-green-600 border-green-500/30">
                  <Check className="w-3 h-3 mr-1" />
                  Balanced
                </Badge>
              )}
            </div>
          </Button>
        </CollapsibleTrigger>

        <CollapsibleContent className="mt-4 space-y-6">
          {/* Target Allocation Settings */}
          <div className="bg-secondary/30 rounded-xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-medium flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" />
                Target Allocations
              </h4>
              {!isEditing ? (
                <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
                  <Settings2 className="w-4 h-4 mr-2" />
                  {hasTargets ? 'Edit' : 'Set Targets'}
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={cancelEditing}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={saveAllocations}>
                    <Check className="w-4 h-4 mr-2" />
                    Save
                  </Button>
                </div>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-3">
                {aggregatedHoldings.map(holding => {
                  const price = prices.get(holding.coinId);
                  return (
                    <div key={holding.coinId} className="flex items-center gap-3">
                      <div className="flex items-center gap-2 min-w-[120px]">
                        {price?.image && (
                          <img src={price.image} alt={holding.name} className="w-6 h-6 rounded-full" />
                        )}
                        <span className="font-medium text-sm">{holding.symbol}</span>
                      </div>
                      <Input
                        type="number"
                        placeholder="0"
                        value={tempAllocations.get(holding.coinId) || ''}
                        onChange={(e) => handleAllocationChange(holding.coinId, e.target.value)}
                        className="w-24"
                        min="0"
                        max="100"
                        step="1"
                      />
                      <span className="text-sm text-muted-foreground">%</span>
                    </div>
                  );
                })}
                <div className="pt-2 border-t border-border">
                  <p className={`text-sm ${
                    Array.from(tempAllocations.values()).reduce((sum, v) => sum + (parseFloat(v) || 0), 0) > 100 
                      ? 'text-destructive' 
                      : 'text-muted-foreground'
                  }`}>
                    Total: {Array.from(tempAllocations.values()).reduce((sum, v) => sum + (parseFloat(v) || 0), 0).toFixed(1)}%
                    {Array.from(tempAllocations.values()).reduce((sum, v) => sum + (parseFloat(v) || 0), 0) < 100 && (
                      <span className="text-muted-foreground ml-2">
                        (Remaining {(100 - Array.from(tempAllocations.values()).reduce((sum, v) => sum + (parseFloat(v) || 0), 0)).toFixed(1)}% unallocated)
                      </span>
                    )}
                  </p>
                </div>
              </div>
            ) : hasTargets ? (
              <div className="space-y-2">
                {aggregatedHoldings.map(holding => {
                  const target = targetAllocations.find(t => t.coinId === holding.coinId);
                  const price = prices.get(holding.coinId);
                  const currentValue = getHoldingValue(holding);
                  const currentAllocation = totalValue > 0 ? (currentValue / totalValue) * 100 : 0;
                  
                  if (!target && currentAllocation < 0.1) return null;

                  return (
                    <div key={holding.coinId} className="flex items-center gap-3">
                      <div className="flex items-center gap-2 min-w-[80px]">
                        {price?.image && (
                          <img src={price.image} alt={holding.name} className="w-5 h-5 rounded-full" />
                        )}
                        <span className="text-sm font-medium">{holding.symbol}</span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs text-muted-foreground w-16">
                            {currentAllocation.toFixed(1)}%
                          </span>
                          <Progress 
                            value={currentAllocation} 
                            className="flex-1 h-2"
                          />
                          <ArrowRight className="w-3 h-3 text-muted-foreground" />
                          <Progress 
                            value={target?.target || 0} 
                            className="flex-1 h-2 [&>div]:bg-primary/50"
                          />
                          <span className="text-xs font-medium w-16 text-right">
                            {target?.target || 0}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <p className="text-xs text-muted-foreground pt-2">
                  Left bar = Current | Right bar = Target
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No target allocations set. Click "Set Targets" to define your ideal portfolio distribution.
              </p>
            )}
          </div>

          {/* Rebalancing Suggestions */}
          {hasTargets && suggestions.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2">
                <Scale className="w-4 h-4 text-primary" />
                Rebalancing Suggestions
              </h4>
              
              {suggestions.map(suggestion => {
                const price = prices.get(suggestion.coinId);
                
                return (
                  <div 
                    key={suggestion.coinId} 
                    className={`p-4 rounded-xl border ${
                      suggestion.action === 'hold' 
                        ? 'bg-secondary/20 border-border' 
                        : suggestion.action === 'buy'
                        ? 'bg-green-500/10 border-green-500/30'
                        : 'bg-red-500/10 border-red-500/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        {price?.image && (
                          <img src={price.image} alt={suggestion.name} className="w-8 h-8 rounded-full" />
                        )}
                        <div>
                          <p className="font-medium">{suggestion.name}</p>
                          <p className="text-sm text-muted-foreground">{suggestion.symbol}</p>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        {suggestion.action === 'hold' ? (
                          <Badge variant="secondary" className="bg-secondary">
                            <Check className="w-3 h-3 mr-1" />
                            On Target
                          </Badge>
                        ) : (
                          <Badge 
                            variant="secondary" 
                            className={suggestion.action === 'buy' 
                              ? 'bg-green-500/20 text-green-600 border-green-500/30' 
                              : 'bg-red-500/20 text-red-600 border-red-500/30'
                            }
                          >
                            {suggestion.action === 'buy' ? (
                              <TrendingUp className="w-3 h-3 mr-1" />
                            ) : (
                              <TrendingDown className="w-3 h-3 mr-1" />
                            )}
                            {suggestion.action === 'buy' ? 'Buy' : 'Sell'}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground text-xs">Current</p>
                        <p className="font-mono">{suggestion.currentAllocation.toFixed(1)}%</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Target</p>
                        <p className="font-mono">{suggestion.targetAllocation.toFixed(1)}%</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Difference</p>
                        <p className={`font-mono ${
                          suggestion.difference > 0 ? 'text-green-500' : 
                          suggestion.difference < 0 ? 'text-red-500' : ''
                        }`}>
                          {suggestion.difference > 0 ? '+' : ''}{suggestion.difference.toFixed(1)}%
                        </p>
                      </div>
                    </div>

                    {suggestion.action !== 'hold' && (
                      <div className="mt-3 pt-3 border-t border-border/50">
                        <p className="text-sm">
                          <span className="text-muted-foreground">Suggested action: </span>
                          <span className={`font-medium ${
                            suggestion.action === 'buy' ? 'text-green-500' : 'text-red-500'
                          }`}>
                            {suggestion.action === 'buy' ? 'Buy' : 'Sell'}{' '}
                            {suggestion.amountCoin.toLocaleString(undefined, { maximumFractionDigits: 6 })} {suggestion.symbol}
                          </span>
                          <span className="text-muted-foreground">
                            {' '}(≈ {formatCurrency(suggestion.amountUSD)})
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          @ {formatCurrency(suggestion.currentPrice)} per {suggestion.symbol}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}

              <p className="text-xs text-muted-foreground">
                * Suggestions are calculated based on current market prices. Rebalancing threshold: ±{REBALANCE_THRESHOLD}%
              </p>
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};

export default PortfolioRebalancer;
