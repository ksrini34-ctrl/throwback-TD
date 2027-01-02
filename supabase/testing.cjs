// The whole database of the testing site as one piece of SQL, for a new and empty Supabase project. Never run it in the real one.
// Print it: node supabase/testing.cjs <address of the testing site> > /tmp/testing.sql      It can be run again at any time.
// The list is every file in the order they have to run; the online tests use it too. A new file goes at the end.
const fs = require('fs'), path = require('path'), LIVE = 'https://throwback-td-five.vercel.app';
const ORDER = ['schema.sql', 'friends.sql', 'friends-league.sql', 'friend-chat.sql', 'weekly.sql', 'auto.sql', 'watch.sql', 'fantasy.sql', 'draft-boss.sql', 'exhibition.sql', 'cpu-side.sql', 'ingame-chat.sql', 'redo.sql'];
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
function sql(site) { // auto.sql names the site that sims leagues by itself: the testing database must call the testing site
  const s = [...ORDER, 'auto-clock.sql'].map(f => `-- ==== ${f} ====\n${read(f)}`).join('\n').replaceAll(LIVE, site); if (/throwback-td-five|vyihngynahqdhxkbnnsh/.test(s)) throw Error('the real site is still named in it'); return s;
}
module.exports = { ORDER, sql };
if (require.main === module) { const site = process.argv[2]; if (!/^https:\/\/[\w.-]+$/.test(site || '') || site === LIVE) throw Error('give the address of the testing site'); process.stdout.write(sql(site)); }
