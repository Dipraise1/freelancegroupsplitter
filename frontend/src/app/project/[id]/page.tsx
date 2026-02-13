'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt, useReadContracts } from 'wagmi';
import { formatEther, parseEther } from 'viem';
import { Loader2, Wallet, AlertTriangle, CheckCircle2, Copy } from 'lucide-react';
import contractData from '../../../contracts/FreelanceSplit.json';
import addressData from '../../../contracts/contract-address.json';
import MilestoneTimeline from '../../../components/MilestoneTimeline';
import PaymentSplitChart from '../../../components/PaymentSplitChart';
import Link from 'next/link';

export default function ProjectDetail() {
  const params = useParams();
  const id = BigInt(String(params.id));
  const { address, isConnected } = useAccount();
  const [mounted, setMounted] = useState(false);

  // Contract Reads
  const { data: projectData, refetch: refetchProject } = useReadContract({
    address: addressData.FreelanceSplit as `0x${string}`,
    abi: contractData.abi as any,
    functionName: 'getProject',
    args: [id],
  });

  const { data: freelancersData } = useReadContract({
    address: addressData.FreelanceSplit as `0x${string}`,
    abi: contractData.abi as any,
    functionName: 'getProjectFreelancers',
    args: [id],
  });

  const { data: milestonesData, refetch: refetchMilestones } = useReadContract({
    address: addressData.FreelanceSplit as `0x${string}`,
    abi: contractData.abi as any,
    functionName: 'getProjectMilestones',
    args: [id],
  });

  // Contract Writes
  const { data: hash, isPending, writeContract } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isSuccess) {
      refetchProject();
      refetchMilestones();
    }
  }, [isSuccess, refetchProject, refetchMilestones]);

  if (!mounted) return null;

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <Wallet className="w-16 h-16 text-slate-600 mb-4" />
        <h2 className="text-2xl font-bold mb-4">Connect Wallet to View Project</h2>
        <Link href="/" className="text-indigo-400 hover:underline">Return Home</Link>
      </div>
    );
  }

  if (!projectData) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  // Parse Data
  // @ts-ignore
  const [projectId, client, name, description, totalBudget, depositedAmount, paidAmount, deadline, isActive] = projectData;
  const milestones = milestonesData as any[] || [];
  const freelancers = freelancersData as any[] || [];

  const userRole = address === client ? 'client' : freelancers.some(f => f.addr === address) ? 'freelancer' : 'none';
  const isFullyFunded = depositedAmount >= totalBudget;
  const remainingBudget = totalBudget - paidAmount;

  // Chart Data
  const chartData = freelancers.map((f: any) => ({
    name: `${f.addr.slice(0, 6)}...${f.addr.slice(-4)}`,
    address: f.addr,
    value: Number(f.percentage) / 100 // Convert basis points to percentage
  }));

  // Actions
  const handleDeposit = () => {
    const amountToDeposit = BigInt(totalBudget) - BigInt(depositedAmount);
    writeContract({
      address: addressData.FreelanceSplit as `0x${string}`,
      abi: contractData.abi,
      functionName: 'depositFunds',
      args: [id],
      value: amountToDeposit
    });
  };

  const handleMarkComplete = (index: number) => {
    writeContract({
      address: addressData.FreelanceSplit as `0x${string}`,
      abi: contractData.abi,
      functionName: 'markMilestoneComplete',
      args: [id, BigInt(index)]
    });
  };

  const handleApprove = (index: number) => {
    writeContract({
      address: addressData.FreelanceSplit as `0x${string}`,
      abi: contractData.abi,
      functionName: 'approveMilestone',
      args: [id, BigInt(index)]
    });
  };

  const handleReject = (index: number, feedback: string) => {
    writeContract({
      address: addressData.FreelanceSplit as `0x${string}`,
      abi: contractData.abi,
      functionName: 'rejectMilestone',
      args: [id, BigInt(index), feedback]
    });
  };

  return (
    <div className="min-h-screen p-6 md:p-12 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-12">
        <Link href="/dashboard" className="text-sm font-medium text-zinc-500 hover:text-white mb-6 inline-flex items-center gap-2 transition-colors group">
          <span className="group-hover:-translate-x-1 transition-transform">&larr;</span> Back to Dashboard
        </Link>
        <div className="flex flex-col md:flex-row justify-between md:items-start gap-6 bg-zinc-900/50 p-8 rounded-3xl border border-zinc-800 backdrop-blur-sm">
          <div>
            <h1 className="text-4xl font-bold mb-3 text-white tracking-tight">{name}</h1>
            <p className="text-zinc-400 max-w-2xl leading-relaxed text-lg">{description}</p>
          </div>
          <div className="flex flex-col items-end gap-3 min-w-[140px]">
            <div className={`px-4 py-1.5 rounded-full text-sm font-bold border flex items-center gap-2 ${isActive ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-zinc-800 text-zinc-400 border-zinc-700'}`}>
              {isActive ? <CheckCircle2 size={16} /> : <CheckCircle2 size={16} />}
              {isActive ? 'Active Project' : 'Completed'}
            </div>
            <div className="text-xs text-zinc-600 font-mono flex items-center gap-1 bg-zinc-950 px-2 py-1 rounded-md border border-zinc-800">
              <Copy size={10} /> ID: {id.toString()}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column (Details & Chart) */}
        <div className="space-y-8 lg:col-span-1">
          {/* Funding Status */}
          <div className="bg-zinc-900 rounded-3xl p-6 border border-zinc-800 shadow-xl">
            <h3 className="font-bold text-lg mb-6 flex items-center gap-2 text-white">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Wallet size={18} />
              </div>
              Funding Status
            </h3>
            
            <div className="space-y-5">
              <div className="flex justify-between items-center text-sm p-3 bg-zinc-950/50 rounded-xl border border-zinc-800/50">
                <span className="text-zinc-400">Total Budget</span>
                <span className="font-mono font-bold text-white">{formatEther(totalBudget)} ETH</span>
              </div>
              <div className="flex justify-between items-center text-sm p-3 bg-zinc-950/50 rounded-xl border border-zinc-800/50">
                <span className="text-zinc-400">Deposited</span>
                <span className="font-mono font-bold text-emerald-400">{formatEther(depositedAmount)} ETH</span>
              </div>
              <div className="flex justify-between items-center text-sm p-3 bg-zinc-950/50 rounded-xl border border-zinc-800/50">
                <span className="text-zinc-400">Paid Out</span>
                <span className="font-mono font-bold text-purple-400">{formatEther(paidAmount)} ETH</span>
              </div>

              <div className="w-full bg-zinc-800 rounded-full h-3 mt-4 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-emerald-500 to-emerald-400 h-3 rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${Math.min((Number(depositedAmount) * 100) / Number(totalBudget), 100)}%` }}
                />
              </div>

              {userRole === 'client' && !isFullyFunded && isActive && (
                <button
                  onClick={handleDeposit}
                  disabled={isPending || isConfirming}
                  className="w-full py-4 mt-2 bg-white hover:bg-zinc-200 text-zinc-950 font-bold rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center gap-2"
                >
                  {isPending || isConfirming ? <Loader2 className="animate-spin" /> : 'Deposit Funds'}
                </button>
              )}
            </div>
          </div>

          {/* Payment Split Chart */}
          <div className="bg-zinc-900 rounded-3xl p-6 border border-zinc-800 shadow-xl">
             <h3 className="font-bold text-lg mb-4 text-white">Payment Splits</h3>
             <PaymentSplitChart data={chartData} />
             <div className="mt-6 space-y-3">
               {freelancers.map((f: any, i: number) => (
                 <div key={i} className="flex justify-between items-center text-sm text-zinc-400 border-b border-zinc-800/50 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-purple-500" />
                      <span className="font-mono text-xs bg-zinc-950 px-2 py-1 rounded border border-zinc-800">{f.addr.slice(0, 8)}...{f.addr.slice(-6)}</span>
                    </div>
                    <span className="font-bold text-white">{Number(f.percentage) / 100}%</span>
                 </div>
               ))}
             </div>
          </div>
        </div>

        {/* Right Column (Milestones) */}
        <div className="lg:col-span-2">
           <div className="bg-zinc-900 rounded-3xl p-8 border border-zinc-800 shadow-xl min-h-[600px]">
             <div className="flex items-center justify-between mb-8">
               <h3 className="font-bold text-2xl text-white">Project Milestones</h3>
               <div className="text-sm text-zinc-500 font-medium px-3 py-1 bg-zinc-950 rounded-full border border-zinc-800">
                 {milestones.filter((m: any) => m.isApproved).length} / {milestones.length} Completed
               </div>
             </div>
             
             {isPending || isConfirming ? (
               <div className="bg-purple-500/10 border border-purple-500/20 text-purple-300 p-6 rounded-2xl mb-8 flex items-center gap-4 animate-pulse">
                 <Loader2 className="animate-spin w-6 h-6" />
                 <span className="font-medium">Transaction processing... please wait for confirmation.</span>
               </div>
             ) : null}

             <MilestoneTimeline 
               milestones={milestones}
               userRole={userRole}
               onMarkComplete={handleMarkComplete}
               onApprove={handleApprove}
               onReject={handleReject}
               isProcessing={isPending || isConfirming}
             />
           </div>
        </div>
      </div>
    </div>
  );
}
