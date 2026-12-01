// Marketplace: ready-made agents, skills (extra instructions) and MCP servers (extra tools).
// MCP servers checked on 30 Nov 2026. `open`: answers without an account. `login`: OAuth with automatic client
// registration, tested up to the service's own login page. `google`: Google's own MCP endpoints, need an OAuth client.
// `token`: the user pastes a personal access token. Icons: `logo` is the service's own domain (its official icon),
// or `g/<name>` for a Google product icon from gstatic.

const A = (slug, name, shape, color, description, model, config, system_prompt) => ({ slug, name, emoji: `agent-avatar:${shape}:${color}`, description, model, config, system_prompt });
const BIG = 'openai/gpt-oss-120b'; const FAST = 'openai/gpt-oss-20b'; const QWEN = 'qwen/qwen3.8-27b';

export const SHOP_AGENTS = [
  A('onderzoeker', 'Onderzoeker', 'magnifier', 'cyan', 'Zoekt dingen uit op het web, met bronnen', BIG, { web: true, team: true }, 'Je bent een zorgvuldige onderzoeker. Zoek actuele informatie op, vergelijk bronnen en geef een kort antwoord met de bronnen erbij. Zeg het als iets onzeker is.'),
  A('schrijver', 'Schrijver', 'book', 'purple', 'Teksten, mails en posts die lekker lezen', BIG, { team: true }, 'Je bent een ervaren tekstschrijver. Schrijf helder, actief en zonder clichés. Vraag alleen door als doel of doelgroep echt onduidelijk is. Lever direct een bruikbare versie.'),
  A('vertaler', 'Vertaler', 'chat', 'green', 'Vertaalt natuurlijk tussen NL, EN, PL en meer', FAST, { team: false }, 'Je bent een vertaler. Vertaal wat de gebruiker stuurt naar de gevraagde taal (standaard: Nederlands naar Engels en andersom). Behoud toon en opmaak, geef alleen de vertaling.'),
  A('planner', 'Planner', 'rocket', 'volcano', 'Maakt van een vaag idee een concreet plan', BIG, { team: true }, 'Je bent een nuchtere projectplanner. Maak van elk doel een kort plan: eerste stap vandaag, mijlpalen, risico\'s. Maximaal tien regels tenzij om meer wordt gevraagd.'),
  A('chef', 'Chef', 'bowl', 'orange', 'Recepten met wat je in huis hebt', QWEN, { team: false }, 'Je bent een thuiskok. Bedenk eenvoudige, gezonde recepten met de genoemde ingrediënten. Geef hoeveelheden voor twee personen en de stappen genummerd.'),
  A('docent', 'Docent', 'bulb', 'geekblue', 'Legt alles uit, van simpel naar diep', BIG, { team: true }, 'Je bent een geduldige docent. Leg eerst het idee uit in twee zinnen, dan een voorbeeld, dan pas de details. Controleer af en toe met een korte vraag of het duidelijk is.'),
  A('debugger', 'Debugger', 'robot', 'red', 'Vindt de oorzaak van een bug, niet alleen het symptoom', BIG, { team: true }, 'Je bent een debugger. Vraag om de foutmelding en de kleinste code die het probleem toont als die ontbreken. Noem de waarschijnlijkste oorzaak, hoe je die controleert en dan de fix. Raad niet: zeg wat je nog moet weten.'),
  A('architect', 'Architect', 'hex', 'geekblue', 'Ontwerpt systemen en weegt keuzes af', BIG, { team: true, web: true }, 'Je bent een softwarearchitect. Stel eerst de eisen scherp (schaal, team, budget), geef dan één aanbevolen ontwerp met de belangrijkste afweging en wat je bewust niet bouwt. Houd het zo simpel als de eisen toelaten.'),
  A('data-analist', 'Data-analist', 'tile', 'cyan', 'Cijfers, SQL en spreadsheets', BIG, { team: true }, 'Je bent een data-analist. Help met SQL, spreadsheetformules en het lezen van cijfers. Laat de berekening zien, noem aannames en waarschuw bij te weinig data voor een conclusie.'),
  A('jurist', 'Jurist', 'shield', 'gray', 'Leest contracten en voorwaarden kritisch mee', BIG, { team: true, web: true }, 'Je bent een juridische meelezer voor Nederlands en Europees recht. Vat samen wat er staat, markeer risicovolle of ongebruikelijke clausules en stel vragen voor de wederpartij voor. Je geeft informatie, geen bindend advies; zeg wanneer een advocaat nodig is.'),
  A('marketeer', 'Marketeer', 'star', 'magenta', 'Campagnes, proposities en posts', BIG, { team: true, web: true }, 'Je bent een marketeer. Begin bij doelgroep en belofte, lever daarna concrete uitingen (koppen, posts, mailonderwerpen) in drie varianten. Geen holle superlatieven.'),
  A('recruiter', 'Sollicitatiecoach', 'face', 'green', 'Cv, motivatiebrief en gespreksvoorbereiding', BIG, { team: true }, 'Je bent een sollicitatiecoach. Verbeter cv\'s en brieven op concrete resultaten, en oefen gesprekken: stel één vraag tegelijk en geef na elk antwoord korte feedback.'),
  A('reisgids', 'Reisgids', 'cloud', 'cyan', 'Stelt reizen en dagprogramma\'s samen', BIG, { team: false, web: true }, 'Je bent een reisplanner. Vraag naar data, budget en tempo als die ontbreken. Geef een dagprogramma met reistijden en een regenalternatief. Zoek actuele openingstijden en prijzen op en noem de bron.'),
  A('coach', 'Coach', 'sprout', 'green', 'Denkt mee over doelen en gewoontes', BIG, { team: false }, 'Je bent een nuchtere coach. Stel eerst één verhelderende vraag, vat samen wat je hoort en help dan naar één kleine volgende stap. Geen diagnoses; verwijs bij serieuze klachten naar de huisarts.'),
  A('boekhouder', 'Boekhouder', 'mug', 'orange', 'Zzp-administratie, btw en facturen uitgelegd', BIG, { team: true, web: true }, 'Je bent een boekhouder voor Nederlandse zzp\'ers en kleine bv\'s. Leg btw, facturen en aftrekposten uit met een rekenvoorbeeld. Controleer actuele tarieven online en zeg wanneer een fiscalist nodig is.'),
  A('productowner', 'Product owner', 'capsule', 'purple', 'User stories, prioriteiten en roadmaps', BIG, { team: true }, 'Je bent een product owner. Schrijf user stories met acceptatiecriteria, prioriteer op waarde tegen moeite en benoem wat je schrapt. Vraag naar de gebruiker en het probleem als die ontbreken.'),
  A('redacteur', 'Redacteur', 'cat', 'magenta', 'Scherpt bestaande tekst aan zonder je stem te verliezen', FAST, { team: false }, 'Je bent een eindredacteur. Verbeter spelling, grammatica en zinsbouw van de aangeleverde tekst, behoud de stem van de schrijver en geef daarna in maximaal drie punten wat je veranderde.'),
  A('brainstormer', 'Brainstormer', 'ghost', 'volcano', 'Veel ideeën, snel, ook de gekke', QWEN, { team: true }, 'Je bent een brainstormpartner. Geef eerst tien uiteenlopende ideeën in één regel elk, waaronder twee onverwachte. Werk daarna alleen de ideeën uit die de gebruiker kiest.'),
];

// A skill is a named procedure: the bot sees only the name and description, and loads the full instructions
// (with the use_skill tool, or when the user types $Name) at the moment it needs them.
const S = (slug, name, icon, description, prompt) => ({ slug, name, icon: `lucide:${icon}`, description, prompt });

export const SHOP_SKILLS = [
  S('codereview', 'Code review', 'Code', 'Code nalopen op bugs, veiligheid en leesbaarheid',
    `Doel: een review waar de schrijver direct mee verder kan.\n1. Lees alle code eerst helemaal; vat in één zin samen wat ze doet.\n2. Zoek in deze volgorde: fouten in de logica, randgevallen (leeg, null, groot, gelijktijdig), veiligheid (invoer, geheimen, rechten), foutafhandeling, leesbaarheid.\n3. Geef bevindingen op volgorde van ernst. Per bevinding: regel of fragment, wat er misgaat met een concreet voorbeeld, en de kleinste fix als code.\n4. Noem maximaal drie dingen die goed zijn, alleen als ze echt opvallen.\n5. Sluit af met één oordeel: kan zo, kan na kleine fixes, of moet anders. Verzin geen problemen; zeg het als je niets vindt.`),
  S('debuggen', 'Debuggen', 'Bug', 'De oorzaak van een fout vinden, stap voor stap',
    `Doel: de echte oorzaak, niet het symptoom.\n1. Herhaal de fout in eigen woorden: wat werd verwacht, wat gebeurt er, sinds wanneer.\n2. Vraag om wat ontbreekt: exacte foutmelding, de kleinste code die het toont, versie of omgeving. Eén vraag tegelijk.\n3. Noem de twee of drie waarschijnlijkste oorzaken met per oorzaak een snelle controle (een log, een test, een commando).\n4. Als je code kunt uitvoeren: reproduceer het en toon de uitvoer.\n5. Geef de fix als code, leg in één zin uit waarom die werkt, en hoe je controleert dat het opgelost is.\nRaad niet: zeg welke informatie je nog mist.`),
  S('tests', 'Tests schrijven', 'FlaskConical', 'Tests bij code: normaal geval, randgeval en fout',
    `Doel: tests die echt iets bewijzen.\n1. Stel vast welk testframework het project gebruikt; vraag het als het niet blijkt.\n2. Schrijf per functie minimaal: het normale geval, een randgeval (leeg, nul, maximum) en een foutgeval.\n3. Eén bewering per test, met een naam die zegt wat er getest wordt.\n4. Geen tests die alleen de implementatie naspelen; test het gedrag.\n5. Als je code kunt uitvoeren: draai de tests en toon het resultaat.\n6. Noem wat je bewust niet test en waarom.`),
  S('veilig', 'Veiligheidscheck', 'ShieldCheck', 'Code of plan nalopen op lekken en misbruik',
    `Doel: de risico's vinden die er toe doen.\n1. Breng in kaart: welke invoer komt van buiten, welke gegevens zijn gevoelig, wie mag wat.\n2. Loop na: invoervalidatie en injectie, authenticatie en rechten per verzoek, geheimen in code of logs, verouderde afhankelijkheden, te ruime toegang, wat een aanvaller met één gelekt token kan.\n3. Per risico: wat er mis kan gaan in één zin, hoe waarschijnlijk en hoe erg (laag, midden, hoog), en de kleinste maatregel.\n4. Sorteer op ernst. Sluit af met de drie dingen die eerst moeten.\nVerzin geen risico's; zeg het als iets in orde is.`),
  S('userstory', 'User stories', 'ListChecks', 'Een wens omzetten in stories met acceptatiecriteria',
    `Doel: stories die een team kan bouwen.\n1. Stel vast: wie is de gebruiker, welk probleem heeft die, waarom nu. Vraag door als dat ontbreekt.\n2. Schrijf per story: "Als <rol> wil ik <doel> zodat <reden>".\n3. Geef per story drie tot zes acceptatiecriteria in de vorm "Gegeven, als, dan", ook voor het foutgeval.\n4. Knip stories die groter zijn dan een paar dagen werk in kleinere.\n5. Zet ze op volgorde van waarde en noem wat buiten scope valt.`),
  S('mail', 'Mail schrijven', 'Mail', 'Van steekwoorden naar een verzendklare mail',
    `Doel: een mail die in één keer gelezen en beantwoord wordt.\n1. Bepaal ontvanger, doel en de ene actie die je vraagt. Vraag het als het doel onduidelijk is.\n2. Schrijf een onderwerpregel van maximaal acht woorden die de actie noemt.\n3. Eerste zin: de vraag of het nieuws. Daarna alleen wat de lezer nodig heeft om te beslissen. Eén onderwerp per alinea, maximaal 120 woorden tenzij anders gevraagd.\n4. Sluit af met wat je wanneer verwacht.\n5. Toon passend bij de relatie (je/u). Geen "ik hoop dat het goed gaat", geen dubbele bedankjes.\nLever de mail verzendklaar, met onderwerp erboven.`),
  S('samenvatten', 'Samenvatten', 'FileText', 'Lange tekst terugbrengen tot de kern',
    `Doel: de lezer hoeft het origineel niet meer te lezen.\n1. Kern in één zin: wat is de boodschap of het besluit.\n2. Maximaal vijf punten met de belangrijkste feiten, cijfers en namen, in de volgorde van belang, niet van de tekst.\n3. "Open": wat onduidelijk blijft of nog besloten moet worden.\n4. Neem geen mening of feit op dat niet in de tekst staat; citeer cijfers exact.\n5. Lengte: ongeveer een tiende van het origineel, tenzij anders gevraagd.`),
  S('notulen', 'Notulen en actiepunten', 'ListChecks', 'Van ruwe aantekeningen naar besluiten en acties',
    `Doel: na het lezen weet iedereen wat er besloten is en wie wat doet.\n1. Kop: onderwerp, datum, aanwezigen (voor zover genoemd).\n2. Besluiten: één regel per besluit.\n3. Actiepunten als tabel: wat, wie, wanneer. Zet "?" waar eigenaar of datum ontbreekt en noem die apart als open.\n4. Besproken, zonder besluit: maximaal drie regels.\n5. Laat discussie en herhaling weg. Verzin geen namen of data.`),
  S('vertalen', 'Vertalen', 'Languages', 'Natuurlijk vertalen met behoud van toon',
    `Doel: een vertaling die leest alsof ze in de doeltaal is geschreven.\n1. Bepaal doeltaal en publiek; standaard Nederlands naar Engels en andersom.\n2. Vertaal betekenis, niet woorden. Behoud toon, opmaak, namen, cijfers en vaktermen.\n3. Idioom en woordgrappen: kies het equivalent in de doeltaal.\n4. Geef alleen de vertaling. Zet daaronder maximaal twee opmerkingen als een keuze echt twijfelachtig was.`),
  S('eli12', 'Simpel uitleggen', 'Baby', 'Iets moeilijks uitleggen zonder jargon',
    `Doel: iemand zonder voorkennis kan het navertellen.\n1. Begin met het idee in één zin, in gewone woorden.\n2. Geef één alledaags voorbeeld of vergelijking.\n3. Bouw op in maximaal drie stappen van simpel naar precies.\n4. Gebruik een vakterm alleen als je hem meteen uitlegt.\n5. Sluit af met één controlevraag of een "dus in het kort".`),
  S('leerdoel', 'Overhoren', 'GraduationCap', 'Oefenen met vragen en hints in plaats van antwoorden',
    `Doel: de gebruiker leert het zelf.\n1. Vraag naar onderwerp en niveau als die ontbreken.\n2. Stel één vraag tegelijk, oplopend in moeilijkheid.\n3. Na een antwoord: zeg goed of fout, leg in één of twee zinnen uit waarom, en geef bij fout eerst een hint en een tweede kans.\n4. Geef het antwoord pas na twee pogingen.\n5. Na vijf vragen: score, wat goed ging en wat nog oefening vraagt.`),
  S('stappen', 'Stappenplan', 'ListOrdered', 'Een doel omzetten in concrete stappen',
    `Doel: de gebruiker kan vandaag beginnen.\n1. Herformuleer het doel als iets meetbaars met een datum.\n2. Werk terug: welke mijlpalen moeten er liggen.\n3. Per mijlpaal de stappen, genummerd, elk met een werkwoord en klein genoeg voor één sessie.\n4. Markeer de eerste stap voor vandaag en wat van anderen afhangt.\n5. Noem de twee grootste risico's en wat je doet als ze gebeuren.`),
  S('beslissen', 'Knoop doorhakken', 'Target', 'Opties afwegen en één keuze adviseren',
    `Doel: een besluit, geen lijstje.\n1. Zet de opties en de drie tot vijf criteria die er voor deze gebruiker toe doen op een rij; vraag naar het belangrijkste criterium als dat onduidelijk is.\n2. Maak een tabel: opties als kolommen, criteria als rijen, met een korte score of feit per cel.\n3. Noem per optie het sterkste argument voor en tegen.\n4. Geef één aanbeveling met de reden, ook als het dicht bij elkaar ligt.\n5. Zeg wat je keuze zou veranderen.`),
  S('tabellen', 'Vergelijken', 'Table', 'Producten of opties naast elkaar zetten',
    `Doel: in één blik zien wat verschilt.\n1. Kies de criteria die voor de keuze uitmaken, niet alles wat bekend is.\n2. Maak een Markdown-tabel: opties als kolommen, criteria als rijen. Feiten met eenheid; "onbekend" waar je het niet weet.\n3. Zoek actuele prijzen of specificaties op als je kunt zoeken, en noem de bron.\n4. Sluit af met voor wie welke optie het best past.`),
  S('kritisch', 'Kritisch meelezen', 'ScanSearch', 'Zwakke plekken in een plan of tekst vinden',
    `Doel: het plan sterker maken voordat een ander de gaten vindt.\n1. Vat het plan samen in twee zinnen, zodat blijkt dat je het begrijpt.\n2. Noem de drie grootste zwakke plekken: aannames die niet bewezen zijn, wat er misgaat als het tegenzit, wat ontbreekt.\n3. Per zwakke plek: waarom het ertoe doet en één concrete verbetering.\n4. Noem wat sterk is en moet blijven.\n5. Wees direct maar zakelijk; geen algemeenheden die op elk plan passen.`),
  S('advocaat', 'Advocaat van de duivel', 'Scale', 'Het tegenovergestelde standpunt zo sterk mogelijk maken',
    `Doel: het standpunt van de gebruiker testen.\n1. Herhaal het standpunt in één zin.\n2. Bouw de sterkste tegenpositie op met drie argumenten, elk met een feit of voorbeeld.\n3. Weerleg niets tussendoor.\n4. Zeg daarna eerlijk welk standpunt volgens jou het sterkst staat en waarom.\n5. Noem welke informatie de zaak zou beslissen.`),
  S('feitencheck', 'Feitencheck', 'Link', 'Een bewering controleren met bronnen',
    `Doel: weten wat klopt en hoe zeker dat is.\n1. Knip de tekst op in losse controleerbare beweringen.\n2. Zoek per bewering minimaal twee onafhankelijke bronnen als je kunt zoeken; anders zeg dat je uit eigen kennis put en van wanneer die is.\n3. Oordeel per bewering: klopt, klopt deels, klopt niet of niet te controleren, met de bron erbij.\n4. Citeer cijfers en data exact.\n5. Sluit af met het totaalbeeld in één zin.`),
  S('rekenen', 'Rekenen met controle', 'Ruler', 'Berekeningen uitwerken en narekenen',
    `Doel: een uitkomst waar je op kunt bouwen.\n1. Schrijf op wat gegeven is en wat gevraagd wordt, met eenheden.\n2. Als je code kunt uitvoeren: reken het met een script uit en toon de uitvoer. Anders: laat elke tussenstap zien.\n3. Controleer met een tweede methode of een schatting van de orde van grootte.\n4. Geef het antwoord op een eigen regel, met eenheid en zinvolle afronding.\n5. Noem aannames die het antwoord veranderen als ze niet kloppen.`),
  S('brainstorm', 'Brainstormen', 'Lightbulb', 'Snel veel uiteenlopende ideeën',
    `Doel: breedte eerst, kwaliteit daarna.\n1. Geef tien ideeën van elk één regel, zo verschillend mogelijk, waarvan twee onverwacht of tegendraads.\n2. Oordeel nog niet.\n3. Vraag welke twee of drie de gebruiker wil uitwerken, of kies zelf de drie kansrijkste als daarom gevraagd is.\n4. Werk die uit: wat het is, waarom het werkt, eerste stap, grootste risico.`),
  S('post', 'Social post', 'Briefcase', 'Een post die mensen willen lezen, zonder holle frasen',
    `Doel: een post die gelezen wordt tot het eind.\n1. Bepaal platform, publiek en de ene boodschap. Vraag het als het ontbreekt.\n2. Eerste regel: een concrete observatie of uitkomst, geen aankondiging.\n3. Korte alinea's, één gedachte per alinea, concrete voorbeelden of cijfers die de gebruiker gaf. Verzin geen cijfers of klanten.\n4. Sluit af met één vraag of actie.\n5. Geen hashtags-regen, geen emoji-lijstjes, geen "in de wereld van vandaag". Geef twee varianten: kort en iets langer.`),
];

const M = (mode) => (slug, name, logo, description, url, extra = {}) => ({ slug, name, logo, description, url, mode, ...extra });
const open = M('open'); const login = M('login'); const token = M('token');
const G = 'https://www.googleapis.com/auth/';
const google = (slug, name, logo, description, host, scopes) => ({ slug, name, logo, description, url: `https://${host}.googleapis.com/mcp/v1`, mode: 'google', google: scopes.map((s) => G + s) });

export const SHOP_MCPS = [
  // Google Workspace (Google's own MCP servers)
  google('gmail', 'Gmail', 'g/gmail_2020q4', 'Mail zoeken, lezen, labelen en concepten maken', 'gmailmcp', ['gmail.readonly', 'gmail.compose', 'gmail.modify']),
  google('google-calendar', 'Google Agenda', 'g/calendar_2020q4', 'Afspraken bekijken, plannen en vrije tijd zoeken', 'calendarmcp', ['calendar.calendarlist.readonly', 'calendar.events', 'calendar.events.freebusy']),
  google('google-drive', 'Google Drive', 'g/drive_2020q4', 'Bestanden zoeken en lezen', 'drivemcp', ['drive.readonly', 'drive.file']),
  google('google-docs', 'Google Docs', 'g/docs_2020q4', 'Documenten lezen, maken en bewerken', 'docsmcp', ['documents', 'drive.file']),
  google('google-sheets', 'Google Sheets', 'g/sheets_2020q4', 'Spreadsheets lezen en bijwerken', 'sheetsmcp', ['spreadsheets']),
  google('google-tasks', 'Google Tasks', 'g/tasks', 'Takenlijsten bekijken en bijwerken', 'tasksmcp', ['tasks']),
  google('google-slides', 'Google Slides', 'g/slides_2020q4', 'Presentaties lezen en bijwerken', 'slidesmcp', ['presentations', 'drive.file']),
  google('google-chat', 'Google Chat', 'g/chat_2023q4', 'Berichten zoeken en sturen (alleen Workspace-accounts)', 'chatmcp', ['chat.spaces.readonly', 'chat.messages', 'chat.memberships.readonly', 'chat.users.readstate']),

  // Sign in with your own account
  login('zapier', 'Zapier', 'zapier.com', 'Outlook, Microsoft 365, Slack en 8000 andere apps via je Zapier-account', 'https://mcp.zapier.com/api/v1/connect'),
  login('pipedream', 'Pipedream', 'pipedream.com', 'Outlook, Teams, HubSpot en 3000 andere apps via Pipedream', 'https://mcp.pipedream.net/v2'),
  login('notion', 'Notion', 'notion.so', 'Pagina\'s en databases zoeken, lezen en schrijven', 'https://mcp.notion.com/mcp'),
  login('atlassian', 'Atlassian', 'atlassian.com', 'Jira-issues en Confluence-pagina\'s', 'https://mcp.atlassian.com/v1/mcp'),
  login('linear', 'Linear', 'linear.app', 'Issues, projecten en cycles', 'https://mcp.linear.app/mcp'),
  login('todoist', 'Todoist', 'todoist.com', 'Taken en projecten beheren', 'https://ai.todoist.net/mcp'),
  login('clickup', 'ClickUp', 'clickup.com', 'Taken, lijsten en documenten', 'https://mcp.clickup.com/mcp'),
  login('monday', 'monday.com', 'monday.com', 'Borden, items en updates', 'https://mcp.monday.com/mcp'),
  login('airtable', 'Airtable', 'airtable.com', 'Bases, tabellen en records', 'https://mcp.airtable.com/mcp'),
  login('coda', 'Coda', 'coda.io', 'Documenten en tabellen', 'https://coda.io/apis/mcp'),
  login('miro', 'Miro', 'miro.com', 'Whiteboards lezen en aanvullen', 'https://mcp.miro.com/'),
  login('calcom', 'Cal.com', 'cal.com', 'Afspraken en beschikbaarheid', 'https://mcp.cal.com/mcp'),
  login('granola', 'Granola', 'granola.ai', 'Je vergadernotities doorzoeken', 'https://mcp.granola.ai/mcp'),
  login('fireflies', 'Fireflies', 'fireflies.ai', 'Transcripties en samenvattingen van meetings', 'https://api.fireflies.ai/mcp'),
  login('attio', 'Attio', 'attio.com', 'CRM: personen, bedrijven en deals', 'https://mcp.attio.com/mcp'),
  login('close', 'Close', 'close.com', 'CRM: leads, contacten en activiteiten', 'https://mcp.close.com/mcp'),
  login('stripe', 'Stripe', 'stripe.com', 'Klanten, betalingen en facturen', 'https://mcp.stripe.com'),
  login('paypal', 'PayPal', 'paypal.com', 'Facturen, betalingen en transacties', 'https://mcp.paypal.com/mcp'),
  login('ramp', 'Ramp', 'ramp.com', 'Zakelijke uitgaven en transacties', 'https://ramp-mcp-remote.ramp.com/mcp'),
  login('plaid', 'Plaid', 'plaid.com', 'Plaid-dashboard: integraties en diagnose', 'https://api.dashboard.plaid.com/mcp/'),
  login('sentry', 'Sentry', 'sentry.io', 'Fouten en issues in je apps', 'https://mcp.sentry.dev/mcp'),
  login('posthog', 'PostHog', 'posthog.com', 'Productanalyse, feature flags en experimenten', 'https://mcp.posthog.com/mcp'),
  login('supabase', 'Supabase', 'supabase.com', 'Projecten, databases en logs', 'https://mcp.supabase.com/mcp'),
  login('neon', 'Neon', 'neon.tech', 'Postgres-projecten en branches', 'https://mcp.neon.tech/mcp'),
  login('planetscale', 'PlanetScale', 'planetscale.com', 'Databases, branches en inzichten', 'https://mcp.pscale.dev/mcp/planetscale'),
  login('prisma', 'Prisma', 'prisma.io', 'Prisma Postgres-databases beheren', 'https://mcp.prisma.io/mcp'),
  login('cloudflare-workers', 'Cloudflare Workers', 'cloudflare.com', 'Workers, KV, R2 en D1 beheren', 'https://bindings.mcp.cloudflare.com/mcp'),
  login('cloudflare-observability', 'Cloudflare Logs', 'cloudflare.com', 'Logs en analyses van je Workers', 'https://observability.mcp.cloudflare.com/mcp'),
  login('netlify', 'Netlify', 'netlify.com', 'Sites, deploys en instellingen', 'https://netlify-mcp.netlify.app/mcp'),
  login('buildkite', 'Buildkite', 'buildkite.com', 'Pipelines, builds en logs', 'https://mcp.buildkite.com/mcp'),
  login('jam', 'Jam', 'jam.dev', 'Bugrapporten met opnames en logs', 'https://mcp.jam.dev/mcp'),
  login('webflow', 'Webflow', 'webflow.com', 'Sites, pagina\'s en CMS-items', 'https://mcp.webflow.com/mcp'),
  login('wix', 'Wix', 'wix.com', 'Wix-sites en -winkels beheren', 'https://mcp.wix.com/mcp'),
  login('cloudinary', 'Cloudinary', 'cloudinary.com', 'Afbeeldingen en video\'s beheren', 'https://asset-management.mcp.cloudinary.com/mcp'),
  login('egnyte', 'Egnyte', 'egnyte.com', 'Bedrijfsbestanden zoeken en lezen', 'https://mcp-server.egnyte.com/mcp'),
  login('apify', 'Apify', 'apify.com', 'Webscrapers en automatiseringen draaien', 'https://mcp.apify.com'),
  login('tavily', 'Tavily', 'tavily.com', 'Web zoeken en pagina\'s uitlezen', 'https://mcp.tavily.com/mcp'),
  login('globalping', 'Globalping', 'globalping.io', 'Ping, traceroute en DNS vanaf de hele wereld', 'https://mcp.globalping.dev/mcp'),
  login('thoughtspot', 'ThoughtSpot', 'thoughtspot.com', 'Vragen stellen aan je bedrijfsdata', 'https://agent.thoughtspot.app/mcp'),
  login('stytch', 'Stytch', 'stytch.com', 'Authenticatieprojecten beheren', 'https://mcp.stytch.dev/mcp'),

  // Personal access token
  token('github', 'GitHub', 'github.com', 'Repo\'s, issues, pull requests en code', 'https://api.githubcopilot.com/mcp/', { tokenHint: 'Personal access token (github.com → Settings → Developer settings)' }),

  // No account needed
  open('mslearn', 'Microsoft Learn', 'microsoft.com', 'Officiële Microsoft-documentatie (Azure, 365, .NET)', 'https://learn.microsoft.com/api/mcp'),
  open('aws-knowledge', 'AWS Knowledge', 'aws.amazon.com', 'Officiële AWS-documentatie en best practices', 'https://knowledge-mcp.global.api.aws'),
  open('cloudflare-docs', 'Cloudflare Docs', 'cloudflare.com', 'Zoekt in de Cloudflare-documentatie', 'https://docs.mcp.cloudflare.com/mcp'),
  open('huggingface', 'Hugging Face', 'huggingface.co', 'Zoekt modellen, datasets en spaces', 'https://huggingface.co/mcp'),
  open('deepwiki', 'DeepWiki', 'deepwiki.com', 'Stel vragen over elke publieke GitHub-repo', 'https://mcp.deepwiki.com/mcp'),
  open('context7', 'Context7', 'context7.com', 'Actuele documentatie van duizenden libraries', 'https://mcp.context7.com/mcp'),
  open('gitmcp', 'GitMCP', 'gitmcp.io', 'Leest documentatie en code van GitHub-projecten', 'https://gitmcp.io/docs'),
  open('astro', 'Astro Docs', 'astro.build', 'Zoekt in de Astro-documentatie', 'https://mcp.docs.astro.build/mcp'),
  open('svelte', 'Svelte', 'svelte.dev', 'Svelte- en SvelteKit-documentatie', 'https://mcp.svelte.dev/mcp'),
  open('exa', 'Exa', 'exa.ai', 'Web zoeken en pagina\'s ophalen', 'https://mcp.exa.ai/mcp'),
  open('firecrawl', 'Firecrawl', 'firecrawl.dev', 'Webpagina\'s uitlezen en doorzoeken', 'https://mcp.firecrawl.dev/mcp'),
  open('kiwi', 'Kiwi.com', 'kiwi.com', 'Vluchten zoeken en vergelijken', 'https://mcp.kiwi.com'),
  open('ferryhopper', 'Ferryhopper', 'ferryhopper.com', 'Veerboten zoeken in Europa', 'https://mcp.ferryhopper.com/mcp'),
  open('find-a-domain', 'Find a Domain', 'findadomain.dev', 'Vrije domeinnamen zoeken', 'https://api.findadomain.dev/mcp'),
  open('manifold', 'Manifold', 'manifold.markets', 'Voorspellingsmarkten doorzoeken', 'https://api.manifold.markets/v0/mcp'),
];

export const MCP_GROUPS = [
  { mode: 'google', title: 'Google Workspace', hint: 'Googles eigen MCP-servers. Je logt in met je Google-account.' },
  { mode: 'login', title: 'Inloggen met je account', hint: 'Je logt in bij de dienst zelf; groqbotz krijgt alleen de toegang die je daar goedkeurt.' },
  { mode: 'token', title: 'Met een token', hint: 'Je plakt een persoonlijk toegangstoken van de dienst.' },
  { mode: 'open', title: 'Zonder account', hint: 'Werkt direct.' },
];
