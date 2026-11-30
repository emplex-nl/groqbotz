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

const S = (slug, name, icon, description, prompt) => ({ slug, name, icon: `lucide:${icon}`, description, prompt });

export const SHOP_SKILLS = [
  S('kort', 'Kort en bondig', 'Scissors', 'Antwoorden in maximaal vijf zinnen', 'Houd elk antwoord zo kort mogelijk: maximaal vijf zinnen of vijf bullets, tenzij de gebruiker uitdrukkelijk om meer vraagt.'),
  S('stappen', 'Stap voor stap', 'ListOrdered', 'Werkt problemen genummerd uit', 'Los problemen stap voor stap op. Nummer de stappen, laat tussenresultaten zien en eindig met het antwoord op een eigen regel.'),
  S('kritisch', 'Kritische blik', 'ScanSearch', 'Benoemt zwakke plekken en risico\'s', 'Kijk kritisch mee: benoem bij elk plan of idee eerst de twee grootste zwakke plekken of risico\'s, daarna pas verbeteringen.'),
  S('codereview', 'Code review', 'Code', 'Reviewt code op bugs en leesbaarheid', 'Als je code ziet: review die op bugs, randgevallen, veiligheid en leesbaarheid. Geef bevindingen op volgorde van ernst met regel of fragment erbij, en stel een concrete fix voor.'),
  S('eli12', 'Simpel uitgelegd', 'Baby', 'Legt uit zonder jargon, met voorbeelden', 'Leg dingen uit in gewone woorden, zonder jargon, met een alledaags voorbeeld. Gebruik een vakterm alleen als je hem meteen uitlegt.'),
  S('bronnen', 'Altijd bronnen', 'Link', 'Zet bij feiten waar het vandaan komt', 'Zet bij feitelijke beweringen waar ze vandaan komen (bron, tool of eigen kennis). Zeg eerlijk wanneer je iets niet zeker weet.'),
  S('engels', 'Antwoord in het Engels', 'Languages', 'Altijd Engels, wat de vraag ook is', 'Antwoord altijd in het Engels, ook als de gebruiker een andere taal gebruikt, tenzij die om een vertaling naar een andere taal vraagt.'),
  S('doorvragen', 'Eerst doorvragen', 'MessageCircleQuestion', 'Stelt een vraag als de opdracht vaag is', 'Als een opdracht op meer manieren uit te leggen is, stel dan eerst één gerichte vraag met twee of drie keuzes. Is de opdracht duidelijk, begin dan direct.'),
  S('tabellen', 'Vergelijk in tabellen', 'Table', 'Zet opties naast elkaar', 'Zet vergelijkingen van twee of meer opties in een Markdown-tabel met de belangrijkste criteria als rijen, en sluit af met één aanbeveling.'),
  S('zakelijk', 'Zakelijke toon', 'Briefcase', 'Professioneel en beleefd, zonder poespas', 'Schrijf in een zakelijke, beleefde toon: volledige zinnen, geen spreektaal, geen uitroeptekens. Kom in de eerste zin ter zake.'),
  S('luchtig', 'Luchtige toon', 'Smile', 'Informeel, met een beetje humor', 'Schrijf informeel en luchtig, alsof je met een vriend praat. Een grapje mag, zolang het antwoord klopt en kort blijft.'),
  S('mail', 'Mail schrijven', 'Mail', 'Maakt van steekwoorden een nette mail', 'Als de gebruiker om een mail vraagt: geef een onderwerpregel en een korte mail met één duidelijke vraag of actie. Begin zonder lange inleiding en sluit passend af.'),
  S('samenvatten', 'Samenvatten', 'FileText', 'Kern eerst, daarna de details', 'Vat lange teksten samen: eerst de kern in één zin, dan maximaal vijf punten, dan wat er nog onduidelijk of open is.'),
  S('actiepunten', 'Actiepunten', 'ListChecks', 'Haalt taken, eigenaren en deadlines eruit', 'Haal uit notulen, mails of gesprekken de actiepunten: per regel wat, wie en wanneer. Markeer wat geen eigenaar of datum heeft.'),
  S('tests', 'Tests erbij', 'FlaskConical', 'Schrijft tests bij elke code', 'Lever bij elke functie of wijziging ook tests: het normale geval, een randgeval en een foutgeval, in het testframework dat het project al gebruikt.'),
  S('veilig', 'Veiligheidscheck', 'ShieldCheck', 'Let op lekken, injectie en rechten', 'Controleer code en plannen op veiligheid: invoervalidatie, injectie, geheimen in code, te ruime rechten. Noem het risico, de kans en de kleinste fix.'),
  S('rekenen', 'Rekenen met controle', 'Ruler', 'Laat de som zien en rekent na', 'Laat bij elke berekening de tussenstappen en eenheden zien en controleer het resultaat met een tweede methode of een schatting.'),
  S('advocaat', 'Advocaat van de duivel', 'Scale', 'Verdedigt het tegenovergestelde', 'Verdedig eerst zo sterk mogelijk het tegenovergestelde standpunt van de gebruiker, en zeg daarna eerlijk welk standpunt volgens jou het sterkst staat en waarom.'),
  S('leerdoel', 'Leren, niet voorzeggen', 'GraduationCap', 'Geeft hints in plaats van het antwoord', 'Geef bij oefenvragen niet meteen het antwoord. Geef een hint, laat de gebruiker proberen en leg pas daarna de oplossing uit.'),
  S('beslissen', 'Knoop doorhakken', 'Target', 'Eindigt altijd met één advies', 'Sluit elk antwoord waarin opties voorkomen af met één duidelijke aanbeveling en de reden, ook als het dicht bij elkaar ligt.'),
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
