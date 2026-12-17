import React from 'react';
import { Home, User, Plus, Swords } from 'lucide-react';
import type { UserProfile } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: UserProfile;
  onLogout: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab, currentUser }) => {
  const navigate=(tab:string)=>{setActiveTab(tab);window.scrollTo({top:0,behavior:'instant'});};
  const primaryAvatar = Array.from(currentUser.id).reduce((sum,c)=>sum+c.charCodeAt(0),0)%2===0;
  const avatarBg = primaryAvatar ? 'var(--primary)' : 'var(--secondary)';
  const borderColor = primaryAvatar ? '#FF1493' : '#9B59B6';

  return (
    <div className="hy-app-shell flex flex-col">
      {/* En-tête */}
      <header className="glass-card hy-app-header" style={{ borderRadius: 0, borderTop: 0, borderLeft: 0, borderRight: 0, padding: '1rem', position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 4px 0px #FFC0CB' }}>
        <div className="container flex items-center justify-between">
          <button onClick={()=>navigate("hybrid")} aria-label="Hybrid Athlete — Accueil" style={{display:"flex",alignItems:"center",gap:10,background:"none",border:0,padding:0,cursor:"pointer"}}><img src="/hybrid-glam.svg" alt="" width={58} height={58} style={{borderRadius:12,objectFit:"contain"}}/><span style={{fontWeight:800,fontStyle:"italic",fontSize:"clamp(1rem, 4vw, 1.65rem)",color:"#b80062"}}>Hybrid Athlete</span></button>
          <button onClick={()=>navigate('profile')} className="flex items-center gap-2" style={{ background: 'none', border: 'none', cursor: 'pointer' }} title="Ouvrir mon profil">
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>{currentUser.name.split(' ')[0]}</span>
            <div style={{
              width: '36px', height: '36px', borderRadius: 'var(--radius-full)',
              background: avatarBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.2rem', fontFamily: 'var(--font-heading)', color: '#fff',
              border: `2px solid ${borderColor}`, boxShadow: `2px 2px 0px ${borderColor}`,
              transition: 'transform 0.2s',
            }}>
              {currentUser.name.charAt(0)}
            </div>
          </button>
        </div>

      </header>

      {/* Zone de contenu */}
      <main className="container hy-app-main flex-col">
        {children}
      </main>

      {/* Navigation du bas */}
      <nav className="glass-card hy-app-nav" style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        borderRadius: 0,
        borderBottom: 0,
        borderLeft: 0,
        borderRight: 0,
        padding: '0.75rem 0',
        zIndex: 100
      }}>
        <div className="container flex justify-between items-center" style={{ maxWidth: '500px' }}>

          <button onClick={() => navigate('hybrid')} style={{display:'flex',flexDirection:'column',alignItems:'center',gap:'0.25rem',color:activeTab === 'hybrid' ? 'var(--primary)' : 'var(--text-muted)'}}>
            <Home size={22} />
            <span style={{fontSize:'0.7rem',fontWeight:500}}>Accueil</span>
          </button>
          <button
            onClick={() => navigate('duel')}
            style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem',
              color: activeTab === 'duel' ? 'var(--secondary)' : 'var(--text-muted)'
            }}
          >
            <Swords size={22} />
            <span style={{ fontSize: '0.7rem', fontWeight: 500 }}>Duel</span>
          </button>

          <button
            onClick={() => navigate('new-session')} aria-label="Nouvelle séance multisport" title="Nouvelle séance multisport"
            className="btn-icon"
            style={{
              width: '56px', height: '56px',
              transform: 'translateY(-20px)',
              background: 'var(--primary)',
              color: '#fff',
              border: '2px solid #FF1493',
              boxShadow: '4px 4px 0px #FF1493'
            }}
          >
            <Plus size={32} />
          </button>

          <button
            onClick={() => navigate('profile')}
            style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem',
              color: activeTab === 'profile' ? 'var(--secondary)' : 'var(--text-muted)'
            }}
          >
            <User size={22} />
            <span style={{ fontSize: '0.7rem', fontWeight: 500 }}>Profil</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default Layout;
