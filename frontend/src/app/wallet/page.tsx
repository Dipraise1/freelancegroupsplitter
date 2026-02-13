'use client';

import { useState, useEffect } from 'react';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { formatEther } from 'viem';
import { Loader2, Wallet, ArrowDownCircle, History } from 'lucide-react';
import contractData from '../../contracts/FreelanceSplit.json';
import addressData from '../../contracts/contract-address.json';
import Link from 'next/link';

export default function WalletPage() {
  const { address, isConnected } = useAccount();
  const [mounted, setMounted] = useState(false);

  // Read Balance
  const { data: balance, refetch } = useReadContract({
    address: addressData.FreelanceSplit as `0x${string}`,
    abi: contractData.abi as any,
    functionName: 'getFreelancerBalance',
    args: [address],
    query: {
      enabled: !!address,
    }
  });

  // Withdraw Hook
  const { data: hash, isPending, writeContract } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isSuccess) {
      refetch();
    }
  }, [isSuccess, refetch]);

  const handleWithdraw = () => {
    writeContract({
      address: addressData.FreelanceSplit as `0x${string}`,
      abi: contractData.abi as any,
      functionName: 'withdrawBalance',
    });
  };

  if (!mounted) return null;

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <Wallet className="w-16 h-16 text-slate-600 mb-4" />
        <h2 className="text-2xl font-bold mb-4">Connect Wallet to View Balance</h2>
        <Link href="/" className="text-indigo-400 hover:underline">Return Home</Link>
      </div>
    );
  }

  const formattedBalance = balance ? formatEther(balance as bigint) : '0';
  const hasBalance = balance && BigInt(balance as bigint) > BigInt(0);

  return (
    <div className="min-h-screen p-6 md:p-12 max-w-4xl mx-auto">
      <header className="flex items-center justify-between mb-12">
        <div>
          <h1 className="text-3xl font-bold mb-2 text-white tracking-tight">Wallet & Earnings</h1>
          <p className="text-zinc-400">Manage your freelance earnings and withdrawals</p>
        </div>
        <Link href="/dashboard" className="text-sm font-medium text-zinc-500 hover:text-white transition-colors flex items-center gap-2 group">
          <span className="group-hover:-translate-x-1 transition-transform">&larr;</span> Back to Dashboard
        </Link>
      </header>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Balance Card */}
        <div className="bg-gradient-to-br from-purple-900 to-zinc-900 border border-purple-500/20 p-8 rounded-[2rem] relative overflow-hidden group hover:border-purple-500/40 transition-all shadow-2xl">
          <div className="absolute -top-12 -right-12 p-8 text-purple-500/10 group-hover:text-purple-500/20 transition-colors transform rotate-12">
            <Wallet size={180} />
          </div>
          
          <div className="relative z-10 h-full flex flex-col justify-between">
            <div>
              <h3 className="text-purple-200 font-medium mb-2 flex items-center gap-2">
                <Wallet size={18} /> Claimable Balance
              </h3>
              <div className="text-6xl font-bold text-white mb-2 tracking-tighter">
                {formattedBalance}
              </div>
              <span className="text-xl text-purple-300 font-medium">ETH</span>
            </div>

            <div className="mt-8">
              <button
                onClick={handleWithdraw}
                disabled={!hasBalance || isPending || isConfirming}
                className="w-full py-4 bg-white hover:bg-zinc-100 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed text-purple-950 font-bold rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center gap-2"
              >
                {isPending || isConfirming ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Processing Withdrawal...
                  </>
                ) : (
                  <>
                    <ArrowDownCircle size={20} />
                    Withdraw Funds
                  </>
                )}
              </button>
              
              {isSuccess && (
                <div className="mt-4 text-center text-emerald-400 text-sm bg-emerald-500/10 py-3 rounded-xl border border-emerald-500/20 font-medium animate-in fade-in slide-in-from-bottom-2">
                  Withdrawal Successful! Check your wallet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Info Card */}
        <div className="bg-zinc-900 p-8 rounded-[2rem] border border-zinc-800 shadow-xl">
          <h3 className="text-xl font-bold mb-8 flex items-center gap-3 text-white">
            <div className="w-10 h-10 bg-zinc-800 rounded-xl flex items-center justify-center text-zinc-400">
              <History size={20} />
            </div>
            How it works
          </h3>
          <ul className="space-y-8">
            <li className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-sm font-bold shrink-0 text-white border border-zinc-700">1</div>
              <div>
                <h4 className="font-bold text-white mb-1">Milestone Approval</h4>
                <p className="text-sm text-zinc-400 leading-relaxed">When clients approve milestones, your share is automatically calculated based on your percentage.</p>
              </div>
            </li>
            <li className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-sm font-bold shrink-0 text-white border border-zinc-700">2</div>
              <div>
                <h4 className="font-bold text-white mb-1">Instant Allocation</h4>
                <p className="text-sm text-zinc-400 leading-relaxed">Funds are added to your claimable balance in the smart contract immediately.</p>
              </div>
            </li>
            <li className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-sm font-bold shrink-0 text-white border border-zinc-700">3</div>
              <div>
                <h4 className="font-bold text-white mb-1">Anytime Withdrawal</h4>
                <p className="text-sm text-zinc-400 leading-relaxed">You can withdraw your entire accumulated balance to your connected wallet at any time.</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
