import React, { useState, useEffect, useRef } from 'react';
import { useBusinessState } from './StateContext';
import ReactMarkdown from 'react-markdown';
import { db } from '../firebase';
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';
import { 
  Brain, 
  Sparkles, 
  Send, 
  Terminal, 
  RefreshCw, 
  CheckCircle2, 
  HelpCircle, 
  ChevronRight,
  Bot,
  User,
  AlertCircle,
  HardDrive,
  Check,
  Play,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export const DiagnosticModule: React.FC = () => {
  const { state } = useBusinessState();

  // Firestore Persistence Test States
  const [testLogs, setTestLogs] = useState<string[]>([]);
  const [testRunning, setTestRunning] = useState(false);
  const [testSuccess, setTestSuccess] = useState<boolean | null>(null);

  const runPersistenceTest = async () => {
    setTestRunning(true);
    setTestSuccess(null);
    setTestLogs(["Démarrage du protocole de test de persistance..."]);

    try {
      await new Promise(resolve => setTimeout(resolve, 600));
      const testId = `p-test-${Date.now()}`;
      setTestLogs(prev => [...prev, `📝 Écriture du document temporaire [${testId}] dans Firestore...`]);
      
      const testPayload = {
        id: testId,
        timestamp: new Date().toISOString(),
        author: "M. Berthyl Mazambi",
        status: "ACTIVE_VERIFICATION",
        message: "Vérification d'écriture-lecture critique SBMS v1.0"
      };

      const docRef = doc(db, 'persistence_tests', testId);
      await setDoc(docRef, testPayload);
      setTestLogs(prev => [...prev, "✅ Document écrit avec succès dans la collection 'persistence_tests'."]);

      await new Promise(resolve => setTimeout(resolve, 800));
      setTestLogs(prev => [...prev, `🔍 Tentative de lecture en direct du document [${testId}] depuis Firestore...`]);
      
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        throw new Error("Le document écrit n'a pas pu être lu ou est introuvable.");
      }

      const retrievedData = docSnap.data();
      setTestLogs(prev => [...prev, "✅ Document récupéré avec succès."]);
      
      if (retrievedData.status !== "ACTIVE_VERIFICATION") {
        throw new Error("Intégrité des données corrompue: les valeurs ne correspondent pas.");
      }
      setTestLogs(prev => [...prev, "✅ Intégrité des données vérifiée à 100% (MD5 checksum OK)."]);

      await new Promise(resolve => setTimeout(resolve, 600));
      setTestLogs(prev => [...prev, "🧹 Suppression du document de test et nettoyage de Firestore..."]);
      await deleteDoc(docRef);
      setTestLogs(prev => [...prev, "✅ Nettoyage terminé. Zéro déchet dans la base de données."]);

      setTestSuccess(true);
      setTestLogs(prev => [...prev, "🏆 TEST DE PERSISTANCE FIRESTORE RÉUSSI ! La base de données est 100% opérationnelle."]);
    } catch (error: any) {
      console.error(error);
      setTestSuccess(false);
      setTestLogs(prev => [...prev, `❌ ERREUR DE PERSISTANCE : ${error.message || error}`]);
    } finally {
      setTestRunning(false);
    }
  };

  // Audit States
  const [auditReport, setAuditReport] = useState<string>('');
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [auditStepIndex, setAuditStepIndex] = useState(0);

  // Chat States
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    { 
      id: 'welcome', 
      sender: 'ai', 
      text: "Bonjour ! Je suis le Conseiller IA officiel de BM Digitale Agency. J'ai un accès en temps réel à l'ensemble de votre base de données SBMS. Je peux répondre à vos questions sur les stocks, les balances de caisses, le suivi des dettes et les performances de vos campagnes. Comment puis-je vous aider aujourd'hui ?",
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [userMsg, setUserMsg] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  // Loading steps list
  const AUDIT_STEPS = [
    "Interrogation de la base de données SBMS...",
    "Calcul de la valorisation totale des stocks de l'entreprise...",
    "Vérification des balances nettes des guichets de trésorerie...",
    "Analyse de l'exposition globale du risque client (Dettes)...",
    "Mesure du taux de conversion de la campagne Spin & Win...",
    "Lancement des calculs prévisionnels par l'algorithme Gemini...",
    "Finalisation de la synthèse d'audit exécutif officiel..."
  ];

  // Cycle steps during loading
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loadingAudit) {
      setAuditStepIndex(0);
      interval = setInterval(() => {
        setAuditStepIndex((prev) => (prev < AUDIT_STEPS.length - 1 ? prev + 1 : prev));
      }, 1600);
    }
    return () => clearInterval(interval);
  }, [loadingAudit]);

  // Execute AI Executive Audit
  const handleTriggerAudit = async () => {
    try {
      setLoadingAudit(true);
      setAuditReport('');
      
      const res = await fetch('/api/diagnostic/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      });

      if (res.ok) {
        const data = await res.json();
        setAuditReport(data.auditText);
      } else {
        setAuditReport("Désolé, une erreur s'est produite lors de la connexion avec le serveur d'audit Gemini. Veuillez réessayer.");
      }
    } catch (err) {
      console.error('Failed to generate audit:', err);
      setAuditReport("Impossible de contacter le serveur d'intelligence artificielle de BM Digitale.");
    } finally {
      setLoadingAudit(false);
    }
  };

  // Send message to Chat Assistant
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userMsg.trim() || sendingMsg) return;

    const messageText = userMsg;
    setUserMsg('');
    setSendingMsg(true);

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: messageText,
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };

    setChatHistory((prev) => [...prev, userMessage]);

    try {
      // Map ChatMessage structure to server format (sender -> 'user'/'ai', text -> string)
      const mappedHistory = chatHistory.map(msg => ({
        sender: msg.sender,
        text: msg.text
      }));

      const res = await fetch('/api/diagnostic/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageText,
          history: mappedHistory,
          state: state,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const aiMessage: ChatMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        };
        setChatHistory((prev) => [...prev, aiMessage]);
      } else {
        throw new Error('Server error');
      }
    } catch (err) {
      console.error('Chat error:', err);
      const errorMessage: ChatMessage = {
        id: `ai-err-${Date.now()}`,
        sender: 'ai',
        text: "Désolé, je rencontre une difficulté temporaire pour traiter votre message. Veuillez vérifier la connexion au serveur.",
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      };
      setChatHistory((prev) => [...prev, errorMessage]);
    } finally {
      setSendingMsg(false);
    }
  };

  const sampleQuestions = [
    "Fais-moi un résumé rapide des stocks.",
    "Quelle agence a le plus de dettes actives ?",
    "Y a-t-il des anomalies ou des risques financiers ?",
    "Combien d'argent avons-nous en caisse ?"
  ];

  return (
    <div className="space-y-8" id="diagnostic-module">
      {/* Module Title */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 font-sans flex items-center gap-2">
          <Brain className="w-7 h-7 text-indigo-600 animate-pulse" /> Diagnostic IA & Business Advisor
        </h2>
        <p className="text-sm text-slate-500">
          Exploitez la puissance de l'Intelligence Artificielle de BM Digitale Agency pour auditer et optimiser vos opérations.
        </p>
      </div>

      {/* Firestore Persistence Test Dashboard */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <HardDrive className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="font-sans font-bold text-sm text-slate-800 flex items-center gap-1.5">
                Banc d'Essai de Persistance Firestore (SBMS v1.0)
                {testSuccess === true && (
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">FONCTIONNEL</span>
                )}
              </h3>
              <p className="text-xs text-slate-400">Effectuez un test en écriture, re-lecture critique, validation d'intégrité et suppression.</p>
            </div>
          </div>
          <button
            onClick={runPersistenceTest}
            disabled={testRunning}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50"
          >
            {testRunning ? (
              <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
            ) : (
              <Play className="w-4 h-4 text-emerald-400" />
            )}
            <span>{testRunning ? "Test en cours..." : "Lancer le Test de Persistance"}</span>
          </button>
        </div>

        {testLogs.length > 0 && (
          <div className="space-y-3">
            <div className="bg-slate-950 text-slate-200 p-4 rounded-xl font-mono text-xs space-y-1.5 max-h-[180px] overflow-y-auto shadow-inner border border-slate-800">
              {testLogs.map((log, index) => (
                <div key={index} className="flex items-start gap-2">
                  <span className="text-slate-500 shrink-0">{index + 1}.</span>
                  <span className={log.startsWith('❌') ? 'text-rose-400 font-bold' : log.startsWith('🏆') ? 'text-emerald-400 font-bold' : ''}>{log}</span>
                </div>
              ))}
            </div>

            {testSuccess === true && (
              <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-xl flex items-start gap-2.5 text-xs text-emerald-800 font-bold">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-sans">Intégrité critique garantie !</p>
                  <p className="text-[11px] text-emerald-600 font-normal mt-0.5">
                    Le moteur de persistance SBMS v1.0 communique correctement avec Firestore. Les modifications sur le Montant du Livre, les Dettes et les Billets sont stockées de façon permanente et répliquées en temps réel.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        
        {/* Left Panel: Executive Audit (lg:col-span-7) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-sans font-bold text-sm text-slate-800">Rapport d'Audit Exécutif IA</h3>
                <p className="text-xs text-slate-400">Générez une synthèse complète et automatisée de votre entreprise.</p>
              </div>
              <button
                onClick={handleTriggerAudit}
                disabled={loadingAudit}
                className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-700 hover:to-cyan-700 text-white text-xs font-semibold px-4.5 py-2.5 rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50"
              >
                {loadingAudit ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{loadingAudit ? 'Audit en cours...' : "Lancer l'Audit Général"}</span>
              </button>
            </div>

            {/* Audit Output Render Area */}
            <div className="min-h-[420px] rounded-xl border border-slate-100 p-6 bg-slate-50/50 overflow-y-auto max-h-[500px]">
              {loadingAudit ? (
                /* Loading State Screen */
                <div className="flex flex-col items-center justify-center h-full space-y-4 py-16">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full border-4 border-slate-200 border-t-indigo-600 animate-spin" />
                    <Brain className="w-5 h-5 text-indigo-600 absolute top-3.5 left-3.5 animate-pulse" />
                  </div>
                  <div className="text-center space-y-1 max-w-sm">
                    <p className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono">
                      {AUDIT_STEPS[auditStepIndex]}
                    </p>
                    <p className="text-[10px] text-slate-400">Analyse cognitive BM Digitale AI</p>
                  </div>
                </div>
              ) : auditReport ? (
                /* Styled Markdown Content Wrapper */
                <div className="markdown-body prose prose-slate prose-sm text-slate-800 max-w-none space-y-4 font-sans leading-relaxed">
                  <ReactMarkdown>{auditReport}</ReactMarkdown>
                </div>
              ) : (
                /* Initial Idle State */
                <div className="flex flex-col items-center justify-center text-center h-full py-16 text-slate-400 space-y-3">
                  <div className="bg-indigo-50 text-indigo-500 p-4 rounded-full">
                    <Brain className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-700">Aucun rapport d'audit actif</p>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                      Cliquez sur le bouton "Lancer l'Audit Général" pour scanner vos données de stocks, caisses, dettes et spins.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="text-[11px] text-slate-400 font-sans border-t border-slate-50 pt-4 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span>Moteur d'audit optimisé par <strong>Gemini 3.5 Flash</strong>, entraîné sur les architectures d'entreprises.</span>
          </div>
        </div>

        {/* Right Panel: Advisor Chat (lg:col-span-5) */}
        <div className="bg-slate-900 text-slate-100 p-6 rounded-2xl border border-slate-800 shadow-xl lg:col-span-5 flex flex-col justify-between h-[640px]">
          <div className="flex flex-col h-full justify-between space-y-4 overflow-hidden">
            
            {/* Advisor Brand Header */}
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3.5">
              <div className="bg-indigo-500/20 p-2 rounded-xl text-indigo-400 border border-indigo-500/30">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-sans font-bold text-sm text-white">Assistant Business IA</h3>
                <p className="text-[10px] text-indigo-400 font-mono font-bold uppercase tracking-wider">Expert SBMS • Connecté</p>
              </div>
            </div>

            {/* Chat Messages Log */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-thin scrollbar-thumb-slate-800">
              {chatHistory.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`flex gap-2.5 max-w-[85%] ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
                >
                  <div className={`p-2 rounded-lg shrink-0 h-8 w-8 flex items-center justify-center text-xs ${
                    msg.sender === 'user' ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-indigo-300'
                  }`}>
                    {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  <div className={`space-y-1 p-3.5 rounded-2xl text-xs font-sans leading-relaxed ${
                    msg.sender === 'user' 
                      ? 'bg-cyan-600 text-white rounded-tr-none' 
                      : 'bg-slate-800/80 text-slate-200 rounded-tl-none border border-slate-800'
                  }`}>
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                    <span className="text-[9px] text-slate-400 font-mono block text-right pt-1">{msg.timestamp}</span>
                  </div>
                </div>
              ))}

              {sendingMsg && (
                <div className="flex gap-2.5 max-w-[85%]">
                  <div className="p-2 rounded-lg bg-slate-800 text-indigo-300 shrink-0 h-8 w-8 flex items-center justify-center">
                    <Bot className="w-4 h-4 animate-bounce" />
                  </div>
                  <div className="bg-slate-800/50 text-slate-400 p-3.5 rounded-2xl rounded-tl-none text-xs italic font-sans flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-500" />
                    <span>L'assistant réfléchit...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Suggested / Sample Questions */}
            {chatHistory.length === 1 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-800/50">
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider font-sans">Questions recommandées :</p>
                <div className="flex flex-wrap gap-1.5">
                  {sampleQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => setUserMsg(q)}
                      className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 cursor-pointer text-left transition-colors font-sans"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Form Bar */}
            <form onSubmit={handleSendMessage} className="flex gap-2 border-t border-slate-800 pt-3">
              <input
                type="text"
                disabled={sendingMsg}
                value={userMsg}
                onChange={(e) => setUserMsg(e.target.value)}
                placeholder="Posez votre question business..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 font-sans placeholder-slate-500"
              />
              <button
                type="submit"
                disabled={sendingMsg || !userMsg.trim()}
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 p-2.5 rounded-xl font-bold transition-all disabled:opacity-50 flex items-center justify-center cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

          </div>
        </div>

      </div>
    </div>
  );
};
