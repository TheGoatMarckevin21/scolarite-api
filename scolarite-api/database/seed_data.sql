

USE scolarite_db;

-- 1. FILIÈRES
INSERT IGNORE INTO filieres (id, code, libelle) VALUES
(1, 'GI', 'Génie Informatique'),
(2, 'RT', 'Réseaux et Télécommunications'),
(3, 'SR', 'Systèmes et Réseaux');

-- 2. NIVEAUX
INSERT IGNORE INTO niveaux (id, code, libelle, frais_scolarite) VALUES
(1, 'L1', 'Licence 1', 450000.00),
(2, 'L2', 'Licence 2', 500000.00),
(3, 'L3', 'Licence 3', 550000.00);

-- 3. UNITÉS D'ENSEIGNEMENT (UE)
INSERT IGNORE INTO unites_enseignement (id, code_ue, libelle, credits, coefficient, semestre, filiere_id, niveau_id) VALUES
(1, 'INF201', 'Développement Java & Spring Boot', 6, 3, 'S1', 1, 2),
(2, 'INF202', 'Bases de Données Relationnelles (MySQL)', 5, 2, 'S1', 1, 2),
(3, 'RES201', 'Administration Réseaux & Routage', 5, 2, 'S1', 2, 2),
(4, 'INF203', 'Développement Web Full-Stack', 6, 3, 'S2', 1, 2);

-- 4. ÉTUDIANTS
INSERT IGNORE INTO etudiants (id, matricule, nom, prenom, date_naissance, telephone) VALUES
(1, '2025-GI-0001', 'NDONG', 'Kevin', '2005-03-14', '077112233'),
(2, '2025-GI-0002', 'OBAME', 'Sarah', '2004-08-22', '066445566'),
(3, '2025-RT-0001', 'MBOUMBA', 'Yann', '2005-11-05', '074998877');

-- 5. INSCRIPTIONS
INSERT IGNORE INTO inscriptions (id, annee_academique, date_inscription, montant_total, statut, etudiant_id, filiere_id, niveau_id) VALUES
(1, '2025-2026', '2025-10-02', 500000.00, 'SOLDEE', 1, 1, 2),
(2, '2025-2026', '2025-10-03', 500000.00, 'VALIDEE', 2, 1, 2),
(3, '2025-2026', '2025-10-05', 500000.00, 'EN_ATTENTE', 3, 2, 2);

-- 6. PAIEMENTS
INSERT IGNORE INTO paiements (id, date_paiement, mode_paiement, montant, numero_recu, inscription_id) VALUES
(1, '2025-10-02 09:30:00', 'MOBILE_MONEY', 300000.00, 'REC-20251002-001', 1),
(2, '2025-11-10 14:15:00', 'ESPECES', 200000.00, 'REC-20251110-002', 1),
(3, '2025-10-03 11:00:00', 'VIREMENT', 250000.00, 'REC-20251003-003', 2);

-- 7. NOTES (40% CC + 60% Examen)
INSERT IGNORE INTO notes (id, note_cc, note_examen, moyenne_ue, statut_validation, inscription_id, unite_enseignement_id) VALUES
(1, 15.00, 14.00, 14.40, 'VALIDE', 1, 1),
(2, 12.00, 13.00, 12.60, 'VALIDE', 1, 2),
(3, 8.00, 9.50, 8.90, 'NON_VALIDE', 2, 1),
(4, 14.00, 12.00, 12.80, 'VALIDE', 2, 2);