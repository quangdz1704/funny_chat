import { env } from './config/env.js';
import { connectMongo } from './db/mongoose.js';
import { buildApp } from './app.js';
import { registerSocket } from './socket/registerSocket.js';

async function main() {
  await connectMongo();
  const app = buildApp();
  await registerSocket(app.server);
  await app.listen({ port: env.PORT, host: '0.0.0.0' });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
