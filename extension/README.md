# Extension Chrome SaveIt

Cette extension capture l’onglet actif et l’ajoute automatiquement dans l’inbox, en un seul clic. Un petit popup confirme le lien enregistré et propose d’ouvrir SaveIt si besoin.

## Installation locale

1. Lancez l’application SaveIt avec `npm run dev`.
2. Ouvrez `chrome://extensions` dans Chrome.
3. Activez **Developer mode**.
4. Cliquez sur **Load unpacked** et sélectionnez ce dossier `extension/`.
5. Épinglez SaveIt dans la barre d’outils.

Ensuite, un clic sur l’icône SaveIt enregistre directement l’onglet courant dans l’inbox. Le popup affiche le lien et le bouton **Ouvrir SaveIt** ; l’application n’est jamais ouverte automatiquement à l’écran. Une page technique est ouverte brièvement en arrière-plan pour écrire dans le stockage local, puis se ferme.

L’extension utilise maintenant la version publique `https://saveit-okba46.vercel.app/`. Pour revenir à une version locale, remplacez `APP_URL` par `http://localhost:3000/` dans `background.js` et `popup.js`.
