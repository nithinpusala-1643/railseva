import { createApp } from './app';
import { config } from './config';
import { getRepository } from './repo';

async function bootstrap() {
  const app = createApp();
  const repo = await getRepository();

  app.listen(config.port, () => {
    const line = '─'.repeat(64);
    console.log(`\n${line}`);
    console.log('  RailSeva API — Your Journey Begins Here');
    console.log(line);
    console.log(`  URL         : http://localhost:${config.port}`);
    console.log(`  Mode        : ${config.mode.toUpperCase()} (${repo.kind === 'memory' ? 'in-memory demo store' : 'PostgreSQL'})`);
    console.log(`  Payments    : ${config.payments.provider}`);
    console.log(`  Railway data: ${config.railwayApi.configured ? 'authorised provider configured' : 'DEMO dataset (no live feed)'}`);
    console.log(line);
    console.log('  Demo accounts (local only)');
    console.log(`  Admin : ${config.seed.adminEmail} / ${config.seed.adminPassword}`);
    console.log(`  User  : ${config.seed.userEmail} / ${config.seed.userPassword}`);
    console.log(line);
    console.log('  This is an independent demo project. No real tickets are issued.');
    console.log(`${line}\n`);
  });
}

bootstrap().catch((err) => {
  console.error('[RailSeva] failed to start:', err);
  process.exit(1);
});
