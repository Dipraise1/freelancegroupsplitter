'use client';

import { useState, useEffect } from 'react';
import { useAccount, useReadContract, useReadContracts } from 'wagmi';
import ProjectCard from '../../components/ProjectCard';
import contractData from '../../contracts/FreelanceSplit.json';
import addressData from '../../contracts/contract-address.json';
import { Loader2, FolderPlus, Wallet } from 'lucide-react';
import Link from 'next/link';

export default function Dashboard() {
  const { address, isConnected } = useAccount();
  const [mounted, setMounted] = useState(false);

  // 1. Fetch Client Project IDs
  const { data: clientProjectIds } = useReadContract({
    address: addressData.FreelanceSplit as `0x${string}`,
    abi: contractData.abi as any,
    functionName: 'getUserProjects',
    args: [address],
    query: {
      enabled: !!address,
    },
  });

  // 2. Fetch Freelancer Project IDs
  const { data: freelancerProjectIds } = useReadContract({
    address: addressData.FreelanceSplit as `0x${string}`,
    abi: contractData.abi as any,
    functionName: 'getFreelancerProjects',
    args: [address],
    query: {
      enabled: !!address,
    },
  });

  // Combine properly typed IDs
  const allProjectIds = [
    ...(clientProjectIds ? (clientProjectIds as bigint[]) : []),
    ...(freelancerProjectIds ? (freelancerProjectIds as bigint[]) : [])
  ];

  // 3. Fetch Details for All Projects
  const { data: projectsData, isLoading } = useReadContracts({
    contracts: allProjectIds.map(id => ({
      address: addressData.FreelanceSplit as `0x${string}`,
      abi: contractData.abi as any,
      functionName: 'getProject',
      args: [id],
    })),
    query: {
      enabled: allProjectIds.length > 0,
    }
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <Wallet className="w-16 h-16 text-slate-600 mb-4" />
        <h2 className="text-2xl font-bold mb-4">Connect Wallet to View Dashboard</h2>
        <Link href="/" className="text-indigo-400 hover:underline">Return Home</Link>
      </div>
    );
  }

  // Parse project data into clean objects
  const projects = projectsData?.flatMap((result, index) => {
    if (result.status === 'success' && result.result) {
      const p = result.result as any;
      // Determine role based on source array
      const isClientProject = clientProjectIds && index < (clientProjectIds as any[]).length;
      return {
        id: Number(p[0]),
        client: p[1],
        name: p[2],
        description: p[3],
        totalBudget: p[4],
        deadline: p[7],
        isActive: p[8],
        role: (isClientProject ? 'client' : 'freelancer') as 'client' | 'freelancer'
      };
    }
    return [];
  }) || [];

  return (
    <div className="min-h-screen p-6 md:p-12 max-w-7xl mx-auto">
      <header className="flex items-center justify-between mb-12">
        <div>
          <h1 className="text-3xl font-bold mb-2 text-white tracking-tight">Dashboard</h1>
          <p className="text-zinc-400">Manage your projects and payments</p>
        </div>
        <Link 
          href="/create" 
          className="bg-zinc-100 hover:bg-white text-zinc-950 px-5 py-2.5 rounded-xl font-semibold flex items-center gap-2 transition-all shadow-lg hover:shadow-xl"
        >
          <FolderPlus size={18} />
          New Project
        </Link>
      </header>
      
      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
        </div>
      ) : projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <ProjectCard key={project.id} {...project} role={project.role} />
          ))}
        </div>
      ) : (
        <div className="text-center py-24 border border-dashed border-zinc-800 rounded-3xl bg-zinc-900/30">
          <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center mx-auto mb-6 border border-zinc-800">
            <FolderPlus className="w-8 h-8 text-zinc-500" />
          </div>
          <h3 className="text-xl font-bold mb-2 text-white">No Projects Found</h3>
          <p className="text-zinc-500 mb-8 max-w-sm mx-auto">You haven't created or joined any projects yet. Start by creating a new project to manage payments.</p>
          <Link 
            href="/create" 
            className="text-purple-400 hover:text-purple-300 font-medium hover:underline underline-offset-4"
          >
            Create your first project &rarr;
          </Link>
        </div>
      )}
    </div>
  );
}
