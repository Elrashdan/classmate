// Prints the latest definition of each named function from schema.sql, for the throwaway test database.
const src = require("fs").readFileSync(require("path").join(__dirname, "../../schema.sql"), "utf8").split("-- Hadro: بعد دمج تكليف مجموعتين")[0];
const all = [...src.matchAll(/^create or replace function public\.(\w+)\([\s\S]*?as (\$[a-z]*\$)[\s\S]*?\2[^;]*;/gm)];
for (const n of process.argv.slice(2)) {
  const def = all.filter(m => m[1] === n).pop();
  if (!def) throw new Error("no function " + n);
  console.log(def[0]);
}
