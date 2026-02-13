'use client';

import { useState, useEffect } from 'react';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther } from 'viem';
import { Plus, Trash2, Loader2, Wallet } from 'lucide-react';
import { useRouter } from 'next/navigation';
import contractData from '../../contracts/FreelanceSplit.json';
import addressData from '../../contracts/contract-address.json';
import Link from 'next/link';

// Simple types for form state
interface FreelancerInput {
  address: string;
  percentage: number;
}

interface MilestoneInput {
  description: string;
  amount: string;
}

export default function CreateProject() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const [mounted, setMounted] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [totalBudget, setTotalBudget] = useState('');
  const [deadlineDays, setDeadlineDays] = useState('30');
  
  const [freelancers, setFreelancers] = useState<FreelancerInput[]>([
    { address: '', percentage: 100 }
  ]);
  
  const [milestones, setMilestones] = useState<MilestoneInput[]>([
    { description: 'Initial Milestone', amount: '' }
  ]);

  // Contract Write Hook
  const { data: hash, isPending, writeContract } = useWriteContract();
  
  const { isLoading: isConfirming, isSuccess: isConfirmed } = 
    useWaitForTransactionReceipt({ hash });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isConfirmed) {
      router.push('/dashboard');
    }
  }, [isConfirmed, router]);

  // Calculations
  const totalPercentage = freelancers.reduce((sum, f) => sum + (Number(f.percentage) || 0), 0);
  const totalMilestoneAmount = milestones.reduce((sum, m) => sum + (Number(m.amount) || 0), 0);
  const budgetNum = Number(totalBudget) || 0;

  // Handlers
  const addFreelancer = () => {
    setFreelancers([...freelancers, { address: '', percentage: 0 }]);
  };

  const removeFreelancer = (index: number) => {
    setFreelancers(freelancers.filter((_, i) => i !== index));
  };

  const updateFreelancer = (index: number, field: keyof FreelancerInput, value: string | number) => {
    const newFreelancers = [...freelancers];
    newFreelancers[index] = { ...newFreelancers[index], [field]: value };
    setFreelancers(newFreelancers);
  };

  const addMilestone = () => {
    setMilestones([...milestones, { description: '', amount: '' }]);
  };

  const removeMilestone = (index: number) => {
    setMilestones(milestones.filter((_, i) => i !== index));
  };

  const updateMilestone = (index: number, field: keyof MilestoneInput, value: string) => {
    const newMilestones = [...milestones];
    newMilestones[index] = { ...newMilestones[index], [field]: value };
    setMilestones(newMilestones);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressData.FreelanceSplit) {
      alert('Contract not deployed!');
      return;
    }

    // Validation
    if (totalPercentage !== 100) {
      alert('Percentages must sum to 100%');
      return;
    }

    if (Math.abs(totalMilestoneAmount - budgetNum) > 0.000001) {
      alert('Milestone amounts must equal total budget');
      return;
    }

    try {
      const deadlineTimestamp = Math.floor(Date.now() / 1000) + (Number(deadlineDays) * 86400);
      
      // Convert percentages to basis points (hundredths of a percent)
      // 100% = 10000 basis points
      const percentagesBasisPoints = freelancers.map(f => Math.round(f.percentage * 100));

      writeContract({
        address: addressData.FreelanceSplit as `0x${string}`,
        abi: contractData.abi as any,
        functionName: 'createProject',
        args: [
          name,
          description,
          parseEther(totalBudget), // Budget in Wei
          freelancers.map(f => f.address),
          percentagesBasisPoints,
          milestones.map(m => m.description),
          milestones.map(m => parseEther(m.amount)), // Milestone amounts in Wei
          BigInt(deadlineTimestamp)
        ],
      });
    } catch (err) {
      console.error(err);
    }
  };

  if (!mounted) return null;

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <Wallet className="w-16 h-16 text-slate-600 mb-4" />
        <h2 className="text-2xl font-bold mb-4">Connect Wallet to Create Project</h2>
        <Link href="/" className="text-indigo-400 hover:underline">Return Home</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-12 max-w-4xl mx-auto">
       <header className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Create New Project</h1>
          <p className="text-zinc-400 mt-1">Set up payments and milestones</p>
        </div>
        <Link href="/dashboard" className="text-sm font-medium text-zinc-500 hover:text-white transition-colors">
          Cancel
        </Link>
      </header>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Project Details */}
        <div className="bg-zinc-900 p-8 rounded-3xl border border-zinc-800 shadow-xl">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-3 text-white">
            <span className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center text-sm font-bold shadow-lg shadow-purple-500/20">1</span>
            Project Details
          </h2>
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium mb-2 text-zinc-400">Project Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all text-white placeholder-zinc-600"
                placeholder="e.g. DeFi Dashboard Design"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-zinc-400">Description</label>
              <textarea
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all text-white placeholder-zinc-600 h-32 resize-none"
                placeholder="Brief description of the project scope..."
              />
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2 text-zinc-400">Total Budget (ETH)</label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={totalBudget}
                  onChange={(e) => setTotalBudget(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all text-white placeholder-zinc-600 font-mono"
                  placeholder="0.0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-zinc-400">Deadline (Days)</label>
                <input
                  type="number"
                  required
                  value={deadlineDays}
                  onChange={(e) => setDeadlineDays(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all text-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Freelancers & Splits */}
        <div className="bg-zinc-900 p-8 rounded-3xl border border-zinc-800 shadow-xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold flex items-center gap-3 text-white">
              <span className="w-8 h-8 bg-zinc-700 rounded-full flex items-center justify-center text-sm font-bold">2</span>
              Freelancers & Splits
            </h2>
            <div className={`text-sm font-bold px-3 py-1 rounded-full border ${totalPercentage === 100 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
              Total: {totalPercentage}%
            </div>
          </div>
          
          <div className="space-y-4">
            {freelancers.map((freelancer, index) => (
              <div key={index} className="flex gap-4 items-start group">
                <div className="flex-1">
                  <input
                    type="text"
                    required
                    value={freelancer.address}
                    onChange={(e) => updateFreelancer(index, 'address', e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 outline-none font-mono text-sm text-white placeholder-zinc-600 transition-all"
                    placeholder="0x..."
                  />
                </div>
                <div className="w-28 relative">
                  <input
                    type="number"
                    required
                    min="0"
                    max="100"
                    value={freelancer.percentage}
                    onChange={(e) => updateFreelancer(index, 'percentage', parseFloat(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 outline-none text-right pr-8 text-white transition-all font-bold"
                  />
                  <span className="absolute right-3 top-3 text-zinc-500 font-bold">%</span>
                </div>
                {freelancers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeFreelancer(index)}
                    className="p-3 text-zinc-500 hover:text-red-400 transition-colors bg-zinc-950 border border-zinc-800 hover:border-red-500/50 rounded-xl"
                  >
                    <Trash2 size={20} />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addFreelancer}
              className="flex items-center gap-2 text-purple-400 hover:text-white font-medium text-sm mt-2 transition-colors"
            >
              <Plus size={16} /> Add Freelancer
            </button>
          </div>
        </div>

        {/* Milestones */}
        <div className="bg-zinc-900 p-8 rounded-3xl border border-zinc-800 shadow-xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold flex items-center gap-3 text-white">
              <span className="w-8 h-8 bg-zinc-700 rounded-full flex items-center justify-center text-sm font-bold">3</span>
              Milestones
            </h2>
            <div className={`text-sm font-bold px-3 py-1 rounded-full border ${Math.abs(totalMilestoneAmount - budgetNum) < 0.000001 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
              Total: {totalMilestoneAmount} / {budgetNum} ETH
            </div>
          </div>

          <div className="space-y-4">
            {milestones.map((milestone, index) => (
              <div key={index} className="flex gap-4 items-start">
                <div className="flex-1">
                  <input
                    type="text"
                    required
                    value={milestone.description}
                    onChange={(e) => updateMilestone(index, 'description', e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 outline-none text-white placeholder-zinc-600 transition-all"
                    placeholder="Milestone description"
                  />
                </div>
                <div className="w-36 relative">
                  <input
                    type="number"
                    required
                    step="0.0001"
                    value={milestone.amount}
                    onChange={(e) => updateMilestone(index, 'amount', e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 outline-none text-right pr-12 text-white font-mono font-bold transition-all"
                  />
                  <span className="absolute right-3 top-3 text-zinc-500 text-xs font-bold">ETH</span>
                </div>
                {milestones.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMilestone(index)}
                    className="p-3 text-zinc-500 hover:text-red-400 transition-colors bg-zinc-950 border border-zinc-800 hover:border-red-500/50 rounded-xl"
                  >
                    <Trash2 size={20} />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addMilestone}
              className="flex items-center gap-2 text-purple-400 hover:text-white font-medium text-sm mt-2 transition-colors"
            >
              <Plus size={16} /> Add Milestone
            </button>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isPending || isConfirming || totalPercentage !== 100}
          className="w-full py-5 bg-white hover:bg-zinc-200 text-zinc-950 font-bold text-lg rounded-2xl transition-all shadow-xl hover:shadow-2xl hover:-translate-y-0.5 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed flex items-center justify-center gap-3"
        >
          {isPending || isConfirming ? (
            <>
              <Loader2 className="animate-spin" /> 
              {isPending ? 'Confirm in Wallet...' : 'Creating Project...'}
            </>
          ) : (
            'Create Project'
          )}
        </button>

        {isConfirmed && (
          <div className="bg-emerald-500/10 text-emerald-400 p-4 rounded-xl border border-emerald-500/20 text-center font-medium">
            Project created successfully! Redirecting...
          </div>
        )}
      </form>
    </div>
  );
}
