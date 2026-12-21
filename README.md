# MERN Shop

Boutique en ligne MERN (MongoDB, Express, React, Node) - checkpoint GoMyCode « Héberger une application MERN sur Microsoft Azure ».

## Fonctionnalités
- Inscription, connexion, déconnexion (JWT), réinitialisation du mot de passe
- Catalogue de produits : CRUD, recherche par mot-clé, filtre par catégorie
- Panier (ajout, quantité, suppression) et paiement simulé avec création de commande
- Interface React (Vite) servie par le serveur Express (dossier server/public)

## Lancer en local
1. Copier .env.example en .env et renseigner MONGODB_URI (MongoDB Atlas) et JWT_SECRET
2. npm install
3. npm run build (construit le frontend dans server/public)
4. npm run seed (ajoute des produits d exemple)
5. npm start puis ouvrir http://localhost:5000

## Déploiement Azure
- Base de données : MongoDB Atlas (cluster gratuit)
- Azure App Service (Node 22) avec déploiement depuis ce dépôt GitHub (Deployment Center)
- Variables d application (Configuration) : MONGODB_URI, JWT_SECRET, SCM_DO_BUILD_DURING_DEPLOYMENT=true
- Commande de démarrage : npm start

URL de l'application déployée (Azure App Service) : https://mern-shop-bella-b2aybsameyaqfnay.westus3-01.azurewebsites.net

## Note
Le paiement est simulé (aucune intégration Stripe/PayPal réelle).
