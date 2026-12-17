# Hybrid Coach — version locale

Le coach de séance est entièrement local : questions rapides, reconnaissance de formulations courantes, consignes du planning, repères sportifs du journal et alternatives prudentes. Les conversations restent en mémoire de l’interface et ne sont pas envoyées à un service IA. Le coach ne prétend pas répondre à toutes les questions ni fournir un diagnostic. Les consignes explicites du plan priment sur les découpages indicatifs. Aucun token OVH n’est nécessaire. Le code historique de la fonction hybride distante reste disponible pour un éventuel projet futur, désactivé par défaut ; l’interface ne l’appelle plus.

Copies automatiques : 10 révisions par utilisateur, dans la même base. Export JSON dans Profil. Une sauvegarde hors Supabase devra être configurée sur le serveur personnel, avec chiffrement, rétention et test de restauration.
