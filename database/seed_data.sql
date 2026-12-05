-- ============================================================================
-- INPTIC — scolarite-api : Script complet de remplissage MySQL
-- Prérequis : démarrer l'application Spring Boot une première fois pour que
-- Hibernate génère les tables (ddl-auto=update) et que DataInitializer crée
-- les 4 comptes utilisateurs (BCrypt).
-- ============================================================================
USE scolarite_db;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE note;
TRUNCATE TABLE paiement;
TRUNCATE TABLE inscription;
TRUNCATE TABLE etudiant;
TRUNCATE TABLE unite_enseignement;
TRUNCATE TABLE niveau;
TRUNCATE TABLE filiere;
TRUNCATE TABLE journal_action;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. Filières (5)
-- ----------------------------------------------------------------------------
INSERT INTO filiere (id, code, libelle) VALUES
    (1, 'GI',  'Génie Informatique'),
    (2, 'RT',  'Réseaux et Télécommunications'),
    (3, 'SR',  'Systèmes et Réseaux'),
    (4, 'IA',  'Intelligence Artificielle & Data'),
    (5, 'CYB', 'Cybersécurité & Cloud');

-- ----------------------------------------------------------------------------
-- 2. Niveaux (4)
-- ----------------------------------------------------------------------------
INSERT INTO niveau (id, code, libelle, frais_scolarite) VALUES
    (1, 'L1', 'Licence 1', 450000.00),
    (2, 'L2', 'Licence 2', 500000.00),
    (3, 'L3', 'Licence 3', 550000.00),
    (4, 'M1', 'Master 1',  650000.00);

-- ----------------------------------------------------------------------------
-- 3. Unités d'Enseignement (10 — S1 & S2 pour tester recherche, tri, pagination)
-- ----------------------------------------------------------------------------
INSERT INTO unite_enseignement (id, code_ue, libelle, credits, coefficient, semestre, filiere_id, niveau_id) VALUES
    (1,  'INF101', 'Algorithmique et Programmation',        5, 3, 'S1', 1, 1),
    (2,  'INF102', 'Architecture des Ordinateurs',          4, 2, 'S1', 1, 1),
    (3,  'INF201', 'Développement Java & Spring Boot',      6, 3, 'S1', 1, 2),
    (4,  'INF202', 'Bases de Données Relationnelles',       5, 2, 'S1', 1, 2),
    (5,  'INF203', 'Architecture Web & API REST',           6, 3, 'S2', 1, 2),
    (6,  'INF204', 'Génie Logiciel & Tests',                4, 2, 'S2', 1, 2),
    (7,  'RES201', 'Administration Réseaux & Routage',      5, 2, 'S1', 2, 2),
    (8,  'RES202', 'Télécommunications Numériques',         4, 2, 'S2', 2, 2),
    (9,  'SR301',  'Virtualisation & Administration Linux', 6, 3, 'S1', 3, 3),
    (10, 'IA401',  'Machine Learning Fondamental',          6, 3, 'S1', 4, 4);

-- ----------------------------------------------------------------------------
-- 4. Étudiants (10 — format matricule R1 : ANNEE-FILIERE-NNNN)
-- ----------------------------------------------------------------------------
INSERT INTO etudiant (id, matricule, nom, prenom, date_naissance, telephone) VALUES
    (1,  '2025-GI-0001',  'MBA',        'Kevin',    '2004-05-14', '+241 07 12 34 56'),
    (2,  '2025-GI-0002',  'ONDONG',     'Sarah',    '2005-02-22', '+241 06 98 76 54'),
    (3,  '2025-RT-0001',  'MOUSSAVOU',  'Axel',     '2003-11-08', '+241 07 45 67 89'),
    (4,  '2025-GI-0003',  'NZOGHE',     'Chloé',    '2006-01-19', '+241 07 22 33 44'),
    (5,  '2025-GI-0004',  'OBAME',      'Yannick',  '2005-09-03', '+241 06 55 44 33'),
    (6,  '2025-SR-0001',  'BOUSSOUGOU', 'Marina',   '2003-07-27', '+241 07 88 99 00'),
    (7,  '2025-SR-0002',  'NGUEMA',     'Cédric',   '2004-03-11', '+241 06 11 22 33'),
    (8,  '2025-IA-0001',  'ELLA',       'Prisca',   '2002-12-05', '+241 07 66 77 88'),
    (9,  '2024-GI-0001',  'MBOUMBA',    'Franck',   '2004-08-30', '+241 06 34 56 78'),
    (10, '2025-RT-0002',  'KOMBILA',    'Nadège',   '2004-10-15', '+241 07 90 12 34');

-- ----------------------------------------------------------------------------
-- 5. Inscriptions (10 — SOLDEE, VALIDEE, EN_ATTENTE ; années 2024-2025 & 2025-2026)
-- ----------------------------------------------------------------------------
INSERT INTO inscription (id, annee_academique, date_inscription, montant_total, statut, etudiant_id, filiere_id, niveau_id) VALUES
    (1,  '2025-2026', '2025-10-02 09:30:00', 500000.00, 'SOLDEE',     1,  1, 2),
    (2,  '2025-2026', '2025-10-03 11:15:00', 500000.00, 'VALIDEE',    2,  1, 2),
    (3,  '2025-2026', '2025-10-05 14:45:00', 500000.00, 'EN_ATTENTE', 3,  2, 2),
    (4,  '2025-2026', '2025-10-06 08:20:00', 450000.00, 'SOLDEE',     4,  1, 1),
    (5,  '2025-2026', '2025-10-07 10:10:00', 450000.00, 'VALIDEE',    5,  1, 1),
    (6,  '2025-2026', '2025-10-08 13:05:00', 550000.00, 'VALIDEE',    6,  3, 3),
    (7,  '2025-2026', '2025-10-09 16:00:00', 550000.00, 'EN_ATTENTE', 7,  3, 3),
    (8,  '2025-2026', '2025-10-10 09:00:00', 650000.00, 'SOLDEE',     8,  4, 4),
    (9,  '2024-2025', '2024-10-04 10:30:00', 450000.00, 'SOLDEE',     9,  1, 1),
    (10, '2025-2026', '2025-10-12 11:40:00', 500000.00, 'VALIDEE',    10, 2, 2);

-- ----------------------------------------------------------------------------
-- 6. Paiements (9 — cohérents avec les statuts d'inscription R2)
-- ----------------------------------------------------------------------------
INSERT INTO paiement (id, numero_recu, montant, date_paiement, mode_paiement, inscription_id) VALUES
    (1, 'REC-20250001', 300000.00, '2025-10-02 10:00:00', 'MOBILE_MONEY', 1),
    (2, 'REC-20250002', 200000.00, '2025-11-10 15:20:00', 'VIREMENT',     1),
    (3, 'REC-20250003', 250000.00, '2025-10-04 09:45:00', 'ESPECES',      2),
    (4, 'REC-20250004', 450000.00, '2025-10-06 08:45:00', 'VIREMENT',     4),
    (5, 'REC-20250005', 200000.00, '2025-10-08 11:00:00', 'MOBILE_MONEY', 5),
    (6, 'REC-20250006', 350000.00, '2025-10-09 14:15:00', 'ESPECES',      6),
    (7, 'REC-20250007', 650000.00, '2025-10-10 09:30:00', 'VIREMENT',     8),
    (8, 'REC-20240001', 450000.00, '2024-10-05 10:00:00', 'ESPECES',      9),
    (9, 'REC-20250008', 150000.00, '2025-10-13 12:10:00', 'MOBILE_MONEY', 10);

-- ----------------------------------------------------------------------------
-- 7. Notes (10 — moyenne_ue = 40% CC + 60% Examen)
-- ----------------------------------------------------------------------------
INSERT INTO note (id, note_cc, note_examen, moyenne_ue, statut_validation, inscription_id, ue_id) VALUES
    (1,  14.00, 16.00, 15.20, 'VALIDE',     1, 3),
    (2,  12.00, 13.50, 12.90, 'VALIDE',     1, 4),
    (3,  15.00, 14.00, 14.40, 'EN_COURS',   1, 5),
    (4,  13.00, 15.00, 14.20, 'EN_COURS',   1, 6),
    (5,   8.00,  9.50,  8.90, 'NON_VALIDE', 2, 3),
    (6,  10.50, 11.00, 10.80, 'VALIDE',     2, 4),
    (7,  11.00, 12.00, 11.60, 'VALIDE',     3, 7),
    (8,  16.00, 17.50, 16.90, 'EN_COURS',   4, 1),
    (9,   7.00,  8.50,  7.90, 'EN_COURS',   4, 2),
    (10, 14.00, 16.00, 15.20, 'VALIDE',     8, 10);

-- ----------------------------------------------------------------------------
-- 8. Journal d'actions (exemples)
-- ----------------------------------------------------------------------------
INSERT INTO journal_action (id, acteur_email, action, details, date_action) VALUES
    (1, 'scolarite@inptic.ga', 'INSCRIPTION',           'Inscription initiale 2025-GI-0001 (MBA Kevin)',       '2025-10-02 09:30:00'),
    (2, 'comptable@inptic.ga', 'ENCAISSEMENT_PAIEMENT', 'Reçu REC-20250001 de 300000.00 FCFA (#1)',            '2025-10-02 10:00:00'),
    (3, 'directeur@inptic.ga', 'DELIBERATION',          'Délibération S1 pour 2025-GI-0001 - Moyenne: 14.28',  '2026-02-15 16:00:00');
