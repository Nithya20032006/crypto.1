import { useState, useCallback } from 'react';
import { Link, Lock, Hash, ArrowRight } from 'lucide-react';

interface Block {
  index: number;
  timestamp: string;
  data: string;
  previousHash: string;
  hash: string;
  nonce: number;
}

// Simple hash function for demonstration
const simpleHash = (data: string): string => {
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
};

const createBlock = (index: number, data: string, previousHash: string): Block => {
  const timestamp = new Date().toISOString();
  const nonce = Math.floor(Math.random() * 10000);
  const blockData = `${index}${timestamp}${data}${previousHash}${nonce}`;
  const hash = simpleHash(blockData);
  
  return { index, timestamp, data, previousHash, hash, nonce };
};

const BlockchainSimulation = () => {
  const [blocks, setBlocks] = useState<Block[]>([
    createBlock(0, 'Genesis Block - The First Block', '0000000000'),
  ]);
  const [newTransaction, setNewTransaction] = useState('');
  const [isAnimating, setIsAnimating] = useState(false);

  const addBlock = useCallback(() => {
    if (!newTransaction.trim()) return;
    
    setIsAnimating(true);
    const lastBlock = blocks[blocks.length - 1];
    const newBlock = createBlock(blocks.length, newTransaction, lastBlock.hash);
    
    setTimeout(() => {
      setBlocks(prev => [...prev, newBlock]);
      setNewTransaction('');
      setIsAnimating(false);
    }, 1000);
  }, [blocks, newTransaction]);

  return (
    <section id="blockchain" className="py-20 bg-background">
      <div className="container px-4 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-gradient-bitcoin">Blockchain Simulation</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Interactive demonstration of how blockchain technology works. Each block contains data, a hash, and links to the previous block.
          </p>
        </div>

        {/* Add Transaction */}
        <div className="bg-card rounded-2xl p-6 border-glow mb-8 max-w-2xl mx-auto">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Link className="w-5 h-5 text-primary" />
            Add New Transaction
          </h3>
          <div className="flex gap-3">
            <input
              type="text"
              value={newTransaction}
              onChange={(e) => setNewTransaction(e.target.value)}
              placeholder="Enter transaction data (e.g., 'Alice sends 5 BTC to Bob')"
              className="flex-1 bg-secondary border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              onClick={addBlock}
              disabled={isAnimating || !newTransaction.trim()}
              className="px-6 py-3 bg-gradient-bitcoin text-primary-foreground font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAnimating ? 'Mining...' : 'Mine Block'}
            </button>
          </div>
        </div>

        {/* Blockchain Visualization */}
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-4 min-w-max px-4">
            {blocks.map((block, index) => (
              <div key={block.index} className="flex items-center">
                <div className={`w-72 bg-card rounded-2xl p-5 border-glow transition-all duration-500 ${index === blocks.length - 1 && isAnimating ? 'animate-pulse glow-bitcoin' : ''}`}>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-mono bg-primary/20 text-primary px-2 py-1 rounded">
                      Block #{block.index}
                    </span>
                    <Lock className="w-4 h-4 text-primary" />
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Data</div>
                      <div className="text-sm font-medium truncate">{block.data}</div>
                    </div>
                    
                    <div>
                      <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                        <Hash className="w-3 h-3" /> Hash
                      </div>
                      <div className="text-xs font-mono text-primary bg-primary/10 px-2 py-1 rounded">
                        {block.hash}
                      </div>
                    </div>
                    
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">Previous Hash</div>
                      <div className="text-xs font-mono text-muted-foreground bg-secondary px-2 py-1 rounded truncate">
                        {block.previousHash}
                      </div>
                    </div>
                    
                    <div className="flex justify-between text-xs text-muted-foreground pt-2 border-t border-border">
                      <span>Nonce: {block.nonce}</span>
                      <span>{new Date(block.timestamp).toLocaleTimeString()}</span>
                    </div>
                  </div>
                </div>
                
                {index < blocks.length - 1 && (
                  <div className="flex items-center px-2">
                    <ArrowRight className="w-6 h-6 text-primary animate-pulse" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Explanation Cards */}
        <div className="grid md:grid-cols-3 gap-6 mt-12">
          {[
            {
              title: 'Immutability',
              description: 'Each block contains a hash of the previous block. Changing any data would break the chain.',
              icon: Lock,
            },
            {
              title: 'Decentralization',
              description: 'The blockchain is distributed across many nodes. No single point of failure.',
              icon: Link,
            },
            {
              title: 'Cryptographic Hash',
              description: 'SHA-256 creates unique fingerprints. Even tiny changes produce completely different hashes.',
              icon: Hash,
            },
          ].map((item, index) => (
            <div key={index} className="bg-card rounded-xl p-6 border-glow">
              <item.icon className="w-10 h-10 text-primary mb-4" />
              <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
              <p className="text-muted-foreground">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BlockchainSimulation;
