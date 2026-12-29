# Guide pas à pas (débutant) — Saut en longueur

## 1. Créer le projet Supabase (gratuit)
1. Va sur https://supabase.com et crée un compte, puis **New project**.
2. Choisis un nom (ex. `eps-saut`), un mot de passe de base de données, et la région **la plus proche** (ex. `EU West (Paris)`).
3. Attends ~2 minutes la fin de la création.
4. Dans le menu de gauche : **Project Settings → API**. Note :
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 2. Créer les tables et les règles RLS
1. Dans Supabase : **SQL Editor → New query**.
2. Copie **tout** le contenu de `supabase.sql` et clique sur **Run**.
3. Vérifie dans **Table Editor** que `classes`, `eleves`, `seances`, `reponses`, `profils` existent.
4. (Important pour éviter la confirmation par e-mail) **Authentication → Providers → Email** :
   - Désactive **Confirm email** (pour que le prof puisse se connecter tout de suite), puis **Save**.

> Chaque prof ne voit que ses propres données : les règles RLS utilisent `prof_id = auth.uid()`.

## 3. Lancer l'application en local
1. Installe **Node.js 22** (https://nodejs.org, version LTS).
2. Copie `.env.example` en `.env.local` :
   ```bash
   cp .env.example .env.local
   ```
3. Ouvre `.env.local` et remplace les valeurs :
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
   (facultatif mais recommandé) Ajoute une ligne secrète pour signer le verrouillage :
   ```
   APP_SECRET=une_longue_chaine_aleatoire
   ```
4. Installe et démarre :
   ```bash
   npm install
   npm run dev
   ```
5. Ouvre http://localhost:3000 : crée le compte du prof (**Authentication → sign up** dans l'app).

## 4. Utilisation en séance
1. À l'ouverture, un seul écran **Commencer une séance** : tape le **nom de la classe** (créée automatiquement si nouvelle), la **date** et le **code PIN du prof** (choisi à la première utilisation, 4 à 8 chiffres), puis **Confirmer et passer aux élèves**.
3. Le téléphone est verrouillé sur l'écran élève :
   - Le bouton retour et la barre d'adresse ne permettent pas de sortir.
   - L'élève saisit nom/prénom (suggestions des élèves déjà enregistrés), répond aux 6 questions à grands boutons, valide.
   - Écran **Merci / يعطيك الصحة**, puis le formulaire redevient vide pour l'élève suivant.
   - Nom/prénom sont normalisés côté serveur : `AHMED  Ben Ali` = `ahmed ben ali` → un seul élève par classe, une seule réponse par élève et par séance.
   - **Sans internet** : la réponse est gardée dans le téléphone et renvoyée dès que le réseau revient (ou via le bouton « Renvoyer »).
4. **Quitter le mode élève** → bouton en bas → saisir le **PIN du prof** (vérifié côté serveur).
5. Le lien discret **Historique & réglages** en bas de l'écran d'accueil ouvre l'espace prof : **Historique** (par classe et par séance : présents / absents = élèves connus sans réponse, et évolution d'un élève), **Élèves** (corriger un nom, fusionner deux doublons), supprimer une réponse, changer le PIN, déconnexion.
6. **Exporter CSV** : fichier UTF-8 avec BOM et séparateur `;`, lisible directement dans Excel, arabe compris.
7. Bouton **عربي / Français** en haut : passage français ↔ arabe tunisien, avec affichage de droite à gauche en arabe.

## 5. Déployer sur Vercel (gratuit)
1. Mets le code sur GitHub (crée un dépôt privé, puis `git init`, `git add .`, `git commit`, `git push`).
2. Va sur https://vercel.com → **Add New → Project** → importe le dépôt.
3. Dans **Environment Variables**, ajoute :
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon key
   - `APP_SECRET` = une chaîne aléatoire longue (par ex. 40 caractères)
4. Clique sur **Deploy**. Vercel donne une URL `https://xxx.vercel.app`.
5. Dans Supabase → **Authentication → URL Configuration** :
   - **Site URL** = `https://xxx.vercel.app`
   - **Redirect URLs** = `https://xxx.vercel.app/**`
6. Ouvre l'URL, crée le compte prof, définis le PIN, et c'est prêt.

## 6. Commandes utiles
```bash
npm run dev       # développement local
npm run lint      # vérification du code
npx tsc --noEmit  # vérification TypeScript
npm run build     # build de production
```
