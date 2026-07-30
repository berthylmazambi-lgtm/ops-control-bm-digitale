export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export const ALL_MODULE_IDS = [
  'vision_ops',
  'dashboard_agence',
  'dashboard_dettes',
  'dashboard_presence',
  'logistique',
  'guichet',
  'dette',
  'pilotage',
  'strategie',
  'suivi_operationnel',
  'saisies_retard',
  'spinwin',
  'rapports',
  'diagnostic',
  'administration',
  'gestion_acces',
  'gestion_agences'
];

export const MODULE_DEFINITIONS = [
  { id: 'vision_ops', label: 'Vision OPS CONTROL', description: 'Tableau de bord exécutif et KPIs d\'ensemble' },
  { id: 'dashboard_agence', label: 'Fonctionnement Interne', description: 'Gestion globale des agences et caisses' },
  { id: 'dashboard_dettes', label: 'Évolution des Dettes', description: 'Monitoring synthétique du portefeuille de dettes' },
  { id: 'dashboard_presence', label: 'Présence sur Terrain', description: 'Suivi de la présence des commissionnaires' },
  { id: 'logistique', label: 'Situation Logistique', description: 'Mouvements et stocks d\'équipements' },
  { id: 'guichet', label: 'Mouvement du Personnel', description: 'Registre des présences et absences du personnel' },
  { id: 'dette', label: 'Dettes & Encours', description: 'Detail des créances, mauvais billets et règlements' },
  { id: 'pilotage', label: 'Pilotage Opérationnel', description: 'Saisies quotidiennes et suivi mensuel des dettes' },
  { id: 'strategie', label: 'Pilotage Stratégique', description: 'Objectifs et analyses de performance avancées' },
  { id: 'suivi_operationnel', label: 'Suivi Opérationnel des Agences', description: 'Consolidation du matériel connecté et statut opérationnel' },
  { id: 'saisies_retard', label: 'Saisies en retard', description: 'Détection des agences en retard de saisie' },
  { id: 'spinwin', label: 'Évolution Spin & Win', description: 'Suivi des ventes et fermetures mensuelles Spin & Win' },
  { id: 'rapports', label: 'Rapports & Exports', description: 'Génération de comptes-rendus et exports Excel/PDF' },
  { id: 'diagnostic', label: 'Diagnostic IA', description: 'Analyses prédictives par intelligence artificielle' },
  { id: 'administration', label: 'Administration', description: 'Configuration globale et paramètres système' },
  { id: 'gestion_acces', label: 'Gestion Accès', description: 'Supervision des accès et comptes utilisateurs (Super Admin)' },
  { id: 'gestion_agences', label: 'Gestion Agences', description: 'Gestion dynamique et création des agences (Super Admin)' },
];
