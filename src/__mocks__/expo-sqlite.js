// Runs the app's real SQL on Node's own SQLite, in a temp folder that is new for each test file.
const { mkdtempSync, readFileSync, writeFileSync } = require('fs');
const { tmpdir } = require('os');
const { join } = require('path');

const { DatabaseSync } = process.getBuiltinModule('node:sqlite');

const testFolder = mkdtempSync(join(tmpdir(), 'checklists-'));
const flat = (params) => (Array.isArray(params[0]) ? params[0] : params);

function openDatabaseSync(name) {
  const db = new DatabaseSync(join(testFolder, name), { enableForeignKeyConstraints: false });
  return {
    execSync: (sql) => db.exec(sql),
    runSync: (sql, ...params) => db.prepare(sql).run(...flat(params)),
    getFirstSync: (sql, ...params) => db.prepare(sql).get(...flat(params)) ?? null,
    getAllSync: (sql, ...params) => db.prepare(sql).all(...flat(params)),
    closeSync: () => db.close(),
    withTransactionSync: (task) => {
      db.exec('BEGIN');
      try {
        task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

module.exports = {
  openDatabaseSync,
  readTestFile: (name) => readFileSync(join(testFolder, name), 'utf8'),
  writeTestFile: (name, text) => writeFileSync(join(testFolder, name), text),
};
