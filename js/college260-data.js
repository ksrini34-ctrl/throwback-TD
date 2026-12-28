// 2026 FBS alignment; school names, approximate team color palettes and editorial program tiers.
// All athletes and season schedules in this universe are fictional.
const C260_CONF=['American','ACC','Big 12','Big Ten','Conference USA','MAC','Mountain West','Pac-12','SEC','Sun Belt','Independent'];
const C260_TEAMS=`
0|Army|Black Knights|ARM|#292929|#d4bf81|3
0|Charlotte|49ers|CLT|#005035|#b9975b|1
0|East Carolina|Pirates|ECU|#592a8a|#ffc72c|2
0|Florida Atlantic|Owls|FAU|#003366|#cc0000|2
0|Memphis|Tigers|MEM|#003087|#b2b4b2|3
0|Navy|Midshipmen|NAV|#00205b|#c5b783|3
0|North Texas|Mean Green|UNT|#00853e|#ffffff|3
0|Rice|Owls|RICE|#00205b|#c1c6c8|2
0|South Florida|Bulls|USF|#006747|#cfc493|3
0|Temple|Owls|TEM|#9d2235|#ffffff|1
0|Tulane|Green Wave|TUL|#006747|#71c5e8|4
0|Tulsa|Golden Hurricane|TLS|#002d72|#cbb677|2
0|UAB|Blazers|UAB|#1e6b52|#c1a63d|2
0|UTSA|Roadrunners|UTSA|#0c2340|#f15a22|3
1|Boston College|Eagles|BC|#98002e|#bc9b6a|2
1|California|Golden Bears|CAL|#003262|#fdb515|2
1|Clemson|Tigers|CLEM|#f56600|#522d80|4
1|Duke|Blue Devils|DUKE|#003087|#ffffff|3
1|Florida State|Seminoles|FSU|#782f40|#ceb888|4
1|Georgia Tech|Yellow Jackets|GT|#b3a369|#003057|3
1|Louisville|Cardinals|LOU|#ad0000|#222222|4
1|Miami|Hurricanes|MIA|#005030|#f47321|5
1|NC State|Wolfpack|NCSU|#cc0000|#ffffff|3
1|North Carolina|Tar Heels|UNC|#4b9cd3|#13294b|3
1|Pittsburgh|Panthers|PITT|#003594|#ffb81c|3
1|SMU|Mustangs|SMU|#0033a0|#cc0035|4
1|Stanford|Cardinal|STAN|#8c1515|#ffffff|2
1|Syracuse|Orange|SYR|#f76900|#000e54|3
1|Virginia|Cavaliers|UVA|#232d4b|#f84c1e|3
1|Virginia Tech|Hokies|VT|#630031|#cf4420|3
1|Wake Forest|Demon Deacons|WAKE|#9e7e38|#222222|2
2|Arizona|Wildcats|ARIZ|#003366|#cc0033|3
2|Arizona State|Sun Devils|ASU|#8c1d40|#ffc627|4
2|Baylor|Bears|BAY|#154734|#ffb81c|3
2|BYU|Cougars|BYU|#002e5d|#ffffff|4
2|Cincinnati|Bearcats|CIN|#e00122|#111111|3
2|Colorado|Buffaloes|CU|#cfb87c|#222222|3
2|Houston|Cougars|HOU|#c8102e|#ffffff|2
2|Iowa State|Cyclones|ISU|#c8102e|#f1be48|4
2|Kansas|Jayhawks|KU|#0051ba|#e8000d|3
2|Kansas State|Wildcats|KSU|#512888|#d1d1d1|4
2|Oklahoma State|Cowboys|OKST|#ff7300|#222222|3
2|TCU|Horned Frogs|TCU|#4d1979|#ffffff|3
2|Texas Tech|Red Raiders|TTU|#cc0000|#222222|5
2|UCF|Knights|UCF|#ba9b37|#222222|3
2|Utah|Utes|UTAH|#cc0000|#ffffff|4
2|West Virginia|Mountaineers|WVU|#002855|#eaaa00|3
3|Illinois|Fighting Illini|ILL|#13294b|#e84a27|4
3|Indiana|Hoosiers|IND|#990000|#ffffff|5
3|Iowa|Hawkeyes|IOWA|#111111|#ffcd00|4
3|Maryland|Terrapins|MD|#e03a3e|#ffd520|3
3|Michigan|Wolverines|MICH|#00274c|#ffcb05|5
3|Michigan State|Spartans|MSU|#18453b|#ffffff|3
3|Minnesota|Golden Gophers|MINN|#7a0019|#ffcc33|3
3|Nebraska|Cornhuskers|NEB|#e41c38|#ffffff|3
3|Northwestern|Wildcats|NW|#4e2a84|#ffffff|2
3|Ohio State|Buckeyes|OSU|#bb0000|#a7b1b7|5
3|Oregon|Ducks|ORE|#154733|#fee123|5
3|Penn State|Nittany Lions|PSU|#041e42|#ffffff|5
3|Purdue|Boilermakers|PUR|#121212|#cfb991|2
3|Rutgers|Scarlet Knights|RUT|#cc0033|#ffffff|2
3|UCLA|Bruins|UCLA|#2d68c4|#f2a900|3
3|USC|Trojans|USC|#990000|#ffc72c|4
3|Washington|Huskies|WASH|#4b2e83|#b7a57a|4
3|Wisconsin|Badgers|WIS|#c5050c|#ffffff|3
4|Delaware|Fightin' Blue Hens|DEL|#00539f|#ffd200|2
4|FIU|Panthers|FIU|#081e3f|#b6862c|1
4|Jacksonville State|Gamecocks|JAX|#cc0000|#ffffff|3
4|Kennesaw State|Owls|KENN|#fdbb30|#222222|2
4|Liberty|Flames|LIB|#002147|#c41230|3
4|Middle Tennessee|Blue Raiders|MTSU|#0066cc|#ffffff|2
4|Missouri State|Bears|MOST|#5e0009|#ffffff|2
4|New Mexico State|Aggies|NMSU|#861f41|#ffffff|1
4|Sam Houston|Bearkats|SHSU|#f78e1e|#ffffff|2
4|Western Kentucky|Hilltoppers|WKU|#c60c30|#ffffff|3
5|Akron|Zips|AKR|#041e42|#a89968|1
5|Ball State|Cardinals|BALL|#ba0c2f|#ffffff|2
5|Bowling Green|Falcons|BGSU|#fe5000|#4f2c1d|2
5|Buffalo|Bulls|BUF|#005bbb|#ffffff|2
5|Central Michigan|Chippewas|CMU|#6a0032|#ffc82e|2
5|Eastern Michigan|Eagles|EMU|#006633|#ffffff|2
5|Kent State|Golden Flashes|KENT|#002664|#eaa900|1
5|Miami (OH)|RedHawks|MOH|#c8102e|#ffffff|3
5|Ohio|Bobcats|OHIO|#00694e|#ffffff|3
5|Sacramento State|Hornets|SAC|#043927|#c4b581|2
5|Toledo|Rockets|TOL|#003e7e|#ffca08|3
5|UMass|Minutemen|UMASS|#881c1c|#ffffff|1
5|Western Michigan|Broncos|WMU|#6c4023|#ffae00|2
6|Air Force|Falcons|AF|#003087|#a7a9ac|3
6|Hawaii|Rainbow Warriors|HAW|#024731|#ffffff|2
6|Nevada|Wolf Pack|NEV|#003366|#a2aaad|2
6|New Mexico|Lobos|UNM|#ba0c2f|#a7a8aa|2
6|North Dakota State|Bison|NDSU|#0a5640|#ffc72a|3
6|Northern Illinois|Huskies|NIU|#ba0c2f|#222222|2
6|San Jose State|Spartans|SJSU|#0055a2|#e5a823|2
6|UNLV|Rebels|UNLV|#cf0a2c|#b1b3b3|3
6|UTEP|Miners|UTEP|#ff8200|#041e42|1
6|Wyoming|Cowboys|WYO|#492f24|#ffc425|2
7|Boise State|Broncos|BSU|#0033a0|#d64309|4
7|Colorado State|Rams|CSU|#1e4d2b|#c8c372|3
7|Fresno State|Bulldogs|FRES|#db0032|#002e6d|3
7|Oregon State|Beavers|ORST|#dc4405|#222222|3
7|San Diego State|Aztecs|SDSU|#a6192e|#222222|2
7|Texas State|Bobcats|TXST|#501214|#8d734a|3
7|Utah State|Aggies|USU|#0f2439|#ffffff|2
7|Washington State|Cougars|WSU|#981e32|#a5acaf|3
8|Alabama|Crimson Tide|ALA|#9e1b32|#ffffff|5
8|Arkansas|Razorbacks|ARK|#9d2235|#ffffff|3
8|Auburn|Tigers|AUB|#0c2340|#e87722|4
8|Florida|Gators|FLA|#0021a5|#fa4616|4
8|Georgia|Bulldogs|UGA|#ba0c2f|#222222|5
8|Kentucky|Wildcats|UK|#0033a0|#ffffff|3
8|LSU|Tigers|LSU|#461d7c|#fdd023|5
8|Mississippi State|Bulldogs|MISSST|#660000|#ffffff|3
8|Missouri|Tigers|MIZ|#222222|#f1b82d|4
8|Ole Miss|Rebels|MISS|#ce1126|#14213d|5
8|Oklahoma|Sooners|OU|#841617|#ffffff|4
8|South Carolina|Gamecocks|SC|#73000a|#222222|4
8|Tennessee|Volunteers|TENN|#ff8200|#ffffff|5
8|Texas|Longhorns|TEX|#bf5700|#ffffff|5
8|Texas A&M|Aggies|TAMU|#500000|#ffffff|5
8|Vanderbilt|Commodores|VAN|#222222|#cfae70|3
9|Appalachian State|Mountaineers|APP|#222222|#ffcc00|3
9|Arkansas State|Red Wolves|ARST|#cc092f|#222222|2
9|Coastal Carolina|Chanticleers|CCU|#006f71|#a27752|2
9|Georgia Southern|Eagles|GASO|#011e41|#a3aaae|3
9|Georgia State|Panthers|GSU|#0039a6|#c60c30|2
9|James Madison|Dukes|JMU|#450084|#cbb677|4
9|Louisiana|Ragin' Cajuns|ULL|#ce181e|#ffffff|3
9|Louisiana Tech|Bulldogs|LAT|#003087|#cb333b|2
9|Marshall|Thundering Herd|MRSH|#00b140|#ffffff|3
9|Old Dominion|Monarchs|ODU|#003057|#a2aaad|2
9|South Alabama|Jaguars|USA|#00205b|#bf0d3e|2
9|Southern Miss|Golden Eagles|USM|#222222|#ffab00|2
9|Troy|Trojans|TROY|#8a2432|#a7a8aa|3
9|UL Monroe|Warhawks|ULM|#840029|#b8a269|1
10|Notre Dame|Fighting Irish|ND|#0c2340|#c99700|5
10|UConn|Huskies|UCONN|#000e2f|#ffffff|2
`.trim().split('\n').map((line,id)=>{const [conf,city,name,ab,c1,c2,tier]=line.split('|');return {id,conf:+conf,city,name,ab,c1,c2,tier:+tier,div:0}});
