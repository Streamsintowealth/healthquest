// Health Quest V18: A fixed, original 156-week rotation. All players get the
// same weekly challenge in Eastern time. No network service or API key needed.
export const MYSTERY_EPOCH="2026-12-27";
export const CLUE_THRESHOLDS=Object.freeze([10,25,40,50,75,90,100]);
const parse=block=>block.trim().split("\n").map(line=>line.split("|").map(s=>s.trim()));
const facts=(category,icon,block)=>parse(block).map(([answer,aliases,a,b,c,d,explanation],i)=>({
 id:"",category,icon,format:"guess",difficulty:["Easy","Intermediate","Advanced"][i%3],
 question:category==="Famous figures"?"Who am I?": "What am I?",
 answer,aliases:aliases?aliases.split(";"):[],facts:[a,b,c,d],explanation
}));
const astronomy=facts("Astronomy","🪐",`
Saturn||I am a giant in the outer Solar System.|I am mostly hydrogen and helium.|Titan, my largest moon, has a thick atmosphere.|My spectacular rings contain countless pieces of ice and rock.|Saturn is the sixth planet from the Sun.
Venus||My clouds contain sulfuric acid.|I rotate in the opposite direction to most planets.|My year is shorter than my rotation period.|A thick carbon dioxide atmosphere produces extreme surface heat.|Venus is hotter at the surface than Mercury.
Neptune||I am an ice giant.|My largest moon is Triton.|My winds can be extremely fast.|I am the eighth major planet from the Sun.|Neptune's blue appearance is influenced by methane in its atmosphere.
Mars|red planet|I have a thin atmosphere dominated by carbon dioxide.|I have two small moons.|Olympus Mons is on my surface.|Iron minerals give my landscape its reddish color.|Mars is the fourth planet from the Sun.
Jupiter||I am the largest planet in the Solar System.|I have four large moons first recorded by Galileo.|My atmosphere features long-lived storms.|One of those storms is called the Great Red Spot.|Jupiter is a gas giant with no solid surface like Earth's.
Mercury||I have a heavily cratered surface.|I have no natural moon.|My orbital year is about 88 Earth days.|I am the closest major planet to the Sun.|Mercury is small and experiences large day-night temperature changes.
Uranus||I am an ice giant with a faint ring system.|Many of my moons are named after literary characters.|I rotate with an unusually tilted axis.|I am the seventh major planet from the Sun.|Uranus rotates almost on its side.
Europa||I orbit a gas giant.|My bright surface is crisscrossed by dark lines.|Scientists infer a salty ocean beneath my ice.|I am a Galilean moon of Jupiter.|Europa's subsurface ocean makes it an important target for astrobiology.
Titan||I am a natural satellite.|My atmosphere is rich in nitrogen.|Liquid methane and ethane form lakes on my surface.|I am Saturn's largest moon.|Titan is the only moon known to have a substantial, dense atmosphere.
Andromeda|andromeda galaxy;m31;messier 31|I contain hundreds of billions of stars.|I belong to the Local Group.|I am a large spiral galaxy neighboring our own.|My catalog designation is M31.|Andromeda is a nearby large galaxy, about 2.5 million light-years away.
Sirius|dog star|I am part of a binary system.|My faint companion is a white dwarf.|I appear in Canis Major.|I am the brightest star in Earth's night sky.|Sirius is also known as the Dog Star.
Black hole|a black hole|I can form after a massive star collapses.|My existence can be inferred from surrounding matter.|Light cannot escape from inside my event horizon.|My name describes how I interact with light.|A black hole has an event horizon beyond which signals cannot reach outside observers.
Milky Way|milky way galaxy|I am a barred spiral galaxy.|A supermassive black hole lies near my center.|The Sun orbits within my disk.|My name evokes a bright band across the night sky.|The Milky Way is the galaxy that contains our Solar System.
`);
const astrology=facts("Zodiac & mythology","♈",`
Aries||I am a traditional zodiac symbol, not a scientific personality test.|I am associated with the element fire in Western astrology.|My mythological animal is a ram.|I begin the traditional zodiac sequence.|Aries is the ram in the Western zodiac.
Taurus||I am a traditional zodiac sign.|My associated element is earth.|My symbol is a bull.|I follow Aries in the traditional sequence.|Taurus is the second traditional zodiac sign.
Gemini||I am a traditional zodiac sign.|My associated element is air.|My symbol depicts twins.|Castor and Pollux are associated with my constellation.|Gemini means twins in Latin.
Cancer||I am a traditional zodiac sign.|My associated element is water.|My symbol depicts a crab.|I follow Gemini.|Cancer is the crab in the Western zodiac.
Leo||I am a traditional zodiac sign.|My associated element is fire.|My traditional animal is a lion.|Regulus is a prominent star in my constellation.|Leo is Latin for lion.
Virgo||I am a traditional zodiac sign.|My associated element is earth.|My symbol depicts a maiden.|Spica is a prominent star in my constellation.|Virgo means maiden in Latin.
Libra||I am a traditional zodiac sign.|My associated element is air.|My emblem is a pair of scales.|I follow Virgo.|Libra is the scales of the traditional zodiac.
Scorpio||I am a traditional zodiac sign.|My associated element is water.|My creature has a stinger.|Antares is a prominent star in the corresponding constellation Scorpius.|Scorpio is symbolized by a scorpion.
Sagittarius||I am a traditional zodiac sign.|My associated element is fire.|My symbol is an archer.|The constellation lies toward the center of the Milky Way.|Sagittarius is the archer in the traditional zodiac.
Capricorn||I am a traditional zodiac sign.|My associated element is earth.|My traditional figure combines a goat and a fish.|I follow Sagittarius.|Capricorn is traditionally the sea-goat.
Aquarius||I am a traditional zodiac sign.|Despite my name my traditional element is air.|My symbol is a person pouring water.|I follow Capricorn.|Aquarius represents the water bearer.
Pisces||I am a traditional zodiac sign.|My associated element is water.|My symbol depicts two fish.|I am the last sign in the traditional sequence.|Pisces means fish in Latin.
Orion||I am a constellation, not one of the traditional twelve zodiac signs.|Greek mythology presents me as a hunter.|Betelgeuse and Rigel mark my figure.|Three bright stars form my famous belt.|Orion is a prominent constellation named for a mythological hunter.
`);
const figures=facts("Famous figures","👑",`
Nelson Mandela|mandela;nelson rolihlahla mandela|I challenged apartheid in South Africa.|I was born in 1918.|I spent 27 years in prison.|In 1994 I became South Africa's president.|Mandela shared the 1993 Nobel Peace Prize with F. W. de Klerk.
Marie Curie|curie;maria sklodowska curie|I was born in Warsaw.|I researched radioactivity.|I helped discover polonium and radium.|I received Nobel Prizes in physics and chemistry.|Marie Curie was the first person awarded Nobel Prizes in two different scientific fields.
Toussaint Louverture|toussaint l'ouverture;toussaint|I was born enslaved in Saint-Domingue.|I became a military and political leader.|I helped lead the revolution against slavery in a French colony.|My struggle helped pave the way for Haitian independence.|Louverture was a central figure in the Haitian Revolution.
Katherine Johnson|johnson|I was a gifted mathematician.|I worked at NACA and later NASA.|I calculated trajectories for early American spaceflight.|My work was featured in Hidden Figures.|Katherine Johnson helped calculate flight paths for major NASA missions.
Mahatma Gandhi|gandhi;mohandas gandhi;mohandas karamchand gandhi|I trained as a lawyer.|I organized resistance in South Africa and India.|I advocated nonviolent civil resistance.|I led the 1930 Salt March.|Gandhi was a major leader in India's independence movement.
Wangari Maathai|maathai|I was born in Kenya.|I founded an environmental movement in 1977.|Tree planting connected ecology and community empowerment in my work.|I won the Nobel Peace Prize in 2004.|Maathai founded the Green Belt Movement.
Frederick Douglass|douglass|I escaped enslavement in the United States.|I published an autobiographical narrative in 1845.|I became a prominent abolitionist speaker.|I edited a newspaper called The North Star.|Douglass advocated abolition and equal rights.
Ada Lovelace|lovelace;augusta ada king|I was a mathematician in nineteenth-century Britain.|I studied Charles Babbage's proposed Analytical Engine.|My notes explored more than numerical calculation.|I published an algorithm intended for that proposed machine.|Lovelace is remembered for her early vision of programmable computing.
Martin Luther King Jr|martin luther king;mlk;king|I was a Baptist minister.|I helped lead the Montgomery bus boycott.|I advocated nonviolent civil rights activism.|I delivered a famous speech at the 1963 March on Washington.|King received the Nobel Peace Prize in 1964.
Queen Nzinga|nzinga;njinga;queen njinga|I lived in seventeenth-century Central Africa.|I ruled Ndongo and Matamba.|I negotiated and resisted Portuguese expansion.|I became an enduring symbol of Angolan resistance.|Nzinga was a skilled diplomat and ruler in present-day Angola.
Albert Einstein|einstein|I worked at a patent office in Bern.|In 1905 I published several groundbreaking papers.|My work changed how scientists describe space and time.|My name is linked to E = mc².|Einstein won the 1921 Nobel Prize in Physics for work including the photoelectric effect.
Frida Kahlo|kahlo|I grew up in Mexico.|Painting became central to my life after a serious accident.|I made many striking self-portraits.|My Blue House is now a museum.|Kahlo explored identity, pain and Mexican culture through painting.
Ibn Battuta|battuta;ibn batuta|I was born in Tangier in 1304.|I traveled widely across Africa and Asia.|My journey began with pilgrimage to Mecca.|My travels were recorded in the Rihla.|Ibn Battuta's account describes a vast fourteenth-century travel network.
`);
const history=facts("History","📜",`
Haitian Revolution|haiti revolution|My events began in a Caribbean colony in 1791.|Enslaved people fought for freedom.|France lost control of Saint-Domingue.|Haiti declared independence in 1804.|The Haitian Revolution created the first independent Black republic.
Magna Carta|great charter|I originated in medieval England.|Barons challenged royal authority.|King John agreed to me in 1215.|My Latin name translates as Great Charter.|Magna Carta became an important symbol of limits on governmental power.
Renaissance|the renaissance|I describe a broad cultural movement.|I involved renewed study of classical texts and art.|Italian cities were important centers.|Leonardo da Vinci belongs to my era.|The Renaissance transformed European intellectual and artistic life.
Industrial Revolution|the industrial revolution|I dramatically changed production and work.|Steam power played an important role.|Industrialization began in Britain in the eighteenth century.|Factories and machinery reshaped economies.|The Industrial Revolution transformed agriculture, manufacturing and transport.
Silk Road|silk routes;the silk road|I was a network, not a single road.|My routes linked parts of Asia, Europe and Africa.|Ideas, technologies and goods crossed my paths.|My name comes from a valuable textile.|The Silk Roads connected societies through trade and cultural exchange.
Berlin Wall|the berlin wall|I divided a European city.|I was erected in 1961.|I became a Cold War symbol.|My border crossings opened in November 1989.|The fall of the Berlin Wall became a symbol of German reunification.
Apollo 11|apollo eleven|I was a NASA mission.|My mission used a Saturn V rocket.|My crew included Michael Collins.|In July 1969 humans first landed on the Moon during my mission.|Apollo 11 carried Neil Armstrong, Buzz Aldrin and Michael Collins.
Printing press|gutenberg press;movable type printing press|I transformed the circulation of written ideas.|Movable type existed earlier in East Asia.|In fifteenth-century Europe Gutenberg improved my technology.|Books could be reproduced far more efficiently with me.|Printing technology helped expand access to texts across societies.
Panama Canal|the panama canal|I connect two oceans across a narrow landmass.|My locks raise and lower vessels.|I opened in 1914.|I cross the isthmus of a Central American country.|The Panama Canal links the Atlantic and Pacific shipping routes.
Mali Empire|empire of mali|I was a powerful West African state.|Gold and trans-Saharan trade helped sustain me.|Timbuktu became a renowned center of scholarship.|Mansa Musa was one of my rulers.|The Mali Empire was a major medieval West African power.
Rosetta Stone|the rosetta stone|I was found in Egypt in 1799.|I contain a decree written in three scripts.|One script is ancient Greek.|I helped scholars decipher Egyptian hieroglyphs.|The Rosetta Stone enabled pioneering work on reading ancient Egyptian writing.
United Nations|un;the united nations|I am an international organization.|I was founded in 1945.|My charter was signed in San Francisco.|My principal organs include the General Assembly and Security Council.|The United Nations was established to support international peace and cooperation.
Meiji Restoration|the meiji restoration|I took place in Japan.|I began in 1868.|I ended the Tokugawa shogunate.|I was followed by sweeping political and industrial reforms.|The Meiji Restoration changed Japan's government and economy.
`);
const trivia=facts("Science & world trivia","🌍",`
Photosynthesis||I convert energy from sunlight into chemical energy.|Chlorophyll helps capture light in plants.|I use water and carbon dioxide.|Oxygen is released in oxygenic forms of my process.|Photosynthesis supplies organic matter to many ecosystems.
Mount Everest|everest;sagarmatha;chomolungma|I lie in the Himalayas.|My summit is on the Nepal-China border.|My local names include Sagarmatha and Chomolungma.|I am Earth's highest mountain above mean sea level.|Everest stands at about 8,849 meters above sea level.
Pacific Ocean|pacific;the pacific|I contain many islands and trenches.|I border Asia and the Americas.|My basin includes the Mariana Trench.|I am Earth's largest ocean.|The Pacific covers more area than any other ocean.
Octopus||I live in the ocean.|I have soft arms and no rigid skeleton.|I use suckers to explore and grip.|I possess eight arms.|Octopuses are intelligent cephalopod mollusks.
DNA|deoxyribonucleic acid|I carry hereditary information.|I am made from nucleotide building blocks.|My bases include adenine and thymine.|My famous structure is a double helix.|DNA stores genetic instructions in living organisms.
Diamond||I form under particular pressure and temperature conditions.|I consist of carbon atoms.|My crystal structure is exceptionally hard.|I rank 10 on the Mohs hardness scale.|Diamond's bonding structure gives it remarkable hardness.
Amazon River|amazon;the amazon river|I flow through South America.|My basin supports vast tropical forests.|I empty into the Atlantic Ocean.|I carry more water than any other river by average discharge.|The Amazon is the world's largest river by discharge.
Hummingbird||I am a small feathered animal.|I frequently feed on nectar.|I can hover in place.|My wings can rotate to allow backward flight.|Hummingbirds are specialized for highly maneuverable flight.
Volcano||I am a geological feature.|I can form at plate boundaries or hotspots.|Some of my eruptions produce ash.|Magma reaches the surface through me.|Volcanoes release molten rock, gases and other material from Earth's interior.
Antarctica||I contain a vast ice sheet.|I am surrounded by the Southern Ocean.|I have research stations but no permanent native human population.|I contain the South Pole.|Antarctica is Earth's southernmost continent.
Gravity||I affect objects that have mass.|I keep planets in orbit.|On Earth I make objects accelerate downward when unsupported.|Einstein described me using the curvature of spacetime.|Gravity is a fundamental interaction that shapes orbits and cosmic structure.
Honeybee|honey bee;bee|I live in socially organized colonies.|Workers collect nectar and pollen.|I can communicate about food using a waggle dance.|I produce honey.|Honeybees are important pollinators and social insects.
Chameleon||I am a reptile.|My eyes can move independently.|My tongue can extend rapidly to catch prey.|Some species alter skin color in communication and temperature regulation.|Chameleons use color changes for more than camouflage.
`);
const finance=facts("Financial literacy","💎",`
Compound interest|compounding|I can help savings grow over time.|Time and the rate of return matter to my effect.|I differ from simple interest.|I earn interest on previously accumulated interest as well as principal.|Compounding means growth can build on earlier growth.
Inflation||I affect a currency's purchasing power.|My rate is often measured using price indexes.|A moderate positive rate is different from falling prices.|I am a broad rise in the general price level.|Inflation reduces how much a fixed sum of money can buy.
Diversification||I spread investment exposure.|I can reduce certain asset-specific risks.|I cannot guarantee that losses will be avoided.|I am the principle of not putting all your eggs in one basket.|Diversification can reduce concentration risk but not eliminate market risk.
Bond||I am a debt security.|My issuer borrows money.|I may pay coupons and repay principal at maturity.|I am generally not an ownership share in a company.|A bond represents an issuer's borrowing obligations.
Dividend||A company may choose to distribute me.|I am not guaranteed.|I may be paid in cash or shares.|I am a distribution to shareholders.|Dividends are company distributions to eligible shareholders.
Liquidity||I relate to the ease of converting an asset.|A tight bid-ask spread can be associated with me.|Cash is a strong example of me.|I describe ability to sell or convert to cash without a major price impact.|Liquidity varies across assets and market conditions.
Opportunity cost||I arise because resources are limited.|Choosing one alternative means giving up another.|I matter even when no cash changes hands.|I am the value of the next best alternative forgone.|Opportunity cost captures the trade-off of making a choice.
Index fund|index tracker|I may be structured as a mutual fund or ETF.|I typically follow a defined market benchmark.|My holdings are designed to reflect that benchmark.|I seek to track an index rather than actively pick winners.|Index funds can offer diversified exposure, but still carry investment risk.
Budget||I help plan income and expenses.|I can be revised as circumstances change.|I help distinguish needs from wants.|I am a plan for how money will be earned, spent and saved.|A budget supports deliberate financial decisions.
Credit score||Lenders may consider me.|Payment history and other credit factors influence me.|Different scoring models can produce different values.|I summarize aspects of a person's credit risk.|A credit score is not a measure of someone's worth.
Net worth|networth|I am a balance-sheet measure.|I include assets and liabilities.|Income alone does not determine me.|Subtract what you owe from what you own to calculate me.|Net worth is total assets minus total liabilities.
Principal||I can describe an amount initially borrowed.|I can also describe an original investment amount.|Interest is often calculated based on me.|I am distinct from the interest earned or charged.|Principal is the base sum of a loan or investment.
Emergency fund|emergency savings|I help handle unforeseen expenses.|My accessibility is especially important.|I am not intended primarily for long-term speculation.|I am money set aside for unexpected needs.|An emergency fund can provide flexibility during unexpected financial events.
`);
const direct=(category,icon,format,block)=>parse(block).map(([question,answer,aliases,a,b,c,d,explanation],i)=>({
 id:"",category,icon,format,question,answer,aliases:aliases?aliases.split(";"):[],facts:[a,b,c,d],difficulty:["Easy","Intermediate","Advanced"][i%3],explanation
}));
const math=direct("Math & patterns","🔢","math",`
2, 6, 12, 20, 30, ?|42||Look at the gaps rather than the terms.|The gaps are 4, 6, 8 and 10.|The differences increase by two.|Add 12 to 30.|The pattern is n(n+1), giving 6×7 = 42.
3, 9, 27, 81, ?|243||The sequence grows rapidly.|Each term is an integer.|Divide a term by the previous one.|Multiply 81 by three.|Each term is three times its predecessor.
Find the missing number: 4x + 7 = 35.|7||Undo addition first.|Subtract 7 from both sides.|Now 4x = 28.|Divide both sides by 4.|x = (35 − 7) ÷ 4 = 7.
A rectangle has perimeter 34 and length 11. Find its area.|66|66 square units|The perimeter includes two lengths and two widths.|Half the perimeter is 17.|The width is 17 − 11.|Multiply 11 by 6.|The width is 6, so the area is 66 square units.
What is the smallest positive number divisible by both 12 and 18?|36||The answer is a multiple of each number.|12 = 2² × 3.|18 = 2 × 3².|Use the largest exponent of each prime.|The least common multiple is 2² × 3² = 36.
You flip two fair coins. What percentage of outcomes have exactly one head?|50|50%;1/2;0.5|List all equally likely outcomes.|There are four: HH, HT, TH, TT.|HT and TH are successful.|Two of the four outcomes meet the condition.|The probability is 2/4 = 50%.
A value grows from 80 to 100. What is the percentage increase?|25|25%;0.25;1/4|The change is 20.|Percent change uses the original value.|Divide 20 by 80.|Multiply by 100.|The percentage increase is 25%.
1, 1, 2, 3, 5, 8, ?|13||The first two terms are equal.|Each later term depends on two earlier terms.|Add the previous two values.|Add 5 and 8.|This is the Fibonacci sequence.
What is the interior angle sum in a hexagon, in degrees?|720|720 degrees;720°|A hexagon has six sides.|A polygon can be divided into triangles from one vertex.|The formula is (n − 2) × 180.|Multiply 4 by 180.|The interior angles sum to 720 degrees.
A number squared equals 144. What is its positive value?|12||The value must be positive.|A square is a number multiplied by itself.|10² = 100 and 13² = 169.|Find the integer whose square is 144.|12 × 12 = 144.
The average of 6, 10, 12 and x is 11. Find x.|16||Four values average 11.|Their total is 44.|The known values sum to 28.|Subtract 28 from 44.|The missing number is 16.
If 5 notebooks cost 15 dollars, how many dollars do 8 cost at the same rate?|24|24 dollars;$24|Find the price of one notebook.|15 divided by 5 is 3.|Multiply the unit price by 8.|8 × 3 gives the price.|At $3 each, eight notebooks cost $24.
A triangle has legs 9 and 12 meeting at a right angle. Find the hypotenuse.|15||Use the Pythagorean theorem.|9² = 81 and 12² = 144.|The sum is 225.|Take the positive square root of 225.|The hypotenuse is 15.
`);
const codes=parse(`
COURAGE|Inner strength when facing fear.
DISCIPLINE|Consistent action even when motivation fades.
HARMONY|Different parts working in pleasing agreement.
PATIENCE|The ability to wait calmly.
WISDOM|Sound judgment informed by experience.
FOCUS|Directing attention toward a chosen task.
RESILIENCE|Recovering after difficulty.
CLARITY|Freedom from confusion.
PURPOSE|A meaningful reason for action.
BALANCE|A state of equilibrium.
GROWTH|Development over time.
GRATITUDE|Appreciation for something received.
KINDNESS|Considerate action toward others.
`).map(([answer,meaning],i)=>{
 const shift=[3,5,7,2,4,6,8,9,11,12,13,15,17][i];
 const cipher=[...answer].map(c=>String.fromCharCode(65+(c.charCodeAt(0)-65+shift)%26)).join("");
 return {category:"Secret codes",icon:"🔐",format:"code",difficulty:["Easy","Intermediate","Advanced"][i%3],question:"Decrypt "+cipher,answer,aliases:[],
 facts:["A Caesar cipher shifts each letter by the same amount.","Shift backward to decode. For example, "+String.fromCharCode(65+shift)+" becomes A.","The shift is "+shift+" places; wrap around the alphabet.",meaning],
 explanation:cipher+" decoded by shifting each letter back "+shift+" gives "+answer+"."};
});
const affirmations=parse(`
Small steps create lasting change|Progress can be gradual and still meaningful.
I can begin again today|One setback does not determine the next action.
Consistency is stronger than perfection|Show up regularly rather than demanding flawlessness.
My effort is worth celebrating|Recognize the work you put in, not only the outcome.
Rest supports my next step|Recovery can be part of sustainable progress.
I choose progress over comparison|Your path need not match another person's.
Courage grows through small actions|Manageable steps can help you face challenges.
I honor my body with patience|Listen to your needs as you work toward goals.
Every day offers another chance|A new day can bring new opportunities.
I can learn from setbacks|Challenges can reveal what needs adjusting.
My pace is my own|Personal progress is not a race against everyone.
I practice what I value|Consistent actions can reflect your priorities.
I make room for both effort and rest|Sustainable habits make space for recovery.
`).map(([answer,explanation],i)=>{
 const words=answer.split(" "),scrambled=[...words].sort((a,b)=>a.toLowerCase().localeCompare(b.toLowerCase())).join(" · ");
 const parts=words.map((_,j)=>j===0?"The message relates to this idea: "+explanation:"").filter(Boolean);
 return {category:"Affirmations",icon:"✨",format:"affirmation",difficulty:["Easy","Intermediate","Advanced"][i%3],question:"Put the words in order: "+scrambled,answer,aliases:[],
 facts:[parts[0],"The first word is “"+words[0]+"”.","The last word is “"+words.at(-1)+"”.","Start with “"+words.slice(0,2).join(" ")+"”."] ,
 customClues:["The sentence has "+words.length+" words.","Read the words in this order: "+words.slice(0,-2).join(" ")+" …","Finish with “"+words.slice(-2).join(" ")+"”."],explanation};
});
const logic=direct("Logic & deduction","🕵️","logic",`
Three boxes are labeled Apples, Oranges, Mixed. Every label is wrong. You draw an apple from the box labeled Mixed. What does it actually contain?|apples|apple;only apples|All labels are wrong, not just some.|The Mixed label cannot correctly describe a mixture.|You saw an apple in that box.|A box containing only oranges could not supply that apple.|The Mixed-labeled box contains only apples.
Ava is taller than Ben. Cy is shorter than Ben. Who is tallest?|Ava||The comparisons create an ordering.|Ben is shorter than Ava.|Cy is shorter than Ben.|Ava is above both people.|Ava > Ben > Cy.
You walk 3 km north, 4 km east, then 3 km south. How far are you from the start, in km?|4|4 km|Track north-south and east-west separately.|North and south distances cancel.|The eastward distance remains.|Your final position is 4 km directly east.|You end 4 km east of the starting point.
A clock gains 5 minutes each hour. After 6 real hours, how many minutes fast is it?|30|30 minutes|The question asks how far ahead, not the displayed time.|The clock adds 5 extra minutes each hour.|This gain is constant.|Multiply 6 by 5.|The clock is 30 minutes fast.
Four friends sit in a row. Lia sits left of Moe, Moe left of Nia, and Nia left of Omar. Who sits third from the left?|Nia||Read each relationship as an arrow pointing right.|Lia comes before Moe.|Moe comes before Nia, and Nia before Omar.|The order is Lia, Moe, Nia, Omar.|Nia is third.
I have six faces, eight vertices and twelve edges. All my faces are squares. What solid am I?|cube|a cube|This is a three-dimensional solid.|It belongs to the family of prisms.|Its faces are identical squares.|All its edges have equal length.|A cube has six square faces.
A drawer has red and blue socks. In darkness, what is the fewest socks to draw to guarantee a matching color pair?|3|three|There are only two colors.|With two socks, both might be different.|A third sock must match one of the first two.|Use the pigeonhole principle.|Three guarantees two of the same color.
The day after tomorrow is Friday. What day is yesterday?|Tuesday||Move back two days from Friday.|Today is Wednesday.|Yesterday is one day before today.|Move back one day from Wednesday.|Yesterday is Tuesday.
All tulips are plants. No plants in this stated puzzle are metal. Could a tulip be metal under these rules?|no|not possible;impossible|Use only the given premises.|Tulips belong to the plant set.|The plant and metal sets do not overlap.|A tulip cannot belong to the metal set.|The conclusion follows deductively from the premises.
Ava is older than Lee. Lee is older than Sam. Which person is youngest?|Sam||Compare ages, not names.|Ava is the eldest of the three.|Lee is older than Sam.|Sam is younger than both.|Sam is youngest.
You have a 3-liter and a 5-liter jug. Fill the 5-liter jug and pour into the empty 3-liter jug until full. How many liters are left in the larger jug?|2|2 liters;2 litres|The five-liter jug begins full.|The other jug receives exactly three liters.|No liquid is lost.|Subtract 3 from 5.|Two liters remain in the five-liter jug.
A race has four runners. You pass the person in second place. What place are you now?|second|2;2nd;second place|You pass the runner currently ranked second.|You do not pass the leader.|You take the position of the runner you overtook.|Only one runner is now ahead of you.|You are in second place.
Two numbers sum to 14 and differ by 4. What is the larger number?|9||Let the smaller number be x.|The larger number is x + 4.|Their sum gives 2x + 4 = 14.|x = 5, so add four.|The numbers are 5 and 9.
`);
const visuals=parse(`
🦉|owl|A nocturnal bird;some hunt at twilight.
🐢|turtle|A reptile with a protective shell.
🦋|butterfly|A winged insect that develops from a caterpillar.
🐬|dolphin|An aquatic mammal that breathes air.
🌻|sunflower|A yellow-flowered plant whose head contains many small flowers.
🍍|pineapple|A tropical fruit made from fused smaller fruits.
🦒|giraffe|A long-necked African mammal.
🐘|elephant|A large land mammal with a trunk.
🦩|flamingo|A wading bird with long legs and pink plumage.
🍉|watermelon|A juicy fruit with a green rind.
🐙|octopus|A marine animal with eight arms.
🦜|parrot|A bird known for a curved beak and often colorful plumage.
🦔|hedgehog|A small mammal with defensive spines.
`).map(([art,answer,meaning],i)=>({category:"Visual mystery",icon:"🧩",format:"visual",art,difficulty:["Easy","Intermediate","Advanced"][i%3],question:"Identify the hidden picture.",answer,aliases:[],facts:["One tile is open. Look at the revealed shapes.","Another section of the picture is visible.","Use the colors and silhouette to identify it.",meaning],explanation:"The picture depicts a "+answer+". "+meaning+"."}));
// Seven original short-answer quiz tiles per board. Every tile unlocks at a
// different workout threshold. Numbers are difficulty/value labels, not XP.
const boardRows=[
`Geography|This country's capital is Nairobi.|Kenya
Science|This organ pumps blood around the body.|heart
Numbers|The square root of 81.|9
Culture|A Japanese paper-folding art.|origami
Language|A word with the opposite meaning of another.|antonym
Space|The star at the center of our Solar System.|Sun
World history|The ancient civilization built the pyramids at Giza.|Egypt|ancient Egypt`,
`Geography|This country's capital is Kingston.|Jamaica
Science|This gas makes up most of Earth's atmosphere.|nitrogen
Numbers|The product of 12 and 12.|144
Culture|This musical instrument has black and white keys and strings struck by hammers.|piano
Language|A word imitating a sound, such as buzz.|onomatopoeia
Space|Earth's natural satellite.|Moon|the Moon
World history|This ancient Greek city hosted the original Olympic Games.|Olympia`,
`Geography|This country's capital is Ottawa.|Canada
Science|This state of matter has a fixed volume but takes the shape of its container.|liquid
Numbers|The cube of 4.|64
Culture|This art form arranges small pieces of stone or glass into an image.|mosaic
Language|A comparison using like or as.|simile
Space|This force attracts Earth and the Moon toward each other.|gravity
World history|This inventor is associated with the phonograph introduced in 1877.|Thomas Edison|Edison`,
`Geography|This country's capital is Lisbon.|Portugal
Science|The process in which a liquid becomes gas at its surface.|evaporation
Numbers|The sum of the first five positive integers.|15
Culture|This string instrument is commonly played with a bow and held under the chin.|violin
Language|A word with the same or similar meaning as another.|synonym
Space|A small rocky body orbiting the Sun.|asteroid
World history|This ancient city in Italy was buried by Mount Vesuvius in 79 CE.|Pompeii`,
`Geography|The capital of Argentina.|Buenos Aires
Science|This mineral is essential to the oxygen-carrying molecule hemoglobin.|iron
Numbers|One quarter of 200.|50
Culture|This sport uses a shuttlecock.|badminton
Language|The smallest basic unit of sound that distinguishes meaning in a language.|phoneme
Space|A star's sudden explosive end can be called this.|supernova
World history|This ancient Mesopotamian system used wedge-shaped marks.|cuneiform`,
`Geography|The capital of South Korea.|Seoul
Science|An animal that eats both plants and animals.|omnivore
Numbers|18 divided by 3.|6
Culture|This board game includes kings, queens, bishops and knights.|chess
Language|Giving human qualities to a nonhuman object.|personification
Space|The apparent path of the Sun through the sky relative to stars.|ecliptic
World history|This explorer led the expedition that reached the Americas from Spain in 1492.|Christopher Columbus|Columbus`,
`Geography|The capital of Senegal.|Dakar
Science|This unit measures electrical resistance.|ohm
Numbers|The decimal form of three quarters.|0.75|.75;75/100
Culture|This Jamaican music genre is associated with Bob Marley.|reggae
Language|The name for a word part placed before a root.|prefix
Space|An event when the Moon passes through Earth's shadow.|lunar eclipse
World history|This ancient civilization developed along the Indus River region.|Indus Valley Civilization|Indus civilization;Harappan civilization`,
`Geography|The capital of Thailand.|Bangkok
Science|The change of a solid directly to a gas.|sublimation
Numbers|A 30 percent discount on 100 leaves this price.|70|$70;70 dollars
Culture|This percussion instrument has tuned wooden bars.|xylophone
Language|Repeating initial consonant sounds in nearby words.|alliteration
Space|The name for a cloud of gas and dust in space.|nebula
World history|This South American civilization built Machu Picchu.|Inca|Inca civilization;Inca Empire`,
`Geography|The capital of Morocco.|Rabat
Science|The basic structural unit of living organisms.|cell
Numbers|The smallest prime number.|2
Culture|This traditional Japanese theater is known for elaborate costumes and stylized acting.|kabuki
Language|A word formed from the first letters of a phrase and pronounced as a word.|acronym
Space|The boundary around a black hole beyond which signals cannot escape.|event horizon
World history|This woman is widely known for her role in the 1955 Montgomery bus boycott.|Rosa Parks|Parks`,
`Geography|This river runs through Paris.|Seine|the Seine
Science|This organelle is often called the powerhouse of the cell.|mitochondrion|mitochondria
Numbers|The value of 7 factorial divided by 6 factorial.|7
Culture|This dance originated in the Río de la Plata region.|tango
Language|Words spelled alike but with different meanings are called this (broadly).|homonyms|homographs
Space|A unit of distance equal to how far light travels in one year.|light-year|light year
World history|This 1919 treaty was signed with Germany after World War I.|Treaty of Versailles|Versailles treaty;Versailles`,
`Geography|The country that contains the city of Kyoto.|Japan
Science|The SI unit of force.|newton
Numbers|The number of degrees in a straight angle.|180|180 degrees;180°
Culture|This brass instrument commonly has a slide.|trombone
Language|The deliberate use of exaggeration for emphasis.|hyperbole
Space|The name for a planet outside our Solar System.|exoplanet
World history|This inventor is associated with the early telephone patent in 1876.|Alexander Graham Bell|Graham Bell;Bell`,
`Geography|This country's capital is Accra.|Ghana
Science|The layer of gases surrounding a planet.|atmosphere
Numbers|The greatest common divisor of 24 and 36.|12
Culture|This visual art technique uses paint on wet plaster.|fresco
Language|A sentence that asks a question is called this.|interrogative|interrogative sentence
Space|This spacecraft type travels in orbit around a body.|satellite|artificial satellite
World history|This institution of higher learning was founded in Bologna in 1088 by traditional dating.|University of Bologna|Bologna University`,
`Geography|The continent containing the Andes.|South America
Science|The force opposing relative motion between surfaces.|friction
Numbers|The binary number 101 expressed in decimal.|5
Culture|A Japanese poem traditionally taught in English with a 5-7-5 syllable pattern.|haiku
Language|A word whose letters can be rearranged to form another word.|anagram
Space|The outermost of the four rocky planets.|Mars
World history|This English mathematician wrote the Principia published in 1687.|Isaac Newton|Newton`
];
const boards=boardRows.map((b,i)=>({category:"Knowledge board",icon:"🎯",format:"board",difficulty:["Easy","Intermediate","Advanced"][i%3],
 question:"Choose a tile, answer the clue and clear the board.",questions:parse(b).map(([category,question,answer,aliases],j)=>({category,question,answer,aliases:aliases?aliases.split(";"):[],value:(j+1)*100})),
 explanation:"Every correct tile counts toward a completed knowledge board. Tile values are game labels only."}));
const groups=[astronomy,figures,math,history,affirmations,boards,astrology,codes,trivia,logic,finance,visuals];
export const MYSTERY_LIBRARY=Object.freeze(Array.from({length:156},(_,i)=>{
 const round=Math.floor(i/12),group=(i%12*5+round)%12;
 const p=groups[group][round];
 return Object.freeze({...p,id:"HQ-"+String(i+1).padStart(3,"0")});
}));
const weekMs=7*86400000;
const epochMs=Date.parse(MYSTERY_EPOCH+"T00:00:00Z");
export const mysteryWeekNumber=key=>Math.floor((Date.parse(key+"T00:00:00Z")-epochMs)/weekMs);
export function mysteryForWeek(key){
 const n=mysteryWeekNumber(key);
 return MYSTERY_LIBRARY[((n%156)+156)%156];
}
export const unlockedClues=percent=>CLUE_THRESHOLDS.filter(n=>Number(percent)>=n).length;
export const nextClue=percent=>CLUE_THRESHOLDS.find(n=>Number(percent)<n)??null;
const norm=x=>String(x??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
export function answerMatches(input,p){
 if(typeof input!=="string"||!input.trim())return false;
 if(/^\d+(?:\.\d+)?$/.test(p.answer)&&/^\s*[-−]/.test(input))return false;
 return !!norm(input)&&[p.answer,...(p.aliases||[])].some(a=>{
  const expected=String(a).trim(),val=input.trim();
  if(/^\d+(?:\.\d+)?$/.test(expected)&&/^\d+(?:\.\d+)?$/.test(val))return Number(expected)===Number(val);
  return norm(a)===norm(input);
 });
}
export function cluesFor(p){
 const a=p.answer??"",letters=[...a].filter(ch=>/[a-z0-9]/i.test(ch)).length;
 if(p.format==="board")return p.questions.map(q=>q.question);
 const final=p.customClues??(p.format==="math"||p.format==="logic"&&/^\d+$/.test(a)
 ?["The answer has "+letters+" digit"+(letters===1?"":"s")+".","The first digit is "+a[0]+".","The last digit is "+a.at(-1)+"."]
 :["The answer has "+letters+" letters (spaces not counted).","The first letter is "+a[0].toUpperCase()+".","Answer pattern: "+a.split(/\s+/).map(w=>w[0].toUpperCase()+"_".repeat(Math.max(0,w.length-1))).join(" ")]);
 return [...p.facts,...final];
}
export function mysteryState(w,p=mysteryForWeek(w.week)){
 const r=w?.mystery?.id===p.id?w.mystery:{};
 const correct=[...new Set((Array.isArray(r.correct)?r.correct:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<7))].sort((a,b)=>a-b);
 return {id:p.id,attempts:Math.min(9999,Math.max(0,Number.isInteger(r.attempts)?r.attempts:0)),correct,solved:p.format==="board"?correct.length===7:r.solved===true,solvedOn:typeof r.solvedOn==="string"?r.solvedOn:""};
}
// Apply to the latest private weekly record in the same Firestore transaction
// as a workout mutation. Never change workout logs, bonuses, or scores.
export function submitMystery(w,p,percent,index,input,date){
 const n=unlockedClues(percent),state=mysteryState(w,p);
 if(!n)throw Error("Unlock the first clue with your weekly workouts.");
 if(state.solved)throw Error("You already solved this mystery.");
 if(typeof input!=="string"||!input.trim()||input.length>160)throw Error("Enter an answer (up to 160 characters).");
 if(p.format==="board"&&(!Number.isInteger(index)||index<0||index>=n||state.correct.includes(index)))throw Error("Choose an unlocked, unanswered tile.");
 const right=answerMatches(input,p.format==="board"?p.questions[index]:p);
 state.attempts=Math.min(9999,state.attempts+1);
 if(right){if(p.format==="board"){state.correct=[...state.correct,index].sort((a,b)=>a-b);state.solved=state.correct.length===7}else state.solved=true}
 if(state.solved)state.solvedOn=date;
 w.mystery=state;
 return {record:w,right,solved:state.solved};
}
export function mysteryStats(weeks){
 const solved=Object.values(weeks).filter(w=>w?.week&&mysteryWeekNumber(w.week)>=0&&mysteryState(w).solved).sort((a,b)=>a.week.localeCompare(b.week));
 const cats=new Set(solved.map(w=>mysteryForWeek(w.week).category));let best=0,streak=0,prev=-Infinity;
 for(const w of solved){const n=mysteryWeekNumber(w.week);streak=n===prev+1?streak+1:1;best=Math.max(best,streak);prev=n}
 const badges=[["🕵️","Detective","5 mysteries solved",solved.length>=5],["🧠","Mastermind","20 mysteries solved",solved.length>=20],["🌌","Explorer","10 categories solved",cats.size>=10],["🔥","Unstoppable","4 consecutive weeks solved",best>=4],["👑","Grand Scholar","50 mysteries solved",solved.length>=50],["💎","Enlightened","100 mysteries solved",solved.length>=100]];
 return {count:solved.length,categories:cats.size,best,badges};
}
