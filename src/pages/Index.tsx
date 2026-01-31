import BitcoinTicker from '@/components/BitcoinTicker';
import HeroSection from '@/components/HeroSection';
import CryptoComparison from '@/components/CryptoComparison';
import PriceChart from '@/components/PriceChart';
import HistoricalAnalysis from '@/components/HistoricalAnalysis';
import PortfolioTracker from '@/components/PortfolioTracker';
import Watchlist from '@/components/Watchlist';
import CryptoNewsFeed from '@/components/CryptoNewsFeed';
import BlockchainSimulation from '@/components/BlockchainSimulation';
import MLExplanation from '@/components/MLExplanation';
import VivaQuestions from '@/components/VivaQuestions';
import PDFReportGenerator from '@/components/PDFReportGenerator';
import Footer from '@/components/Footer';
import { useWatchlist } from '@/hooks/useWatchlist';

const Index = () => {
  const { watchlist } = useWatchlist();
  const watchlistSymbols = watchlist.map(item => item.symbol);

  return (
    <main className="min-h-screen bg-background">
      <BitcoinTicker />
      <HeroSection />
      <CryptoComparison />
      <PriceChart />
      <HistoricalAnalysis />
      <PortfolioTracker />
      <Watchlist currencySymbol="$" rate={1} />
      <CryptoNewsFeed watchlistSymbols={watchlistSymbols} />
      <BlockchainSimulation />
      <MLExplanation />
      <VivaQuestions />
      <PDFReportGenerator />
      <Footer />
    </main>
  );
};

export default Index;
