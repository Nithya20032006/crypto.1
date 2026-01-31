import { useState } from 'react';
import { ChevronDown, ChevronUp, MessageCircle, Lightbulb } from 'lucide-react';

const vivaQuestions = [
  {
    category: 'Machine Learning',
    questions: [
      {
        q: 'Why did you choose LSTM over other models?',
        a: 'LSTM is ideal for time-series prediction because it can capture long-term dependencies in sequential data. Unlike simple RNNs, LSTM uses gates (forget, input, output) to control information flow, preventing vanishing gradient problems. Bitcoin prices have temporal patterns that LSTM can learn effectively.',
      },
      {
        q: 'What is the difference between LSTM and Simple RNN?',
        a: 'Simple RNNs struggle with long sequences due to vanishing gradients. LSTM introduces memory cells with three gates: (1) Forget gate - decides what to forget, (2) Input gate - decides what new info to store, (3) Output gate - decides what to output. This architecture allows learning patterns over 100+ timesteps.',
      },
      {
        q: 'How did you preprocess the data?',
        a: 'Data preprocessing involved: (1) Fetching historical prices using yfinance, (2) Handling missing values with forward-fill, (3) Normalization using MinMaxScaler to scale values between 0-1, (4) Creating sequences of 60 days as input with next day price as target, (5) 80-20 train-test split.',
      },
      {
        q: 'What metrics did you use to evaluate the model?',
        a: 'Primary metrics: (1) RMSE (Root Mean Squared Error) - measures average prediction error in same units as price, (2) MAE (Mean Absolute Error) - average absolute difference, (3) R² Score - proportion of variance explained. Lower RMSE/MAE and higher R² indicate better performance.',
      },
    ],
  },
  {
    category: 'Blockchain',
    questions: [
      {
        q: 'What is a blockchain and how does it work?',
        a: 'A blockchain is a distributed, immutable ledger of transactions. Each block contains: data (transactions), timestamp, hash (unique fingerprint), and previous block\'s hash. This chain structure ensures integrity - changing any block would invalidate all subsequent hashes, making tampering detectable.',
      },
      {
        q: 'What is the role of hashing in blockchain?',
        a: 'Hashing (SHA-256 in Bitcoin) creates a fixed-size unique fingerprint of data. Properties: (1) Deterministic - same input = same hash, (2) One-way - cannot reverse to get input, (3) Avalanche effect - small change = completely different hash, (4) Collision resistant - hard to find two inputs with same hash.',
      },
      {
        q: 'Explain the concept of mining.',
        a: 'Mining is finding a nonce (number) that when combined with block data produces a hash meeting difficulty requirements (e.g., starting with 0000). This Proof-of-Work requires computational effort, securing the network. Miners compete, winner adds block and receives BTC reward. Difficulty adjusts every 2016 blocks.',
      },
      {
        q: 'What is decentralization in blockchain?',
        a: 'Decentralization means no single authority controls the network. Every node has a complete copy of the blockchain. Consensus mechanisms (PoW, PoS) allow nodes to agree on valid transactions without a central server. Benefits: censorship resistance, no single point of failure, transparent verification.',
      },
    ],
  },
  {
    category: 'Project Implementation',
    questions: [
      {
        q: 'What libraries and tools did you use?',
        a: 'Python ecosystem: (1) TensorFlow/Keras - building LSTM model, (2) Pandas - data manipulation, (3) NumPy - numerical operations, (4) Matplotlib/Seaborn - visualization, (5) yfinance - fetching Bitcoin data, (6) scikit-learn - preprocessing and metrics. Frontend: React for interactive visualization.',
      },
      {
        q: 'What are the limitations of your model?',
        a: 'Limitations include: (1) Cannot predict black swan events (COVID crash, regulations), (2) Assumes future resembles past patterns, (3) Doesn\'t incorporate sentiment analysis or news, (4) High volatility makes long-term predictions unreliable, (5) Single feature (price) - could add volume, market cap, etc.',
      },
      {
        q: 'How could you improve the model?',
        a: 'Improvements: (1) Add more features - trading volume, market sentiment, Google Trends, (2) Ensemble models - combine LSTM with XGBoost, (3) Attention mechanisms for better pattern recognition, (4) Incorporate technical indicators (RSI, MACD), (5) Use transformer architecture, (6) Regular retraining with new data.',
      },
    ],
  },
];

const VivaQuestions = () => {
  const [openCategory, setOpenCategory] = useState<string | null>('Machine Learning');
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);

  return (
    <section id="viva" className="py-20 bg-background">
      <div className="container px-4 max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-gradient-bitcoin">Viva Preparation</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Common questions and detailed answers to help you prepare for your project viva examination.
          </p>
        </div>

        <div className="flex items-center gap-2 text-primary mb-8 bg-primary/10 px-4 py-3 rounded-lg">
          <Lightbulb className="w-5 h-5" />
          <span className="text-sm">Pro tip: Click on questions to reveal detailed answers</span>
        </div>

        <div className="space-y-6">
          {vivaQuestions.map((category) => (
            <div key={category.category} className="bg-card rounded-2xl border-glow overflow-hidden">
              <button
                onClick={() => setOpenCategory(openCategory === category.category ? null : category.category)}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-secondary/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <MessageCircle className="w-5 h-5 text-primary" />
                  <span className="text-lg font-semibold">{category.category}</span>
                  <span className="text-sm text-muted-foreground">({category.questions.length} questions)</span>
                </div>
                {openCategory === category.category ? (
                  <ChevronUp className="w-5 h-5 text-primary" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-muted-foreground" />
                )}
              </button>

              {openCategory === category.category && (
                <div className="px-6 pb-6 space-y-3">
                  {category.questions.map((item) => (
                    <div key={item.q} className="bg-secondary rounded-xl overflow-hidden">
                      <button
                        onClick={() => setOpenQuestion(openQuestion === item.q ? null : item.q)}
                        className="w-full px-5 py-4 text-left flex items-start justify-between gap-4 hover:bg-secondary/80 transition-colors"
                      >
                        <span className="font-medium">{item.q}</span>
                        {openQuestion === item.q ? (
                          <ChevronUp className="w-4 h-4 text-primary shrink-0 mt-1" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0 mt-1" />
                        )}
                      </button>
                      {openQuestion === item.q && (
                        <div className="px-5 pb-4">
                          <div className="bg-background rounded-lg p-4 text-muted-foreground leading-relaxed">
                            {item.a}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default VivaQuestions;
