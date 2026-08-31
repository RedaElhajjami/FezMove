-- Synchronise l'historique des migrations avec le schema courant.
-- Ces changements ont d'abord ete appliques via `prisma db push` pendant le
-- developpement ; cette migration les formalise.

-- LigneArret.direction (ALLER / RETOUR)
ALTER TABLE "LigneArret" ADD COLUMN IF NOT EXISTS "direction" TEXT NOT NULL DEFAULT 'ALLER';

-- Horaire.ligneArretId : rattachement direct d'un horaire a un arret de ligne
ALTER TABLE "Horaire" ADD COLUMN IF NOT EXISTS "ligneArretId" INTEGER;

DO $$ BEGIN
  ALTER TABLE "Horaire" ADD CONSTRAINT "Horaire_ligneArretId_fkey"
    FOREIGN KEY ("ligneArretId") REFERENCES "LigneArret"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Chauffeur : suivi du service (mode conducteur)
ALTER TABLE "Chauffeur" ADD COLUMN IF NOT EXISTS "enService" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Chauffeur" ADD COLUMN IF NOT EXISTS "debutService" TIMESTAMP(3);
ALTER TABLE "Chauffeur" ADD COLUMN IF NOT EXISTS "finService" TIMESTAMP(3);

-- ServiceHistory : historique des prises / fins de service
CREATE TABLE IF NOT EXISTS "ServiceHistory" (
    "id" SERIAL NOT NULL,
    "debut" TIMESTAMP(3) NOT NULL,
    "fin" TIMESTAMP(3),
    "chauffeurId" INTEGER NOT NULL,
    "busId" INTEGER,
    "ligneId" INTEGER,

    CONSTRAINT "ServiceHistory_pkey" PRIMARY KEY ("id")
);
