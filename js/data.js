// Shared helpers, teams, positions, salary curves and player generation.
const GAME_TITLE = 'Throwback TD', GAME_VERSION = 'Version 4.4.0'; // change this line to rename the game
const TITLE_GAME = 'Championship Bowl';
const RANDOM_COST = 1.5, MAX_RESERVE = 5;
Object.defineProperty(globalThis, 'CAP', { get: () => L?.online && L.scap || 185 }); // the salary cap; an online league has its own (js/olcap.js)

const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const chance = p => Math.random() < p;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sum = (a, f = x => x) => a.reduce((s, x) => s + f(x), 0);
const avg = (a, f = x => x) => a.length ? sum(a, f) / a.length : 0;
const gauss = (m = 0, s = 1) => m + s * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const expo = m => -m * Math.log(1 - Math.random());
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wpick = (a, w) => { let t = sum(a, w) * Math.random(); for (const x of a) { t -= w(x); if (t <= 0) return x; } return a[a.length - 1]; };
const money = v => (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '') + 'M';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// Which set of team names the game uses: 'city' for city names alone, 'nfl' for real city and team names, or
// 'original' for made-up teams. Change this one word before any public launch. Saves switch over by themselves when they load.
const TEAM_SET = 'city';
const DIVS = ['East', 'North', 'South', 'West'], CONF_SETS = { city: ['AFC', 'NFC'], nfl: ['AFC', 'NFC'], original: ['Liberty', 'Frontier'] }, CONFS = CONF_SETS[TEAM_SET];
// city, name, abbreviation, main colour, second colour. Conference, then division, in order.
const TEAM_SETS = { nfl: [
  ['New England', 'Patriots', 'NE', '#12284c', '#c8102e'], ['New York', 'Jets', 'NYJ', '#125740', '#ffffff'], ['Miami', 'Dolphins', 'MIA', '#008e97', '#fc4c02'], ['Buffalo', 'Bills', 'BUF', '#1f4ea1', '#e5293e'],
  ['Cleveland', 'Browns', 'CLE', '#4a2a12', '#ff5a1f'], ['Pittsburgh', 'Steelers', 'PIT', '#17181a', '#ffb612'], ['Cincinnati', 'Bengals', 'CIN', '#fb4f14', '#141414'], ['Baltimore', 'Ravens', 'BAL', '#2c1a7a', '#c9a13b'],
  ['Jacksonville', 'Jaguars', 'JAX', '#006778', '#d7a22a'], ['Tennessee', 'Titans', 'TEN', '#4b92db', '#0c2340'], ['Houston', 'Texans', 'HOU', '#0b2239', '#c8202f'], ['Indianapolis', 'Colts', 'IND', '#1b4a94', '#ffffff'],
  ['Denver', 'Broncos', 'DEN', '#fb4f14', '#0a2343'], ['Las Vegas', 'Raiders', 'LV', '#101010', '#b4babd'], ['Kansas City', 'Chiefs', 'KC', '#e31837', '#ffb81c'], ['Los Angeles', 'Chargers', 'LAC', '#0a80c6', '#ffc20e'],
  ['New York', 'Giants', 'NYG', '#1a3a8f', '#d0102e'], ['Washington', 'Commanders', 'WAS', '#5a1414', '#ffb612'], ['Dallas', 'Cowboys', 'DAL', '#0a2a5e', '#a9b4bb'], ['Philadelphia', 'Eagles', 'PHI', '#004c54', '#c4cbd0'],
  ['Chicago', 'Bears', 'CHI', '#101d38', '#e0501c'], ['Detroit', 'Lions', 'DET', '#0076b6', '#b8c0c6'], ['Green Bay', 'Packers', 'GB', '#1f3f35', '#ffb612'], ['Minnesota', 'Vikings', 'MIN', '#4f2683', '#ffc62f'],
  ['Atlanta', 'Falcons', 'ATL', '#a71930', '#111111'], ['New Orleans', 'Saints', 'NO', '#1a1a1a', '#d3bc8d'], ['Carolina', 'Panthers', 'CAR', '#0085ca', '#101820'], ['Tampa Bay', 'Buccaneers', 'TB', '#c5161d', '#5a4f47'],
  ['San Francisco', '49ers', 'SF', '#aa0000', '#c9a76a'], ['Seattle', 'Seahawks', 'SEA', '#0c2a4d', '#69be28'], ['Los Angeles', 'Rams', 'LAR', '#0a3594', '#ffa300'], ['Arizona', 'Cardinals', 'ARI', '#97233f', '#ffffff'],
], original: [
  ['Boston', 'Lobsters', 'BOS', '#c8102e', '#f4e9d8'], ['Brooklyn', 'Bolts', 'BKN', '#1f1f24', '#f5d90a'], ['Philadelphia', 'Founders', 'PHI', '#2a5caa', '#e8d9a0'], ['Buffalo', 'Blizzard', 'BUF', '#5fb7e5', '#ffffff'],
  ['Cleveland', 'Forge', 'CLE', '#e4572e', '#2b2b2b'], ['Pittsburgh', 'Ironworks', 'PIT', '#5b6770', '#f2a900'], ['Cincinnati', 'Riverkings', 'CIN', '#14615f', '#f7b538'], ['Baltimore', 'Clippers', 'BAL', '#153e75', '#e63946'],
  ['Jacksonville', 'Stingrays', 'JAX', '#0b8a8f', '#f0e68c'], ['Nashville', 'Outlaws', 'NSH', '#3b2417', '#e0a458'], ['Houston', 'Wranglers', 'HOU', '#8c1c13', '#bfd7ea'], ['Indianapolis', 'Racers', 'IND', '#f2f2f2', '#d7263d'],
  ['Denver', 'Summit', 'DEN', '#5a3d8a', '#d8e2dc'], ['Las Vegas', 'Jackpots', 'LV', '#111111', '#e0218a'], ['Kansas City', 'Smoke', 'KC', '#7a1f1f', '#d9d9d9'], ['San Diego', 'Surf', 'SD', '#1ca7d8', '#ff9f1c'],
  ['New York', 'Empire', 'NY', '#1d2f6f', '#c0c7d1'], ['Washington', 'Monuments', 'WAS', '#e9e4d4', '#3d405b'], ['Dallas', 'Drovers', 'DAL', '#a0522d', '#fff1d0'], ['Virginia Beach', 'Admirals', 'VB', '#0a2342', '#2ca58d'],
  ['Chicago', 'Gale', 'CHI', '#4a6fa5', '#f25f3a'], ['Detroit', 'Motors', 'DET', '#343a40', '#4cc9f0'], ['Milwaukee', 'Stags', 'MIL', '#2d5a27', '#f4d58d'], ['Minneapolis', 'Northmen', 'MIN', '#6a2c91', '#ffc857'],
  ['Atlanta', 'Firebirds', 'ATL', '#d62828', '#fcbf49'], ['New Orleans', 'Revelers', 'NO', '#4b2e83', '#7ed957'], ['Charlotte', 'Monarchs', 'CLT', '#00798c', '#f3f3f3'], ['Tampa', 'Cyclones', 'TB', '#f77f00', '#13315c'],
  ['San Francisco', 'Fog', 'SF', '#8d99ae', '#b5292f'], ['Seattle', 'Rainmakers', 'SEA', '#1b4965', '#9be564'], ['Los Angeles', 'Comets', 'LA', '#ffb703', '#023047'], ['Phoenix', 'Scorpions', 'PHX', '#b5179e', '#f8edeb'],
] };
// City names alone: the city is also the name. New York and Los Angeles have two teams each, so those get a letter.
TEAM_SETS.city = TEAM_SETS.nfl.map(t => { const c = /^(New York|Los Angeles)$/.test(t[0]) ? `${t[0]} ${t[1][0]}` : t[0]; return [c, c, ...t.slice(2)]; });
const TEAM_DATA = TEAM_SETS[TEAM_SET];
const COLD = ['BUF', 'BOS', 'CLE', 'PIT', 'CHI', 'MIL', 'MIN', 'DEN', 'DET', 'NY', 'BKN', 'NE', 'NYJ', 'NYG', 'GB', 'PHI', 'KC'];
const FN = 'Marcus,Tyler,Jalen,DeShawn,Caleb,Andre,Eli,Mateo,Trey,Xavier,Cole,Isaiah,Dante,Hunter,Malik,Owen,Rashad,Beau,Kai,Darius,Luke,Jamal,Gavin,Terrell,Nico,Bryce,Quinton,Austin,Khalil,Wyatt,Devin,Roman,Tariq,Jonah,Leon,Chase,Micah,Omar,Grant,Deion,Silas,Victor,Colt,Amari,Reggie,Tate,Zion,Felix,Brock,Kendrick,Ty,Emmett,Lamont,Sione,Rocco,Avery,Jaxon,Curtis,Noah,Donte,Ezra,Travis,Kofi,Miles,Brady,Jerome,Santiago,Wes,Tavon,Ronan,Aaron,Abram,Adrian,Alec,Alonzo,Alvin,Anders,Angelo,Antoine,Archie,Armando,Asher,August,Barrett,Bennett,Blaine,Blake,Boston,Braden,Brandon,Brennan,Broderick,Bruno,Byron,Calvin,Camden,Cameron,Carlos,Carson,Cedric,Chance,Chidi,Christian,Clay,Clint,Coby,Colby,Conner,Corey,Cruz,Cyrus,Dallas,Damian,Damon,Dane,Daquan,Darnell,Darryl,Dashawn,Davion,Dawson,Declan,Demetrius,Denzel,Derrick,Desmond,Deonte,Dex,Diego,Dillon,Dominic,Donovan,Drew,Duncan,Dustin,Dwayne,Earl,Easton,Eddie,Elias,Elijah,Elliot,Emeka,Enrique,Eric,Evan,Everett,Ezekiel,Finn,Fletcher,Ford,Frank,Gage,Garrett,George,Gideon,Graham,Greyson,Griffin,Hakeem,Harold,Harris,Hayes,Heath,Holden,Houston,Hugo,Ian,Ibrahim,Isaac,Ivan,Jabari,Jace,Jackson,Jacoby,Jadon,Jake,Jamar,Jared,Jarvis,Javier,Jaylen,Jermaine,Jesse,Joaquin,Joel,Jordan,Josiah,Julian,Julius,Kadeem,Kareem,Keanu,Keegan,Keith,Kelvin,Kenan,Kendall,Kenny,Keon,Keyshawn,Kingston,Kirk,Knox,Kwame,Kyle,Kyrie,Lance,Landon,Lawson,Leighton,Leroy,Levi,Lincoln,Logan,Lorenzo,Lucas,Maddox,Malachi,Manny,Marlon,Marquis,Marshall,Mason,Maurice,Max,Maxwell,Mekhi,Mitchell,Moses,Myles,Nash,Nate,Nathaniel,Nelson,Nigel,Nolan,Obi,Orlando,Oscar,Otis,Parker,Paxton,Percy,Peyton,Phillip,Preston,Quincy,Rafael,Ramon,Randall,Raymond,Reid,Rex,Rhett,Ricardo,Riley,Rodney,Roger,Royce,Rudy,Russell,Ryder,Samson,Sawyer,Sean,Semaj,Seth,Shane,Shaun,Simeon,Solomon,Spencer,Stefan,Stephon,Sterling,Tanner,Taylor,Terrance,Theo,Titus,Tobias,Trent,Trevon,Tristan,Troy,Tucker,Tyree,Tyrell,Tyrone,Uriah,Vaughn,Vince,Wade,Walker,Warren,Wendell,Weston,Will,Winston,Xander,Zach,Zaire,Zeke'.split(',');
const LN = 'Whitlock,Okafor,Ramsey,Delgado,Pruitt,Vance,Holloway,Tuiasosopo,Beckett,Mercer,Boone,Alvarez,Stokes,Garrison,Kincaid,Dupree,Marsh,Eze,Calloway,Fontaine,Rourke,Sutter,Bivens,Langley,Osei,Tran,Harlow,Pickett,Navarro,Goode,Whitaker,Sloan,Barrett,Easley,Finau,Maddox,Crowder,Lattimer,Voss,Hendrix,Mbeki,Rosario,Tillman,Quarles,Shaw,Banks,Yates,Colvin,Drummond,Lockett,Pierce,Ashford,Gaines,Hollis,Kessler,Bright,Monroe,Trotter,Wendell,Castillo,Nash,Fuller,Sandoval,Blackwell,Hughes,Sterling,Paxton,Adeyemi,Romero,Winslow,Tate,Cobb,Ferrell,Lomax,Draper,Hale,Ingram,Joyner,Keene,Lowry,Abbott,Acosta,Addison,Aguilar,Akana,Aldridge,Amadi,Ames,Anaya,Appiah,Archer,Armstead,Arroyo,Asante,Atkins,Avila,Ayers,Bagley,Baldwin,Ballard,Banda,Barlow,Barnett,Barrera,Bass,Bateman,Battle,Baxter,Beasley,Benavides,Benson,Berry,Bishop,Blackmon,Blaine,Blanchard,Bledsoe,Bolden,Bonner,Booker,Boswell,Bowden,Boyer,Bradshaw,Branch,Braxton,Brewer,Bridges,Briggs,Britton,Broussard,Buckner,Bullard,Burks,Burrell,Butler,Byers,Cabrera,Calhoun,Camacho,Cannon,Cantrell,Cardenas,Carmichael,Carver,Case,Cervantes,Chambers,Chandler,Chapman,Childress,Chisholm,Church,Clayborne,Clifton,Coates,Coleman,Compton,Conley,Contreras,Conway,Cordova,Corbin,Cortez,Cosby,Craft,Crane,Crenshaw,Crockett,Cross,Culver,Cutler,Dalton,Daniels,Darden,Davenport,Dawkins,DeJesus,Dempsey,Denton,Diallo,Dillard,Dixon,Dorsey,Doyle,Dudley,Duke,Dunbar,Duncan,Durham,Eastwood,Echols,Edmonds,Ellison,Emerson,Engram,Enyi,Espinoza,Estrada,Ewing,Fairchild,Farley,Farrow,Faulk,Fields,Finch,Fisher,Fleming,Flores,Floyd,Foley,Forrester,Foster,Fowler,Franklin,Frazier,Frost,Funches,Gable,Gallagher,Galvan,Gamble,Garland,Garner,Gentry,Gibbs,Gilliam,Givens,Glover,Golden,Gorman,Grady,Graves,Greer,Griggs,Grimes,Guerrero,Guthrie,Haggerty,Hairston,Hammond,Hampton,Hancock,Hardaway,Hardin,Harmon,Harrington,Hatcher,Hawthorne,Hayward,Heard,Heath,Henley,Herrera,Hewitt,Hickman,Higgins,Hinton,Hobbs,Hodge,Holcomb,Holt,Hooks,Hopkins,Horne,Houston,Howell,Hubbard,Huerta,Huff,Humphrey,Hutton,Ibarra,Iloka,Ingalls,Irving,Isom,Jacobs,Jarrett,Jeffries,Jernigan,Joseph,Jules,Kalu,Kamara,Keller,Kendall,Kerr,Keys,Kirkland,Knight,Knox,Koroma,Lacey,Lamb,Landry,Lane,Larkin,Lawson,Leavitt,Ledford,Lester,Levine,Lindsay,Locke,Logan,Lott,Lucero,Lyles,Macklin,Magee,Mallory,Malone,Manning,Marin,Marks,Massey,Mathis,Mayfield,Mays,McCall,McClain,McCoy,McDuffie,McGee,McIntosh,McKay,McNeal,Meadows,Medina,Mensah,Merritt,Milburn,Millner,Mims,Minter,Molina,Montoya,Moody,Morrow,Moseley,Moss,Mosley,Muir,Nakamura,Neal,Nichols,Nixon,Noble,Norwood,Nunez,Nwosu,Oakley,Obi,Odom,Ogbonna,Okoro,Olsen,Ortega,Osborne,Overton,Owens,Pace,Padilla,Palmer,Parham,Parrish,Patton,Payton,Pearson,Peebles,Pena,Penn,Peoples,Perkins,Pettway,Phelps,Pinkney,Pittman,Poole,Pope,Porter,Powers,Prescott,Presley,Prince,Pugh,Quinn,Ragland,Rainey,Randle,Rankin,Ransom,Redd,Reeves,Renner,Reyes,Rhodes,Richmond,Riddick,Rios,Rivers,Roach,Robles,Rollins,Roper,Rosales,Rowe,Royal,Rucker,Rush,Rutledge,Salazar,Sampson,Santana,Savage,Saxton,Seay,Sellers,Serrano,Sewell,Shepard,Sherrod,Shields,Simms,Singletary,Skinner,Slade,Slater,Snead,Solis,Sparks,Spears,Spivey,Stafford,Stanton,Steele,Stovall,Strickland,Strong,Suggs,Swain,Sykes,Talbot,Tatum,Tavares,Terry,Thibodeau,Thorne,Tipton,Toles,Towns,Traore,Trujillo,Truitt,Tubbs,Tucker,Turay,Tyson,Underwood,Upshaw,Valdez,Valentine,Vaughn,Vega,Vickers,Villa,Wade,Waller,Walton,Ward,Ware,Washburn,Watkins,Weaver,Webb,Weems,Welch,Wheatley,Whitfield,Wiggins,Wilder,Wilkes,Willis,Witherspoon,Womack,Woodard,Woodson,Wooten,Worthy,Wyche,Yarbrough,Yoder,Youngblood,Zamora,Zeigler'.split(',');

const POS = ['QB', 'RB', 'TE', 'WR', 'OT', 'IOL', 'DL', 'LB', 'DB', 'K'];
const OFF_POS = ['QB', 'RB', 'TE', 'WR', 'OT', 'IOL'], DEF_POS = ['DL', 'LB', 'DB'];
const LIMIT = { QB: 1, RB: 2, TE: 1, WR: 3, OT: 2, IOL: 3, DL: 4, LB: 3, DB: 4, K: 1 };
const ACTIVE = Object.values(LIMIT).reduce((a, b) => a + b, 0), ROSTER = ACTIVE + MAX_RESERVE; // 24 on game day, 29 in all
const MAX_SAL = { QB: 40, RB: 18, TE: 18, WR: 25, OT: 20, IOL: 18, DL: 20, LB: 18, DB: 18, K: 3 };
const CURVE = { QB: 1.5, OT: 1.7, DL: 1.7, WR: 1.9, TE: 2, IOL: 2, LB: 2, DB: 2, RB: 2.3, K: 1.5 };
const ROOKIE_PAY = [0, 7, 4, 3, 1]; // round 1, 2, 3, undrafted
const ATTR = { arm: 'Arm', acc: 'Accuracy', spd: 'Speed', agi: 'Agility', poi: 'Poise', pow: 'Power', hnd: 'Hands', ctc: 'Contested catch', sta: 'Stamina', rte: 'Routes', blk: 'Blocking', pbk: 'Pass block', rbk: 'Run block', str: 'Strength', prs: 'Pass rush', run: 'Run stop', cov: 'Coverage', tkl: 'Tackling', leg: 'Leg', kac: 'Accuracy', pnt: 'Punting' };
const WEIGHT = {
  QB: { arm: .25, acc: .35, poi: .22, spd: .08, agi: .06, sta: .04 }, RB: { spd: .27, agi: .22, pow: .23, sta: .16, hnd: .12 }, WR: { spd: .26, hnd: .22, ctc: .13, rte: .19, agi: .14, sta: .06 }, TE: { hnd: .21, ctc: .12, blk: .24, rte: .15, spd: .13, agi: .08, sta: .07 },
  OT: { pbk: .43, rbk: .25, str: .15, spd: .02, agi: .08, sta: .07 }, IOL: { pbk: .31, rbk: .35, str: .2, spd: .01, agi: .06, sta: .07 }, DL: { prs: .31, run: .25, tkl: .12, str: .08, spd: .09, agi: .07, sta: .08 }, LB: { run: .23, tkl: .2, cov: .17, prs: .12, spd: .13, agi: .08, sta: .07 },
  DB: { cov: .36, spd: .23, tkl: .14, hnd: .1, agi: .11, sta: .06 }, K: { leg: .35, kac: .44, pnt: .2, spd: .01 },
};
// The mixes used by earlier versions. MID had no contested catch, OLD had no agility either. Only needed to bring older saves up to date.
const MID_WEIGHT = { WR: { spd: .28, hnd: .27, rte: .22, agi: .16, sta: .07 }, TE: { hnd: .26, blk: .26, rte: .17, spd: .15, agi: .08, sta: .08 } };
const OLD_WEIGHT = {
  QB: { arm: .27, acc: .38, spd: .1, poi: .25 }, RB: { spd: .35, pow: .3, hnd: .15, sta: .2 }, WR: { spd: .35, hnd: .33, rte: .32 }, TE: { spd: .2, hnd: .3, rte: .2, blk: .3 },
  OT: { pbk: .5, rbk: .3, str: .2 }, IOL: { pbk: .35, rbk: .4, str: .25 }, DL: { prs: .4, run: .32, tkl: .16, spd: .12 }, LB: { run: .27, cov: .2, prs: .15, tkl: .23, spd: .15 }, DB: { cov: .5, spd: .28, tkl: .22 },
};
const DECLINE = { QB: 34, RB: 27, WR: 30, TE: 30, OT: 32, IOL: 32, DL: 30, LB: 30, DB: 30, K: 39 };
const NAT = { IOL: ['LG', 'C', 'RG'], OT: ['LT', 'RT'], DL: ['EDGE', 'IDL'], DB: ['CB', 'S'] };
// Corners cover and run, safeties tackle. The star rating is the same mix for both.
const DB_LEAN = { CB: { cov: .4, agi: .3, tkl: -1 }, S: { cov: -.5, agi: -.4, tkl: 1 } };
const spotOf = p => p.pos === 'DB' ? p.spot || 'DB' : p.pos, spotName = p => p.two ? 'Cornerback and receiver' : p.spot === 'CB' ? 'Cornerback' : p.spot === 'S' ? 'Safety' : POS_NAME[p.pos];

const D_SCHEME = { 'Pressure Front': { DL: .5, DB: -.2 }, 'Zone Shell': { DB: .5, LB: .1, DL: -.2 }, 'Blitz Happy': { LB: .5, DB: -.1 } };
// Two separate difficulties share these rows. On the field: spd, react, opp, atk (extra for their offense only), run (how late they read a handoff), iq (how well they read routes, disguise blitzes and learn your jukes; 1 on Legend), hold, soft (text d). As a general manager:
// star = how far every opponent is pulled up to a 5-star player having a good game, lead = how well defenders run to where the ball or the man will be
// instead of where he is, shut = how firmly they finish: fewer free yards after a catch and fewer missed angles.
// heat = how long pass blocks hold up, less is a faster rush.
// trade = how much a rival wants back, ask = what players ask you for, bid = how hard rivals chase free agents and keep
// their own, eye = how often rivals misjudge a prospect, less is sharper (text g).
const DIFF = [
  { iq: 0, n: 'Rookie', d: 'Slower defenders, easy short throws, blitzes in plain sight.', g: 'Friendly trades, cheaper contracts and rivals who miss on draft picks.', spd: 0.96, react: 1.215, opp: 0.6, atk: 0.55, run: 0.95, hold: 1.116, soft: 0.85, star: 0, lead: 0.4, shut: 0.2, heat: 0.92, ring: 2.8, pull: .75, adj: 4.4, read: .1, tight: 1, fight: 1.1, close: 0.9, trade: 0.97, ask: 0.97, bid: 0.85, eye: 1.8 },
  { iq: .1, n: 'Pro', d: 'A fair fight. Start here. Defenses notice what you keep calling.', g: 'Fair trades and normal contract asks.', spd: 0.99, react: 0.995, opp: 0.75, atk: 1.3, run: 0.986, hold: 1.042, soft: 0.68, star: 0, lead: 0.67, shut: 0.55, heat: 0.864, ring: 1.7, pull: .3, adj: 1.9, read: .2, tight: 2, fight: 1.12, close: 0.7, trade: 1.06, ask: 1.02, bid: 1.1, eye: 1 },
  { iq: .65, n: 'All-Pro', d: 'Fast defenses that hide blitzes and start to read your routes.', g: 'Careful rivals, higher asks and more bids on free agents.', spd: 1.02, react: 0.827, opp: 1.5, atk: 1.05, run: 0.9, hold: 0.883, soft: 0.4, star: .45, lead: 0.9, shut: 0.65, heat: 0.791, ring: 1.5, pull: .3, adj: 1.8, read: .21, tight: 1.62, fight: 1.35, close: 0.65, trade: 1.14, ask: 1.06, bid: 1.3, eye: .7 },
  { iq: 1, n: 'Legend', d: 'Loaded opponents who read your routes, fake blitzes and learn your jukes.', g: 'Rivals want a lot, bid hard and rarely miss in the draft.', spd: 1.03, react: 0.731, opp: 1.8, atk: 1, run: 0.9, hold: 0.827, soft: 0.05, star: .65, lead: 0.98, shut: 0.72, heat: 0.707, ring: 1.4, pull: .25, adj: 1.65, read: .22, tight: 1.75, fight: 1.5, close: 0.55, trade: 1.22, ask: 1.1, bid: 1.5, eye: .4 },
  { iq: 1.4, n: 'GOAT', d: 'Everybody you face plays like a 97 overall on a good day.', g: 'Rivals give nothing away, outbid you and almost never miss.', spd: 1.025, react: 0.703, opp: 2, atk: 0.85, run: 0.9, hold: 0.788, soft: 0, star: 1, lead: 1, shut: 0.82, heat: 0.658, ring: 1.3, pull: .22, adj: 1.6, read: .22, tight: 1.85, fight: 1.8, close: .5, trade: 1.29, ask: 1.14, bid: 1.7, eye: .25 },
];
// Auto difficulty, off unless you turn it on (L.adapt, one per save). It slides between the levels in quarter steps, starting from the level you picked:
// up from the second win in a row by AUTO_BIG or more, down from the second loss in a row. Any other result ends the streak. Only games you play yourself
// count, and never in an exhibition or an online league. b = the level it started from (picking another one starts over), v = how far it has moved, s = the
// streak, big wins above 0 and losses below. Ask dLv(), dAt() or dRow() for the level in a game, not L.diff.
const AUTO_BIG = 14, AUTO_STEP = .25, autoOff = () => !!(L?.online || R23.ex), autoOn = () => !!L?.adapt?.on && !autoOff();
let LVUP = 0; // levels added for the play on the field while you won't run the ball (noRun in js/sim.js)
const dLv = () => clamp((autoOn() && L.adapt.b === L.diff ? L.diff + L.adapt.v : L.diff) + LVUP, 0, DIFF.length - 1);
const dMix = (a, b, f) => a + (b - a) * f, dAt = list => { const x = dLv(), i = Math.floor(x); return x === i ? list[i] : dMix(list[i], list[i + 1], x - i); };
const dRow = () => { const x = dLv(), i = Math.floor(x); if (x === i) return DIFF[i]; const a = DIFF[i], b = DIFF[i + 1]; return Object.fromEntries(Object.keys(a).map(k => [k, typeof a[k] === 'number' ? dMix(a[k], b[k], x - i) : a[k]])); };
const autoNew = () => ({ on: 1, b: L.diff, v: 0, s: 0 });
function autoText(x = dLv()) { const i = Math.floor(x), f = x - i; return !f ? DIFF[i].n : f < .4 ? 'A little above ' + DIFF[i].n : f > .6 ? 'Just under ' + DIFF[i + 1].n : `Halfway from ${DIFF[i].n} to ${DIFF[i + 1].n}`; }
// After a game you played, by = the points you won by. Returns a line to show when the level moved.
function autoAfter(by) {
  if (!autoOn()) return ''; if (L.adapt.b !== L.diff) L.adapt = autoNew(); const a = L.adapt, was = dLv(); a.s = by >= AUTO_BIG ? Math.max(0, a.s) + 1 : by < 0 ? Math.min(0, a.s) - 1 : 0;
  if (Math.abs(a.s) > 1) a.v = clamp(was + Math.sign(a.s) * AUTO_STEP, 0, DIFF.length - 1) - L.diff; const now = dLv();
  return now === was ? '' : `Auto difficulty: ${now > was ? 'harder' : 'easier'} from the next game. ${autoText()}.`;
}
// Challenge starts, always in Week 1. They set your roster themselves; the difficulty settings still count.
const CHALS = [
  { n: 'None', d: 'A normal franchise.' },
  { n: '0-17', d: 'The worst roster in the league after a winless year. Nobody is happy.', rank: [31, 31], up: -.5, age: 0, fill: 120 },
  { n: 'No cap', d: 'An average roster on long, bad contracts, with no cap room left.', rank: [12, 20], up: 0, age: 1, fill: 152 },
  { n: 'Last ride', d: 'A 97 overall quarterback, 36 years old, and very little around him.', rank: [18, 28], up: -.2, age: 0, fill: 120 },
];
// When you take over.
const WHENS = [
  { n: 'Week 1', d: 'The roster is set and the season is about to start.' },
  { n: 'Offseason', d: 'Last season just ended. Hire your staff, re-sign players, then free agency and the draft.' },
  { n: 'Draft', d: 'Free agency is over and your first pick is coming up.' },
];
// How good your team is on day one: rank = where it must land among the 32, up = shift in player quality, fill = least cap used.
const STARTS = [
  { n: 'Rebuilding', d: 'One of the seven weakest rosters, but young and with a lot of cap room.', rank: [25, 31], up: -.24, age: -1.6, fill: 105 },
  { n: 'Average', d: 'A middle of the pack roster with some cap room.', rank: [12, 20], up: 0, age: 0, fill: 152 },
  { n: 'Contender', d: 'One of the five best rosters, older and close to the cap.', rank: [0, 4], up: .16, age: 1, fill: 170 },
];

// ---- ratings: technique is a position-relative NFL decile; athleticism is league-wide ----
// Technique rating 2 means approximately the 20th percentile among pros at that position.
// Keep displayed ratings separate from usable football ability; even a low-rated pro is capable.
const PHYS = { spd: 1, agi: 1 }, ABS_ATTR = { spd: 1, agi: 1, str: 1 };
const low = v => 1 + 9 * Math.pow((clamp(v,1,10) - 1) / 9, 1.6); // legacy save migration only
const legacyLevel = (k,v) => PHYS[k] ? 1 + 9 * Math.pow((clamp(v,1,10)-1)/9,1/1.6) : v;
const skillLevel = v => 3.65 + (clamp(v,1,10)-1)*.73;
const skillRating = v => clamp(1+(v-3.65)/.73,1,10);
const skillPerformance = v => 4.45 + clamp(v,.5,10.8)*.43;
const level = (k,v) => ABS_ATTR[k] ? clamp(v,1,10) : skillLevel(v);
// These are population distributions, NOT separate speed scales. Each 8 is the same speed.
// [typical speed, typical agility, typical strength, speed variation]
const ATHLETIC = { QB:[4.5,4.8,4.5,1.27], RB:[7.7,7.6,5.6,.9], WR:[8,7.4,4.5,.9], TE:[5.8,5.5,6.7,.87],
 OT:[2.5,3.1,8.5,.63], IOL:[2,2.8,9,.58], EDGE:[4.8,5.1,7.8,.83], IDL:[2.1,2.8,9.2,.65], LB:[6,6,6.8,.85], CB:[7.8,7.5,4.9,.74], S:[7,6.9,5.9,.8], DB:[7.5,7.1,5.2,.8], K:[3.7,4,3.7,.8] };
const athleteGroup = p => p.pos==='DL' ? p.nat||p.spot||'IDL' : p.pos==='DB' ? p.nat||p.spot||'DB' : p.pos;
const physMid = (p,k) => (ATHLETIC[athleteGroup(p)]||ATHLETIC.QB)[k==='spd'?0:k==='agi'?1:2];
const physLimit = (p,k) => k==='spd' ? ({QB:9, RB:10, WR:10, TE:8.4, OT:4.8, IOL:4.2, EDGE:7.2, IDL:4.5, LB:8.6, CB:9.8, S:9.4, DB:9.8, K:6}[athleteGroup(p)]||10) : k==='agi' ? ({QB:9,RB:10,WR:10,TE:8,OT:5.4,IOL:5,EDGE:7.4,IDL:5,LB:8.5,CB:9.9,S:9.5,DB:9.9,K:7}[athleteGroup(p)]||10) : 10;
const positionLevel = (p,k,v=p.att[k]) => ABS_ATTR[k] ? clamp(6.6+(clamp(v??physMid(p,k),1,10)-physMid(p,k))*1.25,3.65,10.22) : skillLevel(v??4);
const feel = v => clamp(v,1,10); // universal physical scale
const agi01 = v => clamp((v-1)/9,0,1);
// Quarterbacks' legs as people see them and as games play them: a statue is about 1, Lamar Jackson and Jayden Daniels 10. Real ones are set by hand as
// [speed, agility]; made-up ones are spread out from their stored number. The stored number is not changed, so overalls, trades and saves stay as they were.
const QB_MOVE = Object.fromEntries(('Lamar Jackson 10 10|Jayden Daniels 10 9.8|Anthony Richardson 9.2 7.5|Kyler Murray 9 9.6|Malik Willis 9 8.5|Jalen Milroe 10 8.5|Josh Allen 8.4 7.6|Jalen Hurts 8 7.8|Justin Fields 9.4 8.4|Marcus Mariota 7 6.8|Jaxson Dart 7.2 7.2|Drake Maye 7 6.6|Caleb Williams 7 8|Bo Nix 7 7.2|Daniel Jones 6.6 5.8|Tyler Huntley 7.2 7.2|Joshua Dobbs 6.6 6.2|Patrick Mahomes 6 7.8|Trevor Lawrence 6.4 5.8|Justin Herbert 6 5.4|Jordan Love 5 5.4|Drew Lock 4.6 4.6|Tyrod Taylor 6 6|Deshaun Watson 6 6.2|Cam Ward 5.2 5.8|Tyler Shough 5.4 4.8|J.J. McCarthy 5.8 5.8|Shedeur Sanders 3.8 5|Brock Purdy 4.8 6|Dak Prescott 4 4.2|Baker Mayfield 4.4 5|Sam Darnold 4.4 4.4|C.J. Stroud 3.8 4.6|Joe Burrow 4 5.6|Bryce Young 5 7|Mac Jones 2.6 3|Geno Smith 3.4 3.6|Jared Goff 1.6 2|Matthew Stafford 1 1.8|Kirk Cousins 1.4 1.8|Aaron Rodgers 2.2 4|Joe Flacco 1 1.2|Andy Dalton 2.4 2.8|Jacoby Brissett 2.4 2.4|Jameis Winston 2.8 3|Mason Rudolph 2.4 2.6|Davis Mills 3.4 3.4|Spencer Rattler 5 5.4|Michael Penix Jr. 2.6 3|Russell Wilson 4.6 5.4|Gardner Minshew 4 4.4|Jimmy Garoppolo 2.2 2.8|Kenny Pickett 4.6 4.8|Will Levis 5 4.4|Jarrett Stidham 4 4|Mitchell Trubisky 5.6 5.2|Sam Howell 5 4.6|Aidan O\'Connell 1.4 1.8|Tanner McKee 2 2.4|Tyson Bagent 4.4 4.6|Quinn Ewers 3.4 4|Will Howard 4.8 4.4|Riley Leonard 7 6|Michael Pratt 5 5|Carson Beck 3.6 3.8|Fernando Mendoza 4.6 4.4|Cade Klubnik 6 6.4|Kyle Allen 3.6 3.6|Kyle McCord 2.6 3|DJ Uiagalelei 3.4 3|Kedon Slovis 2 2.4|Stetson Bennett 5.6 5.8|Tommy DeVito 4.4 4.4|Jalon Daniels 7.6 7.6').split('|').map(r => { const w = r.split(' '), a = +w.pop(), s = +w.pop(); return [w.join(' '), [s, a]]; }));
function qbMove(p, k) {
  const v = p.att?.[k]; if (v === undefined || p.pos !== 'QB' || k !== 'spd' && k !== 'agi' || p.career) return v;
  const real = p.nflRef !== undefined && QB_MOVE[full(p)];
  // a real one still loses a step with age; one the commissioner has rated by hand shows what he was given
  if (real && !L?.clog?.some(c => c.k === 'rate' && c.x.includes(' ' + full(p) + ' ('))) return clamp(real[k === 'spd' ? 0 : 1] + Math.min(0, v - ((p.athCap?.[k] ?? v + .85) - .85)), 1, 10);
  return clamp(1 + (v - 3) * 1.5, 1, 10);
}
const fieldSpeed = v => 4.45 + clamp(v,1,10)*.475;
// A receiver's speed in the passing game. Up to 7 it counts in full. Past that, only part of it turns into separation, and good routes turn more of it:
// a burner who can't run routes is easier to stay on top of than his 40 time says.
const routeSpeed = (spd, rte) => fieldSpeed(spd > 7 ? 7 + (spd - 7) * clamp(.2 + rte * .045, .35, .62) : spd);
const FORTY_SCALE = [5.42,5.20,5.04,4.91,4.78,4.66,4.55,4.44,4.33,4.22];
function fortyFromSpeed(v) { const x=clamp(v,1,10)-1,i=Math.floor(x);return FORTY_SCALE[i]+(FORTY_SCALE[Math.min(9,i+1)]-FORTY_SCALE[i])*(x-i); }
function speedFromForty(t) { t=+t;if(!Number.isFinite(t)||t<=0)return null;for(let i=0;i<9;i++)if(t>=FORTY_SCALE[i+1])return clamp(i+1+(FORTY_SCALE[i]-t)/(FORTY_SCALE[i]-FORTY_SCALE[i+1]),1,10);return 10; }
const plain = (att,w) => {let s=0;for(const k in w)s+=(att[k]??4)*w[k];return s;};
// How good a player is, is not the plain average of his skills. Every position can be played in more than one way, and a man is judged mostly by
// the way he plays it best (STYLE), a little by everything else (WEIGHT). A hole in a skill the position cannot do without (MUST) costs extra.
// EVEN is what the best style adds for a usual player at the position: it is taken off again, so the league as a whole stays as good as it was.
const STYLE = {
  QB: [{ acc: .46, poi: .32, arm: .16, sta: .04, spd: .01, agi: .01 }, { arm: .44, acc: .3, poi: .18, sta: .04, spd: .02, agi: .02 }, { spd: .28, agi: .18, acc: .24, arm: .14, poi: .12, sta: .04 }],
  RB: [{ pow: .42, sta: .2, spd: .16, agi: .14, hnd: .08 }, { spd: .36, agi: .34, pow: .1, sta: .1, hnd: .1 }, { hnd: .38, spd: .24, agi: .22, sta: .1, pow: .06 }],
  WR: [{ spd: .42, hnd: .2, rte: .14, agi: .12, ctc: .08, sta: .04 }, { rte: .4, hnd: .22, agi: .18, spd: .12, ctc: .04, sta: .04 }, { hnd: .36, ctc: .26, rte: .2, spd: .08, agi: .05, sta: .05 }],
  TE: [{ hnd: .32, rte: .28, spd: .16, ctc: .14, agi: .06, blk: .02, sta: .02 }, { blk: .56, hnd: .14, ctc: .08, sta: .08, rte: .06, spd: .04, agi: .04 }],
  OT: [{ pbk: .66, rbk: .1, str: .1, agi: .08, sta: .06 }, { rbk: .56, str: .2, pbk: .14, sta: .07, agi: .03 }], IOL: [{ pbk: .66, rbk: .1, str: .1, agi: .08, sta: .06 }, { rbk: .56, str: .2, pbk: .14, sta: .07, agi: .03 }],
  DL: [{ prs: .56, spd: .12, agi: .08, run: .08, tkl: .08, str: .04, sta: .04 }, { run: .48, str: .2, tkl: .18, prs: .06, sta: .04, spd: .02, agi: .02 }],
  LB: [{ cov: .4, spd: .2, tkl: .16, agi: .12, run: .06, sta: .06 }, { run: .42, tkl: .32, spd: .1, sta: .05, cov: .04, prs: .04, agi: .03 }, { prs: .46, spd: .16, run: .14, tkl: .12, agi: .07, sta: .05 }],
  DB: [{ cov: .52, spd: .24, agi: .12, hnd: .06, sta: .04, tkl: .02 }, { cov: .34, hnd: .3, spd: .16, agi: .08, tkl: .06, sta: .06 }, { tkl: .42, cov: .26, spd: .14, agi: .06, hnd: .06, sta: .06 }],
  K: [{ kac: .66, leg: .2, pnt: .13, spd: .01 }, { leg: .6, kac: .28, pnt: .11, spd: .01 }],
}, MUST = { QB: ['acc', 'poi'], WR: ['hnd'], OT: ['pbk'], IOL: ['pbk'], LB: ['tkl'], DB: ['cov'], K: ['kac'] }, EVEN = { QB: .23, RB: .33, TE: .19, WR: .19, OT: .18, IOL: .15, DL: .19, LB: .21, DB: .19, K: .15 };
const avgAtt = p => {
  const w = WEIGHT[p.pos], lv = {}; let all = 0, best = 0, hole = 0; for (const k in w) all += (lv[k] = positionLevel(p, k)) * w[k];
  if (p.pos === 'QB' && !(L?.online && !(L.tv >= 4))) { const top = lv.acc + .4 + clamp(lv.acc - 5, 0, 3) * .8; if (lv.arm > top) { all -= (lv.arm - top) * w.arm; lv.arm = top; } } // a big arm is worth little to a man who cannot aim it. An online league gets this rule with the new ratings, at the commissioner's next sim, so its trades replay the same until then
  for (const s of STYLE[p.pos]) { let v = 0; for (const k in s) v += lv[k] * s[k]; if (v > best) best = v; } for (const k of MUST[p.pos] || []) hole = Math.max(hole, all - lv[k] - 1);
  return all + (best - all) * .6 - hole * .38 - (EVEN[p.pos] || 0);
};
let tradeRawMemo = null;
const raw = p => { if (!tradeRawMemo) return clamp(1+(avgAtt(p)-4)/1.3,.5,5); if (!tradeRawMemo.has(p)) tradeRawMemo.set(p, clamp(1+(avgAtt(p)-4)/1.3,.5,5)); return tradeRawMemo.get(p); };
// Overall, the number people see. KS's scale: 1 star is about 65, 2 stars 74, 3 stars 80, 4 stars 88, 5 stars 97 and up. The game itself runs on raw().
// College players are rated against college players, so the same scale starts lower there. Pairs of [raw, overall].
const OVR_PRO = [[.5, 60], [1, 65], [2, 74], [3, 80], [4, 88], [4.75, 97], [5, 99]], OVR_COL = [[.5, 50], [1.5, 60], [2, 65], [2.5, 74], [3.05, 80], [3.65, 88], [4.25, 97], [5, 99]];
const ovrLine = (v, a) => { let i = 1; while (i < a.length - 1 && v > a[i][0]) i++; const [x0, y0] = a[i - 1], [x1, y1] = a[i]; return y0 + (clamp(v, a[0][0], a[a.length - 1][0]) - x0) / (x1 - x0) * (y1 - y0); };
const ovrOf = (v, college = !!L?.college) => Math.round(ovrLine(v, college ? OVR_COL : OVR_PRO));
const rawAt = (o, college = false) => ovrLine(o, (college ? OVR_COL : OVR_PRO).map(([x, y]) => [y, x])); // the other way around
// Form, "a bit of dynamic ratings" (KS, 2026-12-30): how many points his play has moved him this season, -3 to 3 (js/form.js). It counts in the overall people
// see and in games. raw() leaves it out, so contracts, trades, depth and growth go by what he is, and online trades replay the same on every device.
const oneStep = () => !!L && (!L.online || L.gv >= 3); // ratings change once a year, in the offseason (js/offseason.js)
const hotPts = p => p.dy && L && p.dy[0] === L.year && (L.phase !== 'off' || oneStep()) ? clamp(Math.round(p.dy[1]), -3, 3) : 0;
const ovrNow = p => clamp(ovrOf(raw(p)) + hotPts(p), 40, 99);
const potOf = p => Math.max(ovrOf(Math.max(p.pot || 0, raw(p))), ovrNow(p)); // what he can become
// Realistic ceilings: small late gains are possible; training cannot turn a 300-lb guard into a sprinter.
const athleticCeiling=(p,k)=>p.athCap?.[k]??Math.max(p.att[k]??1,physLimit(p,k));
function setAthleticCeilings(p){p.athCap={};for(const k in ABS_ATTR)if(p.att[k]!==undefined)p.athCap[k]=clamp(p.att[k]+(k==='str'?1:.85),p.att[k],Math.max(p.att[k],physLimit(p,k)));return p;}
function trainRating(p,k,amount){if(p.att[k]===undefined)return;const cap=ABS_ATTR[k]?athleticCeiling(p,k):10;p.att[k]=clamp(p.att[k]+amount,1,cap);}
function athleteRatings(p,s,random=true){
 const a=p.att,g=ATHLETIC[athleteGroup(p)]||ATHLETIC.QB,noise=()=>random?gauss(0,1):0;
 let sp=0,ag=0,st=0;
 if(p.pos==='RB'){const t=random?rnd():.5;if(t<.32){p.build='Elusive back';sp=1.2;ag=1.1;a.pow=clamp(a.pow-1,1,10);}else if(t<.57){p.build='Power back';sp=-1.15;ag=-.6;a.pow=clamp(a.pow+1.7,1,10);} }
 if(p.pos==='WR'){const t=random?rnd():.5;if(t<.30){p.build='Deep threat';sp=1.35;ag=.15;a.rte=clamp(a.rte-.7,1,10);}else if(t<.52){p.build='Possession receiver';sp=-.9;ag=-.1;a.hnd=clamp(a.hnd+1.2,1,10);a.ctc=clamp(a.ctc+.6,1,10);} }
 if(p.pos==='QB'&&random&&chance(.21)){sp=2.3;ag=1.5;p.build='Dual-threat passer';}
 if(athleteGroup(p)==='IDL'||p.pos==='IOL'){st=.3;sp-=.15;}
 for(const k in ABS_ATTR)if(k in WEIGHT[p.pos]){
   const delta=k==='spd'?sp:k==='agi'?ag:st,spread=k==='spd'?g[3]:k==='agi'?.92:.65;
   a[k]=clamp(physMid(p,k)+delta+spread*noise()+Math.max(-.5,Math.min(.5,(s-3)*.22)),1,physLimit(p,k));
 }
 // Quickness correlates modestly with speed; powerful/heavy interior players trade off speed.
 if(a.agi!==undefined&&a.spd!==undefined)a.agi=clamp(a.agi+(a.spd-physMid(p,'spd'))*.23,1,physLimit(p,'agi'));
 if(a.str!==undefined&&a.spd!==undefined)a.spd=clamp(a.spd-(a.str-physMid(p,'str'))*.25,1,physLimit(p,'spd'));
 return setAthleticCeilings(p);
}
function migrateRatings(p){
 if(p.career){setAthleticCeilings(p);return;} // preserve the numbers the user explicitly built
 const a=p.att,vals=Object.keys(a).filter(k=>!ABS_ATTR[k]).map(k=>a[k]),oldBase=avg(vals)||6.3;
 for(const k of Object.keys(a))if(!ABS_ATTR[k])a[k]=skillRating(a[k]);
 for(const k in ABS_ATTR)if(k in WEIGHT[p.pos]){
  const old=a[k],relative=old===undefined?0:(legacyLevel(k,old)-oldBase);
  // Old ratings described football quality, not actual running speed. Re-center by physique.
  const h=((Math.imul(Number(p.id)||1,2654435761)>>>0)/4294967296-.5);
  a[k]=clamp(physMid(p,k)+relative*(k==='spd'?.8:.6)+h*(k==='spd'?1.4:.8)+(oldBase-6.3)*.13,1,physLimit(p,k));
 }
 if(a.str!==undefined&&a.spd!==undefined)a.spd=clamp(a.spd-(a.str-physMid(p,'str'))*.25,1,physLimit(p,'spd'));
 if(p.pos==='WR'&&a.spd>=8.6)p.build='Deep threat';else if(p.pos==='RB'&&a.spd>=8.3&&a.agi>=7)p.build='Elusive back';
 setAthleticCeilings(p);
}
// Gives a player from an older save the newer attributes, close to his own level, and leaves his star rating where it was.
function fillAtts(p) {
  const w = WEIGHT[p.pos], old = p.att.agi === undefined ? OLD_WEIGHT[p.pos] : MID_WEIGHT[p.pos]; if (!old || !Object.keys(w).some(k => p.att[k] === undefined)) return false;
  const was = plain(p.att, old); for (const k in w) p.att[k] ??= clamp(was + gauss(0, 1), 1, 10);
  for (let i = 0; i < 5; i++) { const d = was - plain(p.att, w); for (const k in w) p.att[k] = clamp(p.att[k] + d, 1, 10); } return true;
}
// Defensive backs from saves made before they had a Hands rating: it is picked so that the star rating stays exactly where it was.
const V2_DB = { cov: .41, spd: .24, tkl: .16, agi: .12, sta: .07 };
function fillHands(p) {
  if (p.pos !== 'DB' || p.att.hnd !== undefined) return; let was = 0; for (const k in V2_DB) was += level(k, p.att[k]) * V2_DB[k];
  p.att.hnd = clamp(was + gauss(0, 1), 1, 10); for (let i = 0; i < 6; i++) p.att.cov = clamp(p.att.cov + (was - avgAtt(p)) / WEIGHT.DB.cov, 1, 10); for (let i = 0; i < 6; i++) p.att.hnd = clamp(p.att.hnd + (was - avgAtt(p)) / WEIGHT.DB.hnd, 1, 10);
}
const stars = p => Math.round(raw(p) * 2) / 2;
const marketAt = (pos, s) => RANDOM_COST + (MAX_SAL[pos] - RANDOM_COST) * Math.pow(clamp((s - 1) / 4, 0, 1), CURVE[pos]);
const market = p => marketAt(p.pos, raw(p));

// Height in inches and weight in pounds: average height, spread, average weight, spread. Quick men run a little lighter, strong ones heavier.
const BODY = { QB: [75, 1.6, 219, 8], RB: [70.4, 1.6, 211, 8], WR: [72.6, 2.2, 199, 9], TE: [76.6, 1.3, 249, 7], OT: [77.6, 1.1, 314, 9], IOL: [75.9, 1.1, 311, 9], EDGE: [75.9, 1.3, 260, 9], IDL: [75.1, 1.2, 304, 11], LB: [73.6, 1.2, 233, 7], DB: [71.8, 1.6, 194, 7], CB: [71.5, 1.5, 192, 6], S: [72.4, 1.4, 205, 7], K: [72, 1.8, 193, 10] };
function body(p) { const [h, hs, w, ws] = BODY[p.pos === 'DL' ? p.nat || 'IDL' : p.pos === 'DB' ? p.nat || 'DB' : p.pos], a = p.att, d = clamp(gauss(0, hs), -2.4 * hs, 2.4 * hs); p.ht = Math.round(h + d); p.wt = Math.round(w + d * 3.4 + clamp(gauss(0, ws), -2 * ws, 2 * ws) - ((a.spd ?? physMid(p,'spd')) - physMid(p,'spd')) * 2.5 + ((a.str ?? a.pow ?? 5) - (a.str!==undefined?physMid(p,'str'):5)) * 3); return p; }
const sizeOf = p => p.ht ? `${Math.floor(p.ht / 12)}'${p.ht % 12}", ${p.wt} lb` : '';

let NEXT_ID = 1;
function makePlayer(pos, s, age, pot, nat = NAT[pos] && pick(NAT[pos])) {
  const base = 4 + (s - 1) * 1.3, att = {}, w = WEIGHT[pos];
  for (const k in w) if(!ABS_ATTR[k]) att[k] = clamp(skillRating(base) + gauss(0,1.75) + (pos==='DB'?(DB_LEAN[nat]?.[k]||0):0),1,10);
  const p = { id: NEXT_ID++, fn: pick(FN), ln: pick(LN), pos, age, exp: Math.max(0, age - 22), att, tid: -1, res: false, con: null, morale: ri(58, 82), cond: 100, inj: null, sk: ri(0, 3), num: jersey(pos), st: {}, car: [] };
  if(nat)p.nat=p.spot=nat;
  athleteRatings(p,s);
  // Match the intended talent tier through football skill, never by inflating every physical stat.
  const ks=Object.keys(w).filter(k=>!ABS_ATTR[k]), wt=sum(ks,k=>w[k]);
  for(let i=0;i<5;i++){const d=(base-avgAtt(p))/(.73*wt);for(const k of ks)att[k]=clamp(att[k]+d,1,10);}
  body(p);
  p.pot=clamp(Math.max(raw(p),pot??s+Math.max(0,(27-age)*rnd(0,.3))),raw(p),5);
  return p;
}
function jersey(pos) {
  const r = { QB: [1, 19], RB: [20, 39], TE: [80, 89], WR: [10, 19], OT: [70, 79], IOL: [60, 69], DL: [90, 99], LB: [50, 59], DB: [21, 39], K: [1, 9] }[pos];
  return ri(r[0], r[1]);
}
const nm = p => p.rand ? 'Random ' + p.pos : p.nick || (p.fn[0] + '. ' + p.ln);
const full = p => p.rand ? 'Random ' + p.pos : p.fn + ' ' + p.ln;
// Coordinators run one side of the ball. Skill lifts everyone on that side; his specialty lifts one group more and helps its young players grow.
const COORD = {
  oc: { n: 'Offensive coordinator', ab: 'OC', side: OFF_POS, sp: { Quarterbacks: ['QB'], 'Running backs': ['RB'], 'Pass catchers': ['WR', 'TE'], 'Offensive line': ['OT', 'IOL'] } },
  dc: { n: 'Defensive coordinator', ab: 'DC', side: DEF_POS, sp: { 'Defensive line': ['DL'], Linebackers: ['LB'], 'Defensive backs': ['DB'] } },
};
function makeCoord(k, q = rnd(4, 8)) { return { fn: pick(FN), ln: pick(LN), age: ri(33, 62), sk: Math.round(clamp(q + gauss(0, .8), 2, 10) * 2) / 2, sp: pick(Object.keys(COORD[k].sp)), sc: coordScheme(k), yrs: ri(1, 3) }; }
const staffOf = pos => OFF_POS.includes(pos) ? 'oc' : DEF_POS.includes(pos) ? 'dc' : '', knows = (k, c, pos) => !!c && COORD[k].sp[c.sp].includes(pos);
const staffBoost = (t, pos) => { const k = staffOf(pos), c = t[k]; return k ? ((c ? c.sk : 4) - 6) * .065 + (knows(k, c, pos) ? .3 : 0) : 0; };
function makeCoach(q = rnd(4, 8)) {
  const r = () => Math.round(clamp(q + gauss(0, 1.4), 1, 10));
  return { fn: pick(FN), ln: pick(LN), age: ri(38, 64), os: pick(Object.keys(O_SCHEME)), ds: pick(Object.keys(D_SCHEME)), off: r(), def: r(), dev: r(), mot: r(), yrs: ri(1, 4), trust: ri(50, 75), w: 0, l: 0, tree: false };
}
