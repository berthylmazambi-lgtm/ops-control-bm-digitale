import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { BusinessState } from './src/types.js';

dotenv.config();

const isESM = typeof import.meta !== 'undefined' && import.meta.url;
const currentFilename = isESM ? fileURLToPath(import.meta.url) : (typeof __filename !== 'undefined' ? __filename : '');
const currentDirname = isESM ? path.dirname(currentFilename) : (typeof __dirname !== 'undefined' ? __dirname : '');

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Initial Seed Data (22 agencies grouped by Sector Patrick & Sector Herman)
const defaultState: BusinessState = {
  agencies: [
    // Secteur Patrick (10 agencies)
    { id: '1', name: 'Kinshasa.PT.Mont ngafula.7', sector: 'Patrick', manager: 'Jean Kabongo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 601', active: true, initialBookAmount: 1500000, currentBookAmount: 1500000, bookAmountHistory: [] },
    { id: '2', name: 'Kinshasa.Rond Point Ngaba.28', sector: 'Patrick', manager: 'Marie-Claire Tshibola', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 602', active: true, initialBookAmount: 1200000, currentBookAmount: 1200000, bookAmountHistory: [] },
    { id: '3', name: 'Kinshasa.Lemba.4', sector: 'Patrick', manager: 'Pierre Kalonji', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 603', active: true, initialBookAmount: 1800000, currentBookAmount: 1800000, bookAmountHistory: [] },
    { id: '4', name: 'Kinshasa.Matete.61', sector: 'Patrick', manager: 'Sarah Mwamba', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 604', active: true, initialBookAmount: 1400000, currentBookAmount: 1400000, bookAmountHistory: [] },
    { id: '5', name: 'Kinshasa.Macrevette.3', sector: 'Patrick', manager: 'Robert Mamba', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 605', active: true, initialBookAmount: 1100000, currentBookAmount: 1100000, bookAmountHistory: [] },
    { id: '6', name: 'Kinshasa.Ste Therese.45', sector: 'Patrick', manager: 'Eugénie Bakana', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 606', active: true, initialBookAmount: 1600000, currentBookAmount: 1600000, bookAmountHistory: [] },
    { id: '7', name: 'Kinshasa.Kimbanseke.52', sector: 'Patrick', manager: 'Daniel Lelo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 607', active: true, initialBookAmount: 1350000, currentBookAmount: 1350000, bookAmountHistory: [] },
    { id: '8', name: 'Kinshasa.Bibwa.73', sector: 'Patrick', manager: 'Grace Kabeya', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 608', active: true, initialBookAmount: 1000000, currentBookAmount: 1000000, bookAmountHistory: [] },
    { id: '9', name: 'Kinshasa.Maluku.20', sector: 'Patrick', manager: 'André Mutombo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 609', active: true, initialBookAmount: 900000, currentBookAmount: 900000, bookAmountHistory: [] },
    { id: '22', name: 'MS.Kinshasa.Maluku.80', sector: 'Patrick', manager: 'Ferdinand Lelo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 622', active: true, initialBookAmount: 1050000, currentBookAmount: 1050000, bookAmountHistory: [] },
    
    // Secteur Herman (12 agencies)
    { id: '10', name: 'Kinshasa.UPN.64', sector: 'Herman', manager: 'Nathalie Tshiala', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 610', active: true, initialBookAmount: 2000000, currentBookAmount: 2000000, bookAmountHistory: [] },
    { id: '11', name: 'Kinshasa.Pompage.72', sector: 'Herman', manager: 'David Kabasele', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 611', active: true, initialBookAmount: 1500000, currentBookAmount: 1500000, bookAmountHistory: [] },
    { id: '12', name: 'Kinshasa.PT.Delvaux.87', sector: 'Herman', manager: 'Rachel Bakana', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 612', active: true, initialBookAmount: 1700000, currentBookAmount: 1700000, bookAmountHistory: [] },
    { id: '13', name: 'Kinshasa.Ozone.32', sector: 'Herman', manager: 'Michel Lelo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 613', active: true, initialBookAmount: 1600000, currentBookAmount: 1600000, bookAmountHistory: [] },
    { id: '14', name: 'Kinshasa.Kintambo.59', sector: 'Herman', manager: 'Justin Mamba', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 614', active: true, initialBookAmount: 1550000, currentBookAmount: 1550000, bookAmountHistory: [] },
    { id: '15', name: 'Kinshasa.Bandal.1', sector: 'Herman', manager: 'Patrick Herman', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 615', active: true, initialBookAmount: 2200000, currentBookAmount: 2200000, bookAmountHistory: [] },
    { id: '16', name: 'Kinshasa.Mariano.75', sector: 'Herman', manager: 'Sandrine Kalonji', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 616', active: true, initialBookAmount: 1450000, currentBookAmount: 1450000, bookAmountHistory: [] },
    { id: '17', name: 'Kinshasa.Victoire.2', sector: 'Herman', manager: 'Christian Kabongo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 617', active: true, initialBookAmount: 2500000, currentBookAmount: 2500000, bookAmountHistory: [] },
    { id: '18', name: 'Kinshasa.Bon marché.69', sector: 'Herman', manager: 'Aimé Kabeya', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 618', active: true, initialBookAmount: 1900000, currentBookAmount: 1900000, bookAmountHistory: [] },
    { id: '19', name: 'Kinshasa.Huilerie.5', sector: 'Herman', manager: 'Mireille Bakana', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 619', active: true, initialBookAmount: 1800000, currentBookAmount: 1800000, bookAmountHistory: [] },
    { id: '20', name: 'Kinshasa.Gombe.75', sector: 'Herman', manager: 'Berthyl Mazambi', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 620', active: true, initialBookAmount: 3000000, currentBookAmount: 3000000, bookAmountHistory: [] },
    { id: '21', name: 'Kinshasa.Kingabwa.38', sector: 'Herman', manager: 'Faustin Lelo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 621', active: true, initialBookAmount: 1200000, currentBookAmount: 1200000, bookAmountHistory: [] },
  ],
  logisticItems: [
    { id: '1', name: 'Routeur 4G LTE Huawei B535', sku: 'HW-4G-B535', availableStock: 45, transitStock: 10, price: 85, unit: 'pcs' },
    { id: '2', name: 'Laptop HP ProBook 450 G9', sku: 'HP-PB-450G9', availableStock: 18, transitStock: 5, price: 680, unit: 'pcs' },
    { id: '3', name: 'Onduleur APC Back-UPS 1400VA', sku: 'APC-UPS-1400', availableStock: 22, transitStock: 0, price: 175, unit: 'pcs' },
    { id: '4', name: 'Câble Réseau FTP Cat6 305m', sku: 'FTP-CAT6-305', availableStock: 15, transitStock: 2, price: 110, unit: 'bobine' },
  ],
  logisticShipments: [
    { id: 'ship-1', trackingNumber: 'TRK-SBMS-8812', productId: '1', productName: 'Routeur 4G LTE Huawei B535', quantity: 10, sourceAgencyId: '20', sourceAgencyName: 'Gombe', destAgencyId: '1', destAgencyName: 'Mont Ngafula', status: 'En transit', createdAt: '2026-07-10T14:30:00Z' },
    { id: 'ship-2', trackingNumber: 'TRK-SBMS-3490', productId: '2', productName: 'Laptop HP ProBook 450 G9', quantity: 2, sourceAgencyId: '20', sourceAgencyName: 'Gombe', destAgencyId: '10', destAgencyName: 'UPN', status: 'Reçu', createdAt: '2026-07-08T09:15:00Z' },
  ],
  counterOperations: [
    { id: 'op-1', agencyId: '20', agencyName: 'Gombe', type: 'Entrée', category: 'Versement client', amount: 550000, description: 'Paiement facture installation réseau Client Carat Groupe', status: 'Validé', date: '2026-07-11', createdAt: '2026-07-11T10:00:00Z' },
    { id: 'op-2', agencyId: '1', agencyName: 'Mont Ngafula', type: 'Sortie', category: 'Dépense de fonctionnement', amount: 45000, description: 'Achat de carburant pour générateur de secours (90 Litres)', status: 'Validé', date: '2026-07-11', createdAt: '2026-07-11T11:20:00Z' },
    { id: 'op-3', agencyId: '10', agencyName: 'UPN', type: 'Sortie', category: 'Retrait', amount: 120000, description: 'Retrait cash banque pour approvisionnement petite caisse locale', status: 'Validé', date: '2026-07-10', createdAt: '2026-07-10T16:45:00Z' },
    { id: 'op-4', agencyId: '3', agencyName: 'Lemba', type: 'Sortie', category: 'Transfert de fonds', amount: 300000, description: 'Virement interne vers compte principal Gombe', status: 'En attente', date: '2026-07-11', createdAt: '2026-07-11T08:00:00Z' },
  ],
  debtRecords: [
    { id: 'debt-1', clientName: 'Mamba Telecom Sarl', phone: '+243 811 223 344', agencyId: '20', agencyName: 'Gombe', initialAmount: 450000, currentAmount: 300000, category: 'Client', status: 'Actif', createdAt: '2026-06-15T09:00:00Z', payments: [{ id: 'p-1', amount: 150000, date: '2026-07-01', note: 'Premier acompte par chèque rawbank' }] },
    { id: 'debt-2', clientName: 'Kalamu Tech Sprl', phone: '+243 999 554 433', agencyId: '10', agencyName: 'UPN', initialAmount: 1200000, currentAmount: 400000, category: 'Partenaire', status: 'Actif', createdAt: '2026-05-10T11:00:00Z', payments: [{ id: 'p-2', amount: 500000, date: '2026-06-10', note: 'Acompte par virement Ecobank' }, { id: 'p-3', amount: 300000, date: '2026-07-05', note: 'Deuxième tranche en espèces' }] },
    { id: 'debt-3', clientName: 'Ets Kabeya Logistics', phone: '+243 854 321 098', agencyId: '3', agencyName: 'Lemba', initialAmount: 320000, currentAmount: 0, category: 'Fournisseur', status: 'Remboursé', createdAt: '2026-06-20T10:00:00Z', payments: [{ id: 'p-4', amount: 320000, date: '2026-07-09', note: 'Solde total réglé par virement mobile money' }] },
  ],
  spinActivities: [
    { id: 'spin-1', customerName: 'Jean-Pierre Kabamba', phone: '+243 812 345 678', prizeDescription: 'Voucher Réduction 15% - Services cloud', voucherCode: 'SPIN-15-JPK8', spinDate: '2026-07-11T15:20:00Z', redeemed: true },
    { id: 'spin-2', customerName: 'Marie-Claire Tshibola', phone: '+243 899 876 543', prizeDescription: 'Audit Informatique Gratuit (1 Heure)', voucherCode: 'SPIN-AUD-MCT9', spinDate: '2026-07-11T16:05:00Z', redeemed: false },
    { id: 'spin-3', customerName: 'Sarah Mwamba', phone: '+243 821 112 233', prizeDescription: 'Routeur 4G Huawei Offert', voucherCode: 'SPIN-HW4G-SM7', spinDate: '2026-07-10T12:15:00Z', redeemed: false },
  ],
  officialDebts: [
    { id: 'off-1', date: '2026-07-10', amount: 350000, motif: 'Dette officielle matériel réseau', observation: 'Validation souveraine Berthyl', agencyId: '20', agencyName: 'Gombe', userId: 'usr-1', userName: 'Berthyl Mazambi', createdAt: '2026-07-10T10:00:00Z' },
    { id: 'off-2', date: '2026-07-11', amount: 150000, motif: 'Frais de transport inter-agences', observation: 'À régulariser', agencyId: '1', agencyName: 'Mont Ngafula', userId: 'usr-2', userName: 'Aimé Kabeya', createdAt: '2026-07-11T14:30:00Z' }
  ],
  currentDebts: [
    { id: 'cur-1', date: '2026-07-09', amount: 200000, motif: 'Encours routeurs 4G clients', observation: 'Remboursement partiel validé', status: 'En cours', agencyId: '20', agencyName: 'Gombe', userId: 'usr-1', userName: 'Berthyl Mazambi', createdAt: '2026-07-09T09:15:00Z' },
    { id: 'cur-2', date: '2026-07-11', amount: 80000, motif: 'Dépenses urgentes guichet UPN', observation: 'Dossier soldé', status: 'Soldée', agencyId: '10', agencyName: 'UPN', userId: 'usr-4', userName: 'Jean-Luc Lelo', createdAt: '2026-07-11T16:00:00Z' }
  ],
  badBills: [
    { id: 'bad-1', date: '2026-07-11', billValue: 20000, quantity: 5, totalAmount: 100000, origin: 'Caisse Gombe versement', motif: 'Billets mutilés rejetés à la banque', observation: 'Placés sous enveloppe scellée', agencyId: '20', agencyName: 'Gombe', userId: 'usr-2', userName: 'Aimé Kabeya', createdAt: '2026-07-11T11:45:00Z' },
    { id: 'bad-2', date: '2026-07-12', billValue: 10000, quantity: 3, totalAmount: 30000, origin: 'Comptage Guichet UPN', motif: 'Détection faux billets', observation: 'Auditeur notifié', agencyId: '10', agencyName: 'UPN', userId: 'usr-4', userName: 'Jean-Luc Lelo', createdAt: '2026-07-12T10:20:00Z' }
  ],
  spinWins: [
    { id: 'spinw-1', date: '2026-07-11', amount: 50000, reference: 'REF-SPIN-001', motif: 'Gain Promotionnel BM Gombe', observation: 'Crédit accordé', agencyId: '20', agencyName: 'Gombe', userId: 'usr-1', userName: 'Berthyl Mazambi', createdAt: '2026-07-11T12:00:00Z' },
    { id: 'spinw-2', date: '2026-07-12', amount: 20000, reference: 'REF-SPIN-002', motif: 'Crédit d\'accueil Mont Ngafula', observation: 'Campagne de fidélisation', agencyId: '1', agencyName: 'Mont Ngafula', userId: 'usr-2', userName: 'Aimé Kabeya', createdAt: '2026-07-12T15:30:00Z' }
  ]
};

const DATA_FILE_PATH = path.join(currentDirname, 'data-store.json');

// Helper to load state
function loadState(): BusinessState {
  try {
    if (fs.existsSync(DATA_FILE_PATH)) {
      const raw = fs.readFileSync(DATA_FILE_PATH, 'utf-8');
      const data = JSON.parse(raw);
      // Ensure new arrays are initialized if loading older backup
      if (!data.officialDebts) data.officialDebts = defaultState.officialDebts;
      if (!data.currentDebts) data.currentDebts = defaultState.currentDebts;
      if (!data.badBills) data.badBills = defaultState.badBills;
      if (!data.spinWins) data.spinWins = defaultState.spinWins;
      if (!data.agencies || data.agencies.length < 22) {
        data.agencies = defaultState.agencies;
      }
      return data;
    }
  } catch (error) {
    console.error('Error loading state, using default:', error);
  }
  // If not exist, write default
  saveState(defaultState);
  return defaultState;
}

// Helper to save state
function saveState(state: BusinessState) {
  try {
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(state, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error saving state:', error);
  }
}

// Initialize state
let currentState = loadState();

// Initialize GoogleGenAI SDK safely
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    console.log('Gemini AI SDK initialized successfully');
  } catch (err) {
    console.error('Failed to initialize Gemini AI SDK:', err);
  }
} else {
  console.warn('GEMINI_API_KEY is not set. AI Features will run in simulation mode.');
}

// API Routes

// Get complete state
app.get('/api/state', (req, res) => {
  res.json(currentState);
});

// Save complete state
app.post('/api/state', (req, res) => {
  currentState = req.body;
  saveState(currentState);
  res.json({ success: true, message: 'State saved successfully' });
});

// Trigger AI Business Audit Diagnostic
app.post('/api/diagnostic/audit', async (req, res) => {
  const state: BusinessState = req.body;
  
  if (!ai) {
    // Return a simulation response if API key is not present
    return res.json({
      auditText: `### 📊 RAPPORT D'AUDIT SBMS PROVISIONNEL (Mode Simulation)
*Note : Clé API non configurée. Ce rapport est généré localement pour démonstration.*

#### 1. Analyse Logistique & Stocks
- **Niveau général de stock** : Satisfaisant, mais des tensions sont possibles sur le produit *Routeur 4G LTE Huawei B535* avec 10 unités actuellement bloquées en transit vers Mont Ngafula.
- **Optimisation** : Le hub de Gombe doit accélérer la livraison du matériel réseau pour éviter les ruptures.

#### 2. Flux de Caisse & Mouvements Guichet (en Franc Congolais FC)
- **Solde net global** : Les entrées sont supérieures aux sorties, ce qui indique une trésorerie positive temporaire dans la plupart des agences.
- **Validation en suspens** : L'opération de transfert à Lemba de **300 000 FC** est toujours *En attente* de validation. Une action administrative est requise.

#### 3. Exposition de la Dette
- **Encours de dette officiel** : 500 000 FC d'engagements officiels actifs.
- **Dettes en Cours** : 280 000 FC actifs dans le registre d'analyse de solvabilité.
- **Mauvais Billets** : Un cumul de 130 000 FC d'anomalies de billets est actuellement répertorié.

#### 4. Performance Spin & Win
- **Conversion** : La gamification montre des retours positifs avec un gain promotionnel enregistré de 70 000 FC au total.`,
    });
  }

  try {
    const prompt = `Vous êtes l'Expert Principal de Diagnostic et de Business Intelligence de "BM Digitale Agency".
Votre rôle est d'auditer en profondeur les données opérationnelles du "SMART BUSINESS MANAGEMENT SYSTEM (SBMS)" d'une entreprise et de produire un rapport d'audit exécutif professionnel, élégant et hautement actionnable en français.

Voici les données actuelles du système SBMS :
1. Agences & Secteurs : ${JSON.stringify(state.agencies)}
2. Éléments logistiques & Niveaux de Stock : ${JSON.stringify(state.logisticItems)}
3. Transferts de Stock / Expéditions en cours : ${JSON.stringify(state.logisticShipments)}
4. Mouvements de Guichet de Caisse : ${JSON.stringify(state.counterOperations)}
5. En-cours des Dettes Officielles, Dettes en Cours et Mauvais Billets : ${JSON.stringify({ off: state.officialDebts, cur: state.currentDebts, bad: state.badBills })}
6. Activités marketing "Spin & Win" : ${JSON.stringify({ act: state.spinActivities, ops: state.spinWins })}

Générez un rapport d'audit exécutif structuré avec des sections claires (utilisant du Markdown propre pour un rendu superbe sur le tableau de bord).
Toutes les mentions financières doivent être exprimées en Francs Congolais (FC).
Le rapport doit comprendre :
1. **Introduction & Résumé Exécutif** : Une synthèse des performances globales par secteurs (Patrick vs Herman) d'un point de vue d'expert.
2. **Diagnostic Logistique & Alerte Rupture** : Analyse des niveaux de stock et des expéditions en transit. Citez des produits et agences précis.
3. **Audit de Trésorerie (Guichets, Caisses, Physique Actuelle par agence)** : Analyse de la formule Physique Actuelle = Livre - Dettes Officielles - Dettes en Cours - Mauvais Billets + Spin & Win.
4. **Gestion du Risque & Traçabilité des Fraudes** : Analyse détaillée des mauvais billets et des dossiers de créances.
5. **Analyse d'Impact Marketing (Spin & Win)** : Performance des tirages promotionnels et impact financier.
6. **Plan d'Action Immédiat (Top 3 Recommandations)** : 3 mesures prioritaires, quantifiées et datées, sous forme de checklist.

Utilisez un ton formel, analytique, encourageant et digne d'une grande agence de conseil. Mettez en valeur la marque "BM Digitale Agency".`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction: "Vous êtes le conseiller en gestion d'entreprise IA officiel de BM Digitale Agency. Votre objectif est de fournir des diagnostics clairs, étayés par des chiffres précis et des recommandations structurées en Markdown.",
      }
    });

    res.json({ auditText: response.text });
  } catch (error: any) {
    console.error('Error generating AI audit:', error);
    res.status(500).json({ error: error.message || 'Error executing AI model call.' });
  }
});

// Assistant Décisionnel de Pilotage (Module 9)
app.post('/api/diagnostic/pilotage', async (req, res) => {
  const state: BusinessState = req.body;
  
  if (!ai) {
    return res.json({
      adviceText: `### 🎯 FEUILLE DE ROUTE STRATÉGIQUE (Mode Simulation)
*Généré par l'Assistant Décisionnel IA SBMS v2.0*

#### 1. CARTOGRAPHIE DU RISQUE FINANCIER
- **Alerte Encours** : Plusieurs succursales ont dépassé le seuil de tolérance de **500 000 FC** d'engagement de dettes cumulées.
- **Secteur le plus exposé** : Le secteur *Herman* (avec Gombe et UPN) concentre plus de 60% des engagements d'exploitation.

#### 2. AUDIT DE L'ABSENTÉISME COMMISSIONNAIRES
- **Rond Ngaba & Maluku** : Des baisses d'assiduité sous les **80%** ont été observées récemment. Ces absences nuisent directement à la collecte de fonds aux guichets.
- **Recommandation** : Instaurer une pénalité forfaitaire pour retard répété et une prime d'assiduité de 5% pour stimuler la présence.

#### 3. DEUX RECOMMANDATIONS PRIORITAIRES DE LA DIRECTION DES OPÉRATIONS
1. **Recouvrement immédiat** : Convoquer les gérants des succursales du Top 5 des dettes pour élaborer un plan de remboursement échelonné sur 4 semaines maximum.
2. **Standardisation du Pointage** : Exiger la soumission quotidienne du rapport de présence avant 10h00 sous peine de gel temporaire du fonds de roulement d'exploitation.`
    });
  }

  try {
    const prompt = `Vous êtes le Conseiller Stratégique en Chef de la Direction Générale du SMART BUSINESS MANAGEMENT SYSTEM (SBMS v2.0 Enterprise).
Votre objectif est d'analyser les données de pilotage opérationnel (dettes et présence des commissionnaires) et de rédiger un rapport d'aide à la décision stratégique hautement qualitatif en français pour le Directeur Général (DG).

Données actuelles du système :
- Succursales actives : ${JSON.stringify(state.agencies)}
- Liste unifiée des Dettes enregistrées : ${JSON.stringify(state.debts || [])}
- Historique de Présence des Commissionnaires : ${JSON.stringify(state.presences || [])}

Produisez un rapport d'analyse structuré avec :
1. **ÉVALUATION MACRO-FINANCIÈRE & EXPOSITION DU RISQUE** (Analyses des dettes par agence et par secteur, identification des succursales critiques).
2. **ANALYSE DE L'ASSIDUITÉ ET DE L'IMPACT OPÉRATIONNEL** (Taux d'assiduité, repérage des agences à fort absentéisme, impact potentiel sur le chiffre d'affaires).
3. **PLAN DE REDRESSEMENT ET RECOMMANDATIONS DE LA DIRECTION GÉNÉRALE** (Proposer 3 mesures concrètes, quantifiées et applicables immédiatement pour réduire les dettes et améliorer l'assiduité).

Rédigez ce rapport de façon professionnelle, percutante, réconfortante et extrêmement structurée en utilisant le format Markdown.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction: "Vous êtes l'analyste stratégique IA de BM Digitale Agency. Votre mission est de formuler des plans d'action directoriaux clairs basés sur l'état des dettes et des pointages de présence de l'ERP.",
      }
    });

    res.json({ adviceText: response.text });
  } catch (error: any) {
    console.error('Error generating pilotage advice:', error);
    res.status(500).json({ error: error.message || 'Error executing AI model call.' });
  }
});

// Chat with SBMS AI Expert
app.post('/api/diagnostic/chat', async (req, res) => {
  const { message, history, state } = req.body;

  if (!ai) {
    return res.json({
      reply: `Je suis l'assistant SBMS de BM Digitale Agency. (Mode Simulation activé)

Vous avez demandé : "${message}".
Pour connecter mon intelligence en temps réel à l'API Gemini, veuillez ajouter votre clé GEMINI_API_KEY dans les Secrets.

D'ici là, je peux vous confirmer que votre système enregistre actuellement :
- ${state.agencies.length} agences réparties sur les secteurs Patrick et Herman.
- ${state.logisticItems.length} références d'équipements en stock.
- ${state.counterOperations.length} mouvements de caisse enregistrés.
- Situation Financière en Franc Congolais (FC) pleinement opérationnelle.

Que souhaitez-vous explorer d'autre ?`,
    });
  }

  try {
    const systemPrompt = `Vous êtes le Conseiller IA du Smart Business Management System (SBMS), développé par "BM Digitale Agency".
Votre objectif est de guider l'utilisateur (chef d'entreprise, comptable, logisticien) sur la gestion de son entreprise en se basant sur les données de l'ERP SBMS.
Toutes les devises doivent être présentées en Franc Congolais (FC).

Voici l'état actuel de la base de données SBMS de l'utilisateur :
- Agences (Secteurs, Managers, Livre): ${JSON.stringify(state.agencies)}
- Articles Logistiques : ${JSON.stringify(state.logisticItems)}
- Expéditions : ${JSON.stringify(state.logisticShipments)}
- Mouvements Caisses : ${JSON.stringify(state.counterOperations)}
- Dettes Officielles : ${JSON.stringify(state.officialDebts)}
- Dettes en Cours : ${JSON.stringify(state.currentDebts)}
- Mauvais Billets : ${JSON.stringify(state.badBills)}
- Spin & Win Opérations : ${JSON.stringify(state.spinWins)}

Répondez avec courtoisie, de manière concise, précise et en français.`;

    const contents = [
      ...history.map((h: { sender: string; text: string }) => ({
        role: h.sender === 'user' ? 'user' : 'model',
        parts: [{ text: h.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: contents,
      config: {
        systemInstruction: systemPrompt,
      }
    });

    res.json({ reply: response.text });
  } catch (error: any) {
    console.error('Error in AI diagnostic chat:', error);
    res.status(500).json({ error: error.message || 'Error processing AI chat.' });
  }
});

// Endpoint pour l'analyse décisionnelle et assistant IA du Suivi Opérationnel des Agences
app.post('/api/gemini/operational-ai', async (req, res) => {
  const { records, debts, history, message, chatHistory } = req.body;

  if (!ai) {
    // Mode Simulation si pas de clé API
    const lowercaseMsg = (message || '').toLowerCase();
    if (lowercaseMsg.includes('analyse') || lowercaseMsg.includes('performance') || lowercaseMsg.includes('situation')) {
      return res.json({
        reply: `### 🤖 ASSISTANT OPÉRATIONNEL SBMS (Mode Simulation)

Sur **21 agences**, le diagnostic actuel relève que :
- 📈 **16 agences sont stables** et enregistrent une présence et des dettes maîtrisées.
- 🟠 **3 agences nécessitent un suivi renforcé** (Delvaux, Huillerie, Rond Ngaba) suite à de légères hausses d'absences ou de dettes.
- 🔴 **2 agences nécessitent une intervention immédiate** (Gombe, Pompage) en raison d'une hausse répétée de la dette en cours et d'un taux de disponibilité opérationnelle inférieur aux objectifs.

**Recommandations prioritaires :**
1. Déployer une équipe d'appui sur Gombe pour stabiliser les recouvrements de dettes.
2. Organiser une réunion de mobilisation à Pompage pour réengager les commissionnaires.`
      });
    }

    return res.json({
      reply: `### 🤖 ASSISTANT OPÉRATIONNEL SBMS (Mode Simulation)

Je suis prêt à analyser les performances de présence et l'état des dettes des 21 agences de Kinshasa. 
N'hésitez pas à me demander d'analyser une agence spécifique ou un secteur d'activité (Patrick ou Herman).`
    });
  }

  try {
    const systemPrompt = `Vous êtes le Directeur de Cabinet Analytique et l'Assistant IA du module "Suivi Opérationnel des Agences" de SBMS v2.0, conçu par "BM Digitale Agency".
Votre objectif est de produire des analyses opérationnelles, des synthèses exécutives et des recommandations de haute précision pour le Directeur des Opérations concernant les 21 agences de Kinshasa.

Voici les données opérationnelles en temps réel du module :
1. Registre de présence quotidien : ${JSON.stringify(records || [])}
2. Registre des dettes de départ et en cours : ${JSON.stringify(debts || [])}
3. Historique d'audit des modifications : ${JSON.stringify((history || []).slice(0, 30))}

Directives d'analyse :
- Toutes les valeurs monétaires doivent être présentées en Francs Congolais (FC).
- Calculez les indicateurs de taux de présence et d'absence si nécessaire.
- Identifiez les anomalies : dettes de départ différentes des dettes actuelles, absences en hausse continue, ou pannes matérielles répétées.
- Restez précis, factuel, professionnel, et formulez des recommandations concrètes et datées.
- Répondez en français de manière claire et structurée avec du Markdown élégant.`;

    const contents = [
      ...(chatHistory || []).map((h: { sender: string; text: string }) => ({
        role: h.sender === 'user' ? 'user' : 'model',
        parts: [{ text: h.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: contents,
      config: {
        systemInstruction: systemPrompt,
      }
    });

    res.json({ reply: response.text });
  } catch (error: any) {
    console.error('Error in operational AI Chat:', error);
    res.status(500).json({ error: error.message || 'Error processing operational AI Chat.' });
  }
});


// Set up Vite / static server
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SBMS Express Server running on http://localhost:${PORT}`);
  });
}

startServer();
