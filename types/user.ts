import { Role } from "./enum";

export interface User {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: Role;
  createdAt: string;
}

export type Notification = {
  id: number;
  titre: string;
  message: string;
  type: string;
  lu: boolean;
  createdAt: string;
};

export type LineStop = {
  id: number;
  ordre: number;
  heurePassage: string;
  arret: {
    id: number;
    nom: string;
    latitude: number;
    longitude: number;
  };
};

export type Ligne = {
  id: number;
  nom: string;
  numero: string;
  couleur: string;
  description?: string;
  arrets?: LineStop[];
};

export type BusItem = {
  id: number;
  numero: string;
  statut: string;
  ligneId: number;
};

export type NetworkData = {
  lignes: Ligne[];
  arrets: unknown[];
  bus: BusItem[];
};

export type AvailableTrajet = {
  ligne: Ligne;
  stops: LineStop[];
  depart: string;
  destination: string;
  firstTime: string;
  lastTime: string;
  busCount: number;
};

export type MappedStop = {
  id: number;
  nom: string;
  latitude: number;
  longitude: number;
  heurePassage: string;
  ordre: number;
};