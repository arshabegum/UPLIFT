import { createApp } from './app';
import { connectDatabase } from './config/database';
import { env } from './config/env';

async function startServer() {
  try {
    await connectDatabase();
    const app = createApp();
    app.listen(env.PORT, () => {
      console.log(`UPLIFT server listening on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('Failed to start UPLIFT server:', err);
    process.exit(1);
  }
}

startServer();
