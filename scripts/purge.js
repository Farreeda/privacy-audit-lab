import { openDatabase } from '../src/database.js';
import { purgeExpired } from '../src/retention.js';
const db = openDatabase();
console.log('Removed rows:', purgeExpired(db));
db.close();
