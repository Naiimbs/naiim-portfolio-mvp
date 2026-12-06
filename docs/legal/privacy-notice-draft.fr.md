# Avis de confidentialité — projet d’implémentation

> **Ne pas publier pour le moment.** Ce document décrit les traitements de données visibles dans le code actuel de l’application. Compléter les éléments marqués **CONFIRMATION DU RESPONSABLE REQUISE**, vérifier les exigences tunisiennes et internationales applicables, puis faire relire la version approuvée avant toute publication.

## 1. Responsable du traitement

Naiim Bsili est l’exploitant du site et le responsable du traitement proposé.

- **Adresse e-mail de contact :** CONFIRMATION DU RESPONSABLE REQUISE
- **Adresse postale / coordonnées :** CONFIRMATION DU RESPONSABLE REQUISE
- **Date d’entrée en vigueur :** CONFIRMATION DU RESPONSABLE REQUISE

## 2. Données traitées

Les parcours de téléchargement des ressources et du CV traitent actuellement les données suivantes :

- Adresse e-mail.
- Nom, prénom, fonction professionnelle et entreprise lorsque ces informations sont fournies dans le formulaire de téléchargement d’une ressource.
- Choix relatif au consentement marketing et horodatage du consentement.
- Événement de téléchargement, identifiant de la ressource, nom du fichier et horodatage.
- Paramètres d’attribution de campagne (source, support et campagne UTM) pour les téléchargements de ressources.
- Agent utilisateur du navigateur et identifiant IP dérivé par HMAC pour la protection contre les abus des points d’accès de téléchargement.

L’application contient également un mécanisme local/hors ligne susceptible d’enregistrer des prospects et des téléchargements dans le stockage local du navigateur. Il faut confirmer si ce mécanisme est accessible dans la version de production et s’il doit être conservé.

## 3. Finalités du traitement

Le code utilise ces informations pour :

- Fournir les ressources demandées et enregistrer les événements de téléchargement.
- Gérer les enregistrements de téléchargement de ressources et du CV.
- Protéger les points d’accès publics contre les requêtes automatisées ou abusives.
- Envoyer des communications marketing uniquement lorsque le visiteur a donné son accord explicite.

Le consentement marketing est facultatif et n’est pas nécessaire pour télécharger une ressource. La case de consentement du formulaire est décochée par défaut.

## 4. Vérification du domaine de l’adresse e-mail

Le serveur vérifie si le domaine de l’adresse e-mail dispose d’enregistrements MX en interrogeant le résolveur DNS public de Google via HTTPS. Seule la partie domaine de l’adresse e-mail est incluse dans cette requête DNS. L’adresse e-mail complète n’est pas volontairement transmise au résolveur.

## 5. Prestataires et stockage

L’application utilise Supabase pour la base de données, les fonctions Edge et le stockage.

**CONFIRMATION DU RESPONSABLE REQUISE :** confirmer la région d’hébergement Supabase, les sous-traitants concernés, les paramètres de sauvegarde et de conservation, ainsi que l’activation éventuelle d’autres fournisseurs d’analytique ou de surveillance en production. Ne publier aucune liste de prestataires avant vérification de l’environnement réellement déployé.

## 6. Durées de conservation

**CONFIRMATION DU RESPONSABLE REQUISE :** définir les durées de conservation des prospects marketing, des événements de téléchargement, des données de limitation de débit et de sécurité, des sauvegardes et des données de secours stockées dans le navigateur. Le code examiné ne définit pas à lui seul une politique complète de conservation ou de suppression.

## 7. Choix et droits des visiteurs

Les visiteurs peuvent laisser la case de consentement marketing décochée. Le site doit proposer un moyen de contact opérationnel pour les demandes d’accès, de rectification, d’effacement, d’opposition et de retrait du consentement, sous réserve du droit applicable.

**CONFIRMATION DU RESPONSABLE REQUISE :** confirmer le canal de demande, la procédure de traitement et les éventuelles limites légales applicables.

## 8. Sécurité

L’application utilise un traitement côté serveur pour la collecte des prospects, des identifiants dérivés par HMAC pour les clés de limitation de débit et un consentement marketing facultatif. Les contrôles de sécurité sont encore en cours de renforcement. Ce projet d’avis ne doit pas laisser entendre que toutes les mesures prévues sont déjà déployées.

## 9. Cookies et analytique

**CONFIRMATION DU RESPONSABLE REQUISE :** réaliser un audit de production des cookies, du stockage local, du stockage de session, des outils d’analytique, des contenus intégrés et des scripts tiers. Cette section doit être finalisée à partir du comportement réellement observé en production, et non d’hypothèses.

## Liste de vérification avant publication

- [ ] Confirmer les coordonnées du responsable du traitement.
- [ ] Confirmer la région Supabase de production et les sous-traitants.
- [ ] Définir les durées de conservation et les procédures de suppression.
- [ ] Auditer les cookies, l’analytique et les scripts tiers.
- [ ] Confirmer le canal public de contact et de demande d’exercice des droits.
- [ ] Faire vérifier le texte au regard du droit tunisien et des juridictions ciblées.
- [ ] Relire et approuver les versions EN / FR / AR.
- [ ] Ajouter la route publique et le lien dans le pied de page uniquement après approbation.
