# INPTIC — `scolarite-api`

API REST de gestion de la scolarité (catalogue académique, inscriptions, paiements, notes, délibérations, relevés semestriels et tableau de bord), sécurisée par **Spring Security + JWT** et accompagnée d'une interface web légère en **HTML/CSS/JS** au design glassmorphisme bleu.

---

## Stack technique

- **Langage** : Java 17+
- **Backend** : Spring Boot 3, Spring Web MVC, Spring Data JPA (Hibernate), Bean Validation
- **Sécurité** : Spring Security, JWT (`jjwt` 0.12.6), chiffrement BCrypt, contrôle d'accès par rôles (RBAC)
- **Base de données** : MySQL (`scolarite_db`)
- **Front-end** : HTML5, CSS3 (glassmorphisme bleu sombre), JavaScript pur (sans framework ni CDN), servi directement par Spring Boot dans `src/main/resources/static/`
- **Tests** : JUnit 5, Mockito (`ScolariteMetierTest`)

---

## Installation et lancement

### 1. Créer la base de données MySQL

```sql
CREATE DATABASE scolarite_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Configurer `application.properties`

Vérifiez les paramètres de connexion dans `scolarite-api/src/main/resources/application.properties` (ou surchargez-les via les variables d'environnement `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `PORT`, `JWT_SECRET` — prêtes pour **Railway.app**) :

```properties
server.port=${PORT:8080}
spring.datasource.url=${SPRING_DATASOURCE_URL:jdbc:mysql://localhost:3306/scolarite_db?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC}
spring.datasource.username=${SPRING_DATASOURCE_USERNAME:root}
spring.datasource.password=${SPRING_DATASOURCE_PASSWORD:}
spring.jpa.hibernate.ddl-auto=update
```

### 3. Démarrer l'application Spring Boot

Depuis le dossier `scolarite-api/` :

```bash
# Windows
.\mvnw.cmd spring-boot:run

# Linux / macOS
./mvnw spring-boot:run
```

Au premier démarrage, Hibernate génère automatiquement les tables et `DataInitializer` initialise les 4 comptes utilisateurs chiffrés en BCrypt.

### 4. Importer les données de démonstration

Exécutez ensuite le script `database/seed_data.sql` dans MySQL :

```bash
mysql -u root -p scolarite_db < database/seed_data.sql
```

### 5. Accéder à l'interface web

Ouvrez votre navigateur sur : **[http://localhost:8080](http://localhost:8080)**

---

## Comptes de test (créés au démarrage par `DataInitializer`)

Mot de passe commun pour les 4 comptes : **`pass1234`**

| Email | Mot de passe | Rôle | Droits principaux |
| :--- | :--- | :--- | :--- |
| `scolarite@inptic.ga` | `pass1234` | `SCOLARITE` | Catalogue (lecture/écriture), inscriptions, étudiants, saisie des notes |
| `comptable@inptic.ga` | `pass1234` | `COMPTABLE` | Encaissement des paiements, état des impayés par filière, lecture catalogue |
| `directeur@inptic.ga` | `pass1234` | `DIRECTEUR_ETUDES` | Accès complet, y compris la délibération des semestres |
| `etudiant@inptic.ga` | `pass1234` | `ETUDIANT` | Consultation du catalogue et des relevés de notes |

---

## Principaux endpoints REST

Toutes les routes (hors `/api/auth/login` et ressources statiques) nécessitent un en-tête `Authorization: Bearer <jwt_token>`.

| Domaine | Méthode | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/login` | Authentification et génération du token JWT |
| **Catalogue** | `GET` / `POST` / `DELETE` | `/api/catalogue/filieres` (`/filieres/{id}`) | Lister, créer ou supprimer des filières |
| **Catalogue** | `GET` / `POST` | `/api/catalogue/niveaux` | Lister ou créer des niveaux |
| **Catalogue** | `GET` / `POST` | `/api/catalogue/ues` | Rechercher (paginé) ou créer des UE |
| **Inscriptions** | `POST` / `GET` | `/api/inscriptions` | Inscrire un étudiant (matricule auto) / lister par année |
| **Étudiants** | `GET` | `/api/inscriptions/etudiants` | Rechercher des étudiants (paginé) |
| **Paiements** | `POST` | `/api/paiements` | Encaisser un paiement et mettre à jour le statut (`VALIDEE` / `SOLDEE`) |
| **Paiements** | `GET` | `/api/paiements/impayes/filiere/{filiereId}` | Consulter l'état des impayés d'une filière |
| **Notes** | `POST` | `/api/notes` | Saisir une note (40% CC + 60% Examen) |
| **Notes** | `POST` | `/api/notes/deliberer/{inscriptionId}/{semestre}` | Délibérer un semestre (`S1` / `S2`) |
| **Notes** | `GET` | `/api/notes/releve/{inscriptionId}/{semestre}` | Générer le relevé de notes JSON |
| **Dashboard** | `GET` | `/api/dashboard` | Statistiques globales (étudiants, inscriptions, recettes FCFA) |

---

## Tests unitaires et collection Postman

### Suite de tests unitaires (`ScolariteMetierTest`)

Les règles métier clés (R1 génération du matricule, R2 transitions de statut de paiement et contrôle de trop-perçu, R3 validation des UE et cumul des crédits) sont couvertes par `ScolariteMetierTest` (JUnit 5 + Mockito) :

```bash
cd scolarite-api
.\mvnw.cmd test
```

### Collection Postman

Une collection Postman v2.1 prête à l'emploi est disponible dans :
- `postman/scolarite-api.postman_collection.json`

Importez-la dans Postman, exécutez la requête **Login** (`POST {{baseUrl}}/api/auth/login`) : le script de test enregistre automatiquement le JWT dans la variable de collection `{{jwt_token}}` pour toutes les autres requêtes.
