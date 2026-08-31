// Charge .env AVANT tout import qui lit process.env (app/lib/db lit
// DATABASE_URL a l'import). Le serveur custom n'est pas demarre par la CLI
// Next, donc le chargement automatique du .env par Next n'a pas encore eu lieu.
import "dotenv/config";
import { createServer } from "http";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { stepSimulation, simulationState } from "./app/lib/simulate";
import "dotenv/config"
const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = Number(process.env.PORT) || 3000;

// Frequence de la boucle de simulation temps reel (position GPS des bus).
const SIMULATION_INTERVAL_MS = 3000;

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => handle(req, res));

  const io = new SocketIOServer(httpServer, {
    path: "/socket.io",
  });

  io.on("connection", (socket) => {
    console.log(`[socket.io] client connecte: ${socket.id}`);
    socket.on("disconnect", () => {
      console.log(`[socket.io] client deconnecte: ${socket.id}`);
    });
  });

  // Boucle de simulation GPS cote serveur : remplace le polling client
  // (fetch toutes les 1-3s) par un flux pousse aux clients via Socket.io.
  setInterval(async () => {
    if (!simulationState.running) return;
    try {
      const updated = await stepSimulation();
      if (updated.length > 0) {
        io.emit("bus:update", updated);
      }
    } catch (err) {
      console.error("[simulation] erreur:", err);
    }
  }, SIMULATION_INTERVAL_MS);

  httpServer.listen(port, () => {
    console.log(`> Serveur SmartBus/FezMove pret sur http://${hostname}:${port}`);
  });
});
