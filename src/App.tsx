import React, { useState, useEffect } from 'react';
import { StateProvider, useBusinessState } from './components/StateContext';
import { FirebaseErrorBoundary, FirebaseErrorFallback } from './components/FirebaseErrorBoundary';
import { isFirebaseConfigured } from './firebase';
import { Sidebar } from './components/Sidebar';
import { AgencyDashboard } from './components/AgencyDashboard';
import { DebtDashboard } from './components/DebtDashboard';
import { PresenceDashboard } from './components/PresenceDashboard';
import { LogistiqueModule } from './components/LogistiqueModule';
import { GuichetModule } from './components/GuichetModule';
import { DetteModule } from './components/DetteModule';
import { SpinWinModule } from './components/SpinWinModule';
import { DiagnosticModule } from './components/DiagnosticModule';
import { AdministrationModule } from './components/AdministrationModule';
import { RapportsModule } from './components/RapportsModule';
import { LoginModule } from './components/LoginModule';
import { PilotageModule } from './components/PilotageModule';
import { StrategicDashboard } from './components/StrategicDashboard';
import { SuiviOperationnelModule } from './components/SuiviOperationnelModule';
import { VisionModule, SplashScreen } from './components/VisionModule';
import { SaisiesRetardModule } from './components/SaisiesRetardModule';
import { GestionAccesModule } from './components/GestionAccesModule';
import { GestionAgencesModule } from './components/GestionAgencesModule';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Building2, 
  AlertTriangle, 
  RefreshCw, 
  LogOut, 
  Cloud, 
  CloudOff, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  Download,
  ShieldAlert,
  ShieldCheck,
  Lock
} from 'lucide-react';

const AppContent: React.FC = () => {
  const { 
    resetToDefault, 
    currentRole, 
    setCurrentRole, 
    saveStatus, 
    isOnline 
  } = useBusinessState();
  
  const [currentTab, setCurrentTab] = useState<string>('vision_ops');
  const [resetting, setResetting] = useState(false);
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    return !sessionStorage.getItem('ops_splash_shown');
  });

  // PWA Install Prompt handling
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallPWA = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        console.log('User accepted PWA installation prompt');
      }
      setDeferredPrompt(null);
    } else {
      alert("Pour installer l'application OPS CONTROL BM DIGITALE sur votre PC :\n\n1. Dans Chrome / Edge : Cliquez sur l'icône ⊕ (Installer l'application) située dans la barre d'adresse en haut à droite.\n2. Ou ouvrez le menu de votre navigateur (⋮ / ⋯) > 'Installer OPS CONTROL'.");
    }
  };

  // Load authenticated user from local storage
  const [currentUser, setCurrentUser] = useState<{ email: string; name: string; role: string; agencyId: string; username?: string; assignedSector?: string; allowedModules?: string[] } | null>(() => {
    const saved = localStorage.getItem('ops_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Sync state context role with logged-in user role
  useEffect(() => {
    if (currentUser) {
      setCurrentRole(currentUser.role);
    }
  }, [currentUser, setCurrentRole]);

  const handleResetDemo = async () => {
    if (window.confirm("Voulez-vous réinitialiser toutes les données de l'application OPS CONTROL aux valeurs par défaut de démo ?")) {
      setResetting(true);
      await resetToDefault();
      setResetting(false);
      setCurrentTab('dashboard_agence');
    }
  };

  const handleLogout = () => {
    if (window.confirm("Voulez-vous vous déconnecter de votre session OPS CONTROL ?")) {
      setCurrentUser(null);
      localStorage.removeItem('ops_user');
    }
  };

  const isSuperAdmin = currentRole === 'Super Administrateur' || currentUser?.role === 'Super Administrateur';

  const renderActiveTab = () => {
    // Access security check for Super Admin only modules
    if ((currentTab === 'gestion_acces' || currentTab === 'gestion_agences') && !isSuperAdmin) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 space-y-5 bg-slate-900/80 border border-slate-800 rounded-3xl shadow-2xl my-auto">
          <div className="p-5 rounded-3xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
            <ShieldAlert className="w-16 h-16 animate-bounce" />
          </div>
          <div className="space-y-2 max-w-md">
            <h2 className="text-2xl font-black text-white tracking-tight">Accès Refusé - Secteur non autorisé</h2>
            <p className="text-xs text-rose-300 font-medium leading-relaxed bg-rose-950/40 border border-rose-900/50 p-4 rounded-2xl">
              Accès Refusé - Secteur non autorisé. Contactez le Super Administrateur BM DIGITALE AGENCY.
            </p>
          </div>
          <button 
            onClick={() => setCurrentTab('vision_ops')}
            className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-black rounded-2xl text-xs transition-all shadow-lg shadow-cyan-500/20 cursor-pointer active:scale-95"
          >
            Retour à la Vision OPS CONTROL
          </button>
        </div>
      );
    }

    switch (currentTab) {
      case 'vision_ops':
        return <VisionModule />;
      case 'dashboard_agence':
        return <AgencyDashboard />;
      case 'dashboard_dettes':
        return <DebtDashboard />;
      case 'dashboard_presence':
        return <PresenceDashboard />;
      case 'logistique':
        return <LogistiqueModule />;
      case 'guichet':
        return <GuichetModule />;
      case 'dette':
        return <DetteModule />;
      case 'pilotage':
        return <PilotageModule />;
      case 'strategie':
        return <StrategicDashboard />;
      case 'suivi_operationnel':
        return <SuiviOperationnelModule />;
      case 'saisies_retard':
        return <SaisiesRetardModule />;
      case 'spinwin':
        return <SpinWinModule />;
      case 'rapports':
        return <RapportsModule />;
      case 'diagnostic':
        return <DiagnosticModule />;
      case 'administration':
        return <AdministrationModule />;
      case 'gestion_acces':
        return <GestionAccesModule />;
      case 'gestion_agences':
        return <GestionAgencesModule />;
      default:
        return <VisionModule />;
    }
  };

  // If not authenticated, force the login screen with PWA and share capabilities
  if (!currentUser) {
    return <LoginModule onLoginSuccess={(user) => {
      setCurrentUser(user);
      localStorage.setItem('ops_user', JSON.stringify(user));
      setCurrentRole(user.role);
    }} />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0B1120] font-sans text-[#F8FAFC]" id="sbms-root-layout">
      {/* Sidebar navigation */}
      <Sidebar 
        currentTab={currentTab} 
        setCurrentTab={setCurrentTab} 
        onReset={handleResetDemo}
        resetting={resetting}
        currentUser={currentUser}
      />

      {/* Primary dynamic content viewport */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Upper Executive Header bar */}
        <header className="h-16 bg-[#111827] border-b border-slate-800 px-8 flex items-center justify-between shrink-0 shadow-xs relative">
          
          {/* Left panel info */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-400 font-mono tracking-wider">WORKSPACE</span>
            <span className="text-slate-500">/</span>
            <span className="text-xs font-bold text-[#00C2FF] capitalize font-sans">
              {currentTab === 'dette' ? 'Dettes & Encours' : currentTab}
            </span>
            
            {/* Realtime Firebase Connectivity Badge (Requirement 3) */}
            {isOnline ? (
              <span className="flex items-center gap-1.5 text-[9px] bg-emerald-950/40 text-[#10B981] border border-emerald-900/60 px-2.5 py-1 rounded-full font-bold font-mono shadow-2xs">
                <Cloud className="w-3 h-3 text-[#10B981]" />
                SYNC EN LIGNE
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-[9px] bg-amber-950/40 text-amber-500 border border-amber-900/60 px-2.5 py-1 rounded-full font-bold font-mono animate-pulse shadow-2xs">
                <CloudOff className="w-3 h-3 text-amber-500" />
                CACHE HORS-LIGNE
              </span>
            )}
          </div>

          {/* Sync status toaster notification badge (Requirement 2) */}
          <AnimatePresence>
            {saveStatus && saveStatus.show && (
              <motion.div 
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                className="absolute left-1/2 -translate-x-1/2 top-3 z-50 flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold shadow-md border-2"
                style={{
                  backgroundColor: saveStatus.type === 'success' ? '#064e3b' : saveStatus.type === 'error' ? '#7f1d1d' : '#7c2d12',
                  color: saveStatus.type === 'success' ? '#34d399' : saveStatus.type === 'error' ? '#fca5a5' : '#fdba74',
                  borderColor: saveStatus.type === 'success' ? '#065f46' : saveStatus.type === 'error' ? '#991b1b' : '#9a3412',
                }}
              >
                {saveStatus.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 animate-bounce" />}
                {saveStatus.type === 'error' && <AlertCircle className="w-4 h-4 text-red-400 animate-pulse" />}
                {saveStatus.type === 'syncing' && <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />}
                <span>{saveStatus.message}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* User profile & controls */}
          <div className="flex items-center gap-3">
            {/* Button 'Installer l'application sur PC' */}
            <button
              onClick={handleInstallPWA}
              title="Installer l'application OPS CONTROL sur PC"
              className="flex items-center gap-2 px-3.5 py-1.5 bg-[#00C2FF]/10 hover:bg-[#00C2FF]/20 border border-[#00C2FF]/40 text-[#00C2FF] rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
            >
              <Download className="w-3.5 h-3.5 text-[#00C2FF] animate-pulse" />
              <span className="hidden lg:inline">Installer l'application sur PC</span>
              <span className="lg:hidden">Installer PC</span>
            </button>

            {/* Security & Sector Badge */}
            {currentUser?.username === 'bm_super_admin' || currentRole === 'Super Administrateur' || currentUser?.role === 'Super Administrateur' ? (
              <span className="px-3 py-1.5 rounded-xl text-[10px] font-black font-mono tracking-wider uppercase bg-emerald-600 text-white border border-emerald-500 flex items-center gap-1.5 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-200 animate-pulse" />
                SUPER ADMIN - ACCÈS TOTAL
              </span>
            ) : currentUser?.username === 'provincial_est' || currentRole === 'Provincial Kin Est' || currentUser?.assignedSector === 'Patrick' || currentUser?.assignedSector === 'KIN EST' ? (
              <span className="px-3 py-1.5 rounded-xl text-[10px] font-black font-mono tracking-wider uppercase bg-orange-500 text-white border border-orange-400 flex items-center gap-1.5 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                PROVINCIAL KIN EST - ACCÈS RESTREINT
              </span>
            ) : currentUser?.username === 'provincial_ouest' || currentRole === 'Provincial Kin Ouest' || currentUser?.assignedSector === 'Herman' || currentUser?.assignedSector === 'KIN OUEST' ? (
              <span className="px-3 py-1.5 rounded-xl text-[10px] font-black font-mono tracking-wider uppercase bg-orange-500 text-white border border-orange-400 flex items-center gap-1.5 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                PROVINCIAL KIN OUEST - ACCÈS RESTREINT
              </span>
            ) : (
              <span className="px-3 py-1.5 rounded-xl text-[10px] font-black font-mono tracking-wider uppercase bg-slate-700 text-slate-200 border border-slate-600 flex items-center gap-1.5 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                TOUS SECTEURS - LECTURE SEULE
              </span>
            )}

            <div className="flex items-center gap-2 bg-[#1E293B] border border-slate-800 rounded-xl px-3 py-1.5 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Profil ERP :</span>
              <select
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value)}
                className="text-xs font-bold text-[#F8FAFC] bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="Super Administrateur" className="bg-[#1E293B] text-[#F8FAFC]">Super Administrateur</option>
                <option value="Directeur des Opérations" className="bg-[#1E293B] text-[#F8FAFC]">Directeur des Opérations</option>
                <option value="Provincial Kin Est" className="bg-[#1E293B] text-[#F8FAFC]">Provincial Kin Est</option>
                <option value="Provincial Kin Ouest" className="bg-[#1E293B] text-[#F8FAFC]">Provincial Kin Ouest</option>
              </select>
            </div>

            <div className="flex flex-col text-right">
              <span className="text-xs font-bold text-[#F8FAFC] font-sans leading-none">{currentUser.name}</span>
              <span className="text-[10px] font-mono text-slate-400 font-bold">{currentUser.email}</span>
            </div>

            {/* Logout button */}
            <button
              onClick={handleLogout}
              title="Se déconnecter de la session"
              className="p-2 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-300 hover:text-red-400 rounded-xl transition-all shadow-2xs"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Inner Scrolling Area */}
        <div className="flex-1 overflow-y-auto p-8 relative bg-[#0B1120]">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="max-w-7xl mx-auto h-full"
            >
              {renderActiveTab()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Immersive cinematic Splash Screen overlay */}
      <AnimatePresence>
        {showSplash && (
          <SplashScreen 
            onComplete={() => {
              setShowSplash(false);
              sessionStorage.setItem('ops_splash_shown', 'true');
            }} 
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default function App() {
  if (!isFirebaseConfigured) {
    return <FirebaseErrorFallback />;
  }

  return (
    <FirebaseErrorBoundary>
      <StateProvider>
        <AppContent />
      </StateProvider>
    </FirebaseErrorBoundary>
  );
}
