import { useState } from 'react';
import { useAdminStore } from '../store';
import { MessageSquare, Send, ZoomIn, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const FEEDBACK_TYPE_LABELS: Record<string, string> = {
  bug_report: 'Bug Report',
  feature_request: 'Feature Request',
  general_feedback: 'General',
  account_issue: 'Account',
  payment_issue: 'Payment',
};

const FEEDBACK_STATUS_OPTIONS = [
  { value: 'open', label: 'Open', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  { value: 'in_progress', label: 'In Progress', color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' },
  { value: 'resolved', label: 'Resolved', color: 'bg-success/10 text-success border-success/20' },
  { value: 'closed', label: 'Closed', color: 'bg-gray-500/10 text-gray-400 border-gray-500/20' },
];

const TYPE_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'bug_report', label: 'Bug Report' },
  { value: 'feature_request', label: 'Feature Request' },
  { value: 'account_issue', label: 'Account' },
  { value: 'payment_issue', label: 'Payment' },
  { value: 'general_feedback', label: 'General' },
];

function getTypeColor(type: string): string {
  const colors: Record<string, string> = {
    bug_report: 'bg-red-500/10 text-red-400 border-red-500/20',
    feature_request: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    account_issue: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    payment_issue: 'bg-red-500/10 text-red-400 border-red-500/20',
    general_feedback: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  };
  return colors[type] || 'bg-gray-500/10 text-gray-400 border-gray-500/20';
}

export default function FeedbackManagement() {
  const { feedbackItems, updateFeedbackStatus } = useAdminStore();
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);

  const filteredFeedback = feedbackItems.filter(item => {
    const typeMatch = typeFilter === 'all' || item.feedbackType === typeFilter;
    const statusMatch = statusFilter === 'all' || item.status === statusFilter;
    return typeMatch && statusMatch;
  });

  const handleStatusChange = async (feedbackId: string, newStatus: string) => {
    setIsUpdating(feedbackId);
    try {
      await updateFeedbackStatus(feedbackId, newStatus);
    } finally {
      setIsUpdating(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden relative">
      {/* Header */}
      <div className="p-8 lg:p-12 pb-6 shrink-0 border-b border-white/5 bg-black/10">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-black text-white mb-2">Feedback Management</h1>
            <p className="text-gray-400 text-sm">Review and manage user feedback submissions.</p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-surface-light rounded-xl border border-white/5 text-sm text-gray-400">
            <Filter size={16} /> {filteredFeedback.length} feedback
          </div>
        </div>

        {/* Type Filters */}
        <div className="space-y-3">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">BY TYPE</p>
          <div className="flex gap-2 flex-wrap">
            {TYPE_OPTIONS.map(type => (
              <button
                key={type.value}
                onClick={() => setTypeFilter(type.value)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all border ${
                  typeFilter === type.value
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface border-white/5 text-gray-400 hover:text-gray-300'
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>

        {/* Status Filters */}
        <div className="space-y-3 mt-6">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">BY STATUS</p>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all border ${
                statusFilter === 'all'
                  ? 'bg-primary text-white border-primary'
                  : 'bg-surface border-white/5 text-gray-400 hover:text-gray-300'
              }`}
            >
              All
            </button>
            {FEEDBACK_STATUS_OPTIONS.map(status => (
              <button
                key={status.value}
                onClick={() => setStatusFilter(status.value)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all border ${
                  statusFilter === status.value
                    ? 'bg-primary text-white border-primary'
                    : `${status.color} border`
                }`}
              >
                {status.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Feedback List */}
      <div className="flex-1 overflow-y-auto p-8 lg:p-12 relative z-10">
        <div className="space-y-6 max-w-5xl mx-auto">
          {filteredFeedback.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 text-gray-500 border-2 border-dashed border-white/5 rounded-2xl">
              <MessageSquare className="w-16 h-16 mb-6 opacity-30" />
              <h3 className="text-xl font-black uppercase tracking-widest text-white/50 mb-2">No Feedback Found</h3>
              <p className="text-sm">Adjust your filters to find feedback submissions.</p>
            </div>
          ) : (
            filteredFeedback.map((feedback) => (
              <motion.div
                key={feedback.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card overflow-hidden flex flex-col shadow-2xl shadow-black/50 border border-white/10 p-8"
              >
                {/* Header Row */}
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-6 pb-6 border-b border-white/5">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getTypeColor(feedback.feedbackType)}`}>
                        {FEEDBACK_TYPE_LABELS[feedback.feedbackType]}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        FEEDBACK_STATUS_OPTIONS.find(s => s.value === feedback.status)?.color
                      }`}>
                        {FEEDBACK_STATUS_OPTIONS.find(s => s.value === feedback.status)?.label}
                      </span>
                    </div>
                    <h3 className="text-lg lg:text-xl font-bold text-white mb-1">{feedback.title}</h3>
                    <div className="flex items-center gap-4 text-xs text-gray-400">
                      <span>📧 {feedback.userName}</span>
                      <span>🕐 {feedback.createdAt.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="mb-6 pb-6 border-b border-white/5">
                  <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">{feedback.description}</p>
                </div>

                {/* Screenshot (if available) */}
                {feedback.screenshotUrl && (
                  <div className="mb-6 pb-6 border-b border-white/5">
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Screenshot</p>
                    <div className="relative">
                      <img
                        src={feedback.screenshotUrl}
                        alt="Feedback screenshot"
                        className="w-full max-h-[300px] object-cover rounded-lg border border-white/10 cursor-pointer hover:border-primary transition-colors"
                        onClick={() => setLightbox(feedback.screenshotUrl)}
                      />
                      <button
                        onClick={() => setLightbox(feedback.screenshotUrl)}
                        className="absolute top-2 right-2 p-2 bg-black/50 hover:bg-black/70 rounded-lg text-white transition-colors"
                      >
                        <ZoomIn size={18} />
                      </button>
                    </div>
                  </div>
                )}

                {/* Status Actions */}
                <div className="flex flex-wrap gap-3">
                  {FEEDBACK_STATUS_OPTIONS.map(statusOption => (
                    <button
                      key={statusOption.value}
                      onClick={() => handleStatusChange(feedback.id, statusOption.value)}
                      disabled={feedback.status === statusOption.value || isUpdating === feedback.id}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-all border ${
                        feedback.status === statusOption.value
                          ? 'bg-white/10 text-white/40 border-white/10 cursor-not-allowed'
                          : `${statusOption.color} hover:brightness-110 border`
                      }`}
                    >
                      <Send size={14} />
                      {statusOption.label}
                    </button>
                  ))}
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
            className="fixed inset-0 z-[200] bg-black/90 flex items-center justify-center p-6 backdrop-blur-md"
          >
            <motion.img
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              src={lightbox}
              alt="Full screenshot"
              className="max-w-full max-h-full object-contain"
              onClick={e => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
