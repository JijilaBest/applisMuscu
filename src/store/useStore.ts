import { useState, useEffect } from 'react';
import type { UserProfile, WorkoutSession } from '../types';
import { supabase } from '../lib/supabase';
import { mockExercises } from './mockData';

export type AppUser = {
  profile: UserProfile;
  history: WorkoutSession[];
  color: string;
  borderColor: string;
};

const COLORS = [
  { bg: '#FF69B4', border: '#FF1493' },
  { bg: '#9B59B6', border: '#7D3C98' },
  { bg: '#3498DB', border: '#2471A3' },
  { bg: '#2ECC71', border: '#27AE60' },
  { bg: '#E67E22', border: '#D35400' },
  { bg: '#1ABC9C', border: '#16A085' },
  { bg: '#E74C3C', border: '#C0392B' },
  { bg: '#F39C12', border: '#D4AC0D' },
];

const LOCAL_USERS_KEY = 'hybrid-local-profiles-v1';
function readLocalUsers(): AppUser[] {
  try {
    const data = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
    return Array.isArray(data) ? data.filter(u => typeof u?.profile?.id === 'string' && u.profile.id.startsWith('local-') && typeof u.profile.name === 'string' && Array.isArray(u.history)) : [];
  } catch { return []; }
}
const CURRENT_USER_KEY = 'baddys-current-user-id';

export function useAppStore() {
  const [remoteUsers, setUsers] = useState<AppUser[]>([]);
  const [localUsers, setLocalUsers] = useState<AppUser[]>(readLocalUsers);
  const [loading, setLoading] = useState(true);
  const [connectionError, setConnectionError] = useState('');
  const users = [...remoteUsers, ...localUsers];
  const persistLocal = (next: AppUser[]) => {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(next));
    setLocalUsers(next);
  };
  const addLocalUser = (name: string) => {
    const existing = localUsers.find(u => u.profile.name.toLowerCase() === name.trim().toLowerCase());
    if (existing) {
      if (existing.profile.pin) throw new Error('Ce profil existe déjà. Sélectionne-le et saisis son PIN.');
      setActiveUserId(existing.profile.id);
      return existing;
    }
    const color = COLORS[localUsers.length % COLORS.length];
    const user: AppUser = {
      profile: { id: 'local-' + crypto.randomUUID(), name: name.trim(), workoutsCompleted: 0, joinedDate: new Date().toISOString().slice(0,10) },
      history: [], color: color.bg, borderColor: color.border
    };
    persistLocal([...localUsers, user]);
    setActiveUserId(user.profile.id);
    return user;
  };
  const [activeUserId, setActiveUserId] = useState<string | null>(() => localStorage.getItem(CURRENT_USER_KEY));

  // Sync activeUserId to localStorage
  useEffect(() => {
    if (activeUserId) localStorage.setItem(CURRENT_USER_KEY, activeUserId);
    else localStorage.removeItem(CURRENT_USER_KEY);
  }, [activeUserId]);

  // Initial Fetch & Realtime Subscription
  useEffect(() => {
    const fetchData = async () => {
      try {
      const { data: profiles, error: profileError } = await supabase.from('profiles').select('*').abortSignal(AbortSignal.timeout(10000));
      if (profileError) throw profileError;
      const { data: workouts, error: workoutError } = await supabase.from('workouts').select('*').order('date', { ascending: false }).abortSignal(AbortSignal.timeout(10000));
      if (workoutError) throw workoutError;
      setConnectionError('');

      if (profiles) {
        const mappedUsers: AppUser[] = profiles.map(p => ({
          profile: {
            id: p.id,
            name: p.name,
            pin: p.pin,
            workoutsCompleted: p.workouts_completed,
            joinedDate: p.joined_date,
          },
          history: workouts?.filter(w => w.profile_id === p.id).map(w => ({
            id: w.id,
            name: w.name,
            date: w.date,
            durationMinutes: w.duration_minutes,
            caloriesEstimate: w.calories_estimate,
            exercises: w.exercises,
          })) || [],
          color: p.color || COLORS[0].bg,
          borderColor: p.border_color || COLORS[0].border,
        }));
        setUsers(mappedUsers);
      }
      } catch { setConnectionError('Connexion à la base distante indisponible. Tu peux utiliser un profil local.'); }
      finally { setLoading(false); }
    };

    fetchData();

    // Subscribe to Realtime changes
    const profilesSub = supabase.channel('profiles-changes').on('postgres_changes', 
      { event: '*', schema: 'public', table: 'profiles' }, 
      () => fetchData()
    ).subscribe();

    const workoutsSub = supabase.channel('workouts-changes').on('postgres_changes', 
      { event: '*', schema: 'public', table: 'workouts' }, 
      () => fetchData()
    ).subscribe();

    return () => {
      supabase.removeChannel(profilesSub);
      supabase.removeChannel(workoutsSub);
    };
  }, []);

  const addUser = async (name: string) => {
    const colorIdx = users.length % COLORS.length;
    const { data, error } = await supabase.from('profiles').insert([{
      name,
      workouts_completed: 0,
      joined_date: new Date().toISOString().substring(0, 10),
      color: COLORS[colorIdx].bg,
      border_color: COLORS[colorIdx].border,
    }]).select().single();

    if (error || !data) throw new Error('Création du profil distant impossible. Vérifie Supabase ou choisis un profil local.');
    if (data) {
      const newUser: AppUser = {
        profile: { id: data.id, name, workoutsCompleted: 0, joinedDate: data.joined_date },
        history: [],
        color: data.color,
        borderColor: data.border_color,
      };
      setUsers(old => [...old.filter(u => u.profile.id !== data.id), newUser]);
      setActiveUserId(data.id);
      return newUser;
    }
  };

  const removeUser = async (userId: string) => {
    if (userId.startsWith('local-')) { persistLocal(localUsers.filter(u => u.profile.id !== userId)); }
    else await supabase.from('profiles').delete().eq('id', userId);
    if (activeUserId === userId) setActiveUserId(null);
  };

  const updateUserPin = async (userId: string, pin: string | undefined) => {
    if (userId.startsWith('local-')) { persistLocal(localUsers.map(u => u.profile.id === userId ? {...u,profile:{...u.profile,pin}} : u)); return; }
    await supabase.from('profiles').update({ pin }).eq('id', userId);
  };

  const logout = () => {
    setActiveUserId(null);
  };

  const getUserByProfile = (profile: UserProfile): AppUser | undefined => {
    return users.find(u => u.profile.id === profile.id);
  };

  const getUserById = (id: string): AppUser | undefined => {
    return users.find(u => u.profile.id === id);
  };

  const getOtherUsers = (currentId: string): AppUser[] => {
    return users.filter(u => u.profile.id !== currentId);
  };

  const addWorkout = async (userId: string, session: WorkoutSession) => {
    if (userId.startsWith('local-')) {
      persistLocal(localUsers.map(u => u.profile.id === userId ? {...u,history:[session,...u.history],profile:{...u.profile,workoutsCompleted:u.history.length+1}} : u)); return;
    }
    // 1. Insert workout
    await supabase.from('workouts').insert([{
      profile_id: userId,
      name: session.name,
      date: session.date,
      duration_minutes: session.durationMinutes,
      calories_estimate: session.caloriesEstimate,
      exercises: session.exercises,
    }]);

    // 2. Increment completed count
    const user = users.find(u => u.profile.id === userId);
    if (user) {
      await supabase.from('profiles')
        .update({ workouts_completed: user.profile.workoutsCompleted + 1 })
        .eq('id', userId);
    }
  };

  const resetUserHistory = async (userId: string) => {
    if (window.confirm("Es-tu sûr(e) de vouloir réinitialiser ton profil ? Toutes tes séances seront effacées.")) {
      if (userId.startsWith('local-')) { persistLocal(localUsers.map(u => u.profile.id === userId ? {...u,history:[],profile:{...u.profile,workoutsCompleted:0}} : u)); return; }
      await supabase.from('workouts').delete().eq('profile_id', userId);
      await supabase.from('profiles').update({ workouts_completed: 0 }).eq('id', userId);
    }
  };

  return {
    users,
    loading,
    connectionError,
    addLocalUser,
    activeUserId,
    setActiveUserId,
    addUser,
    removeUser,
    updateUserPin,
    resetUserHistory,
    logout,
    getUserByProfile,
    getUserById,
    getOtherUsers,
    addWorkout,
  };
}

export { mockExercises };
