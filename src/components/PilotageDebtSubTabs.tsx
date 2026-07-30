import React from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Plus, 
  Calendar, 
  GitCompare, 
  ShieldAlert, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle,
  FileText
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  BarChart, 
  Bar 
} from 'recharts';
import { formatFC, useBusinessState } from './StateContext';
import { PilotageStartDebt, PilotageDailyDebt } from '../types';

interface PilotageTableauDeBordProps {
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  pilotageStats: {
    totalStartDebt: number;
    totalCurrentDebt: number;
    globalVariation: number;
    sectorStats: {
      Patrick: { start: number; current: number };
      Herman: { start: number; current: number };
    };
    alertAgencies: Array<{
      agencyName: string;
      manager: string;
      sector: string;
      start: number;
      current: number;
      percent: number;
    }>;
    improvedAgencies: Array<{
      agencyName: string;
      manager: string;
      sector: string;
      start: number;
      current: number;
      percent: number;
    }>;
    detailedList: Array<{
      agencyId: string;
      agencyName: string;
      sector: string;
      manager: string;
      startAmount: number;
      currentAmount: number;
      variation: number;
    }>;
    topPerformers: any[];
    worstPerformers: any[];
  };
}

export const PilotageTableauDeBord: React.FC<PilotageTableauDeBordProps> = ({
  selectedMonth,
  setSelectedMonth,
  pilotageStats
}) => {
  const { state } = useBusinessState();
  const sectorConfigs = state.sectorConfigs || [];
  const patrickConfig = sectorConfigs.find(c => c.sectorId === 'Patrick') || { managerName: 'Patrick MUBIAYI', phone: '+243 812 345 611' };
  const hermanConfig = sectorConfigs.find(c => c.sectorId === 'Herman') || { managerName: 'Herman NKELA', phone: '+243 812 345 622' };

  return (
    <div className="space-y-6">
      {/* BI Executive Summary Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 border border-slate-100 rounded-3xl shadow-xs">
        <div>
          <h3 className="font-sans font-extrabold text-lg text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-700" />
            Tableau de Bord Décisionnel – Suivi Stratégique
          </h3>
          <p className="text-xs text-slate-500 font-sans">
            Synthèse comparative entre la situation de référence (Départ du Mois) et le suivi journalier en Franc Congolais.
          </p>
        </div>
        
        {/* Month selector */}
        <div className="flex items-center gap-2 font-sans">
          <span className="text-xs font-bold text-slate-500">Mois d'Analyse :</span>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-600 font-sans"
          >
            <option value="Juillet 2026">Juillet 2026</option>
            <option value="Août 2026">Août 2026</option>
          </select>
        </div>
      </div>

      {/* BI Key Performance Indicators (4 Bento cards with Premium UI: Blue, White, Gold, Red) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Card 1: Dette Départ */}
        <div className="bg-gradient-to-br from-blue-900 to-indigo-950 text-white rounded-3xl p-5 border border-blue-800 shadow-md relative overflow-hidden">
          <div className="absolute right-0 bottom-0 translate-y-4 translate-x-4 opacity-10">
            <Calendar className="w-24 h-24 text-white" />
          </div>
          <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider font-mono">Dette de Référence</span>
          <p className="text-sm font-sans text-slate-200 mt-0.5">Départ du Mois ({selectedMonth})</p>
          <p className="text-2xl font-black font-mono tracking-tight text-white mt-4">
            {formatFC(pilotageStats.totalStartDebt)}
          </p>
          <div className="text-[10px] text-blue-300 mt-2 flex items-center gap-1 font-sans">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
            <span>Objectif de référence de la Direction</span>
          </div>
        </div>

        {/* Card 2: Dette Actuelle */}
        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs relative overflow-hidden">
          <div className="absolute right-0 bottom-0 translate-y-4 translate-x-4 opacity-5">
            <TrendingUp className="w-24 h-24 text-blue-700" />
          </div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">En-cours Actuel</span>
          <p className="text-sm font-sans text-slate-600 mt-0.5 font-sans">Dernier Pointage Journalier</p>
          <p className="text-2xl font-black font-mono tracking-tight text-slate-900 mt-4 font-mono">
            {formatFC(pilotageStats.totalCurrentDebt)}
          </p>
          <div className="text-[10px] text-slate-500 mt-2 flex items-center gap-1 font-mono">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Pointage consolidé en direct</span>
          </div>
        </div>

        {/* Card 3: Évolution Globale */}
        <div className={`rounded-3xl p-5 shadow-xs relative overflow-hidden border ${
          pilotageStats.globalVariation <= 0 
            ? 'bg-emerald-50/70 border-emerald-100' 
            : 'bg-rose-50/70 border-rose-100'
        }`}>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Variation Consolidée</span>
          <p className="text-sm font-sans text-slate-600 mt-0.5 font-sans">Performance Globale</p>
          <div className="flex items-baseline gap-2 mt-4">
            <p className={`text-3xl font-black font-mono tracking-tight ${
              pilotageStats.globalVariation <= 0 ? 'text-emerald-600' : 'text-rose-600'
            }`}>
              {pilotageStats.globalVariation > 0 ? `+${pilotageStats.globalVariation}%` : `${pilotageStats.globalVariation}%`}
            </p>
            {pilotageStats.globalVariation <= 0 ? (
              <ArrowDownRight className="w-5 h-5 text-emerald-600 shrink-0 self-center" />
            ) : (
              <ArrowUpRight className="w-5 h-5 text-rose-600 shrink-0 self-center" />
            )}
          </div>
          <p className="text-[10px] text-slate-500 mt-2 font-sans">
            {pilotageStats.globalVariation <= 0 
              ? 'Amélioration : diminution globale de la dette.' 
              : 'Dégradation : augmentation globale de la dette.'}
          </p>
        </div>

        {/* Card 4: Seuils d'Alerte */}
        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs relative overflow-hidden">
          <div className="absolute right-0 bottom-0 translate-y-4 translate-x-4 opacity-5">
            <ShieldAlert className="w-24 h-24 text-red-600" />
          </div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Alertes Dérive</span>
          <p className="text-sm font-sans text-slate-600 mt-0.5 font-sans">Succursales en Dérive</p>
          <div className="flex items-center gap-2 mt-4">
            <p className={`text-3xl font-black font-mono tracking-tight ${
              pilotageStats.alertAgencies.length > 0 ? 'text-rose-600' : 'text-slate-900'
            }`}>
              {pilotageStats.alertAgencies.length}
            </p>
            <span className="text-xs text-slate-400 font-sans">sur {pilotageStats.detailedList.filter(d => d.startAmount > 0).length} agences actives</span>
          </div>
          <div className="text-[10px] mt-2 flex items-center gap-1 text-rose-600 font-semibold font-sans">
            {pilotageStats.alertAgencies.length > 0 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Attention : dégradation financière active</span>
              </>
            ) : (
              <span className="text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                Toutes les agences maîtrisées
              </span>
            )}
          </div>
        </div>
      </div>

      {/* BI Executive Alerts and Decisions */}
      {pilotageStats.alertAgencies.length > 0 && (
        <div className="bg-rose-50 border border-rose-100 rounded-3xl p-5 shadow-xs relative overflow-hidden font-sans">
          <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/5 rounded-full blur-2xl -mr-12 -mt-12"></div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-3 bg-rose-600 text-white rounded-2xl shrink-0 shadow-sm">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-sans font-extrabold text-sm text-slate-900 uppercase tracking-wide">
                  Alerte Décisionnelle Direction : Dérive Financière Identifiée
                </h4>
                <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                  Les succursales listées ci-dessous affichent une augmentation de leur niveau d'endettement par rapport à la situation de référence établie le 1er du mois. <strong className="text-rose-700">Des mesures d'arbitrage ou d'explication managériale</strong> sont requises de toute urgence par les Managers Provinciaux.
                </p>
              </div>
            </div>
            
            <div className="bg-rose-100 border border-rose-200 rounded-2xl p-3 text-center shrink-0">
              <span className="text-[10px] font-bold text-rose-800 uppercase block font-mono">Dérive maximale</span>
              <span className="text-lg font-black text-rose-700 font-mono">
                +{pilotageStats.alertAgencies[0]?.percent}%
              </span>
              <span className="text-[10px] text-rose-600 block">{pilotageStats.alertAgencies[0]?.agencyName}</span>
            </div>
          </div>

          {/* List of critical alerts */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pilotageStats.alertAgencies.map((alert, idx) => (
              <div key={idx} className="bg-white border border-rose-100 rounded-2xl p-3.5 flex flex-col justify-between shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[9px] font-mono font-bold bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full uppercase">
                      Secteur {alert.sector}
                    </span>
                    <h5 className="font-sans font-bold text-xs text-slate-800 mt-1.5">{alert.agencyName}</h5>
                    <p className="text-[10px] text-slate-400 font-sans mt-0.5">Manager : {alert.manager}</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-rose-600">+{alert.percent}%</span>
                </div>
                <div className="border-t border-slate-100 pt-2.5 mt-3 grid grid-cols-2 gap-2 text-[10px] text-slate-500 font-mono">
                  <div>
                    <span>Réf : </span>
                    <span className="font-bold text-slate-700">{formatFC(alert.start)}</span>
                  </div>
                  <div className="text-right">
                    <span>Actuel : </span>
                    <span className="font-bold text-rose-600">{formatFC(alert.current)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BI Executive Recovery Successes */}
      {pilotageStats.improvedAgencies.length > 0 && (
        <div className="bg-emerald-50/70 border border-emerald-100 rounded-3xl p-5 shadow-xs relative overflow-hidden font-sans">
          <div className="relative z-10 flex items-start gap-3">
            <div className="p-2 bg-emerald-600 text-white rounded-xl shrink-0 shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-sans font-extrabold text-sm text-slate-900 uppercase tracking-wide">
                Performances Remarquables : Réductions de la Dette
              </h4>
              <p className="text-xs text-slate-600 mt-1 max-w-4xl leading-relaxed">
                Les agences suivantes affichent des diminutions significatives de leur en-cours de dettes. Mention d'excellence à <strong className="text-emerald-700">l'agence {pilotageStats.improvedAgencies[0]?.agencyName}</strong> qui enregistre une amélioration de <strong className="text-emerald-700">{pilotageStats.improvedAgencies[0]?.percent}%</strong> sous la supervision de {pilotageStats.improvedAgencies[0]?.manager}.
              </p>
            </div>
          </div>

          {/* List of high performers */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pilotageStats.improvedAgencies.slice(0, 3).map((alert, idx) => (
              <div key={idx} className="bg-white border border-emerald-100 rounded-2xl p-3.5 flex flex-col justify-between shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[9px] font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full uppercase">
                      Secteur {alert.sector}
                    </span>
                    <h5 className="font-sans font-bold text-xs text-slate-800 mt-1.5">{alert.agencyName}</h5>
                    <p className="text-[10px] text-slate-400 font-sans mt-0.5">Manager : {alert.manager}</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-emerald-600">{alert.percent}%</span>
                </div>
                <div className="border-t border-slate-100 pt-2.5 mt-3 grid grid-cols-2 gap-2 text-[10px] text-slate-500 font-mono">
                  <div>
                    <span>Réf : </span>
                    <span className="font-bold text-slate-700">{formatFC(alert.start)}</span>
                  </div>
                  <div className="text-right">
                    <span>Actuel : </span>
                    <span className="font-bold text-emerald-600">{formatFC(alert.current)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BI Charts and Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Réf vs Actuel */}
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs">
          <div className="border-b border-slate-100 pb-3 mb-4 font-sans">
            <h4 className="font-sans font-bold text-sm text-slate-900">
              Comparaison Réf vs Actuel par Succursale
            </h4>
            <p className="text-xs text-slate-400">Analyse de la tenue budgétaire des agences actives ({selectedMonth}).</p>
          </div>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pilotageStats.detailedList.filter(d => d.startAmount > 0)}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="agencyName" stroke="#94a3b8" fontSize={9} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} tickFormatter={(v) => `${v / 1000000}M`} />
                <Tooltip formatter={(value) => [formatFC(value as number), ""]} />
                <Bar dataKey="startAmount" name="Dette Réf (Départ)" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="currentAmount" name="Dette Actuelle" fill="#b45309" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Sector Comparison */}
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="border-b border-slate-100 pb-3 mb-4 font-sans">
              <h4 className="font-sans font-bold text-sm text-slate-900">
                Tenue Financière par Secteur de Management
              </h4>
              <p className="text-xs text-slate-400">Comparaison de l'évolution de la dette globale sous chaque manager provincial.</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4 my-2">
              <div className="bg-slate-50/70 border border-slate-100 rounded-2xl p-4 text-center font-sans">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Secteur {patrickConfig.managerName}</span>
                <span className="text-[11px] text-slate-500 font-sans block mt-1">9 Succursales</span>
                <div className="mt-3 space-y-1 font-mono text-xs">
                  <p className="text-slate-500">Réf: <strong className="text-slate-700">{formatFC(pilotageStats.sectorStats.Patrick.start)}</strong></p>
                  <p className="text-slate-900 font-bold">Actuel: {formatFC(pilotageStats.sectorStats.Patrick.current)}</p>
                  <p className={`font-bold mt-1 ${
                    (pilotageStats.sectorStats.Patrick.current - pilotageStats.sectorStats.Patrick.start) <= 0 
                      ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    Variation: {
                      pilotageStats.sectorStats.Patrick.start > 0 
                        ? (((pilotageStats.sectorStats.Patrick.current - pilotageStats.sectorStats.Patrick.start) / pilotageStats.sectorStats.Patrick.start) * 100).toFixed(1)
                        : '0'
                    }%
                  </p>
                </div>
              </div>

              <div className="bg-slate-50/70 border border-slate-100 rounded-2xl p-4 text-center font-sans">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Secteur {hermanConfig.managerName}</span>
                <span className="text-[11px] text-slate-500 font-sans block mt-1">12 Succursales</span>
                <div className="mt-3 space-y-1 font-mono text-xs">
                  <p className="text-slate-500">Réf: <strong className="text-slate-700">{formatFC(pilotageStats.sectorStats.Herman.start)}</strong></p>
                  <p className="text-slate-900 font-bold">Actuel: {formatFC(pilotageStats.sectorStats.Herman.current)}</p>
                  <p className={`font-bold mt-1 ${
                    (pilotageStats.sectorStats.Herman.current - pilotageStats.sectorStats.Herman.start) <= 0 
                      ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    Variation: {
                      pilotageStats.sectorStats.Herman.start > 0 
                        ? (((pilotageStats.sectorStats.Herman.current - pilotageStats.sectorStats.Herman.start) / pilotageStats.sectorStats.Herman.start) * 100).toFixed(1)
                        : '0'
                    }%
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="h-[140px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                layout="vertical"
                data={[
                  { 
                    name: "Secteur Patrick", 
                    Départ: pilotageStats.sectorStats.Patrick.start, 
                    Actuel: pilotageStats.sectorStats.Patrick.current 
                  },
                  { 
                    name: "Secteur Herman", 
                    Départ: pilotageStats.sectorStats.Herman.start, 
                    Actuel: pilotageStats.sectorStats.Herman.current 
                  }
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" stroke="#94a3b8" fontSize={9} tickFormatter={(v) => `${v / 1000000}M`} />
                <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip formatter={(value) => [formatFC(value as number), ""]} />
                <Bar dataKey="Départ" fill="#1e3a8a" radius={[0, 4, 4, 0]} />
                <Bar dataKey="Actuel" fill="#b45309" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Leaderboards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs">
          <div className="border-b border-slate-100 pb-3 mb-4 font-sans">
            <h4 className="font-sans font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              Palmarès Succursales : Top 5 Améliorations
            </h4>
            <p className="text-xs text-slate-400">Succursales ayant le plus réduit leur taux d'endettement.</p>
          </div>
          
          <div className="space-y-2">
            {pilotageStats.topPerformers.filter(p => p.variation < 0).length === 0 ? (
              <p className="text-xs text-slate-400 italic py-4 text-center font-sans">Aucune agence n'affiche d'amélioration pour ce mois.</p>
            ) : (
              pilotageStats.topPerformers.filter(p => p.variation < 0).map((perf, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-2xl border border-emerald-100/40 bg-emerald-50/20 font-sans">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-xs text-emerald-700 font-mono">#{index + 1}</span>
                    <div>
                      <h5 className="font-bold text-xs text-slate-800">{perf.agencyName}</h5>
                      <p className="text-[10px] text-slate-400">{perf.sector} • {perf.manager}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-xs font-bold text-emerald-600 block">{perf.variation}%</span>
                    <span className="text-[9px] text-slate-400 block font-mono">Actuel: {formatFC(perf.currentAmount)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs">
          <div className="border-b border-slate-100 pb-3 mb-4 font-sans">
            <h4 className="font-sans font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Dérives Financières : Flop 5 Dégradations
            </h4>
            <p className="text-xs text-slate-400 font-sans">Succursales en augmentation de dette ou mauvaise évolution.</p>
          </div>
          
          <div className="space-y-2">
            {pilotageStats.worstPerformers.slice(0, 5).map((perf, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-2xl border border-rose-100/40 bg-rose-50/20 font-sans">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-xs text-rose-700 font-mono">#{index + 1}</span>
                  <div>
                    <h5 className="font-bold text-xs text-slate-800">{perf.agencyName}</h5>
                    <p className="text-[10px] text-slate-400">{perf.sector} • {perf.manager}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`font-mono text-xs font-bold block ${perf.variation > 0 ? 'text-rose-600 font-black' : 'text-slate-700'}`}>
                    {perf.variation > 0 ? `+${perf.variation}%` : `${perf.variation}%`}
                  </span>
                  <span className="text-[9px] text-slate-400 block font-mono">Actuel: {formatFC(perf.currentAmount)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

interface PilotageReferenceProps {
  refMonth: string;
  setRefMonth: (m: string) => void;
  refAgencyId: string;
  setRefAgencyId: (id: string) => void;
  refAmount: number;
  setRefAmount: (a: number) => void;
  refObservation: string;
  setRefObservation: (o: string) => void;
  refSuccess: string;
  refError: string;
  handleRefSubmit: (e: React.FormEvent) => void;
  selectedMonth: string;
  isReadOnly: boolean;
  agencies: any[];
  pilotageStartDebts: PilotageStartDebt[];
  selectedRefAgencyObj: any;
}

export const PilotageReference: React.FC<PilotageReferenceProps> = ({
  refMonth,
  setRefMonth,
  refAgencyId,
  setRefAgencyId,
  refAmount,
  setRefAmount,
  refObservation,
  setRefObservation,
  refSuccess,
  refError,
  handleRefSubmit,
  selectedMonth,
  isReadOnly,
  agencies,
  pilotageStartDebts,
  selectedRefAgencyObj
}) => {
  const { state } = useBusinessState();
  const sectorConfigs = state.sectorConfigs || [];
  const patrickConfig = sectorConfigs.find(c => c.sectorId === 'Patrick') || { managerName: 'Patrick MUBIAYI', phone: '+243 812 345 611' };
  const hermanConfig = sectorConfigs.find(c => c.sectorId === 'Herman') || { managerName: 'Herman NKELA', phone: '+243 812 345 622' };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
      <div className="xl:col-span-2 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col justify-between font-sans">
        <div>
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
            <div className="p-2.5 bg-blue-50 text-blue-800 rounded-xl">
              <Calendar className="w-5 h-5 text-blue-700" />
            </div>
            <div>
              <h2 className="font-sans font-bold text-base text-slate-900">Situation de Référence (Départ)</h2>
              <p className="text-xs text-slate-400">Fixer la dette initiale de l'agence pour un mois donné.</p>
            </div>
          </div>

          {refSuccess && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{refSuccess}</span>
            </div>
          )}

          {refError && (
            <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{refError}</span>
            </div>
          )}

          <form onSubmit={handleRefSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                Mois de Référence
              </label>
              <select
                value={refMonth}
                onChange={(e) => setRefMonth(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-600 font-sans"
              >
                <option value="Juillet 2026">Juillet 2026</option>
                <option value="Août 2026">Août 2026</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                Sélectionner la Succursale
              </label>
              <select
                value={refAgencyId}
                onChange={(e) => setRefAgencyId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-600 font-sans"
              >
                <option value="">-- Choisir une agence --</option>
                {agencies.map((agency) => (
                  <option key={agency.id} value={agency.id}>
                    {agency.name} ({agency.sector === 'Patrick' ? 'Patrick' : 'Herman'})
                  </option>
                ))}
              </select>
            </div>

            {selectedRefAgencyObj && (
              <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-3.5 space-y-1 text-xs font-sans">
                <p className="text-slate-500">
                  <strong>Manager Provincial :</strong> {selectedRefAgencyObj.sector === 'Patrick' ? patrickConfig.managerName : hermanConfig.managerName}
                </p>
                <p className="text-slate-500">
                  <strong>Secteur :</strong> {selectedRefAgencyObj.sector}
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                Montant de Référence (FC)
              </label>
              <input
                type="number"
                value={refAmount === 0 ? '' : refAmount}
                onChange={(e) => setRefAmount(Number(e.target.value))}
                placeholder="Entrer le montant en FC"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-mono font-bold text-slate-700 focus:outline-none focus:border-blue-600"
                min="0"
                required
              />
              <p className="text-[10px] text-slate-400 mt-1 font-mono">{formatFC(refAmount)}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                Observation / Motif de la Dette
              </label>
              <textarea
                value={refObservation}
                onChange={(e) => setRefObservation(e.target.value)}
                placeholder="Entrer des détails ou observations..."
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-600 h-20"
              />
            </div>

            <button
              type="submit"
              disabled={isReadOnly}
              className="w-full bg-gradient-to-r from-blue-700 to-indigo-800 text-white rounded-2xl py-3 text-xs font-bold hover:shadow-lg transition-all disabled:opacity-50"
            >
              Enregistrer la Situation de Référence
            </button>
          </form>
        </div>
      </div>

      <div className="xl:col-span-3 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs space-y-4 font-sans">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-sans font-bold text-sm text-slate-900">Registre des Situations de Référence</h3>
            <p className="text-xs text-slate-400">Liste des dettes de départ établies pour le mois d'analyse.</p>
          </div>
          <div className="bg-blue-50 text-blue-800 px-3 py-1 rounded-xl text-xs font-extrabold font-mono">
            {selectedMonth}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs font-sans">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                <th className="pb-3 pl-2">Agence</th>
                <th className="pb-3">Secteur</th>
                <th className="pb-3">Manager</th>
                <th className="pb-3 text-right">Dette Réf. (FC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {pilotageStartDebts.filter(d => d.month === selectedMonth).length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400 font-medium">
                    Aucune dette de départ enregistrée pour {selectedMonth}.
                  </td>
                </tr>
              ) : (
                pilotageStartDebts
                  .filter(d => d.month === selectedMonth)
                  .map((record) => (
                    <tr key={record.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 pl-2 font-bold text-slate-800">{record.agencyName}</td>
                      <td className="py-3">
                        <span className="font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px]">
                          Secteur {record.sector}
                        </span>
                      </td>
                      <td className="py-3 text-slate-500">{record.manager}</td>
                      <td className="py-3 text-right font-mono font-bold text-slate-900">{formatFC(record.amount)}</td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface PilotageSuiviQuotidienProps {
  dailyDate: string;
  setDailyDate: (d: string) => void;
  dailyMonth: string;
  setDailyMonth: (m: string) => void;
  dailyAgencyId: string;
  setDailyAgencyId: (id: string) => void;
  dailyAmount: number;
  setDailyAmount: (a: number) => void;
  dailyObservation: string;
  setDailyObservation: (o: string) => void;
  dailySuccess: string;
  dailyError: string;
  handleDailySubmit: (e: React.FormEvent) => void;
  selectedMonth: string;
  isReadOnly: boolean;
  agencies: any[];
  pilotageDailyDebts: PilotageDailyDebt[];
  pilotageStartDebts: PilotageStartDebt[];
  selectedDailyAgencyObj: any;
}

export const PilotageSuiviQuotidien: React.FC<PilotageSuiviQuotidienProps> = ({
  dailyDate,
  setDailyDate,
  dailyMonth,
  setDailyMonth,
  dailyAgencyId,
  setDailyAgencyId,
  dailyAmount,
  setDailyAmount,
  dailyObservation,
  setDailyObservation,
  dailySuccess,
  dailyError,
  handleDailySubmit,
  selectedMonth,
  isReadOnly,
  agencies,
  pilotageDailyDebts,
  pilotageStartDebts,
  selectedDailyAgencyObj
}) => {
  const { state } = useBusinessState();
  const sectorConfigs = state.sectorConfigs || [];
  const patrickConfig = sectorConfigs.find(c => c.sectorId === 'Patrick') || { managerName: 'Patrick MUBIAYI', phone: '+243 812 345 611' };
  const hermanConfig = sectorConfigs.find(c => c.sectorId === 'Herman') || { managerName: 'Herman NKELA', phone: '+243 812 345 622' };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
      <div className="xl:col-span-2 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col justify-between font-sans">
        <div>
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
            <div className="p-2.5 bg-blue-50 text-blue-800 rounded-xl">
              <Plus className="w-5 h-5 text-blue-700" />
            </div>
            <div>
              <h2 className="font-sans font-bold text-base text-slate-900">Saisie Quotidienne de Contrôle</h2>
              <p className="text-xs text-slate-400">Relever l'en-cours quotidien de la dette pour une succursale.</p>
            </div>
          </div>

          {dailySuccess && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{dailySuccess}</span>
            </div>
          )}

          {dailyError && (
            <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{dailyError}</span>
            </div>
          )}

          <form onSubmit={handleDailySubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                  Date de Contrôle
                </label>
                <input
                  type="date"
                  value={dailyDate}
                  onChange={(e) => setDailyDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-600"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                  Mois Rattaché
                </label>
                <select
                  value={dailyMonth}
                  onChange={(e) => setDailyMonth(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-600"
                >
                  <option value="Juillet 2026">Juillet 2026</option>
                  <option value="Août 2026">Août 2026</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                Sélectionner la Succursale
              </label>
              <select
                value={dailyAgencyId}
                onChange={(e) => setDailyAgencyId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-600 font-sans"
              >
                <option value="">-- Choisir une agence --</option>
                {agencies.map((agency) => (
                  <option key={agency.id} value={agency.id}>
                    {agency.name} ({agency.sector === 'Patrick' ? 'Patrick' : 'Herman'})
                  </option>
                ))}
              </select>
            </div>

            {selectedDailyAgencyObj && (
              <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-3.5 space-y-1 text-xs font-sans">
                <p className="text-slate-500">
                  <strong>Provincial :</strong> {selectedDailyAgencyObj.sector === 'Patrick' ? patrickConfig.managerName : hermanConfig.managerName}
                </p>
                <p className="text-slate-500">
                  <strong>Secteur :</strong> {selectedDailyAgencyObj.sector}
                </p>
                {(() => {
                  const refRec = pilotageStartDebts.find(d => d.month === dailyMonth && d.agencyId === dailyAgencyId);
                  if (refRec) {
                    return (
                      <p className="text-indigo-700 font-semibold mt-1">
                        Dette de Référence départ du mois : {formatFC(refRec.amount)}
                      </p>
                    );
                  } else {
                    return (
                      <p className="text-amber-700 font-semibold mt-1">
                        Attention : Aucune Dette Réf. établie pour ce mois.
                      </p>
                    );
                  }
                })()}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                En-cours de Dette Saisi (FC)
              </label>
              <input
                type="number"
                value={dailyAmount === 0 ? '' : dailyAmount}
                onChange={(e) => setDailyAmount(Number(e.target.value))}
                placeholder="Entrer le montant de la dette actuelle"
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-mono font-bold text-slate-700 focus:outline-none focus:border-blue-600"
                min="0"
                required
              />
              <p className="text-[10px] text-slate-400 mt-1 font-mono">{formatFC(dailyAmount)}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
                Observation / Motif
              </label>
              <textarea
                value={dailyObservation}
                onChange={(e) => setDailyObservation(e.target.value)}
                placeholder="Motif de la dette, cause d'écart ou explication managériale..."
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-600 h-20"
              />
            </div>

            <button
              type="submit"
              disabled={isReadOnly}
              className="w-full bg-gradient-to-r from-blue-700 to-indigo-800 text-white rounded-2xl py-3 text-xs font-bold hover:shadow-lg transition-all disabled:opacity-50"
            >
              Enregistrer le Pointage Journalier
            </button>
          </form>
        </div>
      </div>

      <div className="xl:col-span-3 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs space-y-4 font-sans">
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 pb-4 gap-2">
          <div>
            <h3 className="font-sans font-bold text-sm text-slate-900">Registre Historique Journalier</h3>
            <p className="text-xs text-slate-400">Liste exhaustive de tous les pointages financiers journaliers.</p>
          </div>
          <div className="bg-amber-50 text-amber-800 px-3 py-1 rounded-xl text-xs font-extrabold font-mono">
            {selectedMonth}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs font-sans">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                <th className="pb-3 pl-2">Date</th>
                <th className="pb-3">Agence</th>
                <th className="pb-3">Secteur</th>
                <th className="pb-3 text-right">Montant (FC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {pilotageDailyDebts.filter(d => d.month === selectedMonth).length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400 font-medium">
                    Aucun relevé journalier enregistré pour {selectedMonth}.
                  </td>
                </tr>
              ) : (
                [...pilotageDailyDebts]
                  .filter(d => d.month === selectedMonth)
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((record) => (
                    <tr key={record.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 pl-2 font-mono text-slate-500 font-bold">{record.date}</td>
                      <td className="py-3 font-bold text-slate-800">{record.agencyName}</td>
                      <td className="py-3">
                        <span className="font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px]">
                          Secteur {record.sector}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-slate-900">{formatFC(record.amount)}</td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface PilotageComparateurProps {
  compAgencyIdA: string;
  setCompAgencyIdA: (id: string) => void;
  compAgencyIdB: string;
  setCompAgencyIdB: (id: string) => void;
  agencies: any[];
  pilotageStats: any;
}

export const PilotageComparateur: React.FC<PilotageComparateurProps> = ({
  compAgencyIdA,
  setCompAgencyIdA,
  compAgencyIdB,
  setCompAgencyIdB,
  agencies,
  pilotageStats
}) => {
  const { state } = useBusinessState();
  const sectorConfigs = state.sectorConfigs || [];
  const patrickConfig = sectorConfigs.find(c => c.sectorId === 'Patrick') || { managerName: 'Patrick MUBIAYI', phone: '+243 812 345 611' };
  const hermanConfig = sectorConfigs.find(c => c.sectorId === 'Herman') || { managerName: 'Herman NKELA', phone: '+243 812 345 622' };

  const agencyAStats = pilotageStats.detailedList.find((d: any) => d.agencyId === compAgencyIdA);
  const agencyBStats = pilotageStats.detailedList.find((d: any) => d.agencyId === compAgencyIdB);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs font-sans">
        <div className="border-b border-slate-100 pb-4 mb-5">
          <h3 className="font-sans font-bold text-sm text-slate-900 flex items-center gap-1.5">
            <GitCompare className="w-4 h-4 text-blue-700" />
            Comparatif Décisionnel : Secteur 1 vs Secteur 2
          </h3>
          <p className="text-xs text-slate-400">
            Mesurez et comparez l'efficacité globale du recouvrement et de la gestion budgétaire entre les deux Managers Provinciaux.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-3xl p-5 border border-slate-800 relative overflow-hidden font-sans">
            <span className="text-[10px] font-bold text-blue-300 uppercase tracking-widest block font-mono">Secteur 1</span>
            <h4 className="font-sans font-black text-lg text-white mt-1">{patrickConfig.managerName}</h4>
            <p className="text-[11px] text-slate-300 font-sans">Manager Provincial • 9 Succursales</p>
            
            <div className="grid grid-cols-2 gap-4 mt-6 border-t border-white/10 pt-4 font-mono text-xs">
              <div>
                <span className="text-[10px] text-slate-300 block">Dette Réf. (Départ)</span>
                <span className="text-sm font-bold text-white">{formatFC(pilotageStats.sectorStats.Patrick.start)}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-300 block">En-cours Actuel</span>
                <span className="text-sm font-bold text-amber-400">{formatFC(pilotageStats.sectorStats.Patrick.current)}</span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between font-sans">
              <span className="text-xs text-slate-300">Taux d'Évolution Global :</span>
              <span className={`text-sm font-black font-mono ${
                (pilotageStats.sectorStats.Patrick.current - pilotageStats.sectorStats.Patrick.start) <= 0
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}>
                {pilotageStats.sectorStats.Patrick.start > 0 
                  ? (((pilotageStats.sectorStats.Patrick.current - pilotageStats.sectorStats.Patrick.start) / pilotageStats.sectorStats.Patrick.start) * 100).toFixed(1)
                  : '0'
                }%
              </span>
            </div>
          </div>

          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-5 border border-slate-800 relative overflow-hidden font-sans">
            <span className="text-[10px] font-bold text-blue-300 uppercase tracking-widest block font-mono">Secteur 2</span>
            <h4 className="font-sans font-black text-lg text-white mt-1">{hermanConfig.managerName}</h4>
            <p className="text-[11px] text-slate-300 font-sans">Manager Provincial • 12 Succursales</p>
            
            <div className="grid grid-cols-2 gap-4 mt-6 border-t border-white/10 pt-4 font-mono text-xs">
              <div>
                <span className="text-[10px] text-slate-300 block">Dette Réf. (Départ)</span>
                <span className="text-sm font-bold text-white">{formatFC(pilotageStats.sectorStats.Herman.start)}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-300 block">En-cours Actuel</span>
                <span className="text-sm font-bold text-amber-400">{formatFC(pilotageStats.sectorStats.Herman.current)}</span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between font-sans">
              <span className="text-xs text-slate-300">Taux d'Évolution Global :</span>
              <span className={`text-sm font-black font-mono ${
                (pilotageStats.sectorStats.Herman.current - pilotageStats.sectorStats.Herman.start) <= 0
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}>
                {pilotageStats.sectorStats.Herman.start > 0 
                  ? (((pilotageStats.sectorStats.Herman.current - pilotageStats.sectorStats.Herman.start) / pilotageStats.sectorStats.Herman.start) * 100).toFixed(1)
                  : '0'
                }%
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs space-y-4 font-sans">
        <div className="border-b border-slate-100 pb-4">
          <h3 className="font-sans font-bold text-sm text-slate-900">
            Comparateur Side-by-Side de Succursales
          </h3>
          <p className="text-xs text-slate-400">Sélectionnez deux agences pour comparer instantanément leurs indicateurs opérationnels.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">Succursale A</label>
            <select
              value={compAgencyIdA}
              onChange={(e) => setCompAgencyIdA(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 focus:outline-none font-sans"
            >
              {agencies.map((agency) => (
                <option key={agency.id} value={agency.id}>{agency.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">Succursale B</label>
            <select
              value={compAgencyIdB}
              onChange={(e) => setCompAgencyIdB(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 focus:outline-none font-sans"
            >
              {agencies.map((agency) => (
                <option key={agency.id} value={agency.id}>{agency.name}</option>
              ))}
            </select>
          </div>
        </div>

        {agencyAStats && agencyBStats && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-100 pt-6">
            <div className="border border-slate-100 bg-slate-50/20 rounded-3xl p-5 space-y-4">
              <h4 className="font-black text-lg text-slate-900">{agencyAStats.agencyName}</h4>
              <p className="text-xs text-slate-500">Secteur : <strong>{agencyAStats.sector}</strong> • Manager : <strong>{agencyAStats.manager}</strong></p>
              
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 font-sans">Dette Réf. départ :</span>
                  <span className="font-bold text-slate-800 font-mono">{formatFC(agencyAStats.startAmount)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 font-sans">Dette En-cours actuelle :</span>
                  <span className="font-bold text-slate-800 font-mono">{formatFC(agencyAStats.currentAmount)}</span>
                </div>
                <div className="flex justify-between text-xs pt-2 border-t border-slate-100/60">
                  <span className="text-slate-500 font-sans">Performance Variation :</span>
                  <span className={`font-mono font-bold ${agencyAStats.variation <= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {agencyAStats.variation > 0 ? `+${agencyAStats.variation}%` : `${agencyAStats.variation}%`}
                  </span>
                </div>
              </div>
            </div>

            <div className="border border-slate-100 bg-slate-50/20 rounded-3xl p-5 space-y-4 font-sans">
              <h4 className="font-black text-lg text-slate-900">{agencyBStats.agencyName}</h4>
              <p className="text-xs text-slate-500">Secteur : <strong>{agencyBStats.sector}</strong> • Manager : <strong>{agencyBStats.manager}</strong></p>
              
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 font-sans">Dette Réf. départ :</span>
                  <span className="font-bold text-slate-800 font-mono">{formatFC(agencyBStats.startAmount)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500 font-sans">Dette En-cours actuelle :</span>
                  <span className="font-bold text-slate-800 font-mono">{formatFC(agencyBStats.currentAmount)}</span>
                </div>
                <div className="flex justify-between text-xs pt-2 border-t border-slate-100/60">
                  <span className="text-slate-500 font-sans">Performance Variation :</span>
                  <span className={`font-mono font-bold ${agencyBStats.variation <= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {agencyBStats.variation > 0 ? `+${agencyBStats.variation}%` : `${agencyBStats.variation}%`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
