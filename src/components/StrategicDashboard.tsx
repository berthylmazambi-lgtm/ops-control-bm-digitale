import React, { useState, useMemo, useEffect } from 'react';
import { useBusinessState, formatFC } from './StateContext';
import ReactMarkdown from 'react-markdown';
import { 
  Building2, 
  Sparkles, 
  RefreshCw, 
  TrendingUp, 
  Users, 
  Receipt, 
  ShieldAlert, 
  CheckCircle2, 
  ArrowUpRight, 
  ArrowDownRight,
  PieChart as PieIcon,
  Bot,
  Brain,
  AlertTriangle,
  FileText,
  UserCheck,
  Percent,
  Layers,
  ChevronRight,
  HelpCircle,
  Clock,
  Briefcase
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  PieChart, 
  Pie, 
  Cell,
  Legend
} from 'recharts';

export const StrategicDashboard: React.FC = () => {
  const { state } = useBusinessState();
  const agencies = state.agencies || [];
  const debts = state.debts || [];
  const presences = state.presences || [];

  // AI Strategic Advice States
  const [adviceReport, setAdviceReport] = useState<string>('');
  const [loadingAdvice, setLoadingAdvice] = useState(false);
  const [adviceStepIndex, setAdviceStepIndex] = useState(0);

  const ADVICE_STEPS = [
    "Interrogation des registres de dettes de l'entreprise...",
    "Calcul des taux d'assiduité par secteur (Patrick vs Herman)...",
    "Identification des seuils critiques de pertes d'exploitation...",
    "Élaboration du modèle d'impact financier de l'absentéisme...",
    "Lancement de l'algorithme d'aide à la décision stratégique...",
    "Rédaction des directives opérationnelles par l'IA Gemini..."
  ];

  // Cycle loading steps
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loadingAdvice) {
      setAdviceStepIndex(0);
      interval = setInterval(() => {
        setAdviceStepIndex((prev) => (prev < ADVICE_STEPS.length - 1 ? prev + 1 : prev));
      }, 1800);
    }
    return () => clearInterval(interval);
  }, [loadingAdvice]);

  const handleGenerateAdvice = async () => {
    setLoadingAdvice(true);
    setAdviceReport('');
    try {
      const res = await fetch('/api/diagnostic/pilotage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      });
      const data = await res.json();
      setAdviceReport(data.adviceText || "Aucune recommandation disponible.");
    } catch (err) {
      console.error(err);
      setAdviceReport("### ❌ Échec de génération\nL'assistant décisionnel n'a pas pu joindre le serveur. Veuillez vérifier votre connexion.");
    } finally {
      setLoadingAdvice(false);
    }
  };

  // Macro Statistics (Module 8 KPIs)
  const totalDebts = useMemo(() => {
    return debts.reduce((sum, d) => sum + d.amount, 0);
  }, [debts]);

  const avgAbsenteeism = useMemo(() => {
    const totalReal = presences.reduce((sum, p) => sum + p.realCount, 0);
    const totalAbsents = presences.reduce((sum, p) => sum + p.absentCount, 0);
    if (totalReal === 0) return 0;
    return parseFloat(((totalAbsents / totalReal) * 100).toFixed(1));
  }, [presences]);

  // Top agency by attendance rate
  const topAgencyAttendance = useMemo(() => {
    if (presences.length === 0) return { name: "N/A", rate: 100 };
    const map: { [id: string]: { name: string; real: number; present: number } } = {};
    presences.forEach(p => {
      if (!map[p.agencyId]) {
        map[p.agencyId] = { name: p.agencyName, real: 0, present: 0 };
      }
      map[p.agencyId].real += p.realCount;
      map[p.agencyId].present += p.presentCount;
    });

    const list = Object.keys(map).map(id => {
      const item = map[id];
      const rate = item.real > 0 ? (item.present / item.real) * 100 : 100;
      return { name: item.name, rate };
    });

    list.sort((a, b) => b.rate - a.rate);
    return list[0] || { name: "N/A", rate: 100 };
  }, [presences]);

  // Most exposed agency by debt volume
  const mostExposedAgency = useMemo(() => {
    if (debts.length === 0) return { name: "Aucune", amount: 0 };
    const map: { [id: string]: { name: string; amount: number } } = {};
    debts.forEach(d => {
      if (!map[d.agencyId]) {
        map[d.agencyId] = { name: d.agencyName, amount: 0 };
      }
      map[d.agencyId].amount += d.amount;
    });

    const list = Object.keys(map).map(id => map[id]);
    list.sort((a, b) => b.amount - a.amount);
    return list[0] || { name: "Aucune", amount: 0 };
  }, [debts]);

  // Sector Breakdowns for Charts
  const sectorFinancials = useMemo(() => {
    let patrickDebt = 0;
    let hermanDebt = 0;

    debts.forEach(d => {
      if (d.sector.toLowerCase() === 'patrick') {
        patrickDebt += d.amount;
      } else {
        hermanDebt += d.amount;
      }
    });

    return [
      { name: 'Secteur Patrick', value: patrickDebt, fill: '#06b6d4' },
      { name: 'Secteur Herman', value: hermanDebt, fill: '#6366f1' }
    ];
  }, [debts]);

  const sectorPresenceStats = useMemo(() => {
    let patrickReal = 0;
    let patrickPresent = 0;
    let hermanReal = 0;
    let hermanPresent = 0;

    presences.forEach(p => {
      if (p.sector.toLowerCase() === 'patrick') {
        patrickReal += p.realCount;
        patrickPresent += p.presentCount;
      } else {
        hermanReal += p.realCount;
        hermanPresent += p.presentCount;
      }
    });

    const patrickRate = patrickReal > 0 ? (patrickPresent / patrickReal) * 100 : 100;
    const hermanRate = hermanReal > 0 ? (hermanPresent / hermanReal) * 100 : 100;

    return [
      { name: 'Secteur Patrick', "Taux de Présence (%)": parseFloat(patrickRate.toFixed(1)) },
      { name: 'Secteur Herman', "Taux de Présence (%)": parseFloat(hermanRate.toFixed(1)) }
    ];
  }, [presences]);

  return (
    <div className="space-y-6" id="strategic-pilotage-wrapper">
      
      {/* Premium Executive Title Block */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-indigo-950 border border-slate-800 rounded-3xl p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-[450px] h-[450px] bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-full blur-3xl -mr-28 -mt-28"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 font-extrabold px-3 py-1 rounded-full uppercase tracking-widest font-mono">
                Enterprise Edition
              </span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-extrabold px-3 py-1 rounded-full uppercase tracking-widest font-mono flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Pilotage Strategic DG
              </span>
            </div>
            <h1 className="font-sans font-black text-3xl text-white tracking-tight mt-3">
              Centre d'Intelligence Opérationnelle
            </h1>
            <p className="text-slate-400 text-sm mt-1 max-w-xl font-sans">
              Plateforme d'aide à la décision stratégique destinée à la Direction Générale et à la Direction des Opérations pour le suivi macro-opérationnel en temps réel.
            </p>
          </div>

          <button
            onClick={handleGenerateAdvice}
            disabled={loadingAdvice}
            className="flex items-center gap-2.5 px-6 py-3.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg hover:scale-[1.02] cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Sparkles className="w-4.5 h-4.5 text-yellow-300 animate-pulse" />
            <span>Assistant Décisionnel IA</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Bento Grid (Module 8 Core Requirement) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* KPI 1: Cumulative Debts */}
        <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col justify-between relative overflow-hidden group hover:border-slate-200 transition-all">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl">
              <Receipt className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono font-bold text-slate-400">GLOBAL</span>
          </div>
          <div className="mt-5">
            <p className="text-slate-400 text-[11px] font-bold uppercase">Dettes Cumulées (Tout type)</p>
            <p className="text-2xl font-black font-mono tracking-tight text-slate-900 mt-1">
              {formatFC(totalDebts)}
            </p>
          </div>
          <div className="mt-3 text-[10px] text-slate-400 font-sans flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>Exposition cumulée des 22 agences</span>
          </div>
        </div>

        {/* KPI 2: Absenteeism Rate */}
        <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col justify-between relative overflow-hidden group hover:border-slate-200 transition-all">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono font-bold text-slate-400">POINTAGES</span>
          </div>
          <div className="mt-5">
            <p className="text-slate-400 text-[11px] font-bold uppercase">Taux Moyen d'Absentéisme</p>
            <p className="text-3xl font-black font-mono tracking-tight text-amber-600 mt-1">
              {avgAbsenteeism}%
            </p>
          </div>
          <div className="mt-3 text-[10px] text-slate-400 font-sans flex items-center gap-1">
            <Percent className="w-3.5 h-3.5 text-amber-500" />
            <span>Moyenne glissante commissionnaires</span>
          </div>
        </div>

        {/* KPI 3: Best Attendance Agency */}
        <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col justify-between relative overflow-hidden group hover:border-slate-200 transition-all">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
              <UserCheck className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono font-bold text-slate-400">ASSIDUITÉ TOP</span>
          </div>
          <div className="mt-5">
            <p className="text-slate-400 text-[11px] font-bold uppercase">Succursale Exemplaire</p>
            <p className="text-lg font-extrabold text-slate-900 mt-1 line-clamp-1">
              {topAgencyAttendance.name}
            </p>
            <p className="text-xs font-bold text-emerald-600 font-mono mt-0.5">
              Taux : {topAgencyAttendance.rate.toFixed(1)}%
            </p>
          </div>
          <div className="mt-3 text-[10px] text-slate-400 font-sans flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
            <span>Meilleure régularité guichets</span>
          </div>
        </div>

        {/* KPI 4: Most Exposed Agency */}
        <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col justify-between relative overflow-hidden group hover:border-slate-200 transition-all">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-red-50 text-red-600 rounded-2xl">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono font-bold text-slate-400">ALERTE ENCOURS</span>
          </div>
          <div className="mt-5">
            <p className="text-slate-400 text-[11px] font-bold uppercase">Succursale Plus Exposée</p>
            <p className="text-lg font-extrabold text-slate-900 mt-1 line-clamp-1">
              {mostExposedAgency.name}
            </p>
            <p className="text-xs font-bold text-red-600 font-mono mt-0.5">
              Cumul : {formatFC(mostExposedAgency.amount)}
            </p>
          </div>
          <div className="mt-3 text-[10px] text-slate-400 font-sans flex items-center gap-1">
            <ArrowDownRight className="w-3.5 h-3.5 text-red-500" />
            <span>Risque financier d'exploitation maximal</span>
          </div>
        </div>

      </div>

      {/* Main Analysis Section (Double Graphs and AI Board) */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* Left 2 cols: Visual Analytics (Module 8) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Sector Debt Exposure Distribution */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col h-[280px]">
            <div>
              <h3 className="font-sans font-bold text-sm text-slate-900">Engagements Financiers par Secteur</h3>
              <p className="text-[11px] text-slate-400">Répartition cumulée des dettes (Secteur Patrick vs Herman)</p>
            </div>
            <div className="flex-1 w-full mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sectorFinancials}
                    cx="50%"
                    cy="45%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {sectorFinancials.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatFC(v as number)} />
                  <Legend verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{ fontSize: 10, fontFamily: 'sans-serif', fontWeight: 600 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sector Attendance Comparison */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col h-[280px]">
            <div>
              <h3 className="font-sans font-bold text-sm text-slate-900 font-sans">Performance d'Assiduité par Secteur</h3>
              <p className="text-[11px] text-slate-400">Taux de présence moyen comparé (Secteur Patrick vs Herman)</p>
            </div>
            <div className="flex-1 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sectorPresenceStats}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} domain={[0, 100]} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Bar dataKey="Taux de Présence (%)" radius={[8, 8, 0, 0]} maxBarSize={45}>
                    {sectorPresenceStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? '#06b6d4' : '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right 3 cols: AI Strategic advisor (Module 9) */}
        <div className="lg:col-span-3">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl text-white flex flex-col h-[585px] relative overflow-hidden">
            
            {/* Header Block */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20">
                  <Bot className="w-5 h-5 text-indigo-400 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-sans font-bold text-sm text-white">Assistant Stratégique Décisionnel IA</h3>
                  <p className="text-[10px] text-slate-400">Recommandations stratégiques et plans d'action directoriaux</p>
                </div>
              </div>

              {adviceReport && (
                <button
                  onClick={handleGenerateAdvice}
                  className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
                  title="Rafraîchir les recommandations"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Core Display Area */}
            <div className="flex-1 overflow-y-auto py-5 pr-1 font-sans text-xs">
              <AnimatePresence mode="wait">
                {loadingAdvice ? (
                  <motion.div
                    key="ai-loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="h-full flex flex-col items-center justify-center text-center p-6 space-y-6"
                  >
                    <div className="relative">
                      <div className="w-16 h-16 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
                      <Sparkles className="w-6 h-6 text-yellow-300 absolute top-5 left-5 animate-pulse" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-slate-200 font-bold font-sans">Traitement Analytique IA</p>
                      <p className="text-indigo-400 text-xs font-bold font-mono tracking-wide h-4">
                        {ADVICE_STEPS[adviceStepIndex]}
                      </p>
                    </div>
                  </motion.div>
                ) : adviceReport ? (
                  <motion.div
                    key="ai-result"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="prose prose-invert prose-xs max-w-none text-slate-300 leading-relaxed space-y-4"
                  >
                    <div className="markdown-body">
                      <ReactMarkdown>{adviceReport}</ReactMarkdown>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="ai-initial"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4 text-slate-400"
                  >
                    <Brain className="w-12 h-12 text-slate-700" />
                    <div className="max-w-xs space-y-1.5">
                      <p className="text-slate-300 font-bold font-sans text-xs">Aide à la Décision en 1 Clic</p>
                      <p className="text-[11px] text-slate-500 font-sans">
                        Cliquez pour solliciter l'IA. Elle effectuera un audit immédiat de l'exposition globale aux dettes et de l'assiduité par secteur d'activité.
                      </p>
                    </div>
                    <button
                      onClick={handleGenerateAdvice}
                      className="bg-slate-850 hover:bg-slate-800 text-white border border-slate-700 rounded-xl px-5 py-2.5 text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Sparkles className="w-4 h-4 text-yellow-300" />
                      <span>Auditer & Conseiller</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Advisory footer */}
            <div className="mt-auto pt-3 border-t border-slate-800 text-[10px] text-slate-500 font-sans text-center shrink-0 flex items-center justify-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-slate-600" />
              <span>Les conseils formulés s'appuient sur l'ERP Smart Business Management.</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
