import { create } from 'zustand';
import { supabase } from './supabase';
import type { User } from '@supabase/supabase-js';

export interface VerificationRequest {
  id: string;
  frontIdUrl: string;
  backIdUrl: string;
  selfieUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: any;
  reviewedAt?: any;
  rejectionReasons?: string[];
  rejectionNote?: string;
}

export interface UserProfile {
  id: string;
  email?: string;
  name?: string;
  age?: number;
  city?: string;
  verificationStatus?: 'pending' | 'approved' | 'rejected' | 'incomplete';
  isVerified?: boolean;
  isBanned?: boolean;
  role?: string;
  createdAt?: any;
  [key: string]: any;
}

export interface FeedbackItem {
  id: string;
  userId: string;
  userName: string;
  feedbackType: 'bug_report' | 'feature_request' | 'general_feedback' | 'account_issue' | 'payment_issue';
  title: string;
  description: string;
  screenshotUrl: string | null;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  createdAt: Date;
}

export interface DeletionRequest {
  id: string;
  userId: string;
  userName: string;
  reason: string;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  createdAt: Date;
}

interface AdminState {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  requests: VerificationRequest[];
  users: UserProfile[];
  feedbackItems: FeedbackItem[];
  deletionRequests: DeletionRequest[];
  error: string | null;

  initialize: () => void;
  logout: () => Promise<void>;
  approveRequest: (userId: string) => Promise<void>;
  rejectRequest: (userId: string, reasons?: string[], note?: string) => Promise<void>;
  banUser: (userId: string, isBanned: boolean) => Promise<void>;
  updateFeedbackStatus: (feedbackId: string, status: string) => Promise<void>;
  approveDeletion: (requestId: string, userId: string) => Promise<void>;
  rejectDeletion: (requestId: string, userId: string, reason: string) => Promise<void>;
  clearError: () => void;
}

let verificationSub: any = null;
let usersSub: any = null;
let feedbackSub: any = null;
let deletionSub: any = null;

export const useAdminStore = create<AdminState>((set) => ({
  user: null,
  isAdmin: false,
  loading: true,
  requests: [],
  users: [],
  feedbackItems: [],
  deletionRequests: [],
  error: null,

  initialize: () => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      handleUser(session?.user ?? null);
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      handleUser(session?.user ?? null);
    });

    const handleUser = async (user: User | null) => {
      if (user) {
        try {
          // SECURE ADMIN CHECK: Verify through the database function
          const { data: isAdminData, error: adminError } = await supabase.rpc('is_admin');
          if (adminError || !isAdminData) {
            await supabase.auth.signOut();
            set({ user: null, isAdmin: false, loading: false, error: 'Access denied. You are not authorized to view the admin dashboard.' });
            return;
          }

          set({ user, isAdmin: true, loading: false });

          const fetchRequests = async () => {
            const { data, error } = await supabase.from('verification_documents').select('*').order('created_at', { ascending: false });
            if (error) throw error;
            if (data) {
              
              const extractPath = (urlOrPath: string) => {
                if (!urlOrPath) return '';
                if (urlOrPath.startsWith('http')) {
                  try {
                    const match = urlOrPath.match(/verification-documents\/(.*)$/);
                    if (match && match[1]) return decodeURIComponent(match[1]);
                  } catch (e) {}
                }
                return urlOrPath;
              };

              // Generate signed URLs dynamically for secure document rendering
              const mappedRequests = await Promise.all(data.map(async (d: any) => {
                let frontUrl = '';
                let backUrl = '';
                let selfieUrl = '';

                // Securely fetch signed URLs with 1-hour expiration
                if (d.document_image_url) {
                   const path = extractPath(d.document_image_url);
                   const { data: fData, error: fErr } = await supabase.storage.from('verification-documents').createSignedUrl(path, 3600);
                   if (fErr) console.error('Error signing front ID:', fErr);
                   frontUrl = fData?.signedUrl || '';
                }
                if (d.back_document_image_url) {
                   const path = extractPath(d.back_document_image_url);
                   const { data: bData, error: bErr } = await supabase.storage.from('verification-documents').createSignedUrl(path, 3600);
                   if (bErr) console.error('Error signing back ID:', bErr);
                   backUrl = bData?.signedUrl || '';
                }
                if (d.selfie_image_url) {
                   const path = extractPath(d.selfie_image_url);
                   const { data: sData, error: sErr } = await supabase.storage.from('verification-documents').createSignedUrl(path, 3600);
                   if (sErr) console.error('Error signing selfie:', sErr);
                   selfieUrl = sData?.signedUrl || '';
                }

                return {
                  id: d.user_id,
                  frontIdUrl: frontUrl,
                  backIdUrl: backUrl,
                  selfieUrl: selfieUrl,
                  status: d.status,
                  submittedAt: new Date(d.created_at),
                  reviewedAt: d.reviewed_at ? new Date(d.reviewed_at) : undefined,
                  rejectionReasons: d.rejection_reason ? [d.rejection_reason] : [],
                  rejectionNote: d.admin_notes
                };
              }));
              
              set({ requests: mappedRequests });
            }
          };

          const fetchUsers = async () => {
            const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
            if (error) throw error;
            if (data) {
              set({
                users: data.map((u: any) => ({
                  id: u.id,
                  email: u.email,
                  name: u.full_name,
                  age: u.age,
                  city: u.city,
                  gender: u.gender,
                  nativePlace: u.native_place,
                  subCommunity: u.community,
                  gothra: u.gothra,
                  education: u.education,
                  occupation: u.occupation,
                  marriageIntent: u.relationship_intention,
                  imageUrl: u.profile_image,
                  verificationStatus: u.verification_status,
                  isVerified: u.verification_status === 'approved',
                  isBanned: u.is_blocked,
                  createdAt: new Date(u.created_at)
                }))
              });
            }
          };

          const fetchFeedback = async () => {
            const { data, error } = await supabase.from('feedback').select('*, users(full_name)').order('created_at', { ascending: false });
            if (error) throw error;
            if (data) {
              set({
                feedbackItems: data.map((d: any) => ({
                  id: d.id,
                  userId: d.user_id,
                  userName: d.users?.full_name || 'Unknown User',
                  feedbackType: d.feedback_type,
                  title: d.title,
                  description: d.description,
                  screenshotUrl: d.screenshot_url,
                  status: d.status,
                  createdAt: new Date(d.created_at)
                }))
              });
            }
          };

          const fetchDeletions = async () => {
            const { data, error } = await supabase.from('account_deletion_requests').select('*, users(full_name)').order('created_at', { ascending: false });
            if (error) throw error;
            if (data) {
              set({
                deletionRequests: data.map((d: any) => ({
                  id: d.id,
                  userId: d.user_id,
                  userName: d.users?.full_name || 'Unknown User',
                  reason: d.reason,
                  comment: d.comment,
                  status: d.status,
                  rejectionReason: d.rejection_reason,
                  createdAt: new Date(d.created_at)
                }))
              });
            }
          };

          await fetchRequests();
          await fetchUsers();
          await fetchFeedback();
          await fetchDeletions();

          if (!verificationSub) {
            try {
              verificationSub = supabase.channel('public:verification_documents');
              verificationSub
                .on('postgres_changes', { event: '*', schema: 'public', table: 'verification_documents' }, () => {
                  fetchRequests();
                })
                .subscribe();
            } catch (subError) {
              console.error('Error subscribing to verification_documents:', subError);
            }
          }

          if (!usersSub) {
            try {
              usersSub = supabase.channel('public:users');
              usersSub
                .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, () => {
                  fetchUsers();
                })
                .subscribe();
            } catch (subError) {
              console.error('Error subscribing to users:', subError);
            }
          }

          if (!feedbackSub) {
            try {
              feedbackSub = supabase.channel('public:feedback');
              feedbackSub
                .on('postgres_changes', { event: '*', schema: 'public', table: 'feedback' }, () => {
                  fetchFeedback();
                })
                .subscribe();
            } catch (subError) {
              console.error('Error subscribing to feedback:', subError);
            }
          }

          if (!deletionSub) {
            try {
              deletionSub = supabase.channel('public:account_deletion_requests');
              deletionSub
                .on('postgres_changes', { event: '*', schema: 'public', table: 'account_deletion_requests' }, () => {
                  fetchDeletions();
                })
                .subscribe();
            } catch (subError) {
              console.error('Error subscribing to deletions:', subError);
            }
          }

        } catch (e) {
          console.error('Error during admin initialization:', e);
          // Do not automatically sign out. Let the user stay on the page.
          // await supabase.auth.signOut();
          set({ isAdmin: true, loading: false, error: e instanceof Error ? e.message : 'Error loading admin data' });
        }
      } else {
        if (verificationSub) {
          supabase.removeChannel(verificationSub);
          verificationSub = null;
        }
        if (usersSub) {
          supabase.removeChannel(usersSub);
          usersSub = null;
        }
        if (feedbackSub) {
          supabase.removeChannel(feedbackSub);
          feedbackSub = null;
        }
        if (deletionSub) {
          supabase.removeChannel(deletionSub);
          deletionSub = null;
        }
        set({ user: null, isAdmin: false, loading: false, requests: [], users: [], feedbackItems: [], deletionRequests: [] });
      }
    };
  },

  logout: async () => {
    if (verificationSub) supabase.removeChannel(verificationSub);
    if (usersSub) supabase.removeChannel(usersSub);
    if (feedbackSub) supabase.removeChannel(feedbackSub);
    if (deletionSub) supabase.removeChannel(deletionSub);
    verificationSub = null;
    usersSub = null;
    feedbackSub = null;
    deletionSub = null;
    await supabase.auth.signOut();
    set({ user: null, isAdmin: false, requests: [], users: [], feedbackItems: [], deletionRequests: [] });
  },

  approveRequest: async (userId: string) => {
    // Optimistic Update
    set((state) => ({
      requests: state.requests.map(r => r.id === userId ? { ...r, status: 'approved', reviewedAt: new Date() } : r),
      users: state.users.map(u => u.id === userId ? { ...u, verificationStatus: 'approved', isVerified: true } : u)
    }));
    
    try {
      const { error: userError } = await supabase.from('users').update({ verification_status: 'approved' }).eq('id', userId);
      if (userError) throw userError;

      const { error: docError } = await supabase.from('verification_documents').update({
        status: 'approved',
        reviewed_at: new Date().toISOString()
      }).eq('user_id', userId);
      if (docError) throw docError;
    } catch (e: any) {
      console.error('Error in approveRequest:', e);
      set({ error: e.message || 'Failed to approve request' });
    }
  },

  rejectRequest: async (userId: string, reasons?: string[], note?: string) => {
    // Optimistic Update
    set((state) => ({
      requests: state.requests.map(r => r.id === userId ? { 
        ...r, 
        status: 'rejected', 
        reviewedAt: new Date(),
        rejectionReasons: reasons || [],
        rejectionNote: note || ''
      } : r),
      users: state.users.map(u => u.id === userId ? { ...u, verificationStatus: 'rejected', isVerified: false } : u)
    }));

    try {
      const { error: userError } = await supabase.from('users').update({ verification_status: 'rejected' }).eq('id', userId);
      if (userError) throw userError;

      const { error: docError } = await supabase.from('verification_documents').update({
        status: 'rejected',
        reviewed_at: new Date().toISOString(),
        rejection_reason: reasons ? reasons.join(', ') : '',
        admin_notes: note || ''
      }).eq('user_id', userId);
      if (docError) throw docError;
    } catch (e: any) {
      console.error('Error in rejectRequest:', e);
      set({ error: e.message || 'Failed to reject request' });
    }
  },

  banUser: async (userId: string, isBanned: boolean) => {
    // Optimistic Update
    set((state) => ({
      users: state.users.map(u => u.id === userId ? { ...u, isBanned } : u)
    }));
    
    try {
      const { error } = await supabase.from('users').update({ is_blocked: isBanned }).eq('id', userId);
      if (error) throw error;
    } catch (e: any) {
      console.error('Error in banUser:', e);
      set({ error: e.message || 'Failed to update ban status' });
    }
  },

  updateFeedbackStatus: async (feedbackId: string, status: string) => {
    // Optimistic Update
    set((state) => ({
      feedbackItems: state.feedbackItems.map(f => f.id === feedbackId ? { ...f, status: status as any } : f)
    }));

    try {
      const { error } = await supabase.from('feedback').update({ status }).eq('id', feedbackId);
      if (error) throw error;
    } catch (e: any) {
      console.error('Error in updateFeedbackStatus:', e);
      set({ error: e.message || 'Failed to update feedback status' });
    }
  },

  approveDeletion: async (requestId: string, userId: string) => {
    try {
      const { error } = await supabase.rpc('delete_user_account', { target_user_id: userId });
      if (error) throw error;
      
      await supabase.from('account_deletion_requests').update({ status: 'approved' }).eq('id', requestId);
      set(state => ({ deletionRequests: state.deletionRequests.map(r => r.id === requestId ? { ...r, status: 'approved' } : r) }));
    } catch (e: any) {
      console.error('Error in approveDeletion:', e);
      set({ error: e.message || 'Failed to delete account' });
    }
  },

  rejectDeletion: async (requestId: string, userId: string, reason: string) => {
    try {
      const { error } = await supabase.from('account_deletion_requests').update({ 
        status: 'rejected',
        rejection_reason: reason
      }).eq('id', requestId);
      if (error) throw error;

      await supabase.from('notifications').insert({
        user_id: userId,
        type: 'system',
        title: 'Deletion Request Rejected',
        body: `Your deletion request was rejected. Reason: ${reason}`
      });

      set(state => ({ deletionRequests: state.deletionRequests.map(r => r.id === requestId ? { ...r, status: 'rejected', rejectionReason: reason } : r) }));
    } catch (e: any) {
      console.error('Error in rejectDeletion:', e);
      set({ error: e.message || 'Failed to reject deletion' });
    }
  },

  clearError: () => set({ error: null })
}));
