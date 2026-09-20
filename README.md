# FezMove (SmartBus)

Systeme intelligent de gestion des transports en commun — suivi de bus en temps reel, horaires, calcul d'itineraire et assistant conversationnel IA.

Projet de Fin d'Etudes — Bac+5.

## Stack technique

| Couche | Technologie |
|---|---|
| Framework web | Next.js 16 (App Router) + TypeScript |
| Style | Tailwind CSS |
| Base de donnees | PostgreSQL (Neon) + Prisma ORM |
| Authentification | JWT (cookie httpOnly) + bcrypt |
| Carte | MapLibre GL + `react-map-gl` (fond OpenFreeMap) |
| Tracage d'itineraire | API publique OSRM (routage reel sur les routes) |
| Temps reel | Socket.io (positions GPS des bus poussees en direct) |
| Assistant IA | API NVIDIA (modele `mistralai/mistral-nemotron`, configurable via `NVIDIA_MODEL`, repli automatique), contexte injecte depuis la base de donnees |
| Notifications | Web Push (protocole VAPID) + service worker |
| Protection des routes | `proxy.ts` (edge) — verification JWT via `jose`, redirection par role |

## Acteurs

- **Usager** : consulte les horaires, suit les bus sur la carte, calcule un itineraire, utilise le chatbot.
- **Chauffeur** : active le mode conducteur, partage sa position GPS, signale un incident.
- **Administrateur** : gere les lignes, arrets, horaires, chauffeurs, consulte le dashboard.

## Demarrage

### 1. Prerequis

- Node.js 18+
- Une base PostgreSQL (ex. [Neon](https://neon.tech))

### 2. Variables d'environnement

Copier `.env.example` vers `.env` et renseigner les valeurs :

```bash
cp .env.example .env
```

| Variable | Role |
|---|---|
| `DATABASE_URL` | Chaine de connexion PostgreSQL |
| `JWT_SECRET` | Secret de signature des JWT |
| `NVIDIA_API_KEY` | Cle API de l'assistant conversationnel |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | Cles Web Push — generer avec `npx web-push generate-vapid-keys` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Copie de `VAPID_PUBLIC_KEY` exposee au navigateur |

> Si les cles VAPID sont absentes, l'application fonctionne quand meme : les
> notifications restent stockees en base, seul l'envoi push est desactive.

### 3. Installation

```bash
npm install
npx prisma migrate deploy   # applique les migrations sur la base
npm run seed                # (optionnel) jeu de donnees de demonstration
```

### 4. Lancer le serveur

```bash
npm run dev     # developpement (serveur Next.js + Socket.io, avec rechargement)
npm run build   # build de production
npm start       # lance le serveur de production
```

`prisma generate` est declenche automatiquement par `npm run build`.

### 5. Comptes de demonstration

Apres `npm run seed` (mot de passe commun : `password123`) :

| Role | Email |
|---|---|
| Administrateur | `admin@febus.ma` |
| Usager | `usager@febus.ma` |
| Chauffeur | `chauffeur1@febus.ma` / `chauffeur2@febus.ma` |

> ⚠️ Le projet utilise un **serveur Node custom** (`server.ts`) qui combine Next.js et Socket.io dans un seul processus, afin de pousser les positions GPS des bus en temps reel aux clients connectes. Cela necessite un hebergement avec **process Node persistant** (ex. Render, Railway, un VPS) — **pas de deploiement serverless pur type Vercel**, qui ne maintient pas de connexion WebSocket ouverte entre les requetes.

## Architecture temps reel

- `server.ts` : charge le `.env`, puis demarre Next.js et Socket.io sur le meme serveur HTTP. Une boucle toutes les 3 secondes fait avancer chaque bus "EN_MARCHE" vers le prochain arret de sa ligne (`app/lib/simulate.ts`), persiste la progression en base (`Bus.routeIndex`), puis diffuse l'evenement `bus:update` a tous les clients connectes.
- Le client (`MapView.tsx`) se connecte en Socket.io et met a jour les positions des bus a la reception de l'evenement, sans polling repete.
- Un endpoint `GET /api/simulate/bus` reste disponible pour declencher un pas de simulation manuellement (debug, ou secours si Socket.io est indisponible).
- `POST /api/simulate/toggle` (reserve Admin) met en pause/reprend la simulation en direct depuis le dashboard.

## Calcul d'itineraire

`app/lib/itinerary.ts` construit un graphe d'arrets et applique **Dijkstra** :

- chaque ligne est parcourable **dans les deux sens** ;
- **correspondances multiples** a un arret partage (battement de 5 min par changement) ;
- **segments de marche** entre deux arrets proches (≤ 700 m, haversine dans
  `app/lib/geo.ts`) quand aucun bus ne relie directement.

L'algorithme renvoie le meilleur trajet puis quelques alternatives distinctes
(re-executions en penalisant les lignes deja proposees). Chaque `leg` porte un
`mode` (`"BUS"` ou `"WALK"`). La carte trace un segment colore par ligne + un
pointille gris pour la marche (`MapView` prop `routeLegs`).
Endpoint : `GET /api/user/search?from=<arretId>&to=<arretId>`.

## Dashboard admin

- **Utilisateurs** (`/dashboard/users`) : liste des comptes (recherche, filtre par
  role), infos par compte (email, date d'inscription, activite, nb notifications /
  itineraires) et statistiques (total, par role, **en ligne**). « En ligne » =
  `User.lastSeen` mis a jour toutes les 60 s via le sondage de `NotificationBell`
  (`app/lib/presence.ts`, fenetre 5 min). La page `/dashboard` affiche aussi une
  carte « Utilisateurs » avec le nombre en ligne.
- **Horaires** (`/dashboard/schedules`) : deux vues.
  - *Grille* — filtre par ligne + par jours de circulation, tableau arrets x departs
    (heures de passage alignees comme un horaire de bus reel).
  - *Liste* — tableau compact pour ajouter / modifier / supprimer un horaire.
- **Rapport** (`/dashboard/reports`) : synthese reseau, flotte, horaires par ligne
  (amplitude 1er → dernier depart), retards. Boutons **Imprimer / PDF**
  (`window.print()` + styles `@media print` dans `globals.css`) et **Export CSV**.
- **Parametres** (`/dashboard/settings`) : marche/arret de la simulation GPS et
  **seuil d'alerte retard** (table `AppSetting`, `app/lib/settings.ts`). Quand un
  retard signale par un chauffeur atteint ce seuil, une notification est envoyee
  aux administrateurs.

## Parametres du compte

Page `/{user,chauffeur,dashboard}/settings` (composant partage
`app/components/AccountSettings.tsx`) : modifier nom / prenom (`PATCH /api/user`),
changer le mot de passe (`PATCH /api/auth/password` — verifie l'ancien),
notifications push, deconnexion.

## Notifications

- **Page dediee** par role, accessible via l'icone cloche du header :
  `/user/notifications`, `/dashboard/notifications`, `/chauffeur/notifications`
  (composant partage `app/components/NotificationsView.tsx` : liste complete,
  filtre *Toutes / Non lues*, marquer lu, supprimer).
- `NotificationBell` (header) affiche le nombre de notifications non lues
  (`GET /api/user/notifications` renvoie `nonLues`), rafraichi toutes les 60 s.
- API : `GET` (liste + `nonLues`), `PATCH {id}` (une) ou `PATCH` sans corps
  (toutes), `DELETE {id}` sur `/api/user/notifications`.

### Web Push

- `app/lib/push.ts` — `notifyUsers()` cree la notification en base **et** envoie un
  push VAPID a chaque appareil enregistre. Point d'entree unique (utilise par le
  signalement d'incident chauffeur).
- `public/sw.js` — service worker : affichage de la notification + clic.
- `app/user/components/PushToggle.tsx` — bouton d'activation cote usager
  (enregistrement du service worker + abonnement `PushManager`).
- API d'abonnement : `POST` / `DELETE /api/user/push`.

## Limites connues

- Le calcul d'itineraire **ignore les horaires reels** (`Horaire`) : il optimise un
  temps estime (3 min/inter-arret, 5 min/correspondance) sans tenir compte de
  l'heure de la journee ni de la frequence des lignes.
- « Utilisateurs en ligne » = activite dans les 5 dernieres minutes (heartbeat 60 s),
  pas une presence WebSocket temps reel.
- Pas de module de **prediction ML des retards** (Scikit-learn) — le modele `Retard`
  existe en base et alimente le dashboard, l'entrainement d'un modele reste une
  perspective.
- Pas d'application mobile React Native dans ce depot (web responsive uniquement) ;
  l'API REST est prete a etre consommee par un client mobile.
- Web Push : pas de service SMTP configure, donc le lien de reinitialisation de mot
  de passe est renvoye dans la reponse JSON hors production (`resetUrl`) et ecrit
  dans les logs serveur.

## Structure du projet

```
app/
  api/            routes API (auth, bus, chauffeur, admin, chatbot, simulate, push)
  dashboard/      interface Admin
  chauffeur/      interface Chauffeur
  user/           interface Usager
  forgot-password/ , reset-password/    reinitialisation du mot de passe
  {user,dashboard,chauffeur}/notifications/   page notifications par role
  dashboard/reports/   rapport d'activite imprimable (+ export CSV)
  dashboard/schedules/ grille horaire par ligne + gestion
  dashboard/settings/  parametres app (simulation, seuil retard)
  dashboard/users/     liste des comptes + statistiques + "en ligne"
  {user,chauffeur,dashboard}/settings/   parametres du compte
  components/     composants partages (carte, sidebar, navbar, cloche + vue notifications...)
  lib/            db.ts, simulate.ts, itinerary.ts, geo.ts, push.ts, presence.ts, settings.ts
prisma/
  schema.prisma   modele de donnees
  migrations/     historique des migrations
  seed.ts         jeu de donnees de demonstration (npm run seed)
proxy.ts          protection des routes par role (edge, JWT via jose)
server.ts         serveur Node custom (Next.js + Socket.io)
public/sw.js      service worker (Web Push)
types/            types partages front/back
```
