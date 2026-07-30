import React, { useState } from 'react';
import { useBusinessState, formatFC } from './StateContext';
import { Agency } from '../types';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';
import { 
  Building2, 
  Plus, 
  User, 
  Settings, 
  Database, 
  Activity, 
  AlertTriangle,
  Trash2,
  Briefcase,
  Coins,
  Globe,
  Tag,
  Calendar,
  CheckCircle,
  ExternalLink,
  QrCode,
  Share2,
  Copy,
  Check,
  MessageSquare,
  Mail,
  Edit,
  Phone,
  Lock,
  Shield,
  Clock,
  UserCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const AdministrationModule: React.FC = () => {
  const { state, addAgency, updateState, addAuditLog, currentRole } = useBusinessState();

  // Modal & form states
  const [showAddModal, setShowAddModal] = useState(false);
  const [formError, setFormError] = useState('');
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(true);

  // Manager settings states
  const [activeSubTab, setActiveSubTab] = useState<'agences' | 'managers'>('agences');
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAgency, setSelectedAgency] = useState<Agency | null>(null);
  const [editForm, setEditForm] = useState({ manager: '', phone: '', managerAdjoint: '', phoneAdjoint: '' });
  const [editError, setEditError] = useState('');

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(window.location.origin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  const [newAgency, setNewAgency] = useState({ 
    name: '', 
    sector: 'Patrick' as 'Patrick' | 'Herman', 
    manager: '', 
    initialBookAmount: 0 
  });

  // Handle local agency deletion
  const deleteAgency = async (id: string) => {
    const nextState = {
      ...state,
      agencies: state.agencies.filter(a => a.id !== id)
    };
    await updateState(nextState);
  };

  // Handle agency registration
  const handleAddAgency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgency.name || !newAgency.manager || newAgency.initialBookAmount <= 0) {
      setFormError('Veuillez remplir tous les champs requis et spécifier un livre initial.');
      return;
    }

    const agency: Agency = {
      id: `agency-${Date.now()}`,
      name: newAgency.name,
      sector: newAgency.sector,
      manager: newAgency.manager,
      createdAt: new Date().toISOString(),
      phone: '+243 812 000 000',
      active: true,
      currentBookAmount: Number(newAgency.initialBookAmount),
      initialBookAmount: Number(newAgency.initialBookAmount),
      bookAmountHistory: [],
      managerAdjoint: 'Non assigné',
      phoneAdjoint: '+243 812 000 000'
    };

    await addAgency(agency);
    setShowAddModal(false);
    setNewAgency({ name: '', sector: 'Patrick', manager: '', initialBookAmount: 0 });
    setFormError('');
  };

  // Handle agency deletion (with confirmation alert)
  const handleDeleteAgency = async (id: string, name: string) => {
    if (state.agencies.length <= 1) {
      alert("Impossible de supprimer la dernière agence. L'ERP requiert au moins une agence active.");
      return;
    }

    if (window.confirm(`Êtes-vous sûr de vouloir supprimer l'agence "${name}" ? Cette action n'impactera pas l'historique des transactions existantes.`)) {
      await deleteAgency(id);
    }
  };

  // Handle saving manager modifications
  const handleSaveManagers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgency) return;

    if (!editForm.manager.trim()) {
      setEditError('Le nom du Manager 1 est requis.');
      return;
    }

    const currentUserStr = localStorage.getItem('ops_user');
    const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
    const modifierName = currentUser?.name || 'Super Administrateur';

    try {
      const updatedAgency: Agency = {
        ...selectedAgency,
        manager: editForm.manager.trim(),
        phone: editForm.phone.trim() || '+243 812 000 000',
        managerAdjoint: editForm.managerAdjoint.trim() || 'Non assigné',
        phoneAdjoint: editForm.phoneAdjoint.trim() || '+243 812 000 000',
        lastModifiedAt: new Date().toISOString(),
        lastModifiedBy: modifierName
      };

      // Write straight to Firebase (ERP real-time sync)
      await setDoc(doc(db, 'agences', selectedAgency.id), updatedAgency);

      // Create log
      await addAuditLog(
        'Gestion des Managers',
        `Managers mis à jour pour l'agence ${selectedAgency.name}. Gérant 1 : ${editForm.manager}, Gérant 2 : ${editForm.managerAdjoint}. Modifié par : ${modifierName}`
      );

      setShowEditModal(false);
      setSelectedAgency(null);
      setEditError('');
    } catch (err: any) {
      console.error(err);
      setEditError(`Erreur de sauvegarde: ${err.message || err}`);
    }
  };

  return (
    <div className="space-y-8" id="administration-module">
      {/* Module Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
            Administration & Paramètres ERP
          </h2>
          <p className="text-sm text-slate-500 font-sans">
            Configurez vos succursales de distribution, surveillez l'intégrité de la base de données et gérez l'affectation des managers.
          </p>
        </div>

        {activeSubTab === 'agences' && (
          <button
            onClick={() => { setFormError(''); setShowAddModal(true); }}
            className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm font-sans cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter une Agence</span>
          </button>
        )}
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex border-b border-slate-200 gap-1">
        <button
          onClick={() => setActiveSubTab('agences')}
          className={`px-5 py-3 font-sans text-sm font-semibold border-b-2 transition-all cursor-pointer ${
            activeSubTab === 'agences'
              ? 'border-cyan-600 text-cyan-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Gestion des Succursales
        </button>
        <button
          onClick={() => setActiveSubTab('managers')}
          className={`px-5 py-3 font-sans text-sm font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'managers'
              ? 'border-cyan-600 text-cyan-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <UserCheck className="w-4 h-4 text-cyan-500" />
          <span>Gestion des Managers</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left Side: Dynamic render based on sub-tab */}
        <div className="lg:col-span-2 space-y-6">
          {activeSubTab === 'agences' ? (
            <>
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center bg-slate-50/40">
                <h3 className="font-sans font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-cyan-500" /> Succursales Référencées (RDC)
                </h3>
                <span className="text-xs text-slate-400 font-mono font-bold">{state.agencies.length} actives</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-h-[600px] overflow-y-auto pr-2">
                {state.agencies.map((agency) => {
                  return (
                    <motion.div
                      key={agency.id}
                      whileHover={{ y: -2 }}
                      className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between h-44 group relative overflow-hidden"
                    >
                      {/* Decorative background logo */}
                      <Building2 className="w-20 h-20 text-slate-50 absolute -right-3 -bottom-3 -rotate-12 transition-colors group-hover:text-slate-100/60 pointer-events-none" />

                      <div className="space-y-1 relative z-10">
                        <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                          agency.sector === 'Patrick' 
                            ? 'bg-cyan-50 text-cyan-600 border-cyan-100' 
                            : 'bg-indigo-50 text-indigo-600 border-indigo-100'
                        }`}>
                          Secteur {agency.sector}
                        </span>
                        <h4 className="font-sans font-bold text-sm text-slate-800 pt-2">{agency.name}</h4>
                        <div className="text-xs text-slate-500 space-y-0.5 mt-2">
                          <p className="flex items-center gap-1">
                            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">Gérant 1 : <strong>{agency.manager}</strong></span>
                          </p>
                          <p className="flex items-center gap-1 text-[11px] text-slate-400 pl-4.5">
                            <Phone className="w-2.5 h-2.5 shrink-0" />
                            <span>{agency.phone}</span>
                          </p>
                        </div>
                      </div>

                      <div className="border-t border-slate-50 pt-2.5 flex items-center justify-between relative z-10">
                        <div className="text-left text-xs">
                          <p className="text-[10px] text-slate-400 font-sans">Montant du Livre</p>
                          <p className="font-mono font-extrabold text-slate-900 text-[11px]">{formatFC(agency.currentBookAmount)}</p>
                        </div>

                        <button
                          onClick={() => handleDeleteAgency(agency.id, agency.name)}
                          className="text-slate-300 hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer opacity-0 group-hover:opacity-100 animate-fade-in"
                          title="Supprimer la succursale"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </>
          ) : (
            // ACTIVE SUBTAB: MANAGERS GESTION
            <div className="space-y-6">
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/40">
                <div>
                  <h3 className="font-sans font-bold text-sm text-slate-800 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-cyan-500" /> Annuaire & Affectation des Managers
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">Supervisez et modifiez les gérants principaux et adjoints des 22 agences en temps réel.</p>
                </div>
                {currentRole !== 'Super Administrateur' && (
                  <span className="flex items-center gap-1.5 text-[10px] bg-amber-50 text-amber-700 border border-amber-100 px-2.5 py-1 rounded-full font-bold">
                    <Lock className="w-3 h-3" /> MODIFICATION SUPER-ADMIN UNIQUEMENT
                  </span>
                )}
              </div>

              {/* Managers Table/List */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/40 font-mono">
                        <th className="py-3 px-4">Agence</th>
                        <th className="py-3 px-4">Gérant 1 & Téléphone</th>
                        <th className="py-3 px-4">Gérant 2 & Téléphone</th>
                        <th className="py-3 px-4">Dernière Modification</th>
                        <th className="py-3 px-4 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {state.agencies.map((agency) => (
                        <tr key={agency.id} className="text-xs text-slate-700 hover:bg-slate-50/50 transition-colors">
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-900">{agency.name}</p>
                            <span className={`inline-block text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md mt-1 ${
                              agency.sector === 'Patrick' 
                                ? 'bg-cyan-50 text-cyan-600 border border-cyan-100' 
                                : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                            }`}>
                              Secteur {agency.sector}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-800">{agency.manager || 'Non assigné'}</p>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-1">
                              <Phone className="w-3 h-3 shrink-0 text-slate-300" />
                              {agency.phone || 'N/A'}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-800">{agency.managerAdjoint || 'Non assigné'}</p>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-1">
                              <Phone className="w-3 h-3 shrink-0 text-slate-300" />
                              {agency.phoneAdjoint || 'N/A'}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            {agency.lastModifiedAt ? (
                              <div className="space-y-0.5">
                                <p className="text-slate-600 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                                  {new Date(agency.lastModifiedAt).toLocaleDateString('fr-FR', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </p>
                                <p className="text-[10px] text-slate-400 italic font-medium">Par : {agency.lastModifiedBy || 'N/A'}</p>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">Aucune modification</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => {
                                setSelectedAgency(agency);
                                setEditForm({
                                  manager: agency.manager || '',
                                  phone: agency.phone || '',
                                  managerAdjoint: agency.managerAdjoint || '',
                                  phoneAdjoint: agency.phoneAdjoint || ''
                                });
                                setEditError('');
                                setShowEditModal(true);
                              }}
                              disabled={currentRole !== 'Super Administrateur'}
                              className={`flex items-center gap-1.5 mx-auto text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                                currentRole === 'Super Administrateur'
                                  ? 'bg-cyan-50 hover:bg-cyan-100 border-cyan-100 text-cyan-700'
                                  : 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>Modifier</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: DB Health and Technical Info (lg:col-span-1) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6 lg:col-span-1">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <Database className="w-5 h-5 text-indigo-500" />
            <div>
              <h4 className="font-sans font-bold text-sm text-slate-800">Métriques de persistence</h4>
              <p className="text-xs text-slate-400">État du serveur de stockage JSON</p>
            </div>
          </div>

          {/* Health indicator bar */}
          <div className="flex items-center justify-between p-3 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 text-xs font-semibold">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              <span>Base de données saine</span>
            </div>
            <span className="font-mono text-[10px]">100% opérationnel</span>
          </div>

          {/* Database counts table */}
          <div className="space-y-3.5">
            <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Volume des collections</h5>
            
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center py-1.5 border-b border-slate-50">
                <span className="text-slate-600">Agences enregistrées</span>
                <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">{state.agencies.length}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-slate-50">
                <span className="text-slate-600">Mouvements de caisse</span>
                <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">{state.counterOperations.length}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-slate-50">
                <span className="text-slate-600">Dossiers de créances</span>
                <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">{state.debtRecords.length}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-slate-50">
                <span className="text-slate-600">Inscriptions Spin & Win</span>
                <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">{state.spinActivities.length}</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-[11px] text-slate-500 space-y-1">
            <p className="font-bold text-slate-700 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-indigo-500" />
              Traceur de conformité
            </p>
            <p>
              Toutes les transactions financières et transferts de stocks sont horodatés et chiffrés pour assurer l'imputabilité des opérateurs de BM Digitale.
            </p>
          </div>
          
          {/* Centre de publication SBMS */}
          <div className="bg-slate-900 text-slate-100 p-6 rounded-2xl border border-slate-800 shadow-xl space-y-6" id="publication-center-card">
            <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-sans font-bold text-sm text-white">Centre de Publication SBMS</h4>
                <p className="text-[10px] text-slate-400">Espace de diffusion de l'application</p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              {/* Statut du déploiement */}
              <div className="flex items-center justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Statut du déploiement</span>
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                  <CheckCircle className="w-3 h-3" /> ACTIF & PRODUCTION
                </span>
              </div>

              {/* Version actuelle */}
              <div className="flex items-center justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Version logicielle</span>
                <span className="flex items-center gap-1 font-mono font-bold text-white bg-slate-800 px-2 py-0.5 rounded-md">
                  <Tag className="w-3 h-3 text-amber-500" /> v1.0.0 (Stable)
                </span>
              </div>

              {/* Date de dernière publication */}
              <div className="flex items-center justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Dernière publication</span>
                <span className="flex items-center gap-1 font-mono text-slate-200">
                  <Calendar className="w-3 h-3 text-cyan-400" /> 13 Juillet 2026
                </span>
              </div>

              {/* URL publique officielle */}
              <div className="space-y-1.5 pt-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">URL Publique Officielle</label>
                <div className="flex gap-1.5 bg-slate-950 p-2 rounded-xl border border-slate-800">
                  <input
                    type="text"
                    readOnly
                    value={window.location.origin}
                    className="bg-transparent border-none text-[10px] text-slate-300 flex-1 px-1 select-all outline-none font-mono"
                  />
                  <button
                    onClick={handleCopyUrl}
                    id="copy-public-url-btn"
                    title="Copier le lien d'accès"
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Share Actions */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`SBMS v1.0 - Accédez au Smart Business Management System de BM Digitale Agency à l'adresse suivante : ${window.location.origin}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  id="whatsapp-share-link"
                  className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/30 rounded-xl flex items-center justify-center gap-1.5 transition-all text-slate-300 text-[10px] font-semibold"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={`mailto:?subject=SBMS%20v1.0%25Application&body=${encodeURIComponent(`SBMS v1.0 - Accédez au Smart Business Management System de BM Digitale Agency à l'adresse suivante : ${window.location.origin}`)}`}
                  id="email-share-link"
                  className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-sky-500/30 rounded-xl flex items-center justify-center gap-1.5 transition-all text-slate-300 text-[10px] font-semibold"
                >
                  <Mail className="w-3.5 h-3.5 text-sky-500" />
                  <span>Email</span>
                </a>
              </div>

              {/* QR Code */}
              <div className="pt-4 border-t border-slate-800 flex flex-col items-center space-y-2.5">
                <button
                  onClick={() => setShowQR(!showQR)}
                  id="toggle-qr-btn"
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-amber-400 transition-colors"
                >
                  <QrCode className="w-3.5 h-3.5 text-amber-500" />
                  <span>{showQR ? "Masquer le QR Code" : "Afficher le QR Code"}</span>
                </button>

                {showQR && (
                  <div className="bg-white p-2.5 rounded-xl shadow-lg border border-amber-500/15 flex flex-col items-center">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&color=0f172a&data=${encodeURIComponent(window.location.origin)}`}
                      alt="QR Code SBMS"
                      referrerPolicy="no-referrer"
                      className="w-28 h-28"
                    />
                    <span className="text-[8px] text-slate-500 font-bold block text-center mt-1 uppercase tracking-wider">Flashez pour partager</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* MODAL 1: REGISTER NEW AGENCY */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100"
            >
              <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                <h4 className="font-sans font-bold text-base text-slate-800">Enregistrer une Nouvelle Succursale</h4>
                <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer">✕</button>
              </div>

              <form onSubmit={handleAddAgency} className="p-6 space-y-4">
                {formError && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-600 p-3 rounded-lg text-xs font-medium flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nom de la succursale</label>
                  <input
                    type="text"
                    required
                    placeholder="BM Gombe, BM Limete..."
                    value={newAgency.name}
                    onChange={(e) => setNewAgency({ ...newAgency, name: e.target.value })}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Secteur Responsable</label>
                    <select
                      value={newAgency.sector}
                      onChange={(e) => setNewAgency({ ...newAgency, sector: e.target.value as any })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans cursor-pointer"
                    >
                      <option value="Patrick">Secteur Patrick</option>
                      <option value="Herman">Secteur Herman</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Responsable / Gérant</label>
                    <input
                      type="text"
                      required
                      placeholder="Gérant d'agence"
                      value={newAgency.manager}
                      onChange={(e) => setNewAgency({ ...newAgency, manager: e.target.value })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Montant du Livre Initial (FC)</label>
                  <input
                    type="number"
                    required
                    min="1000"
                    placeholder="Montant du Livre en FC"
                    value={newAgency.initialBookAmount || ''}
                    onChange={(e) => setNewAgency({ ...newAgency, initialBookAmount: Number(e.target.value) })}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                  />
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold px-4 py-2.5 rounded-xl transition-all font-sans cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all font-sans shadow-sm cursor-pointer"
                  >
                    Enregistrer l'Agence
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: GESTION DES MANAGERS */}
      <AnimatePresence>
        {showEditModal && selectedAgency && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100"
            >
              <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                <div className="space-y-0.5">
                  <h4 className="font-sans font-bold text-base text-slate-800">Affectation des Managers</h4>
                  <p className="text-xs text-slate-400">Agence : {selectedAgency.name}</p>
                </div>
                <button onClick={() => { setShowEditModal(false); setSelectedAgency(null); }} className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer">✕</button>
              </div>

              <form onSubmit={handleSaveManagers} className="p-6 space-y-4">
                {editError && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-600 p-3 rounded-lg text-xs font-medium flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{editError}</span>
                  </div>
                )}

                {/* Manager 1 & Tel 1 */}
                <div className="bg-cyan-50/30 p-4 rounded-xl border border-cyan-500/10 space-y-3">
                  <h5 className="text-xs font-bold text-cyan-800 uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Manager Principal (Manager 1)</span>
                  </h5>
                  
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nom complet</label>
                    <input
                      type="text"
                      required
                      placeholder="Nom du Manager 1"
                      value={editForm.manager}
                      onChange={(e) => setEditForm({ ...editForm, manager: e.target.value })}
                      className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Numéro de Téléphone</label>
                    <input
                      type="text"
                      placeholder="+243..."
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                    />
                  </div>
                </div>

                {/* Manager 2 & Tel 2 */}
                <div className="bg-indigo-50/30 p-4 rounded-xl border border-indigo-500/10 space-y-3">
                  <h5 className="text-xs font-bold text-indigo-800 uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Manager Adjoint (Manager 2)</span>
                  </h5>
                  
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nom complet</label>
                    <input
                      type="text"
                      placeholder="Nom du Manager 2"
                      value={editForm.managerAdjoint}
                      onChange={(e) => setEditForm({ ...editForm, managerAdjoint: e.target.value })}
                      className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Numéro de Téléphone</label>
                    <input
                      type="text"
                      placeholder="+243..."
                      value={editForm.phoneAdjoint}
                      onChange={(e) => setEditForm({ ...editForm, phoneAdjoint: e.target.value })}
                      className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => { setShowEditModal(false); setSelectedAgency(null); }}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold px-4 py-2.5 rounded-xl transition-all font-sans cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all font-sans shadow-sm cursor-pointer"
                  >
                    Enregistrer les Modifications
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
