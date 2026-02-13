'use client';

import { CheckCircle2, Circle, Clock, AlertCircle, XCircle } from 'lucide-react';
import { formatEther } from 'viem';

interface Milestone {
  description: string;
  amount: bigint;
  isComplete: boolean;
  isApproved: boolean;
  isRejected: boolean;
  feedback: string;
}

interface MilestoneTimelineProps {
  milestones: Milestone[];
  userRole: 'client' | 'freelancer' | 'none';
  onMarkComplete?: (index: number) => void;
  onApprove?: (index: number) => void;
  onReject?: (index: number, feedback: string) => void;
  isProcessing?: boolean;
}

export default function MilestoneTimeline({
  milestones,
  userRole,
  onMarkComplete,
  onApprove,
  onReject,
  isProcessing
}: MilestoneTimelineProps) {
  
  const getStatus = (m: Milestone) => {
    if (m.isApproved) return { label: 'Approved', color: 'text-emerald-400', icon: CheckCircle2, bg: 'bg-emerald-500/10 border-emerald-500/20' };
    if (m.isRejected) return { label: 'Rejected', color: 'text-red-400', icon: XCircle, bg: 'bg-red-500/10 border-red-500/20' };
    if (m.isComplete) return { label: 'In Review', color: 'text-amber-400', icon: Clock, bg: 'bg-amber-500/10 border-amber-500/20' };
    return { label: 'Pending', color: 'text-zinc-500', icon: Circle, bg: 'bg-zinc-900 border-zinc-800' };
  };

  return (
    <div className="space-y-6">
      {milestones.map((milestone, index) => {
        const status = getStatus(milestone);
        const Icon = status.icon;
        
        return (
          <div key={index} className={`relative pl-8 pb-6 border-l-2 last:border-0 ${milestone.isApproved ? 'border-emerald-500/30' : 'border-zinc-800'}`}>
            <div className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 ${milestone.isApproved ? 'bg-emerald-500 border-emerald-500' : 'bg-zinc-950 border-zinc-700'}`} />
            
            <div className={`p-5 rounded-xl border ${status.bg} transition-all`}>
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h4 className="font-bold text-lg mb-1 text-zinc-100">{milestone.description}</h4>
                  <p className="text-sm font-mono text-purple-400">
                    {formatEther(milestone.amount)} ETH
                  </p>
                </div>
                <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${status.bg} ${status.color}`}>
                  <Icon size={14} />
                  {status.label}
                </div>
              </div>

              {milestone.isRejected && milestone.feedback && (
                <div className="mb-4 p-3 bg-red-500/10 rounded-lg border border-red-500/20 text-sm text-red-300 flex gap-2 items-start">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <span className="font-bold block mb-1">Feedback from Client:</span>
                    {milestone.feedback}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                {userRole === 'freelancer' && !milestone.isComplete && !milestone.isApproved && (
                  <button
                    onClick={() => onMarkComplete?.(index)}
                    disabled={isProcessing}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-500/20"
                  >
                    Mark Ready for Review
                  </button>
                )}

                {userRole === 'client' && milestone.isComplete && !milestone.isApproved && !milestone.isRejected && (
                  <div className="flex gap-2 w-full">
                    <button
                      onClick={() => onApprove?.(index)}
                      disabled={isProcessing}
                      className="flex-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-lg transition-colors disabled:opacity-50 shadow-lg shadow-emerald-500/20"
                    >
                      Approve & Pay
                    </button>
                    <button
                      onClick={() => {
                        const feedback = prompt('Enter reason for rejection:');
                        if (feedback) onReject?.(index, feedback);
                      }}
                      disabled={isProcessing}
                      className="flex-1 px-4 py-2 bg-zinc-800 hover:bg-red-900/30 text-zinc-300 hover:text-red-200 border border-zinc-700 hover:border-red-800 text-sm font-bold rounded-lg transition-colors disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
