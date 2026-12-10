import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
const cli = process.env.WISHLIST_WRANGLER_CLI || path.join(root, 'node_modules/wrangler/bin/wrangler.js');
function wrangler(args, capture = false) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8', stdio: capture ? ['ignore','pipe','inherit'] : 'inherit' });
  if (result.status !== 0) throw new Error(`Wrangler failed: ${args.slice(0,2).join(' ')}`);
  return result.stdout;
}
const databaseName = 'new-year-wishes-db';
const databases = JSON.parse(wrangler(['d1', 'list', '--json'], true));
let database = databases.find(item => item.name === databaseName);
if (!database) {
  wrangler(['d1', 'create', databaseName]);
  database = JSON.parse(wrangler(['d1', 'list', '--json'], true)).find(item => item.name === databaseName);
}
if (!database?.uuid) throw new Error('D1 database ID not found');
if (process.env.WISHLIST_USE_EXISTING_BUILD !== '1') {
  const build = spawnSync(process.execPath, ['scripts/run-framework.mjs', 'build'], {cwd:root, stdio:'inherit'});
  if (build.status !== 0) throw new Error('Build failed');
}
mkdirSync('outputs', {recursive:true});
const config = JSON.parse(readFileSync('dist/server/wrangler.json', 'utf8'));
config.name = 'new-year-wishes';
config.workers_dev = true;
config.main = '../dist/server/index.js';
config.assets = { ...config.assets, directory:'../dist/client' };
config.d1_databases = [{binding:'DB', database_name:databaseName, database_id:database.uuid}];
writeFileSync('outputs/cloudflare-wrangler.json', JSON.stringify(config,null,2));
const schema = readFileSync('drizzle/0000_zippy_triton.sql','utf8').replaceAll('CREATE TABLE `', 'CREATE TABLE IF NOT EXISTS `');
writeFileSync('outputs/cloudflare-schema.sql', schema);
wrangler(['d1','execute',databaseName,'--remote','--config','outputs/cloudflare-wrangler.json','--file','outputs/cloudflare-schema.sql']);
if (existsSync('outputs/migration-wishlists.json')) {
  const snapshot = JSON.parse(readFileSync('outputs/migration-wishlists.json','utf8'));
  const quote = value => value == null ? 'NULL' : "'" + String(value).replaceAll("'", "''") + "'";
  const statements = [];
  for (const list of snapshot.lists) {
    statements.push(`INSERT OR IGNORE INTO wishlists (id,name,note,created_at) VALUES (${[list.id,list.name,list.note,list.createdAt].map(quote).join(',')});`);
    for (const [position,wish] of list.wishes.entries()) {
      statements.push(`INSERT OR IGNORE INTO wishes (id,wishlist_id,title,details,url,position) VALUES (${[wish.id,list.id,wish.title,wish.details,wish.url,position].map(quote).join(',')});`);
    }
  }
  if (statements.length) {
    writeFileSync('outputs/cloudflare-import.sql', statements.join('\n'));
    wrangler(['d1','execute',databaseName,'--remote','--config','outputs/cloudflare-wrangler.json','--file','outputs/cloudflare-import.sql']);
  }
}
wrangler(['deploy','--config','outputs/cloudflare-wrangler.json']);
