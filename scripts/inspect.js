import { openDatabase, snapshot } from '../src/database.js';
const db = openDatabase();
const all = snapshot(db);
const table = process.argv[2];
if (table && !(table in all)) { console.error('Tables:',Object.keys(all).join(', ')); process.exitCode=1; }
else console.log(JSON.stringify(table ? all[table] : all,null,2));
db.close();
