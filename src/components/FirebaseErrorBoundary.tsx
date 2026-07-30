import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, Server, RefreshCw, KeyRound, ExternalLink } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class FirebaseErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Firebase ErrorBoundary caught an error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return <FirebaseErrorFallback error={this.state.error} />;
    }

    return this.props.children;
  }
}

export const FirebaseErrorFallback: React.FC<{ error?: Error | null }> = ({ error }) => {
  return (
    <div className="min-h-screen w-screen bg-[#0B1120] text-[#F8FAFC] flex items-center justify-center p-6 font-sans">
      <div className="max-w-xl w-full bg-[#111827] border border-amber-500/30 rounded-3xl p-8 shadow-2xl relative overflow-hidden space-y-6">
        {/* Glow effect background */}
        <div className="absolute -top-24 -right-24 w-60 h-60 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header Icon & Title */}
        <div className="flex items-start gap-4">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shrink-0">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-black text-white tracking-tight">
              Configuration Firebase manquante
            </h1>
            <p className="text-sm font-semibold text-amber-400">
              Vérifiez les Environment Variables sur Vercel.
            </p>
          </div>
        </div>

        {/* Context description */}
        <p className="text-xs text-slate-300 leading-relaxed bg-[#0B1120] p-4 rounded-2xl border border-slate-800">
          L'application OPS CONTROL n'a pas pu initialiser la connexion avec Firebase Firestore. Pour corriger ce problème sur Vercel, ajoutez les variables d'environnement suivantes dans vos paramétrages de projet :
        </p>

        {/* Required Variables List */}
        <div className="space-y-2 bg-[#0B1120] p-4 rounded-2xl border border-slate-800/80">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 font-mono mb-2">
            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
            <span>VARIABLES REQUISES (Vercel Settings {'>'} Environment Variables) :</span>
          </div>
          <ul className="space-y-1.5 font-mono text-[11px] text-slate-300">
            <li className="flex items-center justify-between bg-[#111827] px-3 py-1.5 rounded border border-slate-800">
              <span className="text-emerald-400 font-bold">VITE_FIREBASE_API_KEY</span>
              <span className="text-slate-500 text-[10px]">Requis</span>
            </li>
            <li className="flex items-center justify-between bg-[#111827] px-3 py-1.5 rounded border border-slate-800">
              <span className="text-emerald-400 font-bold">VITE_FIREBASE_AUTH_DOMAIN</span>
              <span className="text-slate-500 text-[10px]">Requis</span>
            </li>
            <li className="flex items-center justify-between bg-[#111827] px-3 py-1.5 rounded border border-slate-800">
              <span className="text-emerald-400 font-bold">VITE_FIREBASE_PROJECT_ID</span>
              <span className="text-slate-500 text-[10px]">Requis</span>
            </li>
            <li className="flex items-center justify-between bg-[#111827] px-3 py-1.5 rounded border border-slate-800">
              <span className="text-emerald-400 font-bold">VITE_FIREBASE_STORAGE_BUCKET</span>
              <span className="text-slate-500 text-[10px]">Requis</span>
            </li>
            <li className="flex items-center justify-between bg-[#111827] px-3 py-1.5 rounded border border-slate-800">
              <span className="text-emerald-400 font-bold">VITE_FIREBASE_MESSAGING_SENDER_ID</span>
              <span className="text-slate-500 text-[10px]">Requis</span>
            </li>
            <li className="flex items-center justify-between bg-[#111827] px-3 py-1.5 rounded border border-slate-800">
              <span className="text-emerald-400 font-bold">VITE_FIREBASE_APP_ID</span>
              <span className="text-slate-500 text-[10px]">Requis</span>
            </li>
            <li className="flex items-center justify-between bg-[#111827] px-3 py-1.5 rounded border border-slate-800">
              <span className="text-slate-400 font-bold">VITE_FIREBASE_DATABASE_ID</span>
              <span className="text-slate-500 text-[10px]">Optionnel</span>
            </li>
          </ul>
        </div>

        {/* Technical exception error message if caught */}
        {error && (
          <div className="bg-rose-950/40 border border-rose-800/40 rounded-2xl p-3.5 space-y-1">
            <span className="text-[10px] font-bold text-rose-400 font-mono uppercase tracking-wider">Détail technique de l'erreur :</span>
            <p className="text-[11px] font-mono text-rose-300 break-words">{error.message || String(error)}</p>
          </div>
        )}

        {/* Action button */}
        <div className="pt-2 flex items-center justify-between border-t border-slate-800">
          <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
            <Server className="w-3.5 h-3.5" /> OPS CONTROL Operational System
          </span>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-amber-500/20 cursor-pointer flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Recharger la page</span>
          </button>
        </div>
      </div>
    </div>
  );
};
