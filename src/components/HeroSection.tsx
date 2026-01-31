import BitcoinIcon from "./BitcoinIcon";

const HeroSection = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center bg-gradient-hero overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-bitcoin-gold/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/3 rounded-full blur-3xl" />
      </div>

      <div className="container relative z-10 px-4 py-20 text-center">
        <div className="flex justify-center mb-8">
          <div className="animate-float">
            <BitcoinIcon className="w-24 h-24 glow-bitcoin animate-pulse-glow rounded-full" />
          </div>
        </div>

        <h1 className="text-5xl md:text-7xl font-bold mb-6 animate-slide-up">
          <span className="text-gradient-bitcoin">Bitcoin Price</span>
          <br />
          <span className="text-foreground">Prediction with ML</span>
        </h1>

        <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto mb-10 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          A comprehensive Final Year Project exploring Machine Learning models for cryptocurrency price prediction and blockchain technology fundamentals.
        </p>

        <div className="flex flex-wrap gap-4 justify-center animate-slide-up" style={{ animationDelay: '0.4s' }}>
          <a href="#prediction" className="px-8 py-4 bg-gradient-bitcoin text-primary-foreground font-semibold rounded-lg hover:opacity-90 transition-opacity glow-bitcoin">
            View Predictions
          </a>
          <a href="#blockchain" className="px-8 py-4 bg-secondary text-foreground font-semibold rounded-lg border-glow hover:bg-secondary/80 transition-colors">
            Explore Blockchain
          </a>
        </div>

        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto animate-fade-in" style={{ animationDelay: '0.6s' }}>
          {[
            { label: 'ML Models', value: 'LSTM & Linear Regression' },
            { label: 'Data Points', value: '2000+ Days' },
            { label: 'Accuracy', value: '~85%' },
            { label: 'Technology', value: 'Python + React' },
          ].map((stat, index) => (
            <div key={index} className="p-4 rounded-xl bg-card/50 border-glow">
              <div className="text-sm text-muted-foreground">{stat.label}</div>
              <div className="text-lg font-semibold text-primary">{stat.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
        <div className="w-6 h-10 rounded-full border-2 border-primary/50 flex justify-center">
          <div className="w-1 h-3 bg-primary rounded-full mt-2 animate-pulse" />
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
