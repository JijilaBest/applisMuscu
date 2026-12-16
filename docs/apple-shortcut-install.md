# Raccourci universel Hybrid Athlete Sync

Dupliquer le raccourci personnel sur l’iPhone. Ne pas modifier l’original. Retirer entièrement la clé privée dans la copie et toutes les autres informations personnelles. Retirer le déclencheur personnel si nécessaire. Ajouter une question d’importation sur la valeur X-Hybrid-Key (demander la clé générée dans Profil). Ne jamais partager une copie contenant une clé réelle. Vérifier la copie avant de générer son lien iCloud. Tester l’installation avec un compte distinct, les permissions et l’envoi automatique. Publier le lien vérifié via VITE_APPLE_SYNC_SHORTCUT_URL dans .env.local (ou les variables du déploiement), puis reconstruire l’application. Aucun secret dans les variables VITE_. L’adresse iCloud est publique. L’activation de l’automatisation reste à faire sur chaque iPhone. Les anciens raccourcis continuent de fonctionner.

## Lien d’installation (16 décembre 2026)

https://www.icloud.com/shortcuts/3b0115f5ed5f416786db8093782d64c5

Copie préparée sur iPhone : question d’importation associée à un bloc Texte, utilisé comme valeur X-Hybrid-Key. La clé personnelle n’est pas incluse dans les champs visibles des captures. Le lien est intégré par défaut dans AppleSyncKey.tsx ; VITE_APPLE_SYNC_SHORTCUT_URL reste une option de remplacement. L’installation sur un second appareil, le contenu complet du lien et l’automatisation restent à vérifier avant diffusion large.
