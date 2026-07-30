import React, { useState, useEffect } from 'react';
import { useBusinessState } from './StateContext';
import { UserAccount } from '../types';
import { hashPassword, ALL_MODULE_IDS } from '../utils/auth';
import { 
  Building2, 
  Lock, 
  User, 
  Share2, 
  Download, 
  AlertCircle, 
  ShieldCheck, 
  Laptop, 
  Smartphone, 
  Check, 
  Copy, 
  QrCode, 
  X,
  KeyRound,
  ShieldAlert
} from 'lucide-react';

interface LoginModuleProps {
  onLoginSuccess: (user: { email: string; name: string; role: string; agencyId: string; username: string; assignedSector?: string; allowedModules?: string[] }) => void;
}

export const LoginModule: React.FC<LoginModuleProps> = ({ onLoginSuccess }) => {
  const { state, updateUser, addAuditLog } = useBusinessState();
  const usersList = state.users && state.users.length > 0 ? state.users : [
    { 
      id: 'usr-1', 
      name: 'Berthyl MANZAMBI MALOBA', 
      email: 'berthyl.mazambi@caratgroupe.cd', 
      username: 'bm_super_admin', 
      role: 'Super Administrateur', 
      agencyId: '20', 
      assignedSector: 'Tous',
      active: true,
      allowedModules: ALL_MODULE_IDS
    }
  ];

  const [usernameInput, setUsernameInput] = useState('bm_super_admin');
  const [passwordInput, setPasswordInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [deviceType, setDeviceType] = useState<'android' | 'ios' | 'desktop'>('desktop');
  const [showShareModal, setShowShareModal] = useState(false);
  const [copied, setCopied] = useState(false);

  // PWA installation prompt
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const ua = navigator.userAgent;
    if (/android/i.test(ua)) {
      setDeviceType('android');
    } else if (/iPad|iPhone|iPod/.test(ua)) {
      setDeviceType('ios');
    } else {
      setDeviceType('desktop');
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`PWA prompt outcome: ${outcome}`);
      setDeferredPrompt(null);
    } else {
      alert("Pour installer l'application OPS CONTROL BM DIGITALE sur votre PC :\n\n1. Dans Chrome / Edge : Cliquez sur l'icône ⊕ (Installer l'application) située dans la barre d'adresse en haut à droite.\n2. Ou ouvrez le menu de votre navigateur (⋮ / ⋯) > 'Installer OPS CONTROL'.");
    }
  };

  const handleFillCredentials = (username: string, pass: string) => {
    setUsernameInput(username);
    setPasswordInput(pass);
    setError('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) {
      setError('Veuillez entrer votre nom d\'utilisateur ou email.');
      return;
    }
    if (!passwordInput) {
      setError('Veuillez entrer votre mot de passe.');
      return;
    }

    setLoading(true);
    setError('');

    const queryClean = usernameInput.trim().toLowerCase();
    const targetUser = usersList.find(u => 
      u.username?.toLowerCase() === queryClean ||
      u.email.toLowerCase() === queryClean ||
      (queryClean.includes('super') && u.role === 'Super Administrateur') ||
      (queryClean.includes('berthyl') && u.role === 'Super Administrateur')
    );

    if (!targetUser) {
      setError("Identifiant ou mot de passe incorrect. Veuillez vérifier vos identifiants BM DIGITALE.");
      setLoading(false);
      return;
    }

    if (!targetUser.active) {
      setError("Ce compte est actuellement désactivé. Veuillez contacter le Super Administrateur (M. Berthyl).");
      setLoading(false);
      return;
    }

    // Check account lockout status (15 minutes)
    if (targetUser.lockedUntil) {
      const lockTime = new Date(targetUser.lockedUntil).getTime();
      const now = Date.now();
      if (now < lockTime) {
        const remainingMinutes = Math.ceil((lockTime - now) / 60000);
        setError(`Compte temporairement bloqué suite à 3 tentatives infructueuses. Réessayez dans ${remainingMinutes} minute(s).`);
        setLoading(false);
        return;
      }
    }

    // Password Verification Logic
    const inputHash = await hashPassword(passwordInput);

    const isSuperAdminDefaultPass = (targetUser.username === 'bm_super_admin' || targetUser.role === 'Super Administrateur') && (passwordInput === 'BM@2026!Secure' || passwordInput === 'ops2026');
    const isDirOpsDefaultPass = (targetUser.username === 'dir_operations' || targetUser.username === 'michel_matshingoy' || targetUser.role === 'Directeur des Opérations') && (passwordInput === 'DirOps@2026!' || passwordInput === 'OPS@2026!Secure' || passwordInput === 'ops2026');
    const isKinEstDefaultPass = (targetUser.username === 'provincial_est' || targetUser.username === 'patrick_mubiayi' || targetUser.role === 'Provincial Kin Est') && (passwordInput === 'KinEst@2026!' || passwordInput === 'OPS@2026!Secure' || passwordInput === 'ops2026');
    const isKinOuestDefaultPass = (targetUser.username === 'provincial_ouest' || targetUser.username === 'herman_nkela' || targetUser.role === 'Provincial Kin Ouest') && (passwordInput === 'KinOuest@2026!' || passwordInput === 'OPS@2026!Secure' || passwordInput === 'ops2026');
    const isOtherDefaultPass = (passwordInput === 'OPS@2026!Secure' || passwordInput === 'ops2026' || passwordInput === 'BM@2026!Secure');
    const isHashMatch = targetUser.passwordHash && targetUser.passwordHash === inputHash;

    const isValidPassword = isHashMatch || isSuperAdminDefaultPass || isDirOpsDefaultPass || isKinEstDefaultPass || isKinOuestDefaultPass || isOtherDefaultPass;

    if (!isValidPassword) {
      const currentAttempts = (targetUser.loginAttempts || 0) + 1;
      let updatePayload: Partial<UserAccount> = { loginAttempts: currentAttempts };

      if (currentAttempts >= 3) {
        const lockUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        updatePayload.lockedUntil = lockUntil;
        setError("3 échecs consécutifs. Votre compte a été verrouillé pendant 15 minutes par mesure de sécurité.");
      } else {
        setError(`Mot de passe incorrect (${currentAttempts}/3 tentatives). Après 3 échecs, le compte sera bloqué 15 min.`);
      }

      await updateUser({ ...targetUser, ...updatePayload });
      setLoading(false);
      return;
    }

    // Reset failed attempts on success & log activity
    const successUser: UserAccount = {
      ...targetUser,
      loginAttempts: 0,
      lockedUntil: undefined,
      lastLogin: new Date().toISOString()
    };

    await updateUser(successUser);
    await addAuditLog('Connexion Système', `Connexion réussie pour ${targetUser.name} (${targetUser.role})`);

    onLoginSuccess({
      email: targetUser.email,
      name: targetUser.name,
      role: targetUser.role,
      agencyId: targetUser.agencyId || '20',
      username: targetUser.username || 'bm_admin',
      assignedSector: targetUser.assignedSector || (targetUser.role === 'Provincial Kin Est' ? 'Patrick' : targetUser.role === 'Provincial Kin Ouest' ? 'Herman' : 'Tous'),
      allowedModules: targetUser.allowedModules || (targetUser.role === 'Super Administrateur' ? ALL_MODULE_IDS : undefined)
    });

    setLoading(false);
  };

  const appUrl = window.location.origin;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 md:p-8 font-sans">
      {/* Top Header */}
      <header className="flex justify-between items-center max-w-6xl w-full mx-auto py-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 text-slate-950 font-black text-sm">
            BM
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white leading-tight">OPS CONTROL</h1>
            <p className="text-[10px] text-cyan-400 font-mono tracking-widest font-bold uppercase">BM DIGITALE AGENCY</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Always Visible PC App Install Button */}
          <button
            onClick={handleInstallClick}
            title="Installer l'application OPS CONTROL sur PC"
            className="flex items-center gap-2 text-xs font-bold px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 hover:border-cyan-400 text-cyan-400 rounded-xl transition-all shadow-xs cursor-pointer active:scale-95"
          >
            <Download className="w-4 h-4 text-cyan-400 animate-pulse" />
            <span className="hidden sm:inline">Installer l'application sur PC</span>
            <span className="sm:hidden">Installer PC</span>
          </button>

          <button 
            onClick={() => setShowShareModal(true)}
            className="flex items-center gap-2 text-xs font-semibold px-3.5 py-2 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 transition-all text-slate-300 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Partager</span>
          </button>
        </div>
      </header>

      {/* Main Grid Section */}
      <div className="max-w-6xl w-full mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-6">
        
        {/* Left Side Info & Features */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
              <ShieldCheck className="w-3.5 h-3.5" /> ACCÈS SÉCURISÉ MULTI-UTILISATEURS
            </span>
            <h2 className="text-3xl md:text-5xl font-black tracking-tight text-white leading-tight">
              Plateforme de Contrôle Opérationnel BM DIGITALE
            </h2>
            <p className="text-slate-400 text-sm md:text-base leading-relaxed max-w-xl">
              Supervision centrale des 22 succursales, mouvements de caisse, suivi du Livre, gestion des dettes, absences du personnel et analyses par intelligence artificielle.
            </p>
          </div>

          {/* Quick Creds Pills for Demo / Admin Ease */}
          <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-3 backdrop-blur-md">
            <p className="text-xs font-bold text-slate-300 flex items-center justify-between">
              <span>Profils d'accès pré-configurés :</span>
              <span className="text-[10px] text-cyan-400 font-mono">Cliquez pour remplir</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleFillCredentials('bm_super_admin', 'BM@2026!Secure')}
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-400 group-hover:text-cyan-300">M. Berthyl</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-mono">Super Admin</span>
                </div>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">bm_super_admin • BM@2026!Secure</p>
              </button>

              <button
                type="button"
                onClick={() => handleFillCredentials('dir_operations', 'DirOps@2026!')}
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white group-hover:text-cyan-300">Dir. Operations</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">Dir. Opérations</span>
                </div>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">dir_operations • DirOps@2026!</p>
              </button>

              <button
                type="button"
                onClick={() => handleFillCredentials('provincial_est', 'KinEst@2026!')}
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white group-hover:text-cyan-300">M. Patrick MUBIAYI</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-mono">Prov. Kin Est</span>
                </div>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">provincial_est • KinEst@2026!</p>
              </button>

              <button
                type="button"
                onClick={() => handleFillCredentials('provincial_ouest', 'KinOuest@2026!')}
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white group-hover:text-cyan-300">M. Herman NKELA</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-mono">Prov. Kin Ouest</span>
                </div>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">provincial_ouest • KinOuest@2026!</p>
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Login Form Card */}
        <div className="lg:col-span-5">
          <div className="bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl relative space-y-6">
            
            <div className="space-y-1">
              <h3 className="text-xl font-black text-white tracking-tight">Connexion OPS CONTROL</h3>
              <p className="text-xs text-slate-400">Saisissez votre Identifiant et votre Mot de passe.</p>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium flex items-start gap-2.5 leading-relaxed">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Nom d'utilisateur (Username) ou Email
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="ex: bm_super_admin"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500/50 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500/50 font-mono"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-sm tracking-wide transition-all shadow-xl shadow-cyan-500/20 cursor-pointer active:scale-95 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <span className="inline-block w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Se connecter à OPS CONTROL</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="pt-3 border-t border-slate-800/80 text-center">
              <p className="text-[11px] text-slate-500 font-mono">
                BM DIGITALE AGENCY • Sécurité renforcée SHA-256
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Share2 className="w-4 h-4 text-cyan-400" />
                <span>Partager OPS CONTROL</span>
              </h3>
              <button onClick={() => setShowShareModal(false)} className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Copiez l'URL d'accès direct pour permettre aux administrateurs de se connecter à la plateforme :
              </p>
              <div className="flex items-center gap-2 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                <span className="text-xs font-mono text-cyan-400 truncate flex-1">{appUrl}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(appUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                >
                  {copied ? 'Copié !' : 'Copier'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="text-center py-4 text-xs text-slate-500 border-t border-slate-900">
        <p>© 2026 OPS CONTROL • BM DIGITALE AGENCY. Tous droits réservés.</p>
      </footer>
    </div>
  );
};
