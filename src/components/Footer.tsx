import BitcoinIcon from './BitcoinIcon';
import { Github, ExternalLink } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-card border-t border-border py-12">
      <div className="container px-4 max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <BitcoinIcon className="w-8 h-8" />
            <div>
              <h3 className="font-semibold">Bitcoin ML Project</h3>
              <p className="text-sm text-muted-foreground">Final Year Project 2026</p>
            </div>
          </div>

          <nav className="flex flex-wrap gap-6 justify-center">
            <a href="#prediction" className="text-muted-foreground hover:text-primary transition-colors">
              Predictions
            </a>
            <a href="#blockchain" className="text-muted-foreground hover:text-primary transition-colors">
              Blockchain
            </a>
            <a href="#ml-models" className="text-muted-foreground hover:text-primary transition-colors">
              ML Models
            </a>
            <a href="#viva" className="text-muted-foreground hover:text-primary transition-colors">
              Viva Q&A
            </a>
          </nav>

          <div className="flex items-center gap-4">
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors"
            >
              <Github className="w-5 h-5" />
              <span className="text-sm">Source Code</span>
            </a>
            <a
              href="https://yfinance.readthedocs.io"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors"
            >
              <ExternalLink className="w-5 h-5" />
              <span className="text-sm">Data Source</span>
            </a>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border text-center text-sm text-muted-foreground">
          <p>Built with Python, TensorFlow, React & TypeScript</p>
          <p className="mt-1">© 2026 Bitcoin Price Prediction Project. Educational purposes only.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
