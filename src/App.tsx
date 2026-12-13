import { useState, useEffect } from 'react';
import Layout from './components/Layout';
import HybridHub from './components/HybridHub';
import Dashboard from './components/Dashboard';
import WorkoutLogger from './components/WorkoutLogger';
import UserProfile from './components/UserProfile';
import Duel from './components/Duel';
import ProfileSelector from './components/ProfileSelector';
import Maintenance from './components/Maintenance';
import type { UserProfile as UserProfileType } from './types';
import { useAppStore } from './store/useStore';

//  Mode Maintenance : Mettre à true pour fermer le site temporairement
const MAINTENANCE_MODE = false;

function App() {
  const [activeTab, setActiveTab] = useState('hybrid');
  const [currentUser, setCurrentUser] = useState<UserProfileType | null>(null);
  const store = useAppStore();

  // Auto-login from store's activeUserId
  useEffect(() => {
    if (store.activeUserId && !currentUser) {
      const user = store.getUserById(store.activeUserId);
      if (user) {
        setCurrentUser(user.profile);
      } else if (!store.loading && !store.connectionError) {
        store.setActiveUserId(null);
      }
    }
  }, [store.activeUserId, store.users, store.loading, store.connectionError, currentUser]);

  if (MAINTENANCE_MODE) {
    return <Maintenance />;
  }

  if (!currentUser) {
    return (
      <ProfileSelector
        users={store.users}
        loading={store.loading}
        connectionError={store.connectionError}
        onAddLocalUser={(name) => { const user = store.addLocalUser(name); setCurrentUser(user.profile); }}
        onSelect={(profile) => {
          if (!profile.pin) {
            store.setActiveUserId(profile.id);
            setCurrentUser(profile);
          }
          // If profile has PIN, ProfileSelector will handle the UI and then call onSelect 
          // but we might need to change how onSelect works to handle PIN verification.
          // For now, let's assume we pass the profile and ProfileSelector handles PIN.
        }}
        onConfirmPin={(profile) => {
          store.setActiveUserId(profile.id);
          setCurrentUser(profile);
        }}
        onAddUser={async (name) => {
          const newUser = await store.addUser(name);
          if (!newUser) throw new Error('Profil non créé.');
          setCurrentUser(newUser.profile);
        }}
        onDeleteUser={(id) => store.removeUser(id)}
      />
    );
  }

  const appUser = store.getUserByProfile(currentUser);

  return (
    <Layout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      currentUser={currentUser} 
      onLogout={() => {
        store.logout();
        setCurrentUser(null);
      }}
    >
      {(activeTab === 'hybrid' || activeTab === 'new-session') && <HybridHub key={currentUser.id+':'+activeTab} userId={currentUser.id} history={appUser?.history} initialTab={activeTab === 'new-session' ? 'Journal' : 'Aujourd’hui'} onStrength={()=>setActiveTab('workout')} />}
      {activeTab === 'dashboard' && <><div className="flex gap-2" style={{flexWrap:'wrap',marginBottom:'1rem'}}><button className="btn-primary" onClick={()=>setActiveTab('workout')}>Nouvelle séance de force</button><button className="btn-secondary" onClick={()=>setActiveTab('hybrid')}>Retour à mon projet</button></div><Dashboard currentUser={currentUser} appUser={appUser} /></>}
      {activeTab === 'workout' && <WorkoutLogger currentUser={currentUser} appUser={appUser} onSaveWorkout={(s: any) => store.addWorkout(currentUser.id, s)} />}
      {activeTab === 'profile' && (
        <UserProfile 
          currentUser={currentUser} 
          appUser={appUser} 
          onLogout={() => { store.logout(); setCurrentUser(null); }} 
          onUpdatePin={(pin) => store.updateUserPin(currentUser.id, pin)} 
          onResetHistory={() => store.resetUserHistory(currentUser.id)}
        />
      )}
      {activeTab === 'duel' && <Duel currentUser={currentUser} allUsers={store.users} />}
    </Layout>
  );
}

export default App;
