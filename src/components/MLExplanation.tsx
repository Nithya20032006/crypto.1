import { Brain, TrendingUp, Database, Cpu, BarChart3, Layers } from 'lucide-react';

const MLExplanation = () => {
  const models = [
    {
      name: 'LSTM (Long Short-Term Memory)',
      description: 'A type of Recurrent Neural Network designed to learn long-term dependencies in sequential data like time series.',
      pros: ['Captures long-term patterns', 'Handles variable length sequences', 'Good for trend prediction'],
      accuracy: '85%',
      icon: Brain,
    },
    {
      name: 'Linear Regression',
      description: 'A simple baseline model that finds the best linear relationship between features and target variable.',
      pros: ['Easy to interpret', 'Fast training', 'Good baseline comparison'],
      accuracy: '72%',
      icon: TrendingUp,
    },
  ];

  const steps = [
    { icon: Database, title: 'Data Collection', desc: 'Gather historical BTC prices from Yahoo Finance API' },
    { icon: Layers, title: 'Preprocessing', desc: 'Normalize data, create sequences, handle missing values' },
    { icon: Cpu, title: 'Model Training', desc: 'Train LSTM with 80% data, validate with 20%' },
    { icon: BarChart3, title: 'Evaluation', desc: 'Measure RMSE, MAE, and plot predictions' },
  ];

  return (
    <section id="ml-models" className="py-20 bg-gradient-card">
      <div className="container px-4 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-gradient-bitcoin">ML Models Explained</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Understanding the machine learning models used for Bitcoin price prediction and their implementation.
          </p>
        </div>

        {/* ML Pipeline */}
        <div className="bg-card rounded-2xl p-8 border-glow mb-12">
          <h3 className="text-2xl font-semibold mb-6 text-center">ML Pipeline Overview</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {steps.map((step, index) => (
              <div key={index} className="relative">
                <div className="bg-secondary rounded-xl p-5 text-center h-full">
                  <step.icon className="w-10 h-10 text-primary mx-auto mb-3" />
                  <h4 className="font-semibold mb-2">{step.title}</h4>
                  <p className="text-sm text-muted-foreground">{step.desc}</p>
                </div>
                {index < steps.length - 1 && (
                  <div className="hidden md:block absolute top-1/2 -right-2 w-4 h-0.5 bg-primary" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Model Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {models.map((model, index) => (
            <div key={index} className="bg-card rounded-2xl p-6 border-glow">
              <div className="flex items-center gap-3 mb-4">
                <model.icon className="w-10 h-10 text-primary" />
                <div>
                  <h3 className="text-xl font-semibold">{model.name}</h3>
                  <span className="text-sm text-primary">Accuracy: {model.accuracy}</span>
                </div>
              </div>
              <p className="text-muted-foreground mb-4">{model.description}</p>
              <div className="space-y-2">
                {model.pros.map((pro, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    <span>{pro}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Python Code Sample */}
        <div className="bg-card rounded-2xl overflow-hidden border-glow">
          <div className="bg-secondary px-6 py-3 flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-destructive" />
              <div className="w-3 h-3 rounded-full bg-bitcoin-gold" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
            </div>
            <span className="text-sm text-muted-foreground ml-3 font-mono">lstm_model.py</span>
          </div>
          <pre className="p-6 overflow-x-auto text-sm">
            <code className="text-muted-foreground font-mono">{`# LSTM Model for Bitcoin Price Prediction
import numpy as np
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Dropout

def create_lstm_model(input_shape):
    """
    Create LSTM model for time series prediction
    Args:
        input_shape: (timesteps, features)
    Returns:
        Compiled Keras model
    """
    model = Sequential([
        LSTM(50, return_sequences=True, input_shape=input_shape),
        Dropout(0.2),
        LSTM(50, return_sequences=False),
        Dropout(0.2),
        Dense(25, activation='relu'),
        Dense(1)  # Output: predicted price
    ])
    
    model.compile(
        optimizer='adam',
        loss='mean_squared_error',
        metrics=['mae']
    )
    return model

# Training the model
model = create_lstm_model((60, 1))  # 60 days lookback
model.fit(X_train, y_train, epochs=50, batch_size=32)`}</code>
          </pre>
        </div>
      </div>
    </section>
  );
};

export default MLExplanation;
