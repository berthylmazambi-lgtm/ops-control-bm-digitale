import React from 'react';
import { motion } from 'motion/react';
import { useBusinessState } from './StateContext';
import { 
  LayoutDashboard, 
  Package, 
  Receipt, 
  Sparkles, 
  Brain, 
  Settings, 
  RefreshCw,
  Building2,
  FileText,
  TrendingUp,
  Activity,
  Award,
  CalendarClock,
  Users,
  ShieldCheck,
  Building
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  onReset: () => void;
  resetting: boolean;
  currentUser?: { email: string; name: string; role: string; agencyId: string; username?: string; allowedModules?: string[] } | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  currentTab, 
  setCurrentTab, 
  onReset, 
  resetting,
  currentUser 
}) => {
  const { currentRole } = useBusinessState();
  const activeRole = currentUser?.role || currentRole;
  const isSuperAdmin = activeRole === 'Super Administrateur';

  const allMenuItems = [
    { id: 'vision_ops', label: 'Vision OPS CONTROL', icon: Award },
    { id: 'dashboard_agence', label: 'Fonctionnement Interne', icon: LayoutDashboard },
    { id: 'dashboard_dettes', label: 'Évolution des Dettes', icon: Receipt },
    { id: 'dashboard_presence', label: 'Présence sur Terrain', icon: Activity },
    { id: 'logistique', label: 'Situation Logistique', icon: Package },
    { id: 'guichet', label: 'Mouvement du Personnel', icon: Users },
    { id: 'dette', label: 'Dettes & Encours', icon: Receipt },
    { id: 'pilotage', label: 'Pilotage Opérationnel', icon: Building2 },
    { id: 'strategie', label: 'Pilotage Stratégique', icon: TrendingUp },
    { id: 'suivi_operationnel', label: 'Suivi Opérationnel des Agences', icon: Activity },
    { id: 'saisies_retard', label: 'Saisies en retard', icon: CalendarClock },
    { id: 'spinwin', label: 'Évolution Spin & Win', icon: Sparkles },
    { id: 'rapports', label: 'Rapports & Exports', icon: FileText },
    { id: 'diagnostic', label: 'Diagnostic IA', icon: Brain },
    { id: 'administration', label: 'Administration', icon: Settings },
    { id: 'gestion_acces', label: 'Gestion Accès', icon: ShieldCheck, superAdminOnly: true },
    { id: 'gestion_agences', label: 'Gestion Agences', icon: Building, superAdminOnly: true },
  ];

  // Filter menu items based on user role and allowedModules
  const menuItems = allMenuItems.filter(item => {
    if (item.superAdminOnly && !isSuperAdmin) {
      return false;
    }
    if (isSuperAdmin) return true;
    if (currentUser?.allowedModules && currentUser.allowedModules.length > 0) {
      return currentUser.allowedModules.includes(item.id);
    }
    return true;
  });

  return (
    <aside className="w-80 bg-slate-900 border-r border-slate-800 text-slate-100 flex flex-col h-full shrink-0">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800 flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-cyan-500 to-indigo-600 p-2 rounded-lg text-white font-black text-lg shadow-lg shadow-cyan-500/20">
            BM
          </div>
          <div>
            <h1 className="font-sans font-black text-base tracking-tight text-white leading-tight">
              OPS CONTROL
            </h1>
            <p className="font-mono text-[10px] text-cyan-400 font-semibold uppercase tracking-wider">
              BM DIGITALE AGENCY
            </p>
          </div>
        </div>
        <div className="mt-2 bg-slate-800/50 rounded-md py-1 px-2.5 border border-slate-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[11px] text-slate-300 font-mono">Connecté</span>
          </div>
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-mono font-bold truncate max-w-[110px]">
            {activeRole}
          </span>
        </div>
      </div>

      {/* Menu Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = currentTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all relative cursor-pointer ${
                isActive 
                  ? 'text-white' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="active-pill"
                  className="absolute inset-0 bg-gradient-to-r from-cyan-600/20 to-indigo-600/20 border-l-4 border-cyan-500 rounded-xl"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <IconComponent className={`w-5 h-5 relative z-10 ${isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-white'}`} />
              <span className="relative z-10 font-sans tracking-wide">{item.label}</span>
              {item.superAdminOnly && (
                <span className="ml-auto text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 relative z-10 font-bold">
                  SA
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Branding & Reset */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40 space-y-4">
        <button
          onClick={onReset}
          disabled={resetting}
          className="w-full flex items-center justify-center gap-2 text-xs text-slate-500 hover:text-cyan-400 transition-colors py-2 px-3 border border-dashed border-slate-800 hover:border-cyan-500/50 rounded-lg cursor-pointer bg-slate-900/40"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin text-cyan-400' : ''}`} />
          <span>Réinitialiser Données Démo</span>
        </button>

        <div className="flex flex-col items-center justify-center text-center">
          <p className="text-[10px] text-slate-500 font-sans">
            Développé avec excellence par
          </p>
          <p className="text-[11px] font-semibold text-slate-400 font-mono tracking-tight hover:text-cyan-400 transition-colors">
            BM DIGITALE AGENCY
          </p>
        </div>
      </div>
    </aside>
  );
};
