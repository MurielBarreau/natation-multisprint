# CA1 – Natation Multisprint

Application web (PWA) d'aide à l'entraînement et à l'évaluation en natation de vitesse (CA1), conçue pour les élèves de seconde. Elle se décline de l'appli « Double Allure » du lycée Théas.

L'élève y suit ses sprints de 25 m, calcule ses contrats de progression, prépare un plan d'entraînement et envoie son carnet à l'enseignant. Elle s'installe sur l'écran d'accueil du téléphone et fonctionne hors ligne, sans compte ni serveur.

## Onglets

| Onglet | Rôle |
|---|---|
| **Performance** | Chronomètre et saisie des sprints (temps et nombre de coups de bras, CB), avec le contrat du jour affiché pendant l'effort. |
| **Contrats** | Calcul du contrat du jour (temps ET nombre de CB) pour entrer dans le chemin de progression. |
| **Entraînement** | Construction d'un plan : échauffement, sprints de référence, exercices éducatifs. Export en PDF. |
| **Bilan** | Bilan de la séance. |
| **Carnet** | Historique des séances et des plans, et bouton **« Envoyer le carnet d'entraînement »** (PDF). |
| **Profil** | Prénom, nom, genre, classe. Mode **Enseignant / Coach** (liste de nageurs, export CSV). |

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | L'application entière : HTML, CSS, JavaScript et bibliothèque PDF (jsPDF) dans un seul fichier. |
| `sw.js` | Service worker : fonctionnement hors ligne et mise à jour automatique. |
| `manifest.webmanifest` | Déclaration de l'appli installable (nom, icônes, couleurs). |
| `icon-192.png` et autres icônes, `apple-touch-icon.png` | Icônes de l'appli. |

## Mise en ligne

L'appli est un site statique. Il suffit de déposer les fichiers ci-dessus dans le même dossier d'un hébergement **en https** (par exemple GitHub Pages : *Settings → Pages → branche `main`, dossier racine*).

Les élèves ouvrent l'adresse dans Chrome, puis choisissent *Installer l'application* (ou *Ajouter à l'écran d'accueil*). Il faut ouvrir l'appli une première fois avec du réseau pour qu'elle fonctionne ensuite hors ligne.

## Publier une nouvelle version

1. Modifier `index.html`.
2. Changer le numéro dans `index.html` : `const APP_BUILD='AAAA.MM.JJ';`. Ce numéro s'affiche sous le bouton d'envoi du carnet, ce qui permet de savoir quelle version a un élève.
3. Remplacer `index.html` sur l'hébergement. Il n'y a rien d'autre à modifier.

Comment les élèves reçoivent la mise à jour :
- À chaque ouverture, `sw.js` interroge le serveur. Si le réseau répond en moins de 1,2 s, l'élève obtient directement la dernière version.
- Sinon (réseau lent ou absent), l'ancienne copie est servie. Un bandeau **« Mise à jour disponible »** apparaît dès que la nouvelle version est récupérée.
- Le bouton **« Rechercher une mise à jour »** (dans le profil) compare la version de l'élève à celle du serveur, vide les caches et recharge l'appli. Les données de l'élève sont conservées.
- Pour vider d'office le cache de tous les appareils, changer `CACHE` dans `sw.js` (par exemple `multisprint-cache-v5`).

## Données des élèves

Tout est stocké **localement sur le téléphone** (`localStorage`, préfixe `multisprint:`). Rien n'est envoyé à un serveur.

- Désinstaller l'appli, vider ses données ou changer de téléphone **efface le carnet**. Pour garder une trace, l'élève envoie son carnet à l'enseignant.
- Pour vider le cache sans perdre les données, utiliser le bouton « Rechercher une mise à jour » ou « Vider le cache » dans les infos de l'appli Android, jamais « Effacer les données ».

## Envoi du carnet

Le bouton génère un PDF (jsPDF) puis ouvre une fenêtre avec :
- **Partager** : partage natif du téléphone (messagerie, mail, ENT…) ;
- **Enregistrer sur le téléphone** : téléchargement du PDF ;
- **Ouvrir le PDF** ;
- **Ouvrir dans Chrome** : visible seulement dans un navigateur intégré (ENT, messagerie), où le partage de fichier ne fonctionne pas ;
- **Envoyer le résumé par e-mail (texte)** : solution de secours qui fonctionne partout, sans le PDF.

En cas d'échec, un écran « Envoi impossible » affiche un message technique que l'élève peut montrer à l'enseignant.

## Dépannage

| Problème | Piste |
|---|---|
| Le bouton d'envoi ne fait rien | Vérifier la version affichée sous le bouton (Carnet). Si elle est ancienne : ouvrir l'appli avec du réseau, la fermer complètement et la rouvrir, ou utiliser « Rechercher une mise à jour ». |
| « Renseigne d'abord ton prénom, ton nom et ton genre » | Compléter le profil. |
| Le PDF ne se télécharge pas | Ouvrir l'appli dans Chrome plutôt que depuis l'ENT ou une messagerie, ou utiliser l'envoi par e-mail. |
| L'appli ne se met pas à jour | Se connecter à internet, rouvrir l'appli, puis « Rechercher une mise à jour ». |

## Tester en local

Le service worker exige `localhost` ou https :

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000/
```

## Auteure

Conçue par Muriel Barreau (IA-IPR EPS), dans le cadre du groupe de production CEDREPS.
