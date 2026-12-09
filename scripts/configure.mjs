import { readFile, writeFile } from 'node:fs/promises';

const path = new URL('../public/config.js', import.meta.url);
const stored = (await readFile(path, 'utf8')).match(/^window\.GUBBTRIM_CONFIG = Object\.freeze\((\{.*\})\);\s*$/);
const config = stored ? JSON.parse(stored[1]) : {};
const supabaseUrl = process.env.GUBBTRIM_SUPABASE_URL?.trim() || config.supabaseUrl;
const publishableKey = process.env.GUBBTRIM_SUPABASE_PUBLISHABLE_KEY?.trim() || config.publishableKey;

if (!supabaseUrl || !/^https:\/\/[a-z\d-]+\.supabase\.co\/?$/.test(supabaseUrl)) {
  throw new Error('Ange projektets HTTPS-adress i GUBBTRIM_SUPABASE_URL.');
}
if (!publishableKey || !publishableKey.startsWith('sb_publishable_')) {
  throw new Error('Ange en publik Supabase-nyckel som börjar med sb_publishable_ i GUBBTRIM_SUPABASE_PUBLISHABLE_KEY.');
}

await writeFile(path, 'window.GUBBTRIM_CONFIG = Object.freeze(' +
  JSON.stringify({ supabaseUrl, publishableKey }) + ');\n');
