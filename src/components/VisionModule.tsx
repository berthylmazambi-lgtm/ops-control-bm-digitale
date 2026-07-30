import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Play, 
  ArrowRight, 
  ArrowLeft, 
  Cpu, 
  Database, 
  ShieldAlert, 
  TrendingUp, 
  CheckCircle, 
  Building2, 
  Layers, 
  Zap, 
  Info, 
  Award, 
  Activity, 
  CheckCircle2, 
  ChevronRight,
  Eye,
  Target,
  LineChart,
  Tv,
  HelpCircle,
  FileText
} from 'lucide-react';
import { formatFC } from './StateContext';

// Splash Screen Component
export const SplashScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [step, setStep] = useState<number>(0);
  const [progress, setProgress] = useState<number>(0);

  // Simulation of loading modules
  const loadingSteps = [
    "Initialisation de l'architecture OPS CONTROL...",
    "Connexion sécurisée à la base Firestore...",
    "Chargement des structures des 22 agences...",
    "Calcul des indicateurs financiers en temps réel...",
    "Optimisation des flux de données terrain...",
    "Déploiement du moteur décisionnel OPS CONTROL..."
  ];

  useEffect(() => {
    // Increment progress
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        // Random step increases for realism
        const increment = Math.floor(Math.random() * 15) + 5;
        return Math.min(prev + increment, 100);
      });
    }, 250);

    return () => clearInterval(progressInterval);
  }, []);

  useEffect(() => {
    // Map progress to steps
    const stepIdx = Math.min(
      Math.floor((progress / 100) * loadingSteps.length),
      loadingSteps.length - 1
    );
    setStep(stepIdx);

    if (progress === 100) {
      // Small pause at 100% then transition to data flow phase
      const timeout = setTimeout(() => {
        setDataFlowPhase(true);
      }, 800);
      return () => clearTimeout(timeout);
    }
  }, [progress]);

  const [dataFlowPhase, setDataFlowPhase] = useState<boolean>(false);
  const [activeFlowIndex, setActiveFlowIndex] = useState<number>(0);

  const dataFlowSteps = [
    { label: "Données Terrain", desc: "Saisie journalière de la caisse, des dettes et de la présence par les gérants.", icon: Database, color: "text-[#00C2FF]" },
    { label: "Analyse Intelligente", desc: "Traitement automatique, consolidations mathématiques et alertes de cohérence.", icon: Cpu, color: "text-amber-400" },
    { label: "Tableaux Stratégiques", desc: "Génération de graphiques d'évolution et d'indicateurs de performance clés.", icon: LineChart, color: "text-indigo-400" },
    { label: "Décisions Opérationnelles", desc: "Pilotage par la Direction Générale et correction instantanée des dérives.", icon: Target, color: "text-emerald-400" }
  ];

  useEffect(() => {
    if (dataFlowPhase) {
      const interval = setInterval(() => {
        setActiveFlowIndex(prev => {
          if (prev < dataFlowSteps.length - 1) {
            return prev + 1;
          } else {
            clearInterval(interval);
            // Finish splash screen
            setTimeout(() => {
              onComplete();
            }, 1500);
            return prev;
          }
        });
      }, 1800);
      return () => clearInterval(interval);
    }
  }, [dataFlowPhase]);

  return (
    <div className="fixed inset-0 z-50 bg-[#030712] flex flex-col items-center justify-center overflow-hidden select-none" id="sbms-immersive-splash">
      {/* Dynamic Digital Dust Particles Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(29,78,216,0.15),transparent_70%)] pointer-events-none" />
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500 rounded-full filter blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500 rounded-full filter blur-[120px] animate-pulse duration-5000" />
      </div>

      <div className="relative max-w-2xl w-full px-6 flex flex-col items-center text-center space-y-8 z-10">
        
        {/* Skip button for operational efficiency */}
        <button 
          onClick={onComplete}
          className="absolute top-[-40px] right-6 px-3.5 py-1.5 rounded-full border border-slate-800 bg-slate-900/60 backdrop-blur-md text-xs font-mono font-bold text-slate-400 hover:text-white transition-all cursor-pointer hover:border-[#00C2FF]/30"
        >
          Passer l'introduction ✕
        </button>

        {!dataFlowPhase ? (
          // PHASE 1: LOGO GLOW & MODULES INITIALIZATION
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="flex flex-col items-center space-y-6 w-full"
          >
            {/* Glowing Logo Circle */}
            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 w-28 h-28 bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 rounded-2xl rotate-12 blur-lg opacity-60 animate-pulse" />
              <div className="relative w-28 h-20 bg-gradient-to-tr from-slate-900 to-slate-950 rounded-2xl flex flex-col items-center justify-center text-white border border-cyan-500/30 shadow-2xl px-3 py-1">
                <span className="text-xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-400">OPS</span>
                <span className="text-[9px] font-mono font-bold tracking-[0.25em] text-slate-400 uppercase">CONTROL</span>
                <div className="absolute -bottom-1.5 -right-1.5 bg-[#EAB308] text-slate-950 text-[8px] font-black px-1.5 py-0.5 rounded-md border border-[#030712]">
                  v2.0
                </div>
              </div>
            </div>

            {/* Title Block */}
            <div className="space-y-2">
              <h1 className="text-3xl font-black tracking-wider text-white uppercase font-sans">
                OPS CONTROL
              </h1>
              <p className="text-sm text-slate-300 font-semibold font-sans tracking-wide">
                Operational Control System
              </p>
              <p className="text-xs text-cyan-400 font-mono tracking-wider max-w-lg font-medium">
                Le centre de contrôle et d'analyse des performances opérationnelles
              </p>
            </div>

            {/* Loading Meter and Progress Messages */}
            <div className="w-80 space-y-3 pt-6">
              <div className="flex justify-between items-center text-[10px] font-mono font-bold">
                <span className="text-slate-400 uppercase tracking-wider">Chargement</span>
                <span className="text-[#00C2FF]">{progress}%</span>
              </div>
              <div className="h-1.5 w-full bg-slate-950 border border-slate-800 rounded-full overflow-hidden p-0.5">
                <motion.div 
                  className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 rounded-full shadow-[0_0_8px_rgba(6,182,212,0.5)]"
                  animate={{ width: `${progress}%` }}
                  transition={{ ease: "easeOut" }}
                />
              </div>
              <AnimatePresence mode="wait">
                <motion.p 
                  key={step}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.2 }}
                  className="text-[10px] font-mono font-semibold text-slate-400 italic text-center h-4"
                >
                  {loadingSteps[step]}
                </motion.p>
              </AnimatePresence>
            </div>
          </motion.div>
        ) : (
          // PHASE 2: DATA FLOW WORKFLOW ANIMATION
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col items-center space-y-8 w-full"
          >
            <div className="text-center space-y-1">
              <span className="text-[10px] font-mono font-black text-amber-500 uppercase tracking-widest">
                Modélisation Decision Intelligence
              </span>
              <h2 className="text-lg font-bold text-white">Flux Digital de Valorisation</h2>
            </div>

            {/* Step flow timeline */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 w-full max-w-3xl px-4">
              {dataFlowSteps.map((fStep, index) => {
                const Icon = fStep.icon;
                const isPassed = index <= activeFlowIndex;
                const isActive = index === activeFlowIndex;

                return (
                  <div 
                    key={index} 
                    className={`relative p-4 rounded-2xl border transition-all duration-500 text-left ${
                      isActive 
                        ? 'bg-slate-900 border-indigo-500/50 shadow-lg shadow-indigo-500/10' 
                        : isPassed 
                        ? 'bg-slate-950/60 border-slate-800/80 opacity-80' 
                        : 'border-slate-900 opacity-20'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-xl bg-slate-950 ${isActive ? 'ring-2 ring-indigo-500/30' : ''}`}>
                        <Icon className={`w-5 h-5 ${isPassed ? fStep.color : 'text-slate-600'}`} />
                      </div>
                      <span className="text-[10px] font-mono font-black text-slate-500 uppercase">
                        {`0${index + 1}`}
                      </span>
                    </div>

                    <h3 className="text-xs font-black text-white mt-3 font-sans">
                      {fStep.label}
                    </h3>
                    <p className="text-[10px] text-slate-400 mt-1 leading-relaxed font-semibold">
                      {fStep.desc}
                    </p>

                    {/* Simple Connector lines for desktop */}
                    {index < 3 && (
                      <div className="hidden md:block absolute right-[-10px] top-1/2 -translate-y-1/2 z-20">
                        <ChevronRight className={`w-4 h-4 ${isPassed ? 'text-indigo-400 animate-pulse' : 'text-slate-800'}`} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Flow status message */}
            <p className="text-xs text-slate-500 font-mono tracking-wide animate-pulse">
              Redirection automatique vers le cockpit stratégique...
            </p>
          </motion.div>
        )}

      </div>
    </div>
  );
};


// Main Vision Module with Slide Deck & Bento Hub
export const VisionModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'slides' | 'bi_hub' | 'architecture'>('slides');
  const [currentSlide, setCurrentSlide] = useState<number>(0);
  const [replayIntro, setReplayIntro] = useState<boolean>(false);

  // Replay splash trigger
  if (replayIntro) {
    return <SplashScreen onComplete={() => setReplayIntro(false)} />;
  }

  // 10 Corporate Slides matching pages requested
  const slides = [
    {
      page: 1,
      title: "OPS CONTROL",
      subtitle: "Operational Control System",
      badge: "BIENVENUE",
      quote: "Une plateforme digitale conçue pour transformer les données opérationnelles en décisions stratégiques.",
      desc: "OPS CONTROL s'impose comme le centre de contrôle et d'analyse par excellence pour superviser de manière rigoureuse les performances de vos agences et succursales.",
      bullets: [
        "Fiabilité absolue des données consolidées en direct",
        "Suivi optimal des performances comptables et humaines",
        "Rapports de synthèse prêts pour les comités d'administration"
      ],
      color: "from-blue-900/40 to-slate-950",
      accent: "#00C2FF"
    },
    {
      page: 2,
      title: "Vision & Aide à la Décision",
      subtitle: "Piloter par les Données Fiables",
      badge: "VALEUR STRATÉGIQUE",
      quote: "Prendre des décisions éclairées basées sur la réalité du terrain",
      desc: "OPS CONTROL permet aux responsables opérationnels de suivre les performances, d'analyser l'évolution des dettes, de mesurer la présence terrain, et d'identifier rapidement les écarts.",
      bullets: [
        "Identification proactive des dérives financières",
        "Visibilité complète sur le livre de caisse de chaque agence",
        "Maîtrise complète des risques financiers et humains"
      ],
      color: "from-indigo-900/40 to-slate-950",
      accent: "#EAB308"
    },
    {
      page: 3,
      title: "Pilier 01 : Performance Interne",
      subtitle: "Suivi du fonctionnement interne des Agences",
      badge: "PILIER 01",
      quote: "Une analyse continue de l'intégrité financière quotidienne",
      desc: "Ce pilier garantit un suivi précis de l'exactitude de la caisse et de la conformité des opérations au sein de vos 22 agences actives.",
      bullets: [
        "Livre de caisse (théorique vs physique réel)",
        "Dettes d'agences documentées et historisées",
        "Suivi rigoureux des mauvais billets et des prestations Spin & Win"
      ],
      color: "from-[#1e1b4b] to-slate-950",
      accent: "#3B82F6"
    },
    {
      page: 4,
      title: "Pilier 02 : Évolution des Dettes",
      subtitle: "Contrôle & Maîtrise des encours",
      badge: "PILIER 02",
      quote: "Limiter l'exposition aux risques de créances agences",
      desc: "Ce pilier surveille l'évolution globale et individuelle des dettes des gérants pour optimiser les taux de recouvrement.",
      bullets: [
        "Suivi analytique des augmentations et des diminutions",
        "Analyse de stabilité et tendances des encours",
        "Calcul automatique des ratios de couverture par agence"
      ],
      color: "from-purple-950/40 to-slate-950",
      accent: "#10B981"
    },
    {
      page: 5,
      title: "Pilier 03 : Performance Terrain",
      subtitle: "Présence, Assiduité et Mobilisation",
      badge: "PILIER 03",
      quote: "Garantir une couverture opérationnelle sans faille",
      desc: "Le troisième pilier mesure l'implication, le taux de présence des effectifs et l'assiduité sur le terrain via des émoticônes et des rapports quotidiens.",
      bullets: [
        "Ratios de présence et suivi des absences",
        "Classement automatique d'assiduité des gérants",
        "Accompagnement opérationnel ciblé des équipes de terrain"
      ],
      color: "from-[#172554] to-slate-950",
      accent: "#EAB308"
    },
    {
      page: 6,
      title: "Cockpit Direction",
      subtitle: "Expérience Décisionnelle Optimale",
      badge: "PILOTAGE DE DIRECTION",
      quote: "Une vision claire et synthétique en moins de 3 secondes",
      desc: "L'interface a été restructurée pour alléger la charge cognitive du Directeur des Opérations avec des cartes KPI premium, des filtres modernes, et des animations fluides.",
      bullets: [
        "Cartes KPI premium pour un aperçu stratégique instantané",
        "Alertes visuelles en cas d'anomalies critiques",
        "Indicateurs de couleur pour guider l'analyse de premier niveau"
      ],
      color: "from-[#111827] to-slate-950",
      accent: "#F59E0B"
    },
    {
      page: 7,
      title: "Approche Business Intelligence",
      subtitle: "SaaS Premium & Analyse Continue",
      badge: "TECHNOLOGIE",
      quote: "De la donnée brute vers l'intelligence opérationnelle pure",
      desc: "Chaque information stockée contribue à modéliser un cockpit de contrôle infaillible et interactif pour la Direction.",
      bullets: [
        "Surveillance en continu sans délai de consolidation",
        "Anticipation proactive des dérapages de trésorerie",
        "Amélioration des comportements des équipes grâce aux audits"
      ],
      color: "from-emerald-950/40 to-slate-950",
      accent: "#10B981"
    },
    {
      page: 8,
      title: "Design & Expérience Premium",
      subtitle: "Technologie, Confiance et Rigueur",
      badge: "CHARTE ARTISTIQUE",
      quote: "Une interface de niveau international pour de la Business Intelligence",
      desc: "Le mariage d'un bleu profond technologique, de gris et de noirs professionnels, et d'une touche d'or discret incarne l'excellence stratégique.",
      bullets: [
        "Bleu Royal : Symbole de rigueur technologique et de contrôle",
        "Noir Anthracite : Symbole d'élégance et de professionnalisme",
        "Or discret : Symbole d'excellence et de valeur décisionnelle"
      ],
      color: "from-[#1e1b4b]/60 to-slate-950",
      accent: "#EAB308"
    },
    {
      page: 9,
      title: "Impact Opérationnel",
      subtitle: "Des Résultats Immédiats & Concrets",
      badge: "MESURE DES EFFETS",
      quote: "Une solution pour cultiver la rigueur à tous les niveaux",
      desc: "OPS CONTROL n'est pas qu'un outil de saisie de caisse, c'est un levier de transparence qui responsabilise les gérants terrain.",
      bullets: [
        "Réduction significative des écarts de caisse non résolus",
        "Responsabilisation immédiate grâce aux classements d'assiduité",
        "Rapports automatiques pour simplifier les audits financiers"
      ],
      color: "from-cyan-950/40 to-slate-950",
      accent: "#00C2FF"
    },
    {
      page: 10,
      title: "OPS CONTROL v2.0",
      subtitle: "Operational Control System",
      badge: "CONCLUSION",
      quote: "« Les données deviennent indicateurs. Les indicateurs guident les décisions. Les décisions créent la performance. »",
      desc: "OPS CONTROL est le partenaire technologique indispensable de la direction moderne pour piloter la croissance et limiter les risques opérationnels.",
      bullets: [
        "Données de confiance consolidées en temps réel",
        "Visualisations de haut niveau adaptées à la Direction",
        "Powered by BM Digitale Agency"
      ],
      color: "from-[#172554] to-slate-950",
      accent: "#00C2FF"
    }
  ];

  const handleNextSlide = () => {
    setCurrentSlide(prev => (prev < slides.length - 1 ? prev + 1 : 0));
  };

  const handlePrevSlide = () => {
    setCurrentSlide(prev => (prev > 0 ? prev - 1 : slides.length - 1));
  };

  return (
    <div className="space-y-6" id="sbms-vision-module">
      
      {/* Module Title Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-[#0B132B] to-[#1e1b4b] border border-slate-800 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-indigo-500/10 rounded-full blur-3xl -mr-12 -mt-12"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] bg-yellow-500/20 text-[#EAB308] border border-yellow-500/30 font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                Prestige & Innovation
              </span>
              <span className="text-[9px] bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                BM DIGITALE AGENCY
              </span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white mt-1.5 font-sans">
              Vision & ADN OPS CONTROL
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl font-medium">
              Présentation interactive des ambitions stratégiques, de l'architecture technologique et des valeurs cardinales portées par la plateforme OPS CONTROL.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 shrink-0">
            <button
              onClick={() => setActiveTab('slides')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === 'slides' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              <Tv className="w-3.5 h-3.5" />
              Présentation Executive
            </button>
            <button
              onClick={() => setActiveTab('bi_hub')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === 'bi_hub' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              <Award className="w-3.5 h-3.5" />
              Piliers et Objectifs
            </button>
            <button
              onClick={() => setActiveTab('architecture')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${activeTab === 'architecture' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              <Layers className="w-3.5 h-3.5" />
              Moteur Analytique
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'slides' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Interactive Slide Deck Reader */}
          <div className="lg:col-span-8 flex flex-col justify-between bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-8 relative overflow-hidden shadow-2xl min-h-[480px]">
            {/* Color accent background blob */}
            <div 
              className="absolute top-0 right-0 w-[400px] h-[400px] rounded-full blur-[140px] opacity-10 -mr-20 -mt-20 transition-all duration-700" 
              style={{ backgroundColor: slides[currentSlide].accent }}
            />
            
            {/* Slide Header Info */}
            <div className="relative z-10 flex items-center justify-between">
              <span className="text-[10px] font-mono font-black text-slate-500 uppercase tracking-widest">
                Page {slides[currentSlide].page} / {slides.length}
              </span>
              <span 
                className="text-[9px] font-mono font-black px-2.5 py-1 rounded-full border"
                style={{ 
                  color: slides[currentSlide].accent, 
                  borderColor: `${slides[currentSlide].accent}33`,
                  backgroundColor: `${slides[currentSlide].accent}11`
                }}
              >
                {slides[currentSlide].badge}
              </span>
            </div>

            {/* Slide Core Content */}
            <div className="relative z-10 my-8 space-y-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSlide}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-4"
                >
                  <div className="space-y-1">
                    <span className="text-xs font-mono text-slate-400 font-bold uppercase tracking-wider block">
                      {slides[currentSlide].subtitle}
                    </span>
                    <h3 className="text-3xl font-black text-white tracking-tight font-sans">
                      {slides[currentSlide].title}
                    </h3>
                  </div>

                  <p 
                    className="text-sm font-semibold border-l-4 pl-4 font-sans leading-relaxed py-1"
                    style={{ borderColor: slides[currentSlide].accent, color: slides[currentSlide].page === 10 ? '#EAB308' : '#F8FAFC' }}
                  >
                    {slides[currentSlide].quote}
                  </p>

                  <p className="text-xs text-slate-400 leading-relaxed max-w-2xl font-medium">
                    {slides[currentSlide].desc}
                  </p>

                  {/* Highlight Bullets */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-4">
                    {slides[currentSlide].bullets.map((bullet, idx) => (
                      <div key={idx} className="p-3.5 bg-slate-950/60 border border-slate-850 rounded-xl space-y-1">
                        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase">Axe {idx + 1}</span>
                        <p className="text-[11px] text-slate-300 font-semibold leading-relaxed">{bullet}</p>
                      </div>
                    ))}
                  </div>

                </motion.div>
              </AnimatePresence>
            </div>

            {/* Slide Controls */}
            <div className="relative z-10 flex items-center justify-between border-t border-slate-850 pt-4">
              <button
                onClick={() => setReplayIntro(true)}
                className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 rounded-xl text-xs font-bold text-[#00C2FF] hover:border-[#00C2FF]/30 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-yellow-500" />
                Rejouer la Cinématique Splash
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrevSlide}
                  className="p-2.5 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                {/* Progress Indicators */}
                <div className="flex items-center gap-1 px-3">
                  {slides.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentSlide(i)}
                      className="w-2 h-2 rounded-full transition-all cursor-pointer"
                      style={{ 
                        backgroundColor: i === currentSlide ? slides[currentSlide].accent : '#1e293b',
                        transform: i === currentSlide ? 'scale(1.2)' : 'none'
                      }}
                    />
                  ))}
                </div>

                <button
                  onClick={handleNextSlide}
                  className="p-2.5 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl text-[#00C2FF] hover:text-white transition-all cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

          </div>

          {/* Quick Navigator Sidebar (Slide titles list) */}
          <div className="lg:col-span-4 bg-[#111827] border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
            <div className="space-y-4">
              <div className="border-b border-slate-800 pb-3">
                <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-400" />
                  Table des Matières Executive
                </h4>
              </div>

              <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                {slides.map((s, index) => (
                  <button
                    key={s.page}
                    onClick={() => setCurrentSlide(index)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                      index === currentSlide 
                        ? 'bg-slate-900 text-white border-l-4 border-[#00C2FF]' 
                        : 'text-slate-400 hover:text-white hover:bg-slate-900/40'
                    }`}
                  >
                    <span className="truncate">{s.page}. {s.title}</span>
                    <span className="text-[9px] font-mono font-semibold text-slate-500">
                      Slide {s.page}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/60 mt-4">
              <div className="p-3.5 bg-yellow-500/10 border border-yellow-500/20 rounded-xl flex gap-3 items-start">
                <Award className="w-4 h-4 text-[#EAB308] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="text-[10px] font-mono font-black text-[#EAB308] uppercase block">
                    Prestige Garanti
                  </span>
                  <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">
                    Ce module présente au Directeur des Opérations les clés de voute de la rigueur opérationnelle exigée.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'bi_hub' && (
        <div className="space-y-6">
          {/* Slogan */}
          <div className="bg-slate-950/60 border border-slate-850 p-6 rounded-2xl text-center space-y-1.5">
            <span className="text-[10px] font-mono font-black text-cyan-400 uppercase tracking-widest">Vision Centrale</span>
            <h3 className="text-xl font-black text-white italic">« Les données deviennent des leviers de performance. »</h3>
            <p className="text-xs text-slate-500 font-medium">Chaque gérant d'agence alimente un hub d'intelligence d'affaires qui consolide instantanément la vision managériale.</p>
          </div>

          {/* The 3 Pillars Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Pillar 1 */}
            <div className="bg-[#111827] border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[300px]">
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div className="p-3 bg-blue-950/50 border border-blue-900/50 rounded-2xl text-[#00C2FF]">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-mono font-black text-slate-500">PILIER 01</span>
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-black text-white font-sans">Performance Interne des Agences</h4>
                  <p className="text-xs text-slate-400 font-semibold">Suivi complet de l'exactitude de la caisse et intégrité financière quotidienne.</p>
                </div>
                <div className="space-y-2 border-t border-slate-800/80 pt-3">
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Livre</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Dettes</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Mauvais billets</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Spin & Win</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Physique Réel</span>
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-mono text-[#00C2FF] font-bold mt-4 block">SURVEILLANCE FINANCIÈRE</span>
            </div>

            {/* Pillar 2 */}
            <div className="bg-[#111827] border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[300px]">
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div className="p-3 bg-indigo-950/50 border border-indigo-900/50 rounded-2xl text-indigo-400">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-mono font-black text-slate-500">PILIER 02</span>
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-black text-white font-sans">Contrôle Évolution des Dettes</h4>
                  <p className="text-xs text-slate-400 font-semibold">Contrôle analytique complet des écarts de caisse, augmentations et remboursements.</p>
                </div>
                <div className="space-y-2 border-t border-slate-800/80 pt-3">
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Augmentation</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Diminution</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Stabilité</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Tendances</span>
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-mono text-indigo-400 font-bold mt-4 block">MAÎTRISE DES RISQUES</span>
            </div>

            {/* Pillar 3 */}
            <div className="bg-[#111827] border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[300px]">
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div className="p-3 bg-yellow-950/40 border border-yellow-900/40 rounded-2xl text-[#EAB308]">
                    <Activity className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-mono font-black text-slate-500">PILIER 03</span>
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-black text-white font-sans">Performance Terrain</h4>
                  <p className="text-xs text-slate-400 font-semibold">Mesure et analyse de la mobilisation, de l'assiduité et des rapports d'activité.</p>
                </div>
                <div className="space-y-2 border-t border-slate-800/80 pt-3">
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#EAB308]" />
                    <span>Présence</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#EAB308]" />
                    <span>Absences</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#EAB308]" />
                    <span>Classement</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#EAB308]" />
                    <span>Accompagnement opérationnel</span>
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-mono text-[#EAB308] font-bold mt-4 block">EFFICACITÉ HUMAINE</span>
            </div>

          </div>

          {/* Value proposition / Business intelligence impact */}
          <div className="bg-[#111827] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h4 className="text-sm font-black text-white uppercase tracking-wider font-sans border-b border-slate-800 pb-3">Surveillance Proactive & Analyse continue</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <p className="text-slate-300 font-semibold">✓ La surveillance continue permet à la Direction des Opérations de repérer instantanément tout déséquilibre financier avant qu'il ne s'amplifie.</p>
                <p className="text-slate-300 font-semibold">✓ L'anticipation des anomalies de caisse grâce au module de validation intelligent évite des fraudes ou des erreurs de saisie.</p>
              </div>
              <div className="space-y-2">
                <p className="text-slate-300 font-semibold">✓ L'amélioration de la rigueur terrain est mesurée par un classement dynamique récompensant les agences les plus performantes.</p>
                <p className="text-slate-300 font-semibold">✓ L'orientation immédiate des actions correctives est facilitée par des indicateurs clairs de caisse, de dette, et de logistique.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'architecture' && (
        <div className="bg-[#111827] border border-slate-800 rounded-3xl p-8 shadow-xl space-y-8">
          
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-[10px] font-mono font-black text-cyan-400 uppercase tracking-widest">
              L'Épine Dorsale Technologique
            </span>
            <h3 className="text-lg font-black text-white">De la Saisie Brute à la Vision Directionnelle</h3>
            <p className="text-xs text-slate-400 font-medium">L'architecture d'OPS CONTROL s'appuie sur une structure en trois blocs interdépendants et synchronisés en temps réel.</p>
          </div>

          {/* Interactive circular/linear flow with CSS anims */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-12 relative max-w-4xl mx-auto">
            
            {/* Card 1 */}
            <div className="w-full md:w-64 bg-slate-950 border border-slate-850 rounded-2xl p-5 text-center space-y-3 relative z-10 hover:border-cyan-500/30 transition-all">
              <div className="w-12 h-12 bg-cyan-950/50 border border-cyan-900/40 rounded-full flex items-center justify-center text-[#00C2FF] mx-auto text-sm font-black font-mono shadow-[0_0_15px_rgba(6,182,212,0.15)]">
                01
              </div>
              <h4 className="text-xs font-black text-white uppercase tracking-wider">Collecte terrain</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed font-semibold">
                Saisie quotidienne simplifiée et sécurisée de l'activité financière et opérationnelle par les gérants.
              </p>
            </div>

            {/* Interactive Vector Line/Arrow */}
            <div className="hidden md:flex flex-col items-center">
              <div className="h-0.5 w-16 bg-gradient-to-r from-cyan-500 to-indigo-500 relative">
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
              </div>
            </div>

            {/* Card 2 */}
            <div className="w-full md:w-64 bg-slate-950 border border-slate-850 rounded-2xl p-5 text-center space-y-3 relative z-10 hover:border-indigo-500/30 transition-all">
              <div className="w-12 h-12 bg-indigo-950/50 border border-indigo-900/40 rounded-full flex items-center justify-center text-indigo-400 mx-auto text-sm font-black font-mono shadow-[0_0_15px_rgba(99,102,241,0.15)]">
                02
              </div>
              <h4 className="text-xs font-black text-white uppercase tracking-wider">Calcul & Synthèse</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed font-semibold">
                Consolidations instantanées, comparaison sectorielle, traitement des dettes et classement automatique des agences.
              </p>
            </div>

            {/* Interactive Vector Line/Arrow */}
            <div className="hidden md:flex flex-col items-center">
              <div className="h-0.5 w-16 bg-gradient-to-r from-indigo-500 to-yellow-500 relative">
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-yellow-400 animate-ping" />
              </div>
            </div>

            {/* Card 3 */}
            <div className="w-full md:w-64 bg-slate-950 border border-slate-850 rounded-2xl p-5 text-center space-y-3 relative z-10 hover:border-yellow-500/30 transition-all">
              <div className="w-12 h-12 bg-yellow-950/40 border border-yellow-900/40 rounded-full flex items-center justify-center text-[#EAB308] mx-auto text-sm font-black font-mono shadow-[0_0_15px_rgba(234,179,8,0.15)]">
                03
              </div>
              <h4 className="text-xs font-black text-white uppercase tracking-wider">Cockpit Direction</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed font-semibold">
                Tableaux de bord d'aide à la décision stratégique pour orienter les investissements et limiter les risques.
              </p>
            </div>

          </div>

          <div className="bg-slate-950 border border-slate-850 rounded-2xl p-5 space-y-3">
            <h4 className="text-xs font-black text-slate-300 uppercase tracking-wider">Impacts Mesurables pour le Directeur des Opérations :</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[11px] text-slate-400 font-semibold leading-relaxed">
              <div className="space-y-1">
                <span className="text-[#00C2FF] font-black block">Transparence Totale :</span>
                <p>La fin des rapports oraux biaisés ou des délais de transmission papier. Les données sont inscrites directement dans le système centralisé.</p>
              </div>
              <div className="space-y-1">
                <span className="text-indigo-400 font-black block">Analyse Instantanée :</span>
                <p>Évaluation de l'efficacité d'une agence en comparaison directe avec les 21 autres agences du réseau à travers un filtre multicritères.</p>
              </div>
              <div className="space-y-1">
                <span className="text-yellow-500 font-black block">Prise de Décision Éclairée :</span>
                <p>Rapports consolidés d'évolution des dettes et de trésorerie prêts à être présentés lors des conseils d'administration stratégiques.</p>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
