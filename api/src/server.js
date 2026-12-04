import { app } from "./app.js";
import { config } from "./config.js";
import { db } from "./db.js";

const server = app.listen(config.PORT, "0.0.0.0", () => {
  console.log("Pet House API escucha en el puerto " + config.PORT);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    server.close(async () => { await db.$disconnect(); });
  });
}
