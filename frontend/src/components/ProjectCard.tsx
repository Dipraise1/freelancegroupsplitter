'use client';

import Link from 'next/link';
import { formatEther } from 'viem';
import { Calendar, Users, DollarSign, Clock } from 'lucide-react';

interface ProjectCardProps {
  id: number;
  name: string;
  description: string;
  totalBudget: bigint;
  deadline: bigint;
  isActive: boolean;
  role: 'client' | 'freelancer';
}

export default function ProjectCard({
  id,
  name,
  description,
  totalBudget,
  deadline,
  isActive,
  role
}: ProjectCardProps) {
  const deadlineDate = new Date(Number(deadline) * 1000).toLocaleDateString();
  const isExpired = Date.now() / 1000 > Number(deadline);

  return (
    <Link 
      href={`/project/${id}`}
      className="block p-6 bg-zinc-900 border border-zinc-800 rounded-2xl hover:border-purple-500/50 transition-all hover:bg-zinc-800/80 group shadow-lg shadow-black/20"
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-bold text-white group-hover:text-purple-400 transition-colors mb-1">
            {name}
          </h3>
          <p className="text-sm text-zinc-400 line-clamp-2 h-10">
            {description}
          </p>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-medium border ${
          isActive 
            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
            : 'bg-zinc-800 text-zinc-400 border-zinc-700'
        }`}>
          {isActive ? 'Active' : 'Completed'}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2 text-zinc-500">
            <DollarSign size={16} className="text-purple-500" />
            <span>Budget</span>
          </div>
          <span className="font-mono font-medium text-zinc-200">
            {formatEther(totalBudget)} ETH
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2 text-zinc-500">
            <Calendar size={16} className="text-pink-500" />
            <span>Deadline</span>
          </div>
          <span className={`font-medium ${isExpired && isActive ? 'text-red-400' : 'text-zinc-300'}`}>
            {deadlineDate}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2 text-zinc-500">
            <Users size={16} className="text-cyan-500" />
            <span>Role</span>
          </div>
          <span className="capitalize text-xs font-medium text-zinc-300 bg-zinc-800 px-2 py-1 rounded border border-zinc-700">
            {role}
          </span>
        </div>
      </div>
    </Link>
  );
}
