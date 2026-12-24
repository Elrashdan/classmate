// Prints the latest definition of each named function from schema.sql, for the throwaway test database.
const src = require("fs").readFileSync(require("path").join(__dirname, "../../schema.sql"), "utf8").split("-- Hadro: بعد دمج تكليف مجموعتين")[0];
for (const n of process.argv.slice(2)) {
  const all = [...src.matchAll(new RegExp("^create or replace function public\\." + n + "\\([\\s\\S]*?as (\\$[a-z]*\\$)[\\s\\S]*?\\1[^;]*;", "gm"))];
  if (!all.length) throw new Error("no function " + n);
  console.log(all[all.length - 1][0]);
}
