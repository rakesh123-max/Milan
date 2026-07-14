import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme';
import { useAppStore } from '../store';
import { supabase } from '../supabase';
import { UserProfile } from '../types';
import { entitlementService } from '../services/EntitlementsService';

interface LikesViewProps {
  onViewProfile: (profile: UserProfile) => void;
}

export default function LikesView({ onViewProfile }: LikesViewProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const store = useAppStore();
  const [likes, setLikes] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  
  const entitlements = entitlementService.getEntitlements();
  const canSeeLikes = entitlements.features.canSeeLikes;

  useEffect(() => {
    fetchLikes();
  }, []);

  const fetchLikes = async () => {
    const user = store.currentUser;
    if (!user) return;
    
    setLoading(true);
    try {
      // Fetch users who liked the current user, but are not matched yet
      // A match exists if there's a reciprocal like.
      
      const { data, error } = await supabase
        .from('swipes')
        .select(`
          swiper_user_id,
          users!swipes_swiper_user_id_fkey (*)
        `)
        .eq('swiped_user_id', user.id)
        .eq('action', 'like');

      if (error) throw error;
      
      if (data) {
        // Filter out matches (where I also liked them)
        const myLikes = store.likedProfiles || [];
        const pendingLikes = data
          .filter((row: any) => !myLikes.includes(row.swiper_user_id))
          .map((row: any) => ({
            id: row.users.id,
            name: row.users.full_name || 'User',
            age: row.users.age,
            city: row.users.city,
            imageUrl: row.users.profile_image,
            occupation: row.users.occupation,
            photos: row.users.additional_images || []
          } as UserProfile));
          
        setLikes(pendingLikes);
      }
    } catch (err) {
      console.error('Error fetching likes:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-background">
        <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-background overflow-y-auto no-scrollbar pb-32 pt-20 px-4">
      <div className="max-w-lg mx-auto">
        <h1 className="text-3xl font-black text-on-surface mb-2">{t('likes.title', 'Who Liked You')}</h1>
        
        {!canSeeLikes && likes.length > 0 && (
          <div className="mb-6 bg-surface-container rounded-2xl p-6 text-center border border-primary/20 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-secondary" />
            <h2 className="text-xl font-bold text-on-surface mb-2">
              ❤️ {likes.length} {likes.length === 1 ? 'person' : 'people'} liked you!
            </h2>
            <p className="text-on-surface-variant text-sm mb-4">
              Unlock Premium to see their full profiles and match instantly.
            </p>
            <button
              onClick={() => store.setActiveView('premium')}
              className="w-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold rounded-xl shadow-md btn-haptic"
            >
              See Who Liked You
            </button>
          </div>
        )}

        {likes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 opacity-60">
             <span className="material-symbols-outlined text-6xl mb-4 text-on-surface-variant">favorite_border</span>
             <p className="text-on-surface-variant font-medium">No pending likes yet.</p>
             <p className="text-sm text-on-surface-variant mt-2 text-center max-w-xs">
               Keep swiping to increase your chances of being seen!
             </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {likes.map((profile, idx) => (
              <div 
                key={profile.id} 
                className="relative rounded-2xl overflow-hidden aspect-[3/4] shadow-md bg-surface border border-white/5 cursor-pointer transform transition-transform hover:scale-[1.02]"
                onClick={() => {
                  if (canSeeLikes) {
                    onViewProfile(profile);
                  } else {
                    store.setActiveView('premium');
                  }
                }}
              >
                <img 
                  src={profile.imageUrl || `https://ui-avatars.com/api/?name=${profile.name}`} 
                  alt={profile.name} 
                  className={`w-full h-full object-cover ${!canSeeLikes ? 'blur-xl scale-110 saturate-50' : ''}`}
                />
                {!canSeeLikes && (
                  <div className="absolute inset-0 bg-black/20 flex flex-col items-center justify-center z-10 p-2 text-center">
                    <span className="material-symbols-outlined text-white text-4xl mb-2 drop-shadow-md">lock</span>
                  </div>
                )}
                {canSeeLikes && (
                  <div className="absolute bottom-0 left-0 w-full p-3 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
                    <h3 className="text-white font-bold truncate text-sm">{profile.name}, {profile.age}</h3>
                    <p className="text-white/80 text-[10px] truncate">{profile.city}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
