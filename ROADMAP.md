# Hybrid Athlete — Roadmap

## Implémenté
- [x] Accueil quotidien, planning, statuts et séances repliables.
- [x] Programme Hybrid 2027 facultatif, objectifs, jalons et compétitions modifiables.
- [x] Journal multisport, records mesurés et estimations distinctes.
- [x] Exercices de force, séries, charges et carte musculaire.
- [x] Bilans hebdomadaire, mensuel et annuel, suivi facultatif du poids.
- [x] Création de compte par e-mail, prénom ou pseudonyme et mot de passe.
- [x] Connexion, déconnexion et récupération du mot de passe.
- [x] Authentification Supabase, stockage par compte et protection RLS.
- [x] Synchronisation des modifications et gestion des conflits de révision.
- [x] Réseau ami facultatif : abonnements, abonnés, réciprocité et désabonnement.
- [x] Duel personnel et entre amis réciproques, limité aux agrégats sportifs.
- [x] Tests SQL d'isolation, de réciprocité, de révocation et de mise à jour des agrégats.

## À valider dans le navigateur (prochaine session)
- [ ] Tester la création d'un nouveau compte et la confirmation de l'adresse e-mail.
- [ ] Tester la connexion, la déconnexion et la récupération du mot de passe.
- [ ] Migration volontaire du journal d'origine, conservation d'une sauvegarde.
- [ ] Enregistrement, rechargement et synchronisation entre deux appareils.
- [ ] Test avec deux comptes : abonnement simple, abonnement retour, duel, désabonnement.
- [ ] Vérification visuelle et fonctionnelle sur ordinateur et mobile.
- [ ] Audit des dépendances npm et vérification avant publication.

## Plus tard
- [x] Import manuel Apple Santé (XML, aperçu, détection prudente de doublons, consentement).
- [ ] Valider l’import Apple Santé dans le navigateur avec un fichier réel.
- [x] Réception Apple Santé via Raccourcis : API HTTPS, clé personnelle révocable, normalisation et protection contre doublons.
- [ ] Valider un véritable envoi depuis l’iPhone, rejouer la requête et vérifier la révocation.
- [x] Déclencheur de fin d’entraînement configuré sur l’iPhone ; premier POST unitaire réussi.
- [x] Calories actives (champ facultatif, journal et bilans), origine des séances, rattrapage par lots et guide iPhone.
- [ ] Valider le raccourci de rattrapage, les doublons en conditions réelles et les exécutions écran verrouillé.
- [ ] Synchronisation native Apple Santé via HealthKit.
- [ ] Connexion Strava (OAuth serveur, secrets, révocation/webhooks et séparation des données du Duel).
- [ ] Déploiement sur iPhone.

Les données personnelles, les notes, le poids et les mesures cardiaques ne sont pas partagés dans le Duel. Les tests de navigateur ne sont pas encore validés. Les anciens profils par PIN ne sont plus utilisables pour accéder au compte distant.

- [x] Accueil direct des nouveaux comptes ; sauvegardes et récupération dans le profil.
- [x] Double saisie du mot de passe à l’inscription et à la réinitialisation.
- [x] Bilan de forme quotidien facultatif avec historique privé.
