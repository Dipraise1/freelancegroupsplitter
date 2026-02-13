import Link from 'next/link';
import WalletButton from '../components/WalletButton';
import { ShieldCheck, Zap, Layers, ArrowRight, LayoutDashboard, Terminal } from 'lucide-react';

export default function Home() {
  return (
    <main className="flex flex-col min-h-screen bg-zinc-950 text-zinc-100 selection:bg-purple-500/30">
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md fixed w-full z-10">
        <div className="flex items-center gap-3 group">
          <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center font-bold text-xl text-white shadow-lg shadow-purple-500/20 group-hover:scale-105 transition-transform">F</div>
          <span className="text-lg font-semibold tracking-tight text-white group-hover:text-purple-400 transition-colors">
            FreelanceSplit
          </span>
        </div>
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="text-sm font-medium text-zinc-400 hover:text-white transition-colors">
            Dashboard
          </Link>
          <WalletButton />
        </div>
      </header>

      <section className="flex flex-col items-center justify-center pt-40 pb-32 px-4 text-center relative overflow-hidden">
        {/* Background Gradient */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-purple-600/20 blur-[120px] rounded-full pointer-events-none" />
        
        <div className="inline-flex items-center gap-2 px-3 py-1 mb-8 text-xs font-medium text-purple-300 bg-purple-500/10 rounded-full border border-purple-500/20 backdrop-blur-sm">
          <Terminal size={12} />
          <span>Decentralized Payment Automation</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-8 text-white max-w-5xl leading-tight">
          Automated Payments for <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-zinc-200">
            Collaborative Freelance Work
          </span>
        </h1>
        
        <p className="text-lg md:text-xl text-zinc-400 mb-12 max-w-2xl leading-relaxed">
          Create projects, set milestones, and automatically split payments among team members using smart contracts. Trustless, transparent, and secure.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <Link 
            href="/create" 
            className="group px-8 py-4 bg-white text-zinc-950 hover:bg-zinc-200 font-semibold rounded-xl transition-all shadow-xl shadow-white/5 flex items-center justify-center gap-2"
          >
            Start Project <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link 
            href="/dashboard" 
            className="px-8 py-4 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold rounded-xl border border-zinc-800 transition-all flex items-center justify-center gap-2"
          >
            <LayoutDashboard size={18} /> View Dashboard
          </Link>
        </div>
      </section>

      <section className="py-24 px-4 max-w-7xl mx-auto w-full border-t border-zinc-900">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="p-8 rounded-2xl bg-zinc-900/50 border border-zinc-800 hover:border-purple-500/30 hover:bg-zinc-900 transition-all group">
            <div className="w-12 h-12 bg-zinc-800 rounded-xl mb-6 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform border border-zinc-700">
              <ShieldCheck size={24} />
            </div>
            <h3 className="text-xl font-semibold mb-3 text-white">Smart Escrow</h3>
            <p className="text-zinc-400 leading-relaxed">
              Funds are securely locked in a smart contract and released only when milestones are approved by the client.
            </p>
          </div>
          
          <div className="p-8 rounded-2xl bg-zinc-900/50 border border-zinc-800 hover:border-purple-500/30 hover:bg-zinc-900 transition-all group">
            <div className="w-12 h-12 bg-zinc-800 rounded-xl mb-6 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform border border-zinc-700">
              <Zap size={24} />
            </div>
            <h3 className="text-xl font-semibold mb-3 text-white">Auto-Splitting</h3>
            <p className="text-zinc-400 leading-relaxed">
              Payments are automatically calculated and distributed to all team members instantly upon approval.
            </p>
          </div>
          
          <div className="p-8 rounded-2xl bg-zinc-900/50 border border-zinc-800 hover:border-purple-500/30 hover:bg-zinc-900 transition-all group">
            <div className="w-12 h-12 bg-zinc-800 rounded-xl mb-6 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform border border-zinc-700">
              <Layers size={24} />
            </div>
            <h3 className="text-xl font-semibold mb-3 text-white">Milestone Based</h3>
            <p className="text-zinc-400 leading-relaxed">
              Break down complex projects into manageable milestones with separate approvals and secure payouts.
            </p>
          </div>
        </div>
      </section>
      
      <footer className="mt-auto py-12 text-center text-zinc-600 border-t border-zinc-900 bg-zinc-950">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="w-6 h-6 bg-zinc-800 rounded flex items-center justify-center text-zinc-400 font-bold text-sm">F</div>
          <span className="font-semibold text-zinc-500">FreelanceSplit</span>
        </div>
        <p className="text-sm">Runs on Sepolia Testnet • Built with Next.js & Solidity</p>
      </footer>
    </main>
  );
}
