# Correctif V2.1 — à importer en une fois

1. Sauvegarder le dépôt. Décompresser l’archive dans un dossier vide.
2. Dans GitHub, ouvrir le dépôt du site, sur la branche publiée par Pages.
3. Add file → Upload files. Sélectionner **tous les fichiers** décompressés (ils sont tous à la racine, aucun sous-dossier à recréer). Commit changes.
4. Attendre la fin du déploiement GitHub Pages (onglet Actions), ouvrir le site et faire Ctrl+F5.
5. Vérifier que le fichier `cb2r-v21.css` existe à côté de `index.html`. Les anciens `style.css` et `main.js` ne sont plus utilisés ; ils peuvent rester pour la sauvegarde.
6. Si vous avez déjà renseigné Firebase, reporter vos valeurs publiques et formsEnabled depuis votre ancien `config.js` vers `cb2r-v21-config.js` AVANT publication. Ne pas publier de secrets.

# C'est Beau 2 Rêver — Site V2.1 (équipage 0224)

Site statique, sans compilation, compatible GitHub Pages. Le modèle 3D, les photos extraites du dossier fourni et le dossier PDF sont inclus. Le logo WebP fourni par Nathan est intégré tel quel ; l’affiche SVG secondaire est conservée pour illustrer le studio.

## 1. Tester puis publier

1. Décompresser le ZIP. Dans le dossier décompressé, exécuter `python -m http.server 8000` et ouvrir http://localhost:8000 (ne pas ouvrir les pages directement via `file://`).
2. Sauvegarder votre dépôt actuel (ou créer une branche de sauvegarde). Copier **le contenu** du dossier décompressé à la racine du dépôt `nc-4ltrophy-2028` (pas le dossier lui-même). Les anciens fichiers peuvent être conservés à titre d'archive hors de la racine publiée.
3. GitHub → Settings → Pages → Deploy from a branch → branche `main` / `(root)` → Save. Si le site est déjà publié à cette racine, le prochain commit suffit. Tous les chemins internes sont relatifs.
4. Ouvrir le lien donné par GitHub Pages. Vérifier sur téléphone, ordinateur, puis partager.

## 2. Connecter Firebase (nécessaire pour les données dynamiques)

Utiliser de préférence un projet **dédié à cette association**. Ne pas réutiliser un projet qui contient d'autres données sans adapter les règles.

1. https://console.firebase.google.com/ → créer un projet → ajouter une application Web (`</>`).
2. Dans Paramètres du projet → Vos applications → Configuration SDK, copier les valeurs de `firebaseConfig` dans `cb2r-v21-config.js`. Ce sont les identifiants publics de l'application Web ; ne jamais publier de clé privée, de mot de passe ou de compte de service.
3. Créer Cloud Firestore en mode production (choisir une région adaptée à vos obligations de protection des données). Dans Firestore → Rules, remplacer les règles du **projet dédié** par `firestore.rules` puis publier.
4. Authentication → Sign-in method → Email/Password → activer. Onglet Users → ajouter un compte pour chacun des administrateurs, avec un mot de passe fort et distinct. Dans Settings → Authorized domains, ajouter le domaine GitHub Pages (ex. `natbat7.github.io`, sans chemin) et `localhost` pour le test si nécessaire.
5. Dans Authentication → Users, copier le **UID** de chacun. Dans Firestore, créer une collection `admins`, document dont l'ID est exactement ce UID, avec un champ `role` (string) = `admin`. Ne jamais autoriser les clients à créer ces documents ; ils sont gérés depuis la console Firebase. Les règles contrôlent l'autorisation via ce document.
6. Ouvrir `admin.html`, se connecter, enregistrer le montant et les liens, publier une actualité, ajouter des partenaires et définir les zones réservées. Les changements sont visibles sur les pages publiques. Les photos d'actualité et logos partenaires sont des URLs HTTPS ; pour héberger vos propres photos, vous pouvez les ajouter au dépôt, puis copier leur URL GitHub Pages. Aucun téléversement Firebase Storage n'est inclus.
7. Avant d'activer les formulaires : compléter les mentions légales et la politique de confidentialité (identification de l'association, conservation, prestataires), vérifier les règles et envisager App Check / protection anti-abus. Dans Firestore, créer manuellement `config/forms` avec `enabled` (boolean) = `true`. Puis passer `formsEnabled = true` dans `cb2r-v21-config.js` et publier. Sans ces deux actions, les formulaires restent désactivés et proposent l'e-mail direct. Les règles limitent taille et structure des messages ; elles ne constituent pas une limitation de débit. En cas d'abus, repasser le document `config/forms.enabled` à `false` immédiatement. Les demandes sont stockées dans la boîte de réception privée du tableau de bord, pas envoyées par e-mail automatiquement. L'administrateur répond via son logiciel de messagerie.
8. Tests indispensables : un message doit arriver dans l'admin après envoi, une session anonyme ne doit pas pouvoir lire `messages`, modifier `public/settings`, ni écrire dans `admins`. Un compte Auth sans document `admins/{UID}` doit être refusé. Ne jamais utiliser des règles `allow read, write: if true` en production.

Documentation : https://firebase.google.com/docs/web/setup · https://firebase.google.com/docs/auth/web/password-auth · https://firebase.google.com/docs/firestore/security/get-started

## 3. Activer les dons en ligne

Créer et valider le compte de l'association sur HelloAsso, créer un formulaire de collecte, puis copier son URL HTTPS publique dans l'administration (Collecte & liens). Vérifier que le lien ouvre bien votre collecte, et effectuer un test selon les modalités de la plateforme. Le site redirige vers HelloAsso : il ne collecte pas de carte bancaire, n'effectue pas de paiement lui-même et ne synchronise pas automatiquement les dons. Actualiser le montant récolté manuellement dans l'administration. Sans URL valide, aucun bouton de paiement fictif n'est affiché. Les paliers symboliques préremplissent une demande de contact ; ils ne constituent pas des articles achetables automatiquement. Ne pas promettre un reçu fiscal sans vérifier votre éligibilité.

## 4. Configurateur 3D

Le studio charge le GLB de 23 Mo uniquement au clic. Three.js 0.169.0 est chargé via jsDelivr ; connexion Internet et WebGL nécessaires. Importer une image PNG/JPEG/WebP (5 Mo maximum), cliquer sur un panneau de carrosserie, ajuster la taille/rotation et exporter le PNG. Le logo ne quitte pas l'appareil. Un seul logo est éditable à la fois ; la projection est limitée au maillage touché, elle peut être tronquée aux coutures. Le modèle représente une 4L Jogging 1982, pas forcément le véhicule définitif. Le plan numéroté reste consultable si le studio ne charge pas. L'ancien site externe n'est plus intégré. Les réservations sont des demandes, pas un verrouillage automatique ; mettre à jour les statuts à l'admin.

Crédit modèle : Renault 4 L Jogging 1982, Configcars / maxipub, CC BY 4.0, https://sketchfab.com/3d-models/renault-4-l-jogging-1982-d6e0d703c81b46b4a0b8d6ce0821bdda. Le fichier GLB est conservé tel quel.

## 5. À vérifier avant publication

- Les biographies, âges, numéro d'équipage et informations d'inscription. Le calendrier 2028 et le parcours sont prévisionnels. Aucun compte à rebours sur une date inventée.
- Les 1 000 € d'imprévus proposés pour porter les 9 000 € détaillés à 10 000 €. Les tarifs latéraux restent dans la fourchette 200–700 € ; les disponibilités sont initialement inconnues. L'association doit confirmer les contreparties, la facturation, le statut TVA et les conditions fiscales.
- Renseigner les réseaux sociaux, les mentions légales, le lien HelloAsso et le montant réel. Les données par défaut ne représentent pas un état bancaire vérifié.
- Tester Firebase, la collecte et le modèle 3D sur le site hébergé. Les services externes ne sont pas configurés ni testés avec vos comptes dans cette livraison.

## Structure
`index.html`, `projet.html`, `sponsors.html`, `journal.html`, `contact.html`, `admin.html`, `mentions.html` ; `cb2r-v21.css`, `cb2r-v21-main.js`, `cb2r-v21-app.js`, `cb2r-v21-studio.js`, `cb2r-v21-config.js` ; fichiers visuels `cb2r-*` à la racine ; `dossier_sponsoring.pdf` ; `firestore.rules` et `firebase.json`.

## Vérifications réalisées
V2.1 : styles et scripts renommés pour éviter tout conflit avec les anciens fichiers. Le PDF précédent est conservé sans changement. Les appels réels à Firebase et HelloAsso et le rendu WebGL via le CDN restent à tester après publication.
