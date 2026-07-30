import React, { useState } from 'react';
import { useBusinessState } from './StateContext';
import { Agency, OperationalRecord, OperationalDebt, CommissionairePresenceRecord, PilotageStartDebt, PilotageDailyDebt, SpinSale, DailyLogisticReport } from '../types';
import { 
  Building2, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  Copy, 
  MapPin, 
  UserCheck, 
  Phone, 
  Mail, 
  X, 
  Check, 
  Layers, 
  Globe, 
  RefreshCw, 
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  Activity,
  Users,
  Package,
  Receipt,
  Sparkles
} from 'lucide-react';

export const GestionAgencesModule: React.FC = () => {
  const { 
    state, 
    addAgency, 
    updateAgency, 
    deleteAgency, 
    addAuditLog,
    resetToDefault
  } = useBusinessState();

  const agencies = state.agencies || [];

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSectorFilter, setSelectedSectorFilter] = useState<string>('Tous');
  const [showModal, setShowModal] = useState(false);
  const [editingAgency, setEditingAgency] = useState<Agency | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formCity, setFormCity] = useState('Kinshasa');
  const [formSector, setFormSector] = useState<string>('Patrick');
  const [formManager1Name, setFormManager1Name] = useState('');
  const [formManager1Phone, setFormManager1Phone] = useState('');
  const [formManager1Email, setFormManager1Email] = useState('');
  const [formManager2Name, setFormManager2Name] = useState('');
  const [formManager2Phone, setFormManager2Phone] = useState('');
  const [formManager2Email, setFormManager2Email] = useState('');
  const [formBookAmount, setFormBookAmount] = useState<number>(5000000);
  const [formActive, setFormActive] = useState(true);

  const filteredAgencies = agencies.filter(a => {
    const matchesSearch = 
      a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.city && a.city.toLowerCase().includes(searchTerm.toLowerCase())) ||
      a.manager.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.managerAdjoint && a.managerAdjoint.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesSector = selectedSectorFilter === 'Tous' || a.sector === selectedSectorFilter;

    return matchesSearch && matchesSector;
  });

  const handleOpenAdd = () => {
    setEditingAgency(null);
    setFormName('');
    setFormCity('Kinshasa');
    setFormSector('Patrick');
    setFormManager1Name('');
    setFormManager1Phone('');
    setFormManager1Email('');
    setFormManager2Name('');
    setFormManager2Phone('');
    setFormManager2Email('');
    setFormBookAmount(5000000);
    setFormActive(true);
    setShowModal(true);
  };

  const handleOpenEdit = (ag: Agency) => {
    setEditingAgency(ag);
    setFormName(ag.name);
    setFormCity(ag.city || 'Kinshasa');
    setFormSector(ag.sector);
    setFormManager1Name(ag.manager);
    setFormManager1Phone(ag.phone || '');
    setFormManager1Email(ag.managerEmail || '');
    setFormManager2Name(ag.managerAdjoint || '');
    setFormManager2Phone(ag.phoneAdjoint || '');
    setFormManager2Email(ag.emailAdjoint || '');
    setFormBookAmount(ag.initialBookAmount || 5000000);
    setFormActive(ag.active);
    setShowModal(true);
  };

  const handleDuplicate = async (ag: Agency) => {
    const nextNum = agencies.length + 1;
    const newAgency: Agency = {
      ...ag,
      id: `${nextNum}`,
      name: `${ag.name} (Copie)`,
      createdAt: new Date().toISOString(),
      bookAmountHistory: []
    };
    await addAgency(newAgency);
    await addAuditLog('Gestion Agences', `Duplication d'agence : ${newAgency.name} créée à partir de ${ag.name}`);
  };

  const handleSaveAgency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formManager1Name.trim()) {
      alert('Veuillez renseigner le nom de l\'agence et le manager principal.');
      return;
    }

    if (editingAgency) {
      const updated: Agency = {
        ...editingAgency,
        name: formName.trim(),
        city: formCity.trim(),
        sector: formSector as any,
        manager: formManager1Name.trim(),
        phone: formManager1Phone.trim(),
        managerEmail: formManager1Email.trim(),
        managerAdjoint: formManager2Name.trim(),
        phoneAdjoint: formManager2Phone.trim(),
        emailAdjoint: formManager2Email.trim(),
        initialBookAmount: formBookAmount,
        currentBookAmount: editingAgency.currentBookAmount || formBookAmount,
        active: formActive,
        lastModifiedAt: new Date().toISOString(),
        lastModifiedBy: 'Super Administrateur'
      };
      await updateAgency(updated);
      await addAuditLog('Gestion Agences', `Fiche agence modifiée : ${updated.name}`);
    } else {
      const nextId = `${agencies.length + 1}`;
      const newAgency: Agency = {
        id: nextId,
        name: formName.trim(),
        city: formCity.trim(),
        sector: formSector as any,
        manager: formManager1Name.trim(),
        phone: formManager1Phone.trim(),
        managerEmail: formManager1Email.trim(),
        managerAdjoint: formManager2Name.trim(),
        phoneAdjoint: formManager2Phone.trim(),
        emailAdjoint: formManager2Email.trim(),
        initialBookAmount: formBookAmount,
        currentBookAmount: formBookAmount,
        bookAmountHistory: [{
          id: `hist-init-${nextId}`,
          date: new Date().toISOString(),
          prevAmount: 0,
          newAmount: formBookAmount,
          reason: 'Initialisation à la création de l\'agence',
          author: 'Berthyl MANZAMBI MALOBA'
        }],
        active: formActive,
        createdAt: new Date().toISOString(),
        lastModifiedAt: new Date().toISOString(),
        lastModifiedBy: 'Super Administrateur'
      };

      await addAgency(newAgency);
      await addAuditLog('Gestion Agences', `Nouvelle agence créée et répliquée dans l'ensemble des modules : ${newAgency.name} (${newAgency.sector})`);
    }

    setShowModal(false);
  };

  const handleDelete = async (ag: Agency) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer définitivement l'agence ${ag.name} ? Cette action retirera l'agence de tous les modules.`)) {
      await deleteAgency(ag.id);
      await addAuditLog('Gestion Agences', `Agence supprimée : ${ag.name}`);
    }
  };

  return (
    <div className="space-y-6 text-slate-100 font-sans pb-12">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-4 relative z-10">
          <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/30 text-blue-400">
            <Building2 className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-[10px] font-bold tracking-wider uppercase">
                Base de données Agences
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white mt-1">
              Gestion Dynamique des Agences
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Ajoutez, modifiez ou dupliquez une agence. Toute création est répliquée automatiquement dans l'ensemble des 17 modules OPS CONTROL.
            </p>
          </div>
        </div>

        {/* GROS BOUTON BLEU D'AJOUT */}
        <button
          onClick={handleOpenAdd}
          className="relative z-10 px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs transition-all shadow-xl shadow-blue-600/30 cursor-pointer flex items-center justify-center gap-2.5 active:scale-95 shrink-0 uppercase tracking-wide border border-blue-400/40"
        >
          <Plus className="w-5 h-5 stroke-[3]" />
          <span>+ Ajouter une Nouvelle Agence</span>
        </button>
      </div>

      {/* Replications Highlights Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-slate-400 font-bold flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <span>Multi-réplication automatique active :</span>
        </span>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-300">
          <span className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 flex items-center gap-1">
            <Activity className="w-3 h-3 text-cyan-400" /> Vision OPS
          </span>
          <span className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 flex items-center gap-1">
            <Users className="w-3 h-3 text-emerald-400" /> Managers 1 & 2
          </span>
          <span className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 flex items-center gap-1">
            <Receipt className="w-3 h-3 text-amber-400" /> Dettes & Encours
          </span>
          <span className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 flex items-center gap-1">
            <Package className="w-3 h-3 text-purple-400" /> Logistique
          </span>
          <span className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-pink-400" /> Spin & Win
          </span>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Total Agences Réseau</p>
            <p className="text-2xl font-black text-white mt-1">{agencies.length}</p>
          </div>
          <div className="p-3 bg-slate-800 rounded-xl text-blue-400">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Secteur Patrick (Kin Est)</p>
            <p className="text-2xl font-black text-emerald-400 mt-1">
              {agencies.filter(a => a.sector === 'Patrick').length}
            </p>
          </div>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
            <MapPin className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Secteur Herman (Kin Ouest)</p>
            <p className="text-2xl font-black text-purple-400 mt-1">
              {agencies.filter(a => a.sector === 'Herman').length}
            </p>
          </div>
          <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400">
            <MapPin className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Autres Secteurs / Provinces</p>
            <p className="text-2xl font-black text-cyan-400 mt-1">
              {agencies.filter(a => a.sector !== 'Patrick' && a.sector !== 'Herman').length}
            </p>
          </div>
          <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
            <Globe className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Rechercher par nom, manager, ville..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500/50"
              />
            </div>

            <select
              value={selectedSectorFilter}
              onChange={(e) => setSelectedSectorFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500/50 cursor-pointer shrink-0"
            >
              <option value="Tous">Tous les secteurs</option>
              <option value="Patrick">Secteur Patrick (Kin Est)</option>
              <option value="Herman">Secteur Herman (Kin Ouest)</option>
              <option value="Secteur Nord">Secteur Nord</option>
              <option value="Secteur Sud">Secteur Sud</option>
              <option value="Secteur Est">Secteur Est</option>
              <option value="Secteur Ouest">Secteur Ouest</option>
              <option value="Secteur Centre">Secteur Centre</option>
            </select>
          </div>

          <span className="text-xs text-slate-400 font-mono">
            {filteredAgencies.length} agence(s) sur {agencies.length}
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-800/80">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 font-mono text-[10px] uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">ID / Agence</th>
                <th className="px-4 py-3">Ville & Secteur</th>
                <th className="px-4 py-3">Manager 1 (Principal)</th>
                <th className="px-4 py-3">Manager 2 (Adjoint)</th>
                <th className="px-4 py-3">Montant Livre Init.</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredAgencies.map((ag) => (
                <tr key={ag.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/30 flex items-center justify-center font-mono font-bold text-xs">
                        #{ag.id}
                      </div>
                      <div>
                        <p className="font-bold text-white text-xs">{ag.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">ID Doc: {ag.id}</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-200">{ag.city || 'Kinshasa'}</p>
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-cyan-400 border border-slate-700 mt-0.5">
                      {ag.sector}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{ag.manager}</div>
                    {ag.phone && (
                      <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                        <Phone className="w-2.5 h-2.5 text-slate-500" /> {ag.phone}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-300">{ag.managerAdjoint || 'Non renseigné'}</div>
                    {ag.phoneAdjoint && (
                      <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                        <Phone className="w-2.5 h-2.5 text-slate-500" /> {ag.phoneAdjoint}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3 font-mono font-bold text-cyan-400">
                    {(ag.initialBookAmount || 0).toLocaleString('fr-FR')} FC
                  </td>

                  <td className="px-4 py-3">
                    {ag.active ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold text-[10px]">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Opérationnelle
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700 font-bold text-[10px]">
                        Archivée
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(ag)}
                        title="Modifier la fiche agence"
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDuplicate(ag)}
                        title="Dupliquer cette agence"
                        className="p-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 transition-colors cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDelete(ag)}
                        title="Supprimer l'agence"
                        className="p-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-800/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Agency Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/30">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {editingAgency ? `Modifier l'agence : ${editingAgency.name}` : 'Ajouter une Nouvelle Agence'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Saisissez les informations de l'agence. La structure sera synchronisée dans tous les onglets.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAgency} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Nom de l'agence <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="ex: Agence Kolwezi 2"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Ville <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    placeholder="ex: Kinshasa, Kolwezi, Lubumbashi"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Secteur / Zone <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={formSector}
                    onChange={(e) => setFormSector(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500/50 cursor-pointer"
                  >
                    <option value="Patrick">Secteur Patrick (Kin Est)</option>
                    <option value="Herman">Secteur Herman (Kin Ouest)</option>
                    <option value="Secteur Nord">Secteur Nord</option>
                    <option value="Secteur Sud">Secteur Sud</option>
                    <option value="Secteur Est">Secteur Est</option>
                    <option value="Secteur Ouest">Secteur Ouest</option>
                    <option value="Secteur Centre">Secteur Centre</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Montant du Livre initial (FC)
                  </label>
                  <input
                    type="number"
                    value={formBookAmount}
                    onChange={(e) => setFormBookAmount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-cyan-400 font-mono font-bold focus:outline-none focus:border-blue-500/50"
                  />
                </div>
              </div>

              {/* Managers Section */}
              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-4">
                <p className="text-xs font-bold text-blue-400 uppercase tracking-wider font-mono">
                  Équipe de Management (2 Responsables)
                </p>

                {/* Manager 1 */}
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-slate-300">Manager 1 (Principal) <span className="text-rose-400">*</span></p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      value={formManager1Name}
                      onChange={(e) => setFormManager1Name(e.target.value)}
                      placeholder="Nom complet Manager 1"
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                    <input
                      type="text"
                      value={formManager1Phone}
                      onChange={(e) => setFormManager1Phone(e.target.value)}
                      placeholder="Téléphone ex: +243..."
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                    />
                    <input
                      type="email"
                      value={formManager1Email}
                      onChange={(e) => setFormManager1Email(e.target.value)}
                      placeholder="Email Manager 1"
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Manager 2 */}
                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  <p className="text-[11px] font-bold text-slate-300">Manager 2 (Adjoint / Second)</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={formManager2Name}
                      onChange={(e) => setFormManager2Name(e.target.value)}
                      placeholder="Nom complet Manager 2"
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                    <input
                      type="text"
                      value={formManager2Phone}
                      onChange={(e) => setFormManager2Phone(e.target.value)}
                      placeholder="Téléphone ex: +243..."
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                    />
                    <input
                      type="email"
                      value={formManager2Email}
                      onChange={(e) => setFormManager2Email(e.target.value)}
                      placeholder="Email Manager 2"
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs cursor-pointer shadow-lg shadow-blue-600/30 uppercase tracking-wide border border-blue-400/30"
                >
                  {editingAgency ? 'Enregistrer les modifications' : '+ Créer & Répliquer Agence'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
