// The real 2027 NFL draft class as it stood on December 31, 2026, best first. Order: DraftTek's big board of that day, with the top 50 blended with
// nfldraftmock.com and sticktothemodel.com. Left out: everybody who had said he goes back to school (SI's quarterback tracker, ESPN, Pro Football Network).
// Carr, Mensah, Manning and others had not said yet; take out whoever stays. Refresh: change the rows, never the numbers (saves point at them).
// number|name|college|spot|height|weight|class|2026 season, where a source gave one (regular season, after week 14)
const PROS27 = `
1|Jeremiah Smith|Ohio State|WR|6-3|223|JR|94 catches, 1,572 yards, 20 TD
2|Colin Simmons|Texas|EDGE|6-3|240|JR|10 sacks in his first 9 games
3|Leonard Moore|Notre Dame|CB|6-1|195|JR
4|Drew Mestemaker|Oklahoma State|QB|6-4|211|RSO|3,930 yards, 34 TD, 11 INT
5|Dylan Stewart|South Carolina|EDGE|6-5|245|JR
6|Charlie Becker|Indiana|WR|6-3|209|JR|67 catches, 1,293 yards, 14 TD
7|Ashton Hampton|Clemson|CB|6-1|200|JR|2 INT, 14 pass breakups
8|Jordan Seaton|LSU|OT|6-5|330|JR|2 sacks allowed
9|Chris Cole|Georgia|LB|6-3|235|JR|75 tackles, 7 sacks
10|C.J. Carr|Notre Dame|QB|6-2|210|RSO
11|Ellis Robinson IV|Georgia|CB|6-0|180|RSO|22 catches allowed on 45 targets
12|Xavier Gilliam|Tennessee|IDL|6-2|305|RSO|8 sacks
13|Will Echoles|Ole Miss|IDL|6-3|310|JR|4 sacks
14|Darian Mensah|Miami|QB|6-3|205|RJR|3,984 yards, 36 TD, 4 INT
15|Jadan Baugh|Florida|RB|6-1|230|JR|1,037 yards, 17 TD
16|Austin Simmons|Missouri|QB|6-4|215|RJR|3,082 yards, 28 TD, 6 INT
17|Boubacar Traore|Notre Dame|EDGE|6-4|250|RJR|7 sacks, 4 forced fumbles
18|Trevor Lauck|Iowa|OT|6-5|310|RJR|2 sacks allowed
19|KJ Bolden|Georgia|S|6-0|185|JR|3 INT
20|Nick Marsh|Indiana|WR|6-3|203|JR|859 yards, 10 TD
21|A.J. Holmes Jr.|Texas Tech|IDL|6-2|300|RSR|14 sacks
22|Greg Johnson|Minnesota|C|6-5|325|SR|No sacks allowed
23|Trey'Dez Green|LSU|TE|6-6|240|JR
24|Arch Manning|Texas|QB|6-4|226|RJR|2,816 yards, 23 TD, 12 INT, 430 rushing yards
25|Trevor Goosby|Texas|OT|6-7|312|RJR
26|Zereoue Williams|Utah|OT|6-8|305|RSR
27|Kyngstonn Viliamu-Asa|Notre Dame|LB|6-3|230|JR
28|Reed Harris|Arizona State|WR|6-4|217|RJR|82 catches, 1,332 yards, 13 TD
29|Kelley Jones|Mississippi State|CB|6-4|205|RJR|42 tackles, 5 pass breakups
30|Jamari Johnson|Oregon|TE|6-5|257|RJR
31|Yhonzae Pierre|Alabama|EDGE|6-3|248|RJR|6 sacks
32|Trinidad Chambliss|Ole Miss|QB|6-0|200|RSR|3,089 yards, 26 TD, 9 INT, 8 rushing TD
33|Cam Coleman|Texas|WR|6-3|201|JR|478 yards, 8 TD
34|Jelani McDonald|Texas|S|6-2|199|SR|95 tackles, 5 INT
35|David Stone|Oklahoma|IDL|6-3|310|JR|6 sacks
36|Lance Heard|Kentucky|OT|6-5|330|SR|No sacks allowed
37|Ty Benefield|LSU|S|6-2|204|SR|5 sacks, 3 INT
38|Will Heldt|Clemson|EDGE|6-5|260|SR|8 sacks
39|KJ Duff|Rutgers|WR|6-5|219|JR|45 catches, 774 yards, 9 TD in his first 8 games
40|Cayden Green|Missouri|OT|6-5|324|SR|No sacks allowed
41|Devan Thompkins|Alabama|IDL|6-5|300|RSR|5 sacks
42|Elijah Paige|USC|OT|6-7|320|RJR
43|A'Mauri Washington|Oregon|IDL|6-3|330|SR
44|Matayo Uiagalelei|Oregon|EDGE|6-4|272|SR|10 sacks
45|Tae Johnson|Notre Dame|S|6-2|195|RSO
46|Anthonie Knapp|Notre Dame|G|6-4|300|JR|No sacks allowed
47|Carter Smith|Indiana|OT|6-5|313|RSR|2 sacks allowed
48|Luke Reynolds|Virginia Tech|TE|6-4|250|JR|75 catches
49|Jackson Harris|LSU|WR|6-2|202|RJR|925 yards, 9 TD
50|Princewill Umanmielen|LSU|EDGE|6-4|245|SR
51|Clev Lubin|Louisville|EDGE|6-3|255|RSR|11 sacks
52|Kewan Lacy|Ole Miss|RB|5-10|210|JR
53|Audavion Collins|Penn State|CB|5-11|183|RSR
54|Tony Rojas|Penn State|LB|6-2|230|RJR
55|Ahmad Moten Sr.|Miami|IDL|6-3|300|RSR|4 sacks
56|Jordan Ross|LSU|EDGE|6-4|245|JR|9 sacks
57|Wyatt Young|Oklahoma State|WR|6-0|195|JR|964 yards
58|Kingston Lopa|California|S|6-5|210|RSO|5 INT
59|Austin Siereveld|Ohio State|G|6-5|325|RJR
60|Ryan Wingo|Texas|WR|6-2|214|JR
61|Kenyatta Jackson Jr.|Ohio State|EDGE|6-5|265|RSR
62|Rasheem Biles|Texas|LB|6-1|220|SR|96 tackles, 6 sacks, 3 INT
63|Deuce Alexander|Ole Miss|WR|6-0|180|RJR|63 catches, 851 yards, 7 TD
64|Ryan Coleman-Williams|Alabama|WR|6-0|178|JR
65|Justin Scott|Miami|IDL|6-3|304|JR|2 sacks
66|Jaylen McClain|Ohio State|S|6-0|201|JR|3 INT
67|Jyaire Hill|Michigan|CB|6-2|190|RJR
68|Fred Johnson|South Carolina|LB|6-3|241|RSO|112 tackles
69|Zabien Brown|Alabama|CB|6-0|192|JR
70|Bear Alexander|Oregon|IDL|6-3|302|RSR|49 tackles, 2 sacks
71|Sebastian Cheeks|Wisconsin|EDGE|6-3|243|SR
72|Melvin Siani|Texas|OT|6-6|313|RJR|5 sacks allowed
73|Ahmad Hardy|Missouri|RB|5-9|210|JR
74|Tavion Gadson|Kentucky|IDL|6-5|298|RJR
75|Jayden Maiava|USC|QB|6-4|230|RSR|3,252 yards, 25 TD, 9 INT
76|Sammy Brown|Clemson|LB|6-2|235|JR
77|Teitum Tuioti|Oregon|EDGE|6-2|263|SR|6 sacks in his first 9 games
78|Samuel Omosigho|UCLA|LB|6-1|235|SR|7 sacks, 5 forced fumbles
79|Wayshawn Parker|Utah|RB|5-10|205|JR
80|Vicari Swain|South Carolina|CB|6-0|193|RJR
81|Damon Wilson II|Miami|EDGE|6-4|250|SR|8 sacks
82|John Henry Daley|Michigan|EDGE|6-4|255|RJR
83|Junior Sherrill|Vanderbilt|WR|5-11|203|SR
84|John Nestor|Minnesota|CB|6-0|205|SR
85|Jacarrius Peak|South Carolina|OT|6-4|308|RSR|No sacks allowed
86|Samson Okunlola|Miami|G|6-6|330|RJR
87|Bray Hubbard|Alabama|S|6-2|213|SR
88|Isaac Brown|Louisville|RB|5-9|190|JR
89|Terrance Carter Jr.|Texas Tech|TE|6-2|245|RSR
90|Jalen Mayo|Houston|CB|6-2|190|RSR
91|Luke Montgomery|Ohio State|G|6-4|312|SR
92|Jordan Hall|Georgia|IDL|6-3|320|SR
93|DeSean Bishop|Tennessee|RB|5-9|208|RJR
94|Niki Prongos|Stanford|OT|6-7|315|RSR
95|Earnest Greene III|Georgia|OT|6-4|320|RSR
96|Sahir West|UCLA|EDGE|6-3|279|JR
97|Sam Leavitt|LSU|QB|6-2|205|RJR
98|Jide Abasiri|USC|IDL|6-5|280|JR
99|LJ Martin|BYU|RB|6-2|220|SR|655 yards in his first 8 games
100|Koi Perich|Oregon|S|6-1|200|JR
101|Nate Frazier|Georgia|RB|5-10|205|JR|573 yards, 11 TD
102|Marquise Lightfoot|Miami|EDGE|6-5|235|JR
103|Brice Pollock|Texas Tech|CB|6-0|195|SR
104|Evan Tengesdahl|Cincinnati|G|6-3|320|RJR|3 sacks allowed
105|Mateen Ibirogba|Texas Tech|IDL|6-3|296|RSR
106|P.J. Williams|SMU|OT|6-5|313|RSR
107|Jackson Bennee|Utah|S|6-0|190|JR
108|T.J. Dottery|LSU|LB|6-2|232|SR
109|Horace Lockett|UCF|IDL|6-6|355|RSR
110|Mark Fletcher Jr.|Miami|RB|6-1|225|SR
111|Jordan Faison|Notre Dame|WR|5-10|185|SR
112|Ben Roberts|Texas Tech|LB|6-3|240|RSR
113|Peter Clarke|Temple|TE|6-6|272|SR
114|Dylan Riley|Boise State|RB|5-10|192|JR
115|Jamari Sharpe|Indiana|CB|6-1|187|RSR
116|McKale Boley|Virginia|G|6-4|316|RSR
117|Mike Matthews|Tennessee|WR|6-1|200|JR
118|Iapani Laloulu|Oregon|C|6-2|329|SR
119|Justice Haynes|Georgia Tech|RB|5-10|210|SR
120|Jelani Thurman|North Carolina|TE|6-6|245|RJR
121|Gunner Stockton|Georgia|QB|6-1|215|RSR
122|Raylen Wilson|Georgia|LB|6-1|235|SR
123|Isaiah Sategna III|Oklahoma|WR|5-10|182|RSR
124|Hollywood Smothers|Texas|RB|5-11|195|RJR
125|Whit Weeks|LSU|LB|6-2|225|SR
126|Benjamin Brahmer|Penn State|TE|6-6|255|SR
127|Peyton Bowen|Oklahoma|S|6-0|201|SR
128|Nyck Harbor|South Carolina|WR|6-5|235|SR
129|Arion Carter|Tennessee|LB|6-1|235|SR
130|Carson Hinzman|Ohio State|C|6-4|300|RSR
131|Antwan Raymond|Rutgers|RB|5-10|205|JR
132|Braelin Moore|LSU|C|6-2|300|RSR
133|Jeremiah Hasley|Duke|TE|6-3|245|RSR
134|Brandon Baker|Texas|G|6-4|308|JR
135|Jamal Roberts|Missouri|RB|5-11|212|RJR
136|Cade Uluave|BYU|LB|6-1|235|SR
137|Wayne Knight|UCLA|RB|5-7|193|RSR
138|Justin Evans|Nebraska|C|6-1|315|RSR
139|Tre Richardson|Louisville|WR|5-9|175|SR
140|Anthony Donkoh|Penn State|G|6-5|323|RJR
141|Christian Alliegro|Ohio State|LB|6-4|240|SR
142|Cam Cook|West Virginia|RB|5-10|200|SR
143|Raleek Brown|Texas|RB|5-8|195|RSR
144|Austin Romaine|Texas Tech|LB|6-2|245|SR
145|Sheridan Wilson|Texas Tech|C|6-5|300|RSR
146|Drew Bobo|Georgia|C|6-5|305|RSR
147|Turbo Richard|Indiana|RB|5-8|207|JR
148|David Olano|Texas A&M|K|||SR
149|Peyton Woodring|Georgia|K|5-10|200|SR
150|Luke Drzewiecki|Minnesota|K|6-0|186|SR`.trim().split('\n').map(s => { const [i, n, c, s1, ht, wt, yr, st] = s.split('|'), f = n.split(' '); return { i: +i, fn: f[0], ln: f.slice(1).join(' '), c, s: s1, ht: ht ? +ht.split('-')[0] * 12 + +ht.split('-')[1] : 0, wt: +wt, yr, st: st || '' }; });
// Speed (1 to 10) where it is a big part of who he is: our own estimates, not measured times.
const PROS27_SPD = { 1: 8.9, 4: 4.8, 10: 4.6, 14: 4.6, 16: 4.6, 24: 6.4, 32: 6.8, 33: 8.3, 64: 9, 75: 3.6, 97: 6.3, 121: 6, 128: 9.6 };
// Each man's ESPN college athlete id, by his number, for his photo (cfbfastR rosters 2025 and 2026; all 150 photos loaded on 2027-01-01).
const PROS27_ESPN = '5079720 5079689 5079629 5219834 5079709 5146735 5127738 5079682 5145410 5079369 5079698 5146422 5218778 5121169 5079322 5141684 4871079 4920139 5079334 5079600 4702828 5090565 5079420 4870906 4918430 4701308 5079748 5031157 5076950 4922988 4870970 4911529 5079376 4922989 5079711 5150410 5117455 5077977 5084771 4870727 4905925 4918438 4899488 4871052 5218506 5139001 4819239 5138451 5114311 4917971 5082149 5086388 4837460 4918098 4916996 5112647 5148787 5087950 4917984 5218633 5081821 4922981 5152158 5141711 5079678 5079518 4918449 5147146 5079344 4685244 4685314 5121994 5197065 5065596 4685454 5079342 4871005 4899483 5173431 4921117 4871089 5160962 5078165 4941011 4911915 4870875 5077638 5079349 4867887 5232344 4870946 4870779 4921108 5086031 4685360 5197086 5078810 5138455 4918126 5142588 5084047 5126999 5075540 4910957 5086180 4685593 5219991 5229444 4875126 4870736 5150424 4833626 5080547 5146712 4881031 4876608 5079580 4870845 4870760 4871039 4685578 4871074 5080703 4871053 4871034 4870608 4870625 4870745 5081886 4685384 5209945 4735845 4869728 5079314 4921116 4954453 4912342 4832033 5294063 4916884 5120968 4918103 4685268 5084891 4702905 4896304 5146724 5077223 5077226 5082358'.split(' ');
