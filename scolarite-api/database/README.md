# Scolarité API — Gestion Académique et Financière (INPTIC)

API REST sécurisée développée avec **Spring Boot 3**, **Spring Data JPA**, **Spring Security (JWT)** et **MySQL** pour la gestion complète de la scolarité : catalogue académique, inscriptions, paiements par tranches, notes, délibérations et tableau de bord.

---

## Stack Technique
* **Backend :** Java 17+, Spring Boot 3, Spring Web, Spring Data JPA (Hibernate), Bean Validation
* **Sécurité :** Spring Security (Stateless), JWT (`jjwt`), chiffrement BCrypt
* **Base de données :** MySQL 8
* **Front-end intégré :** HTML5, CSS3 (Glassmorphisme), JavaScript ES6 (`src/main/resources/static/`)
* **Tests :** JUnit 5, Mockito

---

## Installation et Lancement

1. **Créer la base de données MySQL :**
   ```sql
   CREATE DATABASE scolarite_db;