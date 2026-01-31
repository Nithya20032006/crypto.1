import { useState, useEffect, useCallback } from 'react';
import { Newspaper, ExternalLink, RefreshCw, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface NewsArticle {
  id: string;
  title: string;
  body: string;
  url: string;
  imageurl: string;
  source: string;
  published_on: number;
  categories: string;
}

interface CryptoNewsFeedProps {
  watchlistSymbols: string[];
}

const CryptoNewsFeed = ({ watchlistSymbols }: CryptoNewsFeedProps) => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchNews = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // CryptoCompare free news API - no auth required
      const categoriesParam = watchlistSymbols.length > 0 
        ? `&categories=${watchlistSymbols.join(',')}`
        : '';
      
      const response = await fetch(
        `https://min-api.cryptocompare.com/data/v2/news/?lang=EN${categoriesParam}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch news');
      }

      const data = await response.json();
      
      if (data.Data && Array.isArray(data.Data)) {
        setArticles(data.Data.slice(0, 10)); // Limit to 10 articles
        setLastUpdated(new Date());
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('Error fetching news:', err);
      setError('Failed to load news. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [watchlistSymbols]);

  useEffect(() => {
    fetchNews();
    // Refresh news every 5 minutes
    const interval = setInterval(fetchNews, 300000);
    return () => clearInterval(interval);
  }, [fetchNews]);

  const formatTimeAgo = (timestamp: number) => {
    const now = Date.now() / 1000;
    const diff = now - timestamp;
    
    if (diff < 3600) {
      const mins = Math.floor(diff / 60);
      return `${mins}m ago`;
    } else if (diff < 86400) {
      const hours = Math.floor(diff / 3600);
      return `${hours}h ago`;
    } else {
      const days = Math.floor(diff / 86400);
      return `${days}d ago`;
    }
  };

  const getRelevantTags = (categories: string) => {
    if (!categories) return [];
    return categories
      .split('|')
      .filter(cat => watchlistSymbols.some(sym => 
        cat.toUpperCase().includes(sym.toUpperCase())
      ))
      .slice(0, 3);
  };

  return (
    <section className="py-20 bg-background">
      <div className="container px-4 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-gradient-bitcoin">Crypto News</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Stay updated with the latest cryptocurrency news and market updates.
          </p>
        </div>

        <div className="bg-card rounded-2xl p-6 border-glow">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-primary/20">
                <Newspaper className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Latest Headlines</h3>
                <p className="text-sm text-muted-foreground">
                  {watchlistSymbols.length > 0 
                    ? `Filtered for: ${watchlistSymbols.join(', ')}`
                    : 'General crypto news'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {lastUpdated && (
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  Updated: {lastUpdated.toLocaleTimeString()}
                </span>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={fetchNews}
                disabled={isLoading}
                className="gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>

          {/* Error State */}
          {error && (
            <div className="text-center py-8 text-destructive">
              <p>{error}</p>
              <Button variant="outline" size="sm" onClick={fetchNews} className="mt-4">
                Try Again
              </Button>
            </div>
          )}

          {/* Loading State */}
          {isLoading && articles.length === 0 && (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="animate-pulse flex gap-4 p-4 bg-secondary/30 rounded-xl">
                  <div className="w-20 h-20 bg-muted rounded-lg flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-3/4" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                    <div className="h-3 bg-muted rounded w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Articles List */}
          {!error && articles.length > 0 && (
            <div className="space-y-4">
              {articles.map((article) => {
                const tags = getRelevantTags(article.categories);
                
                return (
                  <a
                    key={article.id}
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex gap-4 p-4 bg-secondary/30 rounded-xl hover:bg-secondary/50 transition-colors group"
                  >
                    {/* Thumbnail */}
                    <div className="w-20 h-20 md:w-24 md:h-24 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
                      {article.imageurl && (
                        <img 
                          src={article.imageurl} 
                          alt="" 
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm md:text-base line-clamp-2 group-hover:text-primary transition-colors">
                        {article.title}
                      </h4>
                      
                      <p className="text-xs md:text-sm text-muted-foreground line-clamp-2 mt-1 hidden sm:block">
                        {article.body}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTimeAgo(article.published_on)}
                        </span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <span className="text-xs text-muted-foreground">{article.source}</span>
                        
                        {tags.map(tag => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* External Link Icon */}
                    <div className="hidden md:flex items-center">
                      <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </a>
                );
              })}
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !error && articles.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Newspaper className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No news articles found.</p>
              <p className="text-sm mt-1">Try refreshing or check back later.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default CryptoNewsFeed;
