# Recette bêta 0.1 — Hybrid Athlete
Utiliser un compte de test pour les créations/suppressions. Ne pas modifier le journal réel pour la recette. Les contrôles automatiques vérifient le moteur de données et la compilation ; les scénarios d'interface ci-dessous nécessitent un navigateur ou un iPhone réel.

| ID | Parcours | Résultat attendu |
|---|---|---|
| B01 | Inscription, confirmation, connexion, récupération du mot de passe | Accès au seul compte connecté, messages d'erreur lisibles |
| B02 | Accueil > Planning > Objectifs > Journal > Bilan > Profil, en desktop et mobile | Largeur stable, pas de défilement horizontal, barre du bas visible, clic avatar ouvre le profil |
| B03 | Nouveau profil : sports, jours, durée, niveau, enregistrer | Planning personnel, pas d'objectifs de compétition imposés |
| B04 | Aujourd'hui > demander au coach, question rapide puis libre | Réponse locale basée sur la séance, aucun token ni service externe |
| B05 | Aujourd'hui > renseigner résultats > annuler, puis enregistrer | Formulaire à la demande, annulation sans modification, activité unique et carte repliée après validation |
| B06 | Séance prévue > Reporter > choisir date libre > confirmer | Ancienne occurrence retirée, destination à réaliser, aucune activité fictive |
| B07 | Reporter vers semaine suivante, recharger, déplacer encore | Une seule occurrence active, mêmes durée et consignes, sauvegarde persistante |
| B08 | Annuler le report avant réalisation | Date initiale rétablie ; aucune suppression de résultats |
| B09 | Réaliser une séance reportée puis tenter de la reporter | Blocage ; modifier ou dissocier les résultats dans le journal |
| B10 | Adapter la durée, enregistrer les résultats adaptés | Pas de changement de date involontaire, statut adapté seulement après réalisation ou confirmation |
| B11 | Supprimer / dissocier une activité liée | Pas de doublon ; statut du planning redevient à renseigner, la dissociation conserve l'activité |
| B12 | Ajouter une activité depuis +, modifier dans Journal | Durée/distance réelles, bilan actualisé, modification persistante |
| B13 | Profil > sauvegarder, se reconnecter sur autre appareil | Même journal et historique, aucune donnée d'un autre compte |
| B14 | Apple Santé : installation sur deuxième iPhone, clé individuelle, import, répétition, téléphone verrouillé | Activité dans le bon compte, pas de doublon, permissions et automatisation vérifiées |
| B15 | Deux comptes de test : amis réciproques, invitation, acceptation, résultat | Duel isolé, agrégats cohérents, aucune exposition des données privées |
| B16 | Safari iPhone : ajouter à l'écran d'accueil, ouvrir, recharger | Installation et connexion fonctionnelles sur URL HTTPS ; PWA à finaliser |

Hors bêta : analyse avancée de la récupération, adaptation automatique aux compétitions, missions personnelles ; plus tard : bilan annuel en image, serveur personnel, Alexa. Aucun service IA externe requis.

| B17 | Mac éteint, iPhone en 4G/5G, ouvrir l’icône et enregistrer sur compte de test | Accès HTTPS, écriture cloud, reconnexion et journal identique |
| B18 | Enregistrer une activité datée de l’année précédente sur compte de test, recharger puis changer année du bilan | Historique intact, statistiques filtrées par année, aucun nettoyage automatique |
| B19 | Exporter JSON puis restaurer sur le même compte de test après modification contrôlée | Activités, objectifs, planning et anciens champs récupérés, sans écrasement du compte réel |
| B20 | Coupure réseau pendant une saisie, retour du réseau et contrôle de la révision | Modification en attente puis synchronisée, pas de doublon ; conflit explicite si une autre version existe |
| B21 | Mise à jour applicative sur journal existant et comparaison avant/après | Identifiants, dates et résultats préservés, aucune réinitialisation |

Le raccourci d’écran d’accueil fonctionne en ligne ; pas de service worker ni de cache hors connexion pour cette bêta. Les 10 révisions de sauvegarde sont des versions du journal complet, pas une limite de 10 activités ni de 10 jours.

| B22 | Marquer une séance comme réalisée sans résultats, revenir le lendemain | Elle apparaît dans Résultats à compléter ; saisir la durée et les séries ou associer un import existant |
| B23 | Ouvrir une séance passée ou future dans Planning, puis consulter le coach | Le coach répond, sans modifier la séance depuis ce mode de consultation |

| B24 | Aujourd’hui > choisir une ville > afficher météo > recharger > changer/retirer la ville | Température, ressenti, pluie, vent et coucher du soleil ; choix conservé localement, pas de géolocalisation automatique, planning accessible même en cas d’erreur réseau |
| B25 | Enregistrer une séance de musculation avec durée seulement | Activité enregistrée ; aucune charge ni série fictive ajoutée |
