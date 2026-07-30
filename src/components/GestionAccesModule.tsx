import React, { useState } from 'react';
import { useBusinessState } from './StateContext';
import { UserAccount } from '../types';
import { ALL_MODULE_IDS, MODULE_DEFINITIONS, hashPassword } from '../utils/auth';
import { 
  ShieldCheck, 
  UserPlus, 
  KeyRound, 
  Edit3, 
  Trash2, 
  UserX, 
  UserCheck, 
  Lock, 
  Search, 
  Check, 
  X, 
  AlertCircle,
  Clock,
  Shield,
  CheckSquare,
  Square,
  RefreshCw
} from 'lucide-react';

export const GestionAccesModule: React.FC = () => {
  const { state, addUser, updateUser, deleteUser, addAuditLog, currentRole, currentUser } = useBusinessState();
  const users = state.users || [];

  const isSuperAdmin = currentRole === 'Super Administrateur' || currentUser?.username === 'bm_super_admin' || currentUser?.role === 'SUPER_ADMIN';

  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState('Directeur des Opérations');
  const [formAssignedSector, setFormAssignedSector] = useState<string>('Tous');
  const [formPassword, setFormPassword] = useState('');
  const [formAgencyId, setFormAgencyId] = useState('20');
  const [formActive, setFormActive] = useState(true);
  const [formModules, setFormModules] = useState<string[]>(ALL_MODULE_IDS.filter(id => id !== 'gestion_acces' && id !== 'gestion_agences'));

  const [resetPassUser, setResetPassUser] = useState<UserAccount | null>(null);
  const [newTempPassword, setNewTempPassword] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  const BANNED_NAMES = ['Aimé Kabeya', 'Sarah Tshiala', 'Jean-Luc Lelo', 'Mireille Bakana'];
  const cleanUsers = users.filter(u => 
    !BANNED_NAMES.some(bn => u.name?.includes(bn)) && 
    u.username !== 'bm_admin'
  );

  const filteredUsers = cleanUsers.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenAdd = () => {
    setEditingUser(null);
    setFormName('');
    setFormUsername('');
    setFormEmail('');
    setFormRole('Directeur des Opérations');
    setFormAssignedSector('Tous');
    setFormPassword('');
    setFormAgencyId('20');
    setFormActive(true);
    setFormModules(ALL_MODULE_IDS.filter(id => id !== 'gestion_acces' && id !== 'gestion_agences'));
    setShowModal(true);
  };

  const handleOpenEdit = (user: UserAccount) => {
    setEditingUser(user);
    setFormName(user.name);
    setFormUsername(user.username || '');
    setFormEmail(user.email);
    setFormRole(user.role);
    setFormAssignedSector(user.assignedSector || (user.role === 'Provincial Kin Est' ? 'Patrick' : user.role === 'Provincial Kin Ouest' ? 'Herman' : 'Tous'));
    setFormPassword('');
    setFormAgencyId(user.agencyId || '20');
    setFormActive(user.active);
    setFormModules(user.allowedModules || ALL_MODULE_IDS.filter(id => id !== 'gestion_acces' && id !== 'gestion_agences'));
    setShowModal(true);
  };

  const handleToggleModule = (modId: string) => {
    setFormModules(prev => 
      prev.includes(modId) ? prev.filter(m => m !== modId) : [...prev, modId]
    );
  };

  const handleSelectAllModules = () => {
    setFormModules(ALL_MODULE_IDS);
  };

  const handleDeselectAllModules = () => {
    setFormModules([]);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formUsername.trim()) {
      alert('Le nom et le nom d\'utilisateur sont obligatoires.');
      return;
    }

    const passHash = formPassword ? await hashPassword(formPassword) : editingUser?.passwordHash;

    if (editingUser) {
      const updated: UserAccount = {
        ...editingUser,
        name: formName.trim(),
        username: formUsername.trim().toLowerCase(),
        email: formEmail.trim().toLowerCase(),
        role: formRole,
        assignedSector: formAssignedSector,
        agencyId: formAgencyId,
        active: formActive,
        allowedModules: formModules,
        ...(passHash ? { passwordHash: passHash } : {})
      };
      await updateUser(updated);
      await addAuditLog('Gestion Accès', `Compte utilisateur modifié : ${updated.name} (${updated.role} - Secteur: ${updated.assignedSector})`);
    } else {
      const newUser: UserAccount = {
        id: `usr-${Date.now()}`,
        name: formName.trim(),
        username: formUsername.trim().toLowerCase(),
        email: formEmail.trim().toLowerCase(),
        passwordHash: passHash,
        role: formRole,
        assignedSector: formAssignedSector,
        agencyId: formAgencyId,
        active: formActive,
        allowedModules: formModules,
        lastLogin: new Date().toISOString()
      };
      await addUser(newUser);
      await addAuditLog('Gestion Accès', `Nouveau compte créé : ${newUser.name} (${newUser.role} - Secteur: ${newUser.assignedSector})`);
    }

    setShowModal(false);
  };

  const handleToggleActive = async (user: UserAccount) => {
    const updated = { ...user, active: !user.active };
    await updateUser(updated);
    await addAuditLog('Gestion Accès', `Statut compte de ${user.name} changé à : ${updated.active ? 'Actif' : 'Inactif'}`);
  };

  const handleDelete = async (user: UserAccount) => {
    if (user.role === 'Super Administrateur' && user.username === 'bm_super_admin') {
      alert('Le compte Super Administrateur principal ne peut pas être supprimé.');
      return;
    }
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer définitivement le compte de ${user.name} ?`)) {
      await deleteUser(user.id);
      await addAuditLog('Gestion Accès', `Compte utilisateur supprimé : ${user.name}`);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPassUser || !newTempPassword.trim()) return;
    const passHash = await hashPassword(newTempPassword.trim());
    const updated = {
      ...resetPassUser,
      passwordHash: passHash,
      loginAttempts: 0,
      lockedUntil: undefined
    };
    await updateUser(updated);
    await addAuditLog('Gestion Accès', `Réinitialisation mot de passe pour ${resetPassUser.name}`);
    setResetSuccess(`Mot de passe réinitialisé avec succès pour ${resetPassUser.name} !`);
    setTimeout(() => {
      setResetPassUser(null);
      setNewTempPassword('');
      setResetSuccess('');
    }, 1500);
  };

  return (
    <div className="space-y-6 text-slate-100 font-sans pb-12">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex items-center gap-4 relative z-10">
          <div className="p-4 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30 text-cyan-400">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[10px] font-bold tracking-wider uppercase">
                Réservé Super Admin
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white mt-1">
              Gestion des Accès & Sécurité
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Supervision centrale des comptes administrateurs, mots de passe et périmètres d'accès OPS CONTROL.
            </p>
          </div>
        </div>

        {isSuperAdmin && (
          <button
            onClick={handleOpenAdd}
            className="relative z-10 px-5 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-xs transition-all shadow-lg shadow-cyan-500/20 cursor-pointer flex items-center justify-center gap-2 active:scale-95 shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ AJOUTER UN ADMINISTRATEUR RÉEL</span>
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Total Administrateurs</p>
            <p className="text-2xl font-black text-white mt-1">{cleanUsers.length}</p>
          </div>
          <div className="p-3 bg-slate-800 rounded-xl text-slate-400">
            <Shield className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Comptes Actifs</p>
            <p className="text-2xl font-black text-emerald-400 mt-1">
              {cleanUsers.filter(u => u.active).length}
            </p>
          </div>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Comptes Inactifs</p>
            <p className="text-2xl font-black text-rose-400 mt-1">
              {cleanUsers.filter(u => !u.active).length}
            </p>
          </div>
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400">
            <UserX className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Périmètre Système</p>
            <p className="text-2xl font-black text-cyan-400 mt-1">17 Modules</p>
          </div>
          <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
            <Lock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Rechercher par nom, username, rôle..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
            />
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {filteredUsers.length} compte(s) affiché(s)
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-800/80">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 font-mono text-[10px] uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Administrateur</th>
                <th className="px-4 py-3">Identifiant</th>
                <th className="px-4 py-3">Rôle</th>
                <th className="px-4 py-3">Secteur Assigné</th>
                <th className="px-4 py-3">Modules Autorisés</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Dernière Connexion</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredUsers.map((u) => {
                const allowedCount = (u.allowedModules || ALL_MODULE_IDS).length;
                const isSuper = u.role === 'Super Administrateur' || u.role === 'SUPER_ADMIN' || u.username === 'bm_super_admin';
                const sectorVal = u.assignedSector || (u.role === 'Provincial Kin Est' ? 'Patrick' : u.role === 'Provincial Kin Ouest' ? 'Herman' : 'Tous');

                return (
                  <tr key={u.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-medium text-white">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                          isSuper ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40' : 'bg-slate-800 text-slate-300'
                        }`}>
                          {u.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-white text-xs">{u.name}</p>
                          <p className="text-[10px] text-slate-400">{u.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 font-mono font-bold text-cyan-400">
                      @{u.username || 'bm_admin'}
                    </td>

                    <td className="px-4 py-3 font-semibold text-slate-300">
                      <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                        isSuper 
                          ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30' 
                          : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/30'
                      }`}>
                        {u.role}
                      </span>
                    </td>

                    <td className="px-4 py-3 font-bold">
                      {sectorVal === 'Patrick' || sectorVal === 'KIN EST' ? (
                        <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          KIN EST (Patrick)
                        </span>
                      ) : sectorVal === 'Herman' || sectorVal === 'KIN OUEST' ? (
                        <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          KIN OUEST (Herman)
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                          Tous les secteurs
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono border border-slate-700">
                        {isSuper ? 'Accès Total (17/17)' : `${allowedCount}/17 modules`}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      {u.active ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold text-[10px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Actif
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold text-[10px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400" /> Inactif
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                      {u.lastLogin ? new Date(u.lastLogin).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Récente'}
                    </td>

                    <td className="px-4 py-3 text-right">
                      {isSuperAdmin ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(u)}
                            title="Modifier le compte"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => {
                              setResetPassUser(u);
                              setNewTempPassword('OPS@2026!Secure');
                            }}
                            title="Réinitialiser mot de passe"
                            className="p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 transition-colors cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleToggleActive(u)}
                            title={u.active ? 'Désactiver le compte' : 'Activer le compte'}
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                              u.active 
                                ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/30' 
                                : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                            }`}
                          >
                            {u.active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          </button>

                          {!isSuper && (
                            <button
                              onClick={() => handleDelete(u)}
                              title="Supprimer le compte"
                              className="p-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-800/40 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-mono italic">Lecture seule</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit User Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {editingUser ? `Modifier le compte : ${editingUser.name}` : 'Ajouter un nouvel Administrateur'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Définissez l'identifiant, le mot de passe et les modules autorisés.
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

            <form onSubmit={handleSaveUser} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Nom complet <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="ex: Michel MATSHINGOY"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Identifiant / Username <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value)}
                    placeholder="ex: michel_matshingoy"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-cyan-500/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Adresse Email
                  </label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="ex: michel.matshingoy@caratgroupe.cd"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Rôle de l'administrateur <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={formRole}
                    onChange={(e) => {
                      const newRole = e.target.value;
                      setFormRole(newRole);
                      if (newRole === 'Provincial Kin Est') setFormAssignedSector('Patrick');
                      else if (newRole === 'Provincial Kin Ouest') setFormAssignedSector('Herman');
                      else setFormAssignedSector('Tous');
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500/50 cursor-pointer"
                  >
                    <option value="Super Administrateur">Super Administrateur</option>
                    <option value="Directeur des Opérations">Directeur des Opérations</option>
                    <option value="Provincial Kin Est">Provincial Kin Est (Patrick MUBIAYI)</option>
                    <option value="Provincial Kin Ouest">Provincial Kin Ouest (Herman NKELA)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Secteur Assigné <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={formAssignedSector}
                    onChange={(e) => setFormAssignedSector(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500/50 cursor-pointer"
                  >
                    <option value="Tous">Tous les secteurs (Vue globale)</option>
                    <option value="Patrick">KIN EST (Patrick MUBIAYI)</option>
                    <option value="Herman">KIN OUEST (Herman NKELA)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    {editingUser ? 'Nouveau Mot de passe (Laisser vide si inchangé)' : 'Mot de passe temporaire'}
                  </label>
                  <input
                    type="text"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder={editingUser ? '••••••••' : 'ex: OPS@2026!Secure'}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-cyan-500/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Statut du compte
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormActive(!formActive)}
                    className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border font-bold text-xs transition-all cursor-pointer ${
                      formActive 
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                    }`}
                  >
                    {formActive ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
                    <span>{formActive ? 'Compte Actif' : 'Compte Inactif'}</span>
                  </button>
                </div>
              </div>

              {/* Modules Autorisés Selection */}
              <div className="space-y-3 pt-3 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Modules autorisés ({formModules.length}/{ALL_MODULE_IDS.length})</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAllModules}
                      className="text-[10px] font-bold text-cyan-400 hover:underline cursor-pointer"
                    >
                      Tout cocher
                    </button>
                    <span className="text-slate-600">|</span>
                    <button
                      type="button"
                      onClick={handleDeselectAllModules}
                      className="text-[10px] font-bold text-slate-400 hover:underline cursor-pointer"
                    >
                      Tout décocher
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-3 bg-slate-950 rounded-2xl border border-slate-800">
                  {MODULE_DEFINITIONS.map((m) => {
                    const isChecked = formModules.includes(m.id);
                    return (
                      <label
                        key={m.id}
                        onClick={() => handleToggleModule(m.id)}
                        className={`flex items-start gap-2.5 p-2 rounded-xl border transition-all cursor-pointer select-none ${
                          isChecked 
                            ? 'bg-cyan-500/10 border-cyan-500/30 text-white' 
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <div className={`mt-0.5 shrink-0 ${isChecked ? 'text-cyan-400' : 'text-slate-600'}`}>
                          {isChecked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold leading-tight">{m.label}</p>
                          <p className="text-[10px] text-slate-500 leading-tight mt-0.5">{m.description}</p>
                        </div>
                      </label>
                    );
                  })}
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
                  className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs cursor-pointer shadow-lg shadow-cyan-500/20"
                >
                  {editingUser ? 'Enregistrer les modifications' : 'Créer l\'administrateur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetPassUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Réinitialiser le mot de passe</h3>
                  <p className="text-xs text-slate-400">{resetPassUser.name} (@{resetPassUser.username})</p>
                </div>
              </div>
              <button
                onClick={() => setResetPassUser(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetSuccess ? (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{resetSuccess}</span>
              </div>
            ) : (
              <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Nouveau mot de passe temporaire
                  </label>
                  <input
                    type="text"
                    required
                    value={newTempPassword}
                    onChange={(e) => setNewTempPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-amber-500/50"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setResetPassUser(null)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer shadow-lg shadow-amber-500/20"
                  >
                    Valider la réinitialisation
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
