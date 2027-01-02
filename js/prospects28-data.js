// The real 2028 NFL draft class as it looked on January 1, 2027, best first: sticktothemodel.com's 2028 big board (one board, it is early).
// Height, weight, class and photo id from ESPN's 2026 rosters; a man ESPN did not list has them blank and gets a drawn face.
// Left out: everybody in the 2027 file, and Toney and Hawkins, who have their own rows in prospects28.js. Underclassmen decide on 2027 until mid January: refresh after that.
// Refresh: change the rows, never the numbers (saves point at them). Numbers start at 2; Toney is the man at the top.
// number|name|college|spot|height in inches|weight|2026 class|ESPN id
const PROS28 = `
2|DJ Pickett|LSU|CB|76|189|SO|5141632
3|Keelon Russell|Alabama|QB|75|207|SO|5141629
4|Riley Pettijohn|Ohio State|LB|74|235|SO|5141630
5|Kamario Taylor|Mississippi State|QB|76|230|SO|5177084
6|David Sanders Jr.|Tennessee|OT|78|310|SO|5141662
7|Elijah Griffin|Georgia|IDL|76|310|SO|5141464
8|Dakorien Moore|Oregon|WR|71|195|SO|5141586
9|Dante Moore|Oregon|QB|75|220|SR|4870921
10|Julian Sayin|Ohio State|QB|73|214|JR|5079712
11|Dijon Lee Jr.|Alabama|S|76|202|SO|5141562
12|Justus Terry|Texas|IDL|77|289|SO|5141732
13|Brandon Finney Jr.|Oregon|S|74|205|SO|5179153
14|Lance Jackson|Texas|EDGE|77|274|SO|5293823
15|Jayden Woods|Florida|EDGE||||
16|Michael Fasusi|Oklahoma|OT|77|320|SO|5141430
17|Jahkeem Stewart|USC|IDL|77|295|SO|5159077
18|Will Black|Notre Dame|OT|79|316|SO|5164640
19|Zahir Mathis|Maryland|EDGE|78|240|SO|5141583
20|Jaron-Keawe Sagapolutele|California|QB|75|225|SO|5164313
21|Nate Sheppard|Duke|RB|70|205|SO|5164332
22|Ty Redmond|Tennessee|CB|75|200|SO|5141645
23|Mason Posa|Wisconsin|LB|75|235|SO|5195298
24|Vernell Brown III|Florida|WR|71|178|SO|5295811
25|Elijah Melendez|Auburn|LB|72|240|SO|5143922
26|Braden Atkinson|Oregon State|QB|73|208|SO|5212654
27|Nathan Roy|Minnesota|OT|77|305|JR|5110450
28|Daeden Hopkins|Missouri|EDGE|78|250|SO|5201870
29|Dallas Wilson|Florida|WR||||
30|Sidney Stewart|Maryland|EDGE|74|247|SO|5216961
31|Courtland Guillory|Oklahoma|CB|72|188|SO|5207928
32|Donovan Olugbode|Missouri|WR|74|210|SO|5141582
33|Brad Jackson|Texas State|QB|72|197|SO|5148803
34|Donta Simpson|Missouri|IDL|76|300|SO|5172033
35|Devin Sanchez|Ohio State|CB|74|199|SO|5141635
36|Graceson Littleton|Texas|CB|72|182|SO|5198245
37|Bo Jackson|Ohio State|RB|72|218|SO|5141517
38|Ousmane Kromah|Florida State|RB|73|216|SO|5141560
39|LaNorris Sellers|South Carolina|QB|75|238|JR|4875127
40|JJ Buchanan|Michigan|WR|76|218|SO|5214557
41|Bryce Fitzgerald|Miami|CB|73|185|SO|5298737
42|Tavien St. Clair|Ohio State|QB||||
43|Isaiah Mizell|Arizona|WR|73|170|SO|5198318
44|Jayden Sanders|Notre Dame|CB|72|195|SO|5214512
45|Bryce Underwood|Michigan|QB||||
46|Mason Heintschel|Pittsburgh|QB|74|215|SO|5208095
47|Bear Bachmeier|BYU|QB|74|230|SO|5141367
48|Talyn Taylor|Georgia|WR||||
49|Na'eem Offord|Oregon|CB|73|195|SO|5141617
50|Luke Metz|Alabama|LB|75|235|SO|5176116
51|Amare Adams|Clemson|IDL|76|305|SO|5141349
52|Andrew Marsh|Michigan|WR|73|192|SO|5141572
53|Marshall Pritchett|Alabama|TE|77|246|SO|5164343
54|Michael Carroll|Alabama|IOL|78|324|SO|5164635
55|Brayden Jacobs|Clemson|OT|79|345|SO|5141526
56|Lotzeir Brooks|Alabama|WR|69|197|SO|5141394
57|Elyiss Williams|Georgia|TE||||
58|Deuce Knight|Ole Miss|QB|77|225|FR|5141506
59|Kaleb Edwards|Alabama|TE|78|264|SO|5142591
60|London Simmons|Alabama|IDL||||
61|Dylan Raiola|Oregon|QB|75|232|JR|5079572
62|Dylan Robinson|Washington|CB|75|210|SO|5201879
63|Ben Hanks III|Florida|CB|73|186|SO|5295813
64|Malik Washington|Maryland|QB|77|227|SO|5141695
65|Nasir Wyatt|Oregon|EDGE||||
66|Chris Lawson|Washington|WR|72|185|SO|5141559
67|Elijah Barnes|Kentucky|LB|73|242|SO|5142590
68|John Mills|Washington|OT|78|325|SO|5164656
69|Landon Rink|Texas A&M|IDL|74|295|SO|5141651
70|Jackson Lloyd|Alabama|OT|79|326|SO|5164652
71|Husan Longstreet|LSU|QB|73|195|FR|5141563
72|Baron Naone|Washington|TE|76|260|SO|5164338
73|Messiah Delhomme|Maryland|CB|74|202|SO|5148665
74|Kade Phillips|Texas|S|72|191|SO|5166881
75|Jared Smith|Auburn|EDGE|78|260|SO|5141696
76|Iose Epenesa|Iowa|EDGE|75|269|SO|5141425
77|Cortez Harris|Virginia Tech|EDGE|74|253|SO|5141504
78|Winston Watkins Jr.|LSU|WR||||
79|Jaylin Carter|Memphis|RB|71|190|SO|5222671
80|Tae Harris|Georgia Tech|S|71|205|SO|5147934
81|Zayden Walker|Georgia|LB||||
82|Jonah Williams|Texas|S||||
83|Malik Autry|Auburn|IDL|77|320|SO|5141363
84|Daunte Bacheyie|Syracuse|TE|77|210|SO|5210515
85|Caleb Cunningham|Ole Miss|WR|73|210|FR|5224178
86|Harlem Berry|LSU|RB|70|187|SO|5122231
87|Jaquavious Dodd|South Carolina|EDGE|78|253|FR|5208372
88|Mandrell Desir|Florida State|IDL|76|270|SO|5167703
89|Josiah Thompson|South Carolina|OT||||
90|Nissi Ogbebor|Syracuse|IDL|78|300|SO|5239197
91|Rasean Dinkins|Georgia|S|71|190|SO|5142602
92|Kevin Roche Jr.|Georgia Tech|TE|81|270|SO|5215629
93|Justin Hill|Alabama|EDGE|75|245|SO|5141519
94|Jeremiah Koger|Auburn|WR|75|213|SO|5209679
95|Radarious Jackson|Tennessee|WR|74|208|SO|5195481
96|Cedric Works|Kentucky|EDGE||||
97|Eric Winters|Auburn|S||||
98|Daryus Dixson|Penn State|CB|72|184|SO|5141411
99|Marcus Stokes|Memphis|QB|74|209|JR|5165807
100|Nico Iamaleava|UCLA|QB|77|215|SR|4870799
101|Marco Jones|Texas A&M|EDGE|77|261|SO|5141540
102|Leroy Harris III|Kansas|EDGE|77|270|JR|5223986
103|Shekai Mills-Knight|Ole Miss|RB|74|220|FR|5214395
104|Kaliq Lockett|Texas|WR|74|181|SO|5141524
105|Aydin Breland|Oregon|IDL|77|315|JR|5079310
106|AnQuon Fegans|Auburn|S|72|200|SO|5141433
107|Andrew Maddox|Ole Miss|IDL|75|285|FR|5141528
108|Amaris Williams|Georgia|EDGE||||
109|Lincoln Kienholz|Louisville|QB|74|215|JR|5078278
110|Tanook Hines|USC|WR|72|190|SO|5141975
111|Champ Westbrooks|Arizona State|OT|77|300|JR|5146858
112|CJ Woodfork|TCU|EDGE||||
113|Bryce Davis|Duke|EDGE|75|265|SO|5141404
114|Julian Lewis|Colorado|QB|73|190|SO|5159016
115|Cooper Catalano|Wisconsin|LB|73|232|SO|5167173
116|Anthony Addison|South Carolina|EDGE|76|230|FR|5209681
117|Spike Sowells Jr.|NC State|IOL||||
118|Talib Graham|Ole Miss|EDGE|73|250|FR|5199855
119|Chuck McDonald III|Alabama|CB|73|199|SO|5141587
120|Dezmen Roebuck|Washington|WR|71|190|SO|5166797
121|Andrew Babalola|Michigan|OT|78|305|SO|5142589
122|Damien Shanklin|LSU|EDGE|77|254|FR|5141673
123|Smith Orogbo|Texas|EDGE|76|238|SO|5201880
124|Zavier Mincey|Alabama|CB|75|206|JR|5079593
125|Shawn Lee Jr.|Pittsburgh|CB|70|180|SO|5216307
126|Devin Hyde|Washington|EDGE|78|255|SO|5214500
127|Jeramiah McCloud|Florida|IDL|75|294|SO|5195951
128|Aydan West|Minnesota|CB||||
129|Gideon Davidson|Clemson|RB|72|200|SO|5141422
130|Dierre Hill Jr.|Oregon|RB|71|205|SO|5141499
131|Jaime Ffrench Jr.|Michigan|WR|74|185|SO|5141435
132|Scott Taylor|UCLA|LB||||
133|Joseph Mbatchou|Florida|IDL|77|321|SO|5221980
134|Chaz Coleman|Penn State|EDGE||||
135|Dallas Golden|Notre Dame|CB|72|195|SO|5141465
136|Giovanni Richardson|Arizona|WR|70|180|SO|5217700
137|Synkwan Smith|Pittsburgh|RB|67|185|SO|5216547
138|Fluff Bothwell|Mississippi State|RB|70|230|JR|5220197
139|Akili Smith Jr.|Oregon|QB|77|245|SO|5141659
140|Dontrell Glover|Georgia|IOL|75|320|SO|5141474
141|Juan Gaston|Georgia|OT|79|360|SO|5141457
142|Greg Smith III|North Carolina|CB|76|215|SO|5181309
143|Zion Grady|Ohio State|EDGE|76|262|SO|5141481
144|Kalen Edwards|Kentucky|IDL|76|335|SO|5141440
145|Jayvan Boggs|Florida State|WR|73|209|SO|5164350
146|Alexander McPherson|Penn State|EDGE|78|254|SO|5215273
147|George MacIntyre|Tennessee|QB|78|208|FR|5141571
148|Tre Poteat III|Tennessee|CB|72|192|SO|5141637
149|Lamont Rogers|Texas A&M|OT||||
150|Brent Gordon Jr.|Louisiana|CB|71|200|SO|5222655
151|Kyle Frendt|Wyoming|TE|77|240|SO|5215395
`.trim().split('\n').map(l => { const [i, name, c, s, ht, wt, ex, espn] = l.split('|'), [fn, ...ln] = name.split(' '); return { i: +i, fn, ln: ln.join(' '), c, s, ht: +ht, wt: +wt, ex, espn }; });
// Quarterbacks who run, or hardly do (our estimates).
const PROS28_SPD = { 'Keelon Russell': 6, 'Kamario Taylor': 7, 'Julian Sayin': 4.8, 'Dante Moore': 4.8, 'LaNorris Sellers': 7.5, 'Bryce Underwood': 6.5, 'Bear Bachmeier': 6.4, 'Deuce Knight': 8, 'Dylan Raiola': 4.3 };
