import React, { useState } from 'react';
import { useBusinessState, formatFC } from './StateContext';
import { 
  Receipt, 
  Plus, 
  Search, 
  ArrowUpRight, 
  Coins, 
  FileText, 
  CheckCircle2, 
  AlertTriangle,
  Clock,
  Phone,
  CornerDownRight,
  Filter,
  TrendingDown,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  RefreshCw,
  FolderOpen
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { OfficialDebt, CurrentDebt, BadBill, SpinWinOperation, Agency } from '../types';

export const DetteModule: React.FC = () => {
  const { 
    state, 
    addOfficialDebt, 
    addCurrentDebt, 
    addBadBill, 
    addSpinWin, 
    updateAgencyBookAmount,
    currentRole,
    getFilteredAgencies,
    getFilteredItems,
    isReadOnly: globalReadOnly
  } = useBusinessState();

  // Role Access Control - Only Super Administrateur can edit/create/delete
  const isSuperAdmin = currentRole === 'Super Administrateur' && !globalReadOnly;
  const isReadOnly = globalReadOnly || !isSuperAdmin;
  const isAdmin = !isReadOnly;

  const filteredAgencies = React.useMemo(() => getFilteredAgencies(), [state.agencies, getFilteredAgencies]);
  const officialDebts = React.useMemo(() => getFilteredItems(state.officialDebts || []), [state.officialDebts, getFilteredItems]);
  const currentDebts = React.useMemo(() => getFilteredItems(state.currentDebts || []), [state.currentDebts, getFilteredItems]);
  const badBills = React.useMemo(() => getFilteredItems(state.badBills || []), [state.badBills, getFilteredItems]);
  const spinWins = React.useMemo(() => getFilteredItems(state.spinWins || []), [state.spinWins, getFilteredItems]);

  // Sub-tabs configuration representing Chapter 3 sections
  const [activeSubTab, setActiveSubTab] = useState<'livre' | 'officielles' | 'encours' | 'mauvais' | 'spinwin'>('livre');

  // Filters & Search
  const [selectedAgencyFilter, setSelectedAgencyFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals visibility
  const [showBookModal, setShowBookModal] = useState(false);
  const [showOfficialModal, setShowOfficialModal] = useState(false);
  const [showCurrentModal, setShowCurrentModal] = useState(false);
  const [showBadBillModal, setShowBadBillModal] = useState(false);
  const [showSpinWinModal, setShowSpinWinModal] = useState(false);

  // Selected records for detailed tracking
  const [selectedCurrentDebt, setSelectedCurrentDebt] = useState<CurrentDebt | null>(null);

  // Form states
  const [formError, setFormError] = useState('');
  
  // Book Amount Adjust Form
  const [selectedBookAgency, setSelectedBookAgency] = useState('');
  const [newBookAmount, setNewBookAmount] = useState<number>(0);
  const [bookAdjustReason, setBookAdjustReason] = useState('');
  const [bookAdjustObs, setBookAdjustObs] = useState('');

  // Official Debt Form
  const [newOfficialDebt, setNewOfficialDebt] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    motif: '',
    observation: '',
    agencyId: '',
    attachmentName: ''
  });

  // Current Debt Form
  const [newCurrentDebt, setNewCurrentDebt] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    motif: '',
    observation: '',
    agencyId: '',
    status: 'En cours' as CurrentDebt['status']
  });

  // Bad Bill Form
  const [newBadBill, setNewBadBill] = useState({
    date: new Date().toISOString().split('T')[0],
    billValue: 5000,
    quantity: 1,
    origin: '',
    motif: 'Billet Déchiré',
    observation: '',
    agencyId: '',
    attachmentName: ''
  });

  // Spin & Win Cash Form
  const [newSpinWin, setNewSpinWin] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    reference: '',
    motif: 'Opération Tirage Promotionnel',
    observation: '',
    agencyId: ''
  });

  // Installment pay state
  const [installmentAmount, setInstallmentAmount] = useState<number>(0);
  const [installmentNote, setInstallmentNote] = useState('');

  // 1. Submit Book Amount Change
  const handleUpdateBookAmount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      setFormError("Privilèges d'administration requis.");
      return;
    }
    if (!selectedBookAgency || newBookAmount <= 0 || !bookAdjustReason) {
      setFormError("Veuillez remplir tous les champs requis.");
      return;
    }

    await updateAgencyBookAmount(
      selectedBookAgency,
      newBookAmount,
      bookAdjustReason,
      "Administrateur " + currentRole,
      bookAdjustObs
    );

    setShowBookModal(false);
    setSelectedBookAgency('');
    setNewBookAmount(0);
    setBookAdjustReason('');
    setBookAdjustObs('');
    setFormError('');
  };

  // 2. Submit Official Debt
  const handleCreateOfficialDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    const { date, amount, motif, observation, agencyId, attachmentName } = newOfficialDebt;

    if (!agencyId || amount <= 0 || !motif) {
      setFormError("Veuillez remplir correctement les champs requis.");
      return;
    }

    const agency = state.agencies.find(a => a.id === agencyId);
    const debt: OfficialDebt = {
      id: `off-${Date.now()}`,
      date,
      amount: Number(amount),
      motif,
      observation,
      attachmentUrl: attachmentName ? `/uploads/attachments/${attachmentName}` : undefined,
      agencyId,
      agencyName: agency?.name || 'Inconnu',
      userId: 'usr-current',
      userName: 'M. Berthyl Mazambi',
      createdAt: new Date().toISOString()
    };

    await addOfficialDebt(debt);
    setShowOfficialModal(false);
    setNewOfficialDebt({
      date: new Date().toISOString().split('T')[0],
      amount: 0,
      motif: '',
      observation: '',
      agencyId: '',
      attachmentName: ''
    });
    setFormError('');
  };

  // 3. Submit Current Debt
  const handleCreateCurrentDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    const { date, amount, motif, observation, agencyId, status } = newCurrentDebt;

    if (!agencyId || amount <= 0 || !motif) {
      setFormError("Veuillez remplir correctement les champs requis.");
      return;
    }

    const agency = state.agencies.find(a => a.id === agencyId);
    const debt: CurrentDebt = {
      id: `cur-${Date.now()}`,
      date,
      amount: Number(amount),
      motif,
      observation,
      status,
      agencyId,
      agencyName: agency?.name || 'Inconnu',
      userId: 'usr-current',
      userName: 'M. Berthyl Mazambi',
      createdAt: new Date().toISOString()
    };

    await addCurrentDebt(debt);
    setShowCurrentModal(false);
    setNewCurrentDebt({
      date: new Date().toISOString().split('T')[0],
      amount: 0,
      motif: '',
      observation: '',
      agencyId: '',
      status: 'En cours'
    });
    setFormError('');
  };

  // 4. Submit Bad Bill
  const handleCreateBadBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    const { date, billValue, quantity, origin, motif, observation, agencyId, attachmentName } = newBadBill;

    if (!agencyId || billValue <= 0 || quantity <= 0 || !origin) {
      setFormError("Veuillez remplir correctement les champs requis.");
      return;
    }

    const agency = state.agencies.find(a => a.id === agencyId);
    const totalAmount = Number(billValue) * Number(quantity);

    const bill: BadBill = {
      id: `bad-${Date.now()}`,
      date,
      billValue: Number(billValue),
      quantity: Number(quantity),
      totalAmount,
      origin,
      motif,
      observation,
      attachmentUrl: attachmentName ? `/uploads/attachments/${attachmentName}` : undefined,
      agencyId,
      agencyName: agency?.name || 'Inconnu',
      userId: 'usr-current',
      userName: 'M. Berthyl Mazambi',
      createdAt: new Date().toISOString()
    };

    await addBadBill(bill);
    setShowBadBillModal(false);
    setNewBadBill({
      date: new Date().toISOString().split('T')[0],
      billValue: 5000,
      quantity: 1,
      origin: '',
      motif: 'Billet Déchiré',
      observation: '',
      agencyId: '',
      attachmentName: ''
    });
    setFormError('');
  };

  // 5. Submit Spin & Win Cash Operation
  const handleCreateSpinWin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    const { date, amount, reference, motif, observation, agencyId } = newSpinWin;

    if (!agencyId || amount <= 0 || !reference) {
      setFormError("Veuillez remplir correctement les champs requis.");
      return;
    }

    const agency = state.agencies.find(a => a.id === agencyId);
    const op: SpinWinOperation = {
      id: `spinw-${Date.now()}`,
      date,
      amount: Number(amount),
      reference,
      motif,
      observation,
      agencyId,
      agencyName: agency?.name || 'Inconnu',
      userId: 'usr-current',
      userName: 'M. Berthyl Mazambi',
      createdAt: new Date().toISOString()
    };

    await addSpinWin(op);
    setShowSpinWinModal(false);
    setNewSpinWin({
      date: new Date().toISOString().split('T')[0],
      amount: 0,
      reference: '',
      motif: 'Opération Tirage Promotionnel',
      observation: '',
      agencyId: ''
    });
    setFormError('');
  };

  // 6. Handle Register Repayment/Installment on Current Debt
  const handleRegisterInstallment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    if (!selectedCurrentDebt) return;

    if (installmentAmount <= 0 || installmentAmount > selectedCurrentDebt.amount) {
      setFormError(`Le montant du règlement doit être compris entre 1 et ${selectedCurrentDebt.amount} FC.`);
      return;
    }

    const newAmountRemaining = Math.max(0, selectedCurrentDebt.amount - installmentAmount);
    const finalStatus: CurrentDebt['status'] = newAmountRemaining === 0 
      ? 'Soldée' 
      : 'Partiellement réglée';

    // Update global state
    const updatedList = (state.currentDebts || []).map((d) => {
      if (d.id === selectedCurrentDebt.id) {
        return {
          ...d,
          amount: newAmountRemaining,
          status: finalStatus,
          observation: d.observation + `\n[Versement: -${formatFC(installmentAmount)} - ${installmentNote}]`
        };
      }
      return d;
    });

    // Save
    const newState = {
      ...state,
      currentDebts: updatedList
    };
    
    // Using simple update state helper
    const { updateState } = useBusinessState();
    await updateState(newState);

    setSelectedCurrentDebt(prev => {
      if (!prev) return null;
      return {
        ...prev,
        amount: newAmountRemaining,
        status: finalStatus
      };
    });

    setInstallmentAmount(0);
    setInstallmentNote('');
    setFormError('');
  };

  // Helper lists filtered by agency
  const getFilteredOfficialDebts = () => {
    const list = officialDebts || [];
    return selectedAgencyFilter === 'all'
      ? list
      : list.filter(d => d.agencyId === selectedAgencyFilter);
  };

  const getFilteredCurrentDebts = () => {
    const list = currentDebts || [];
    return selectedAgencyFilter === 'all'
      ? list
      : list.filter(d => d.agencyId === selectedAgencyFilter);
  };

  const getFilteredBadBills = () => {
    const list = badBills || [];
    return selectedAgencyFilter === 'all'
      ? list
      : list.filter(b => b.agencyId === selectedAgencyFilter);
  };

  const getFilteredSpinWins = () => {
    const list = spinWins || [];
    return selectedAgencyFilter === 'all'
      ? list
      : list.filter(s => s.agencyId === selectedAgencyFilter);
  };

  const officialDebtsList = getFilteredOfficialDebts();
  const currentDebtsList = getFilteredCurrentDebts();
  const badBillsList = getFilteredBadBills();
  const spinWinsList = getFilteredSpinWins();

  return (
    <div className="space-y-8" id="tresorerie-dette-module">
      
      {/* Upper Title Section with Quick Filters */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
            Trésorerie, Passifs & Encours
          </h2>
          <p className="text-sm text-slate-500 font-sans">
            Module intégré de contrôle des montants du livre, des engagements de dettes et des anomalies de caisse.
          </p>
        </div>

        {/* Global Agency Filter for lists */}
        <div className="flex items-center gap-3">
          <Building2 className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-500 font-sans">Affichage par succursale :</span>
          <select
            value={selectedAgencyFilter}
            onChange={(e) => setSelectedAgencyFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-700 font-sans font-bold cursor-pointer"
          >
            <option value="all">Toutes les agences</option>
            {filteredAgencies.map((agency) => (
              <option key={agency.id} value={agency.id}>
                {agency.name} ({agency.sector})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Role Restriction Notice */}
      {isReadOnly && (
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-center gap-3 text-amber-800 text-xs font-medium">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
          <span>
            Mode <strong>Lecture Seule</strong> activé pour votre profil (<strong>{currentRole}</strong>). Vous ne disposez pas des habilitations comptables d'écriture pour enregistrer des dettes ou ajuster les livres.
          </span>
        </div>
      )}

      {/* Chapter 3 Tab Controller */}
      <div className="flex flex-wrap border-b border-slate-200 gap-1">
        {[
          { id: 'livre', label: 'Livre de Trésorerie', desc: 'Montants historiques du livre' },
          { id: 'officielles', label: 'Dettes Officielles', desc: 'Passifs souverains administratifs' },
          { id: 'encours', label: 'Dettes en Cours', desc: 'Registre de recouvrement d\'exploitation' },
          { id: 'mauvais', label: 'Mauvais Billets', desc: 'Pertes de caisse & mutilations' },
          { id: 'spinwin', label: 'Spin & Win Cash', desc: 'Recettes promotionnelles acquises' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => { setActiveSubTab(tab.id as any); setSelectedCurrentDebt(null); }}
            className={`pb-3 px-5 text-xs font-bold font-sans border-b-2 transition-all cursor-pointer ${
              activeSubTab === tab.id
                ? 'border-cyan-600 text-cyan-600'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT AREA */}
      <div className="space-y-6">

        {/* ==================== SUB-TAB 1: LIVRE DE TRÉSORERIE ==================== */}
        {activeSubTab === 'livre' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* List of agencies and their current Book Amount */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden lg:col-span-2">
              <div className="p-5 border-b border-slate-100 bg-slate-50/40 flex justify-between items-center">
                <h3 className="font-sans font-bold text-sm text-slate-800 flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-cyan-500" />
                  Situation du Montant du Livre par succursale
                </h3>
                {isAdmin && (
                  <button
                    onClick={() => { setFormError(''); setShowBookModal(true); }}
                    className="flex items-center gap-1 bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Ajuster un Livre</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/40 font-mono">
                      <th className="py-3.5 px-6">Nom de l'agence</th>
                      <th className="py-3.5 px-6">Secteur</th>
                      <th className="py-3.5 px-6">Manager</th>
                      <th className="py-3.5 px-6 text-right">Livre Initial</th>
                      <th className="py-3.5 px-6 text-right">Livre Actuel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {state.agencies.map((agency) => (
                      <tr key={agency.id} className="text-xs text-slate-700 hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 px-6 font-bold text-slate-900">{agency.name}</td>
                        <td className="py-4 px-6">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${agency.sector === 'Patrick' ? 'bg-cyan-50 text-cyan-600' : 'bg-indigo-50 text-indigo-600'}`}>
                            {agency.sector}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-slate-500 font-medium">{agency.manager}</td>
                        <td className="py-4 px-6 text-right font-mono text-slate-400 font-semibold">
                          {formatFC(agency.initialBookAmount || 0)}
                        </td>
                        <td className="py-4 px-6 text-right font-mono font-bold text-slate-950 text-sm">
                          {formatFC(agency.currentBookAmount || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Change logs for Montant du Livre */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4 lg:col-span-1">
              <div>
                <h4 className="font-sans font-bold text-sm text-slate-800">Historique des Ajustements du Livre</h4>
                <p className="text-xs text-slate-400 mt-0.5">Suivi de modifications souveraines</p>
              </div>

              <div className="space-y-3.5 max-h-[450px] overflow-y-auto pr-1">
                {state.agencies.every(a => !a.bookAmountHistory || a.bookAmountHistory.length === 0) ? (
                  <p className="text-xs text-slate-400 italic py-6 text-center">Aucune modification historique du montant du livre enregistrée.</p>
                ) : (
                  state.agencies.flatMap(a => (a.bookAmountHistory || []).map(h => ({ ...h, agencyName: a.name }))).sort((x, y) => y.date.localeCompare(x.date)).map((entry) => (
                    <div key={entry.id} className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl space-y-1.5 text-xs">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-slate-900 truncate pr-2">{entry.agencyName}</span>
                        <span className="text-[9px] font-mono text-slate-400">{new Date(entry.date).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-mono">
                        <span>{formatFC(entry.prevAmount)}</span>
                        <span>➔</span>
                        <span className="font-bold text-cyan-600">{formatFC(entry.newAmount)}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 italic">Motif : {entry.reason}</p>
                      {entry.observation && <p className="text-[9px] text-slate-400">Note: {entry.observation}</p>}
                      <p className="text-[9px] text-slate-400 font-bold">Auteur: {entry.author}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        )}

        {/* ==================== SUB-TAB 2: DETTES OFFICIELLES ==================== */}
        {activeSubTab === 'officielles' && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/40 flex justify-between items-center">
              <div>
                <h3 className="font-sans font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-cyan-500" />
                  Registre de Dettes Officielles
                </h3>
                <p className="text-xs text-slate-400 font-sans mt-0.5">Dettes à validation souveraine rattachées aux succursales</p>
              </div>
              {!isReadOnly && (
                <button
                  onClick={() => { setFormError(''); setShowOfficialModal(true); }}
                  className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Dette Officielle</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/40 font-mono">
                    <th className="py-3.5 px-6">Date</th>
                    <th className="py-3.5 px-6">Succursale</th>
                    <th className="py-3.5 px-6">Motif de la dette</th>
                    <th className="py-3.5 px-6">Observations</th>
                    <th className="py-3.5 px-6">Pièce Jointe</th>
                    <th className="py-3.5 px-6 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {officialDebtsList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-xs text-slate-400 font-sans">
                        Aucune dette officielle enregistrée.
                      </td>
                    </tr>
                  ) : (
                    officialDebtsList.map((d) => (
                      <tr key={d.id} className="text-xs text-slate-700 hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 px-6 font-mono font-bold text-slate-500">{d.date}</td>
                        <td className="py-4 px-6 font-semibold text-slate-900">{d.agencyName}</td>
                        <td className="py-4 px-6 font-semibold text-slate-800">{d.motif}</td>
                        <td className="py-4 px-6 text-slate-500 italic max-w-xs truncate" title={d.observation}>{d.observation || '-'}</td>
                        <td className="py-4 px-6">
                          {d.attachmentUrl ? (
                            <span className="text-[10px] bg-slate-100 text-slate-600 font-mono font-bold px-2 py-0.5 rounded border border-slate-200">
                              🔗 SCAN_FACTURE.pdf
                            </span>
                          ) : (
                            <span className="text-slate-300 font-sans italic">Aucune</span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-right font-mono font-bold text-rose-600 text-sm">
                          {formatFC(d.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== SUB-TAB 3: DETTES EN COURS ==================== */}
        {activeSubTab === 'encours' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left list of current debts */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden lg:col-span-2">
              <div className="p-5 border-b border-slate-100 bg-slate-50/40 flex justify-between items-center">
                <div>
                  <h3 className="font-sans font-bold text-sm text-slate-800 flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-amber-500" />
                    Registre des Dettes d'Exploitation (Dettes en Cours)
                  </h3>
                  <p className="text-xs text-slate-400 font-sans mt-0.5">Dettes d'activité avec suivi dynamique de solvabilité</p>
                </div>
                {!isReadOnly && (
                  <button
                    onClick={() => { setFormError(''); setShowCurrentModal(true); }}
                    className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-sm cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Dette en Cours</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/40 font-mono">
                      <th className="py-3.5 px-6">Date</th>
                      <th className="py-3.5 px-6">Succursale</th>
                      <th className="py-3.5 px-6">Motif</th>
                      <th className="py-3.5 px-6 text-center">Statut</th>
                      <th className="py-3.5 px-6 text-right">Encours Restant</th>
                      <th className="py-3.5 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {currentDebtsList.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-xs text-slate-400 font-sans">
                          Aucune dette en cours enregistrée.
                        </td>
                      </tr>
                    ) : (
                      currentDebtsList.map((d) => (
                        <tr 
                          key={d.id} 
                          className={`text-xs text-slate-700 hover:bg-slate-50/50 transition-colors cursor-pointer ${selectedCurrentDebt?.id === d.id ? 'bg-cyan-50/30 font-semibold' : ''}`}
                          onClick={() => setSelectedCurrentDebt(d)}
                        >
                          <td className="py-4 px-6 font-mono font-bold text-slate-500">{d.date}</td>
                          <td className="py-4 px-6 font-semibold text-slate-900">{d.agencyName}</td>
                          <td className="py-4 px-6 font-semibold text-slate-800">{d.motif}</td>
                          <td className="py-4 px-6 text-center">
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              d.status === 'Soldée' 
                                ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                                : d.status === 'Partiellement réglée' 
                                ? 'bg-amber-50 text-amber-600 border border-amber-100' 
                                : 'bg-rose-50 text-rose-600 border border-rose-100'
                            }`}>
                              {d.status}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right font-mono font-bold text-slate-950 text-sm">
                            {formatFC(d.amount)}
                          </td>
                          <td className="py-4 px-6 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedCurrentDebt(d);
                              }}
                              className="text-cyan-600 hover:text-cyan-700 font-bold underline cursor-pointer"
                            >
                              Gérer
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Installments Form on current debts */}
            <AnimatePresence>
              {selectedCurrentDebt && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6 lg:col-span-1"
                >
                  <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-cyan-600 font-mono tracking-wider">Acomptes & Règlements</span>
                      <h4 className="font-sans font-bold text-base text-slate-800 mt-0.5 truncate max-w-[180px]">{selectedCurrentDebt.motif}</h4>
                      <p className="text-xs text-slate-400 font-mono mt-0.5">{selectedCurrentDebt.agencyName}</p>
                    </div>
                    <button
                      onClick={() => setSelectedCurrentDebt(null)}
                      className="text-xs text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      Fermer
                    </button>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Solde Restant :</span>
                      <span className="font-bold font-mono text-slate-900">{formatFC(selectedCurrentDebt.amount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Statut Actuel :</span>
                      <span className="font-bold text-cyan-600">{selectedCurrentDebt.status}</span>
                    </div>
                  </div>

                  {selectedCurrentDebt.status !== 'Soldée' && (
                    <form onSubmit={handleRegisterInstallment} className="space-y-4">
                      <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Coins className="w-4 h-4 text-emerald-500" /> Enregistrer un Acompte
                      </h5>

                      {isReadOnly ? (
                        <p className="text-[10px] text-slate-400 italic">Modification désactivée en mode lecture seule.</p>
                      ) : (
                        <>
                          {formError && (
                            <p className="text-[10px] font-semibold text-rose-500 bg-rose-50 p-2.5 rounded-lg border border-rose-100">
                              {formError}
                            </p>
                          )}

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400">Montant versé (FC)</label>
                            <input
                              type="number"
                              required
                              min="1"
                              max={selectedCurrentDebt.amount}
                              value={installmentAmount || ''}
                              onChange={(e) => setInstallmentAmount(Number(e.target.value))}
                              placeholder={`Max : ${selectedCurrentDebt.amount} FC`}
                              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 font-mono text-slate-800"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400">Notes / Référence du règlement</label>
                            <input
                              type="text"
                              required
                              value={installmentNote}
                              onChange={(e) => setInstallmentNote(e.target.value)}
                              placeholder="Cash au guichet, Virement Rawbank..."
                              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800"
                            />
                          </div>

                          <button
                            type="submit"
                            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold p-2.5 rounded-xl transition-all shadow-sm font-sans cursor-pointer"
                          >
                            Valider le Versement
                          </button>
                        </>
                      )}
                    </form>
                  )}

                  {/* Installment History Details */}
                  <div className="space-y-2 border-t border-slate-100 pt-4 text-xs">
                    <span className="font-bold text-slate-400 uppercase tracking-widest font-mono text-[9px]">Historique d'Observations</span>
                    <p className="text-[10px] text-slate-500 whitespace-pre-line bg-slate-50 p-3 rounded-lg border border-slate-100 max-h-32 overflow-y-auto">
                      {selectedCurrentDebt.observation || 'Aucune note explicative enregistrée.'}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        )}

        {/* ==================== SUB-TAB 4: MAUVAIS BILLETS ==================== */}
        {activeSubTab === 'mauvais' && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/40 flex justify-between items-center">
              <div>
                <h3 className="font-sans font-bold text-sm text-slate-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-500 animate-pulse" />
                  Registre de Déclaration de Mauvais Billets
                </h3>
                <p className="text-xs text-slate-400 font-sans mt-0.5">Billets mutilés, usés ou faux billets détectés lors du comptage de caisse</p>
              </div>
              {!isReadOnly && (
                <button
                  onClick={() => { setFormError(''); setShowBadBillModal(true); }}
                  className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Signaler un Incident</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/40 font-mono">
                    <th className="py-3.5 px-6">Date</th>
                    <th className="py-3.5 px-6">Succursale</th>
                    <th className="py-3.5 px-6">Type d'Anomalie</th>
                    <th className="py-3.5 px-6 text-center">Valeur Unitaire</th>
                    <th className="py-3.5 px-6 text-center">Quantité</th>
                    <th className="py-3.5 px-6">Provenance</th>
                    <th className="py-3.5 px-6">Observations</th>
                    <th className="py-3.5 px-6 text-right">Perte Caisse Totale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {badBillsList.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-xs text-slate-400 font-sans">
                        Aucun incident de mauvais billets signalé.
                      </td>
                    </tr>
                  ) : (
                    badBillsList.map((b) => (
                      <tr key={b.id} className="text-xs text-slate-700 hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 px-6 font-mono font-bold text-slate-500">{b.date}</td>
                        <td className="py-4 px-6 font-semibold text-slate-900">{b.agencyName}</td>
                        <td className="py-4 px-6">
                          <span className="bg-red-50 text-red-600 font-bold px-2 py-0.5 rounded border border-red-100 text-[10px]">
                            {b.motif}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center font-mono font-semibold text-slate-500">{formatFC(b.billValue)}</td>
                        <td className="py-4 px-6 text-center font-mono font-bold text-slate-900">x {b.quantity}</td>
                        <td className="py-4 px-6 text-slate-600 font-medium">{b.origin}</td>
                        <td className="py-4 px-6 text-slate-400 italic max-w-xs truncate" title={b.observation}>{b.observation || '-'}</td>
                        <td className="py-4 px-6 text-right font-mono font-bold text-red-600 text-sm">
                          {formatFC(b.totalAmount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== SUB-TAB 5: SPIN & WIN CASH ==================== */}
        {activeSubTab === 'spinwin' && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/40 flex justify-between items-center">
              <div>
                <h3 className="font-sans font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-500" />
                  Registre des Recettes Spin & Win (Espèces Acquises)
                </h3>
                <p className="text-xs text-slate-400 font-sans mt-0.5">Opérations d'entrée de cash promotionnelles ajoutées à la caisse d'agence</p>
              </div>
              {!isReadOnly && (
                <button
                  onClick={() => { setFormError(''); setShowSpinWinModal(true); }}
                  className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Enregistrer un Gain Cash</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/40 font-mono">
                    <th className="py-3.5 px-6">Date</th>
                    <th className="py-3.5 px-6">Succursale</th>
                    <th className="py-3.5 px-6">Référence Opération</th>
                    <th className="py-3.5 px-6">Motif</th>
                    <th className="py-3.5 px-6">Observations</th>
                    <th className="py-3.5 px-6 text-right">Recette Cash Promotionnelle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {spinWinsList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-xs text-slate-400 font-sans">
                        Aucun gain de tirage enregistré en caisse.
                      </td>
                    </tr>
                  ) : (
                    spinWinsList.map((s) => (
                      <tr key={s.id} className="text-xs text-slate-700 hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 px-6 font-mono font-bold text-slate-500">{s.date}</td>
                        <td className="py-4 px-6 font-semibold text-slate-900">{s.agencyName}</td>
                        <td className="py-4 px-6 font-mono font-bold text-emerald-600">{s.reference}</td>
                        <td className="py-4 px-6 font-semibold text-slate-800">{s.motif}</td>
                        <td className="py-4 px-6 text-slate-400 italic max-w-xs truncate" title={s.observation}>{s.observation || '-'}</td>
                        <td className="py-4 px-6 text-right font-mono font-bold text-emerald-600 text-sm">
                          + {formatFC(s.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* ==================== FORM MODAL 1: ADJUST BOOK AMOUNT ==================== */}
      <AnimatePresence>
        {showBookModal && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100"
            >
              <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                <h4 className="font-sans font-bold text-base text-slate-800">Ajuster le Montant du Livre d'Agence</h4>
                <button onClick={() => setShowBookModal(false)} className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer">✕</button>
              </div>

              <form onSubmit={handleUpdateBookAmount} className="p-6 space-y-4">
                {formError && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-600 p-3 rounded-lg text-xs font-medium flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Succursale Rattachée</label>
                  <select
                    value={selectedBookAgency}
                    onChange={(e) => setSelectedBookAgency(e.target.value)}
                    required
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans cursor-pointer"
                  >
                    <option value="">-- Choisir la succursale --</option>
                    {state.agencies.map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.sector})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nouveau Montant du Livre (FC)</label>
                  <input
                    type="number"
                    required
                    min="1000"
                    placeholder="Montant total en FC"
                    value={newBookAmount || ''}
                    onChange={(e) => setNewBookAmount(Number(e.target.value))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Motif Explicatif de la Modification</label>
                  <input
                    type="text"
                    required
                    placeholder="Injection de fonds, révision de caisse semestrielle..."
                    value={bookAdjustReason}
                    onChange={(e) => setBookAdjustReason(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Observations complémentaires</label>
                  <textarea
                    placeholder="Ajoutez des détails d'observation..."
                    value={bookAdjustObs}
                    onChange={(e) => setBookAdjustObs(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans h-20 resize-none"
                  />
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBookModal(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold px-4 py-2.5 rounded-xl transition-all cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
                  >
                    Enregistrer l'Ajustement
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==================== FORM MODAL 2: REGISTER OFFICIAL DEBT ==================== */}
      <AnimatePresence>
        {showOfficialModal && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100"
            >
              <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                <h4 className="font-sans font-bold text-base text-slate-800">Enregistrer une Dette Officielle</h4>
                <button onClick={() => setShowOfficialModal(false)} className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer">✕</button>
              </div>

              <form onSubmit={handleCreateOfficialDebt} className="p-6 space-y-4">
                {formError && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-600 p-3 rounded-lg text-xs font-medium flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Date d'opération</label>
                    <input
                      type="date"
                      required
                      value={newOfficialDebt.date}
                      onChange={(e) => setNewOfficialDebt({ ...newOfficialDebt, date: e.target.value })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Montant de la Dette (FC)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="FC"
                      value={newOfficialDebt.amount || ''}
                      onChange={(e) => setNewOfficialDebt({ ...newOfficialDebt, amount: Number(e.target.value) })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Succursale Bénéficiaire</label>
                  <select
                    value={newOfficialDebt.agencyId}
                    onChange={(e) => setNewOfficialDebt({ ...newOfficialDebt, agencyId: e.target.value })}
                    required
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans cursor-pointer"
                  >
                    <option value="">-- Choisir la succursale --</option>
                    {state.agencies.map(a => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Motif de la dette</label>
                  <input
                    type="text"
                    required
                    placeholder="Emprunt mobilier agence, avance trésorerie..."
                    value={newOfficialDebt.motif}
                    onChange={(e) => setNewOfficialDebt({ ...newOfficialDebt, motif: e.target.value })}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Observations</label>
                  <textarea
                    placeholder="Précisez les termes d'observations ou d'échéances..."
                    value={newOfficialDebt.observation}
                    onChange={(e) => setNewOfficialDebt({ ...newOfficialDebt, observation: e.target.value })}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans h-16 resize-none"
                  />
                </div>

                {/* Optional Attachment File Selection */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pièce jointe justificative</label>
                  <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-cyan-500 transition-colors cursor-pointer bg-slate-50">
                    <input 
                      type="file" 
                      className="hidden" 
                      id="official-attach-file"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setNewOfficialDebt({ ...newOfficialDebt, attachmentName: file.name });
                        }
                      }}
                    />
                    <label htmlFor="official-attach-file" className="cursor-pointer space-y-1 block">
                      <FileText className="w-6 h-6 text-slate-400 mx-auto" />
                      <p className="text-[10px] text-slate-500 font-semibold">
                        {newOfficialDebt.attachmentName ? `📎 ${newOfficialDebt.attachmentName}` : "Glisser-déposer ou cliquer pour scanner un justificatif"}
                      </p>
                      <p className="text-[9px] text-slate-400 font-mono">Format PDF, PNG, JPG supportés</p>
                    </label>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowOfficialModal(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold px-4 py-2.5 rounded-xl transition-all cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
                  >
                    Valider l'Enregistrement
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==================== FORM MODAL 3: REGISTER CURRENT DEBT ==================== */}
      <AnimatePresence>
        {showCurrentModal && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100"
            >
              <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                <h4 className="font-sans font-bold text-base text-slate-800">Enregistrer un Encours de Dette</h4>
                <button onClick={() => setShowCurrentModal(false)} className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer">✕</button>
              </div>

              <form onSubmit={handleCreateCurrentDebt} className="p-6 space-y-4">
                {formError && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-600 p-3 rounded-lg text-xs font-medium flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Date d'enregistrement</label>
                    <input
                      type="date"
                      required
                      value={newCurrentDebt.date}
                      onChange={(e) => setNewCurrentDebt({ ...newCurrentDebt, date: e.target.value })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Montant en FC</label>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="FC"
                      value={newCurrentDebt.amount || ''}
                      onChange={(e) => setNewCurrentDebt({ ...newCurrentDebt, amount: Number(e.target.value) })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Succursale</label>
                    <select
                      value={newCurrentDebt.agencyId}
                      onChange={(e) => setNewCurrentDebt({ ...newCurrentDebt, agencyId: e.target.value })}
                      required
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans cursor-pointer"
                    >
                      <option value="">-- Succursale --</option>
                      {state.agencies.map(a => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Statut de départ</label>
                    <select
                      value={newCurrentDebt.status}
                      onChange={(e) => setNewCurrentDebt({ ...newCurrentDebt, status: e.target.value as any })}
                      required
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans cursor-pointer"
                    >
                      <option value="En cours">En cours</option>
                      <option value="Partiellement réglée">Partiellement réglée</option>
                      <option value="Soldée">Soldée</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Motif / Origine de l'encours</label>
                  <input
                    type="text"
                    required
                    placeholder="Paiement différé routeur Huawei client..."
                    value={newCurrentDebt.motif}
                    onChange={(e) => setNewCurrentDebt({ ...newCurrentDebt, motif: e.target.value })}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Observations</label>
                  <textarea
                    placeholder="Échéances de règlements, conditions de paiements..."
                    value={newCurrentDebt.observation}
                    onChange={(e) => setNewCurrentDebt({ ...newCurrentDebt, observation: e.target.value })}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans h-20 resize-none"
                  />
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCurrentModal(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold px-4 py-2.5 rounded-xl transition-all cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
                  >
                    Créer la Fiche de Dette
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==================== FORM MODAL 4: REPORT BAD BILLS ==================== */}
      <AnimatePresence>
        {showBadBillModal && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100"
            >
              <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                <h4 className="font-sans font-bold text-base text-slate-800">Signaler un Incident de Mauvais Billets</h4>
                <button onClick={() => setShowBadBillModal(false)} className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer">✕</button>
              </div>

              <form onSubmit={handleCreateBadBill} className="p-6 space-y-4">
                {formError && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-600 p-3 rounded-lg text-xs font-medium flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Date du constat</label>
                    <input
                      type="date"
                      required
                      value={newBadBill.date}
                      onChange={(e) => setNewBadBill({ ...newBadBill, date: e.target.value })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Succursale Rattachée</label>
                    <select
                      value={newBadBill.agencyId}
                      onChange={(e) => setNewBadBill({ ...newBadBill, agencyId: e.target.value })}
                      required
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans cursor-pointer"
                    >
                      <option value="">-- Choisir --</option>
                      {state.agencies.map(a => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Valeur du Billet (FC)</label>
                    <select
                      value={newBadBill.billValue}
                      onChange={(e) => setNewBadBill({ ...newBadBill, billValue: Number(e.target.value) })}
                      required
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans cursor-pointer font-mono"
                    >
                      <option value="500">500 FC</option>
                      <option value="1000">1 000 FC</option>
                      <option value="5000">5 000 FC</option>
                      <option value="10000">10 000 FC</option>
                      <option value="20000">20 000 FC</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Quantité</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={newBadBill.quantity}
                      onChange={(e) => setNewBadBill({ ...newBadBill, quantity: Number(e.target.value) })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Origine / Provenance</label>
                    <input
                      type="text"
                      required
                      placeholder="Versement client X, appro..."
                      value={newBadBill.origin}
                      onChange={(e) => setNewBadBill({ ...newBadBill, origin: e.target.value })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Type d'Anomalie</label>
                    <select
                      value={newBadBill.motif}
                      onChange={(e) => setNewBadBill({ ...newBadBill, motif: e.target.value })}
                      required
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans cursor-pointer"
                    >
                      <option value="Billet Mutilé">Billet Mutilé / Usé</option>
                      <option value="Faux Billet">Faux Billet détecté</option>
                      <option value="Refus Bancaire">Billet refusé par la Banque</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Calcul Automatique du Préjudice</label>
                  <div className="bg-rose-50 text-rose-700 font-mono font-bold text-center py-2 rounded-lg text-sm border border-rose-100">
                    Total Incident : {formatFC(Number(newBadBill.billValue) * Number(newBadBill.quantity))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Observations complémentaires</label>
                  <textarea
                    placeholder="Circonstances, scellés de coffre..."
                    value={newBadBill.observation}
                    onChange={(e) => setNewBadBill({ ...newBadBill, observation: e.target.value })}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans h-16 resize-none"
                  />
                </div>

                {/* Optional Photo Scan Upload */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Scanner du Billet / Justificatif</label>
                  <div className="border-2 border-dashed border-slate-200 rounded-xl p-3 text-center hover:border-cyan-500 transition-colors cursor-pointer bg-slate-50">
                    <input 
                      type="file" 
                      className="hidden" 
                      id="bad-bill-scan"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setNewBadBill({ ...newBadBill, attachmentName: file.name });
                        }
                      }}
                    />
                    <label htmlFor="bad-bill-scan" className="cursor-pointer block text-[10px]">
                      <FileText className="w-5 h-5 text-slate-400 mx-auto mb-1" />
                      <p className="text-slate-500 font-semibold truncate">
                        {newBadBill.attachmentName ? `📎 ${newBadBill.attachmentName}` : "Prendre une photo ou uploader le scan"}
                      </p>
                    </label>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBadBillModal(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold px-4 py-2.5 rounded-xl transition-all cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
                  >
                    Déclarer le Préjudice
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==================== FORM MODAL 5: SPIN & WIN CASH ==================== */}
      <AnimatePresence>
        {showSpinWinModal && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100"
            >
              <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                <h4 className="font-sans font-bold text-base text-slate-800">Enregistrer un Gain Spin & Win</h4>
                <button onClick={() => setShowSpinWinModal(false)} className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer">✕</button>
              </div>

              <form onSubmit={handleCreateSpinWin} className="p-6 space-y-4">
                {formError && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-600 p-3 rounded-lg text-xs font-medium flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Date d'opération</label>
                    <input
                      type="date"
                      required
                      value={newSpinWin.date}
                      onChange={(e) => setNewSpinWin({ ...newSpinWin, date: e.target.value })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Montant Cash (FC)</label>
                    <input
                      type="number"
                      required
                      min="100"
                      placeholder="FC"
                      value={newSpinWin.amount || ''}
                      onChange={(e) => setNewSpinWin({ ...newSpinWin, amount: Number(e.target.value) })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Succursale Rattachée</label>
                    <select
                      value={newSpinWin.agencyId}
                      onChange={(e) => setNewSpinWin({ ...newSpinWin, agencyId: e.target.value })}
                      required
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans cursor-pointer"
                    >
                      <option value="">-- Succursale --</option>
                      {state.agencies.map(a => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Référence du Tirage</label>
                    <input
                      type="text"
                      required
                      placeholder="SPIN-GOM-12"
                      value={newSpinWin.reference}
                      onChange={(e) => setNewSpinWin({ ...newSpinWin, reference: e.target.value })}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Motif opérationnel</label>
                  <input
                    type="text"
                    required
                    placeholder="Campagne de fidélisation, bonus d'accueil..."
                    value={newSpinWin.motif}
                    onChange={(e) => setNewSpinWin({ ...newSpinWin, motif: e.target.value })}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Observations</label>
                  <textarea
                    placeholder="Précisions administratives..."
                    value={newSpinWin.observation}
                    onChange={(e) => setNewSpinWin({ ...newSpinWin, observation: e.target.value })}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-800 font-sans h-20 resize-none"
                  />
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSpinWinModal(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold px-4 py-2.5 rounded-xl transition-all cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
                  >
                    Créditer la Caisse d'Agence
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
