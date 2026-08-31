// Types qui correspondent exactement au schéma Prisma

import { Ligne } from "./ligne";

export interface Arret {
  id: number;
  nom: string;
  latitude: number;
  longitude: number;
  adresse?: string;
  // Relations incluses dans GET /api/bus/arrets
  lignes?: LigneArret[];
}

export interface LigneArret {
  id: number;
  ordre: number;
  heurePassage: string;
  ligneId: number;
  arretId: number;
  ligne?: Ligne;
}


export interface CreateArretPayload {
  nom: string;
  latitude: number;
  longitude: number;
  adresse?: string;
  ligneId?: number;
  ordre?: number;
  heurePassage?: string;
}

export interface UpdateArretPayload {
  nom?: string;
  latitude?: number;
  longitude?: number;
  adresse?: string;
}