import { StatutBus } from "./enum";

export interface Bus {
  id: number;
  numero: string;
  latitude: number;
  longitude: number;
  statut: StatutBus;
  ligneId: number;
}