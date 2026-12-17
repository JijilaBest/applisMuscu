# Hybrid Athlete — Feuille de route 2027

Dernière mise à jour : 16 décembre 2026.
Branche de développement : `hybrid-athlete-2027`.

**Légende :** ✅ développé ; 🟠 développé/configuré mais à valider en situation réelle ; ⬜ à développer.

## 1. Socle fonctionnel — réalisé

- [x] Accueil Aujourd’hui, planning quotidien, hebdomadaire et annuel.
- [x] Statuts Réalisée / Adaptée / Non réalisée et cartes repliables.
- [x] Programme Hybrid 2027 facultatif ; compétitions, objectifs et jalons modifiables.
- [x] Journal multisport : course, force, vélo, natation ; saisie et modification des résultats.
- [x] Records mesurés et équivalents estimés clairement distingués.
- [x] Musculation : exercices, séries, répétitions, charges, assistance, volume et carte musculaire.
- [x] Bilans semaine/mois/année, suivi du poids et progression des objectifs.
- [x] Réseau ami facultatif : abonnements, abonnés, réciprocité et désabonnement ; duel personnel et entre amis réciproques.

## 2. Comptes, interface et données — réalisé

- [x] Inscription par e-mail, prénom/pseudonyme et mot de passe ; connexion, déconnexion, récupération du mot de passe.
- [x] Confirmation du mot de passe à l’inscription et à la réinitialisation ; blocage en cas de différence.
- [x] Authentification et journal par compte Supabase ; RLS et gestion des conflits de révision.
- [x] Tests SQL d’isolation, de réciprocité, de révocation et d’agrégats sportifs.
- [x] Accueil direct des nouveaux comptes ; suppression des grands panneaux techniques du parcours normal.
- [x] Sauvegarde JSON, restauration et récupération volontaire des anciens profils regroupées dans le profil.
- [x] Indication discrète de synchronisation ; actualisation des données.
- [x] État de forme quotidien : huit états, durée et qualité du sommeil, énergie, courbatures, stress, motivation, FC au repos, note et historique privé. Mesures facultatives et saisies manuellement.

## 3. Apple Santé — réalisé et restant à valider

- [x] Import XML avec aperçu, consentement et détection prudente de doublons.
- [x] API HTTPS Supabase, clé personnelle révocable, normalisation des unités et dates.
- [x] Premier import réel depuis l’iPhone réussi (15 décembre, réponse imported).
- [x] Raccourci Hybrid Athlete Sync configuré : fin de tout exercice, attente 30 s, dernier entraînement, dictionnaire et POST HTTPS.
- [x] Identification des origines dans le journal et filtre par origine.
- [x] Calories actives et fréquence cardiaque moyenne ; calories dans les bilans avec couverture des mesures disponibles.
- [x] API de rattrapage par lots (maximum 30), guide iPhone et historique des imports ; dernière réception lorsqu’elle est renseignée.
- [ ] 🟠 Vérifier la première synchronisation automatique avec l’iPhone verrouillé.
- [ ] 🟠 Rejouer le même envoi, vérifier l’absence de doublon et tester la révocation de clé.
- [ ] 🟠 Configurer le raccourci de rattrapage quotidien sur les 7 derniers jours, puis tester les séances manquées.
- [ ] 🟠 Tester l’import XML avec un fichier réel et le POST par lots.
- [ ] 🟠 Vérifier qu’un bilan de forme est conservé après une nouvelle synchronisation Apple Santé ; aligner si nécessaire le modèle de validation de la fonction déployée avec le dépôt.
- [ ] ⬜ Améliorer le traitement des séances similaires et empêcher le réimport involontaire des séances supprimées.

## 4. Prochaine session — priorité 1 : validation et quotidien

- [ ] Tester sur navigateur la création d’un compte, la confirmation e-mail, la double saisie, la connexion et la réinitialisation.
- [ ] Vérifier l’initialisation automatique d’un nouveau journal sans écraser un compte existant.
- [ ] Vérifier le nouvel état de forme : saisie, modification, historique, rechargement et synchronisation.
- [ ] Vérifier la conservation des données après migration/restauration volontaire et les conflits de révision.
- [ ] Vérifier l’interface et la navigation sur ordinateur et iPhone.
- [ ] Terminer les tests Apple Santé de la section 3.
- [ ] Associer une activité importée à une séance prévue (date, discipline, confirmation utilisateur si ambiguïté) ; éviter la double saisie et conserver la possibilité de dissocier.
- [ ] Tester avec deux comptes : abonnement simple, réciprocité, duel, désabonnement.

## 5. Priorité 2 : application iPhone et récupération

- [ ] PWA installable : manifeste, icônes, écran d’accueil, ergonomie mobile et gestion sûre des mises à jour.
- [ ] Accès HTTPS utilisable depuis l’iPhone hors du réseau local ; tester l’installation et la connexion.
- [ ] Import facultatif des mesures Apple Santé disponibles : sommeil, FC au repos, VFC, éventuellement VO2max et poids ; tester les permissions et la disponibilité réelle des actions iOS.
- [ ] Graphiques de forme et récupération ; tendances allure/FC à effort comparable, volume, régularité et progression.
- [ ] Suggestions d’adaptation du planning selon sensations et charge ; jamais de diagnostic ni de modification imposée.

## 6. Plus tard : interopérabilité sportive (Garmin / Strava reportés, pas de matériel ni abonnement requis actuellement)

- [ ] Import gratuit de fichiers exportés Strava ; étudier les conditions actuelles de l’API avant toute connexion automatique.
- [ ] Imports FIT, GPX et TCX, compatibilité Garmin et autres appareils.
- [ ] Si accès API Strava possible : OAuth côté serveur, secrets, révocation, webhooks, respect des restrictions de partage.
- [ ] Étudier une application iOS native HealthKit si les limites de Raccourcis deviennent bloquantes.

## 7. Priorité 4 : serveur personnel et autres projets

- [ ] Choisir et acquérir le mini-PC / serveur personnel ; installer Linux.
- [ ] Déployer Hybrid Athlete avec Docker et HTTPS, accès distant sécurisé et mises à jour GitHub.
- [ ] Conserver Supabase pour l’authentification et la base dans un premier temps ; évaluer séparément une éventuelle migration.
- [ ] Sauvegardes automatiques, test de restauration, journalisation, supervision et audit des dépendances npm.
- [ ] Publier la PWA sur l’adresse définitive et vérifier les redirections d’authentification.
- [ ] Intégration Alexa : séance du jour, bilan sportif, progression des objectifs ; authentification et autorisations personnelles.
- [ ] Préparer l’hébergement des autres applications personnelles sur le même serveur, avec isolation des services.

## Point d’arrêt du 15 décembre 2026

Dernière version applicative : `e4991ed630deb0bcd3ad016d8de7c223d1e46555`. Compilation et tests GitHub réussis pour ce commit. API Apple Santé v2 déployée et active (rattrapage par lots). Le premier import réel unitaire a été réussi avant cette mise à jour ; les nouveaux parcours n’ont pas tous été testés sur les appareils.

Ne pas confondre une fonctionnalité développée avec une fonctionnalité validée en usage réel. L’automatisation iPhone peut échouer si Santé est indisponible, si le téléphone est verrouillé ou hors ligne, et le raccourci actuel ne lit que le dernier entraînement. Le rattrapage reste à configurer ; il peut réimporter une activité supprimée ou ignorer deux séances similaires. Ne pas partager les clés personnelles. Les données de forme, notes, poids et mesures cardiaques restent privées ; le duel est limité aux agrégats sportifs autorisés.

Reprise : mettre à jour le dépôt local, vérifier la version et les données, configurer le rattrapage iPhone, puis relier les imports au planning.

```bash
cd ~/Documents/applisMuscu
git pull origin hybrid-athlete-2027
npm run dev
```

## 8. Arena des amis et bilan annuel ludique (16 décembre)
- [x] Mini-défis par discipline, score par manche, comparaison personnelle ou amis réciproques, périodes semaine/mois/année.
- [x] Comparaison des distances, allures moyennes et vitesse avec données disponibles ; égalités et absence de données distinctes.
- [x] Bilan annuel : marathons, longueurs de piscine, Manche/Atlantique virtuels, tours de Terre, tonnes cumulées, jours de sport ; comparaison avec l’année précédente à période comparable.
- [ ] Tester deux comptes réciproques, imports Apple Santé et affichage mobile ; vérifier les agrégats en production.
- [x] Défis personnalisés et coopératifs, champion 30 jours, révélation 30 jours, surprise hebdomadaire, invitations et échéances communes.
- [x] Palmarès des résultats clôturés, trophées dérivés des défis, revanche et partage volontaire du bilan annuel en texte.
- [x] Bilan annuel enrichi : jours actifs, discipline favorite, mois le plus actif, plus longues sorties.
- [ ] Tester le parcours complet sur deux véritables comptes ; améliorer cartes partageables en image, notifications et pagination du palmarès.

## 9. Installation Apple Santé pour les amis
- [x] Conserver Actions et Raccourcis ; même API, clé individuelle par compte.
- [x] Assistant de connexion en cinq étapes dans Profil, réglages techniques et import XML repliés.
- [x] Copie universelle préparée sur iPhone avec valeur fictive, question d’importation et lien iCloud fourni.
- [x] Lien iCloud intégré par défaut au bouton d’installation ; surcharge VITE_APPLE_SYNC_SHORTCUT_URL facultative.
- [ ] Vérifier le contenu complet du lien et tester l’installation, la question et la synchronisation sur un deuxième iPhone.
- [ ] Distribuer un raccourci de rattrapage préconfiguré et vérifier l’automatisation sur la même version iOS.

## 10. Coach hybride et personnalisation
- [x] Accueil Aujourd’hui : salutation d’après le nom du compte, sans prénom codé en dur.
- [x] Progression vélo du programme facultatif Hybrid 2027 (décembre à août), adaptations manuelles prioritaires et semaines spéciales conservées.
- [ ] Profil sportif individuel : disciplines, disponibilités, niveau, objectifs, calendrier et préférence de charge ; ne pas imposer les compétitions personnelles du modèle.
- [ ] Associer les activités importées aux séances prévues et traiter les séances manquées sans empiler les efforts.
- [x] Assistant local par séance : explications, questions rapides et texte libre limité aux questions courantes ; aucun appel externe.
- [ ] Reporté : IA externe OVH uniquement si un besoin réel apparaît. Le chatbot local ne nécessite aucun token.
- [ ] Propositions de modification validées par l’utilisateur, aucune décision médicale ou intensification automatique par IA.

## 11. Coach et autonomie (16 décembre)
- [x] Profil sportif individuel versionné par semaine, disciplines/jours/niveau/durée ; planning de base généré à partir de la semaine suivante.
- [x] Assistant local par séance, état de forme en premier, questions rapides et repos volontaire.
- [x] Proposition de rapprochement Apple Santé pour une activité unique par jour/discipline, confirmation avant association ; séances passées à vérifier.
- [x] Passeport sportif annuel et badges de progression.
- [x] Code agent conversationnel OVH, consentement, modèle fixe, quota et mode dégradé ; activation conditionnée à un token serveur et vérification des coûts.
- [x] Code d'archivage des 10 dernières révisions et export privé dans le profil.
- [x] Option d’association automatique prudente sur les 7 derniers jours, dissociation sans suppression, actualisation périodique lorsque l’app est ouverte ; les activités très différentes restent à confirmer.
- [x] Déroulé indicatif de la séance et proposition de version facile plus courte à confirmer ; les séances non réalisées ne sont pas cumulées automatiquement.
- [ ] Valider les nouveaux parcours sur iPhone, affiner la périodisation selon les objectifs et événements, report sur un jour compatible et sauvegarde indépendante chiffrée hors Supabase.

- [x] Coach : affiche le dernier repère réel de la discipline (durée, distance, vitesse vélo), sans objectif de dépassement automatique.
- [ ] Vérifier la sortie vélo déclarée du 16 décembre (20 km / 50 min) après synchronisation ; ne pas créer de doublon.

## 12. Simplification du coach
- [x] Un bouton Demander au coach par séance dans Aujourd’hui, conversation locale, consignes du plan et repères personnels.
- [x] Questions rapides et reconnaissance des questions courantes en français ; réponse explicite hors périmètre, sans inventer d’informations.
- [x] Aucun appel IA externe depuis le coach ; pas de clé OVH requise. Agent serveur conservé désactivé pour une éventuelle version future.
- [ ] Tester sur iPhone, affiner les consignes selon les retours utilisateurs.

## 13. Périmètre bêta 0.1 — décision du 16 décembre
- [x] Largeur stable entre les onglets, navigation mobile et desktop, accès profil sans déconnexion involontaire.
- [x] Report distinct de l’adaptation réalisée, jours libres sur les 7 prochains jours, report intersemaine sans duplication, annulation avant réalisation.
- [x] Saisie des résultats à la demande, protection contre les doublons de séance liée et nettoyage du statut après suppression.
- [ ] Valider les parcours réels sur Mac et iPhone : connexion, accueil, report/annulation, réalisation, journal, coach, sauvegarde, Apple Santé, duel à deux comptes, installation PWA.
- [ ] Corriger les anomalies bloquantes avant diffusion de la bêta.
- Hors bêta : analyse avancée de la récupération, périodisation automatique autour des compétitions, missions personnelles ; plus tard : bilan annuel en image, hébergement personnel, Alexa, Garmin/Strava. IA externe facultative, non requise.

- [x] Cahier de recette bêta : docs/recette-beta.md. Les parcours manuels ne sont pas déclarés validés avant un test réel.

## 14. Accès quotidien avant serveur personnel
- [x] Manifest, icônes iPhone et métadonnées d’écran d’accueil (mode autonome en ligne, sans cache des données privées).
- [ ] Confirmer que Vercel sert la branche hybrid-athlete-2027 sur le domaine existant, tester Safari iPhone et connexion depuis réseau mobile Mac éteint.
- [ ] Contrôler la conservation des historiques lors des futures évolutions : migration non destructive, export avant mise à jour structurante et test de restauration sur compte de recette.
- [ ] Export personnel régulier vers un emplacement indépendant ; sauvegarde automatisée hors Supabase ultérieure.

## 15. Corrections de recette du 17 décembre
- [x] Coach disponible dans Planning et dans les détails des séances réalisées, sans actions de modification automatique sur les séances terminées.
- [x] Résultats manquants de la semaine affichés dans Aujourd’hui, même si le statut est réalisé ou adapté ; association des imports existants accessible.
- [ ] Valider sur iPhone et Mac, sans modifier ni inventer les performances du compte personnel.

- [x] Météo compacte dans Aujourd’hui : ville volontairement choisie par appareil, Open-Meteo sans clé pour usage non commercial, aucun effet sur le planning, aucune transmission du journal sportif.
- [ ] Valider la recherche de ville, l’actualisation, la météo en mode app web et le comportement sans réseau sur iPhone.
