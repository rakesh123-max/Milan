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

interface AdminState {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  requests: VerificationRequest[];
  users: UserProfile[];
  error: string | null;

  initialize: () => void;
  logout: () => Promise<void>;
  approveRequest: (userId: string) => Promise<void>;
  rejectRequest: (userId: string, reasons?: string[], note?: string) => Promise<void>;
  banUser: (userId: string, isBanned: boolean) => Promise<void>;
  clearError: () => void;
}

let verificationSub: any = null;
let usersSub: any = null;

export const useAdminStore = create<AdminState>((set) => ({
  user: null,
  isAdmin: false,
  loading: true,
  requests: [],
  users: [],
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
          // For simplicity in this demo, anyone logged into admin is admin
          set({ user, isAdmin: true, loading: false });

          const fetchRequests = async () => {
            const { data, error } = await supabase.from('verification_documents').select('*').order('created_at', { ascending: false });
            if (error) throw error;
            if (data) {
              set({
                requests: data.map((d: any) => ({
                  id: d.user_id,
                  frontIdUrl: d.document_image_url,
                  backIdUrl: d.back_document_image_url || '',
                  selfieUrl: d.selfie_image_url,
                  status: d.status,
                  submittedAt: new Date(d.created_at),
                  reviewedAt: d.reviewed_at ? new Date(d.reviewed_at) : undefined,
                  rejectionReasons: d.rejection_reason ? [d.rejection_reason] : [],
                  rejectionNote: d.admin_notes
                }))
              });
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

          await fetchRequests();
          await fetchUsers();

          if (!verificationSub) {
            verificationSub = supabase.channel('public:verification_documents')
              .on('postgres_changes', { event: '*', schema: 'public', table: 'verification_documents' }, () => {
                fetchRequests();
              }).subscribe();
          }

          if (!usersSub) {
            usersSub = supabase.channel('public:users')
              .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, () => {
                fetchUsers();
              }).subscribe();
          }

        } catch (e) {
          console.error('Error during admin initialization:', e);
          // Do not automatically sign out. Let the user stay on the page.
          // await supabase.auth.signOut();
          set({ isAdmin: true, loading: false, error: e instanceof Error ? e.message : 'Error loading admin data' });
        }
      } else {
        if (verificationSub) supabase.removeChannel(verificationSub);
        if (usersSub) supabase.removeChannel(usersSub);
        verificationSub = null;
        usersSub = null;
        set({ user: null, isAdmin: false, loading: false, requests: [], users: [] });
      }
    };
  },

  logout: async () => {
    await supabase.auth.signOut();
    set({ user: null, isAdmin: false, requests: [], users: [] });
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

  clearError: () => set({ error: null })
}));
