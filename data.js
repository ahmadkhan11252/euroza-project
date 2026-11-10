window.EUROZA = (function () {
  var requirements = {
    passport: { id: "passport", label: "Passport with at least 18 months of validity left" },
    "english-basic": { id: "english-basic", label: "Basic spoken English for the team you would work with" },
    "english-written": { id: "english-written", label: "Everyday written English for email and short notes" },
    computer: { id: "computer", label: "Comfortable with email and a simple spreadsheet" },
    "experience-office": { id: "experience-office", label: "About a year of office, reception, or admin experience, or equivalent study" },
    "experience-site": { id: "experience-site", label: "Previous building-site experience" },
    hygiene: { id: "hygiene", label: "Willing to follow food-hygiene rules and wear the required clothing" },
    "fitness-stand": { id: "fitness-stand", label: "Able to stand and work on your feet for a full shift" },
    "fitness-lift": { id: "fitness-lift", label: "Able to lift, carry, and repeat physical tasks through a shift" },
    "fitness-outdoor": { id: "fitness-outdoor", label: "Able to do physical outdoor work in the weather of the job" },
    safety: { id: "safety", label: "Willing to follow site safety rules and wear protective equipment" },
    medical: { id: "medical", label: "Willing to take a basic fitness check if an employer asks for one" },
    record: { id: "record", label: "Able to provide a police certificate if the employer or authority asks" },
    "licence-b": { id: "licence-b", label: "A valid category B driving licence" },
    "licence-c": { id: "licence-c", label: "A valid category C driving licence" },
    "licence-ce": { id: "licence-ce", label: "A valid category C+E driving licence" },
    "licence-bc": { id: "licence-bc", label: "A category B licence, or a category C licence if the vehicle needs it" },
    forklift: { id: "forklift", label: "A forklift licence, or a plan to take the training an employer arranges" },
    welding: { id: "welding", label: "A welding certificate for the process the site uses" },
    trade: { id: "trade", label: "Trade experience in this kind of work" },
    "english-spoken": { id: "english-spoken", label: "Good spoken English for guests or a team" }
  };

  var images = {
    office: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80",
    food: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80",
    cleaning: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80",
    manufacturing: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=900&q=80",
    construction: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
    logistics: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80",
    hospitality: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80",
    security: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=80",
    healthcare: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=80",
    agriculture: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80"
  };

  var categoryName = {
    hospitality: "Hospitality",
    construction: "Construction",
    logistics: "Logistics",
    food: "Food service",
    manufacturing: "Manufacturing",
    office: "Office support",
    cleaning: "Cleaning",
    security: "Security",
    healthcare: "Healthcare",
    agriculture: "Agriculture"
  };

  var duties = {
    office: ["Answer calls and keep a clear inbox", "Update files and simple spreadsheets", "Help the team with daily admin"],
    food: ["Prepare ingredients and keep the kitchen stocked", "Wash up and keep surfaces to the hygiene standard", "Support the cook during service"],
    hospitality: ["Clean guest rooms or public areas to the hotel standard", "Replace linen and report anything that needs repair", "Work the rota, including weekends in season"],
    construction: ["Help with site preparation, materials, and clear-up", "Follow the supervisor's instructions on tools and zones", "Wear the required protective equipment all shift"],
    logistics: ["Pick, pack, and move goods through the warehouse", "Check quantities against the list", "Load and unload with the team on shift"],
    manufacturing: ["Work a production step at the pace of the line", "Check the piece in front of you against the standard", "Stop and report anything that looks unsafe"],
    cleaning: ["Clean the assigned rooms or areas to the checklist", "Use the employer's products and equipment", "Work early, late, or weekend shifts when the rota says so"],
    security: ["Watch the entrance, the floor, or the site you are assigned", "Keep a simple log of what you see", "Call the supervisor when something is out of place"],
    healthcare: ["Help with daily routines in a home or a ward", "Follow the care plan the supervisor gives you", "Report changes in how a person is doing"],
    agriculture: ["Plant, pick, or pack as the season requires", "Work outdoors or in a greenhouse for a full shift", "Follow the hygiene and safety rules for that site"]
  };

  var requirementSets = {
    office: ["passport", "english-written", "computer", "experience-office"],
    food: ["passport", "hygiene", "fitness-stand", "english-basic"],
    hospitality: ["passport", "english-basic", "fitness-stand", "record"],
    construction: ["passport", "fitness-outdoor", "safety", "experience-site"],
    logistics: ["passport", "fitness-lift", "english-basic", "safety"],
    manufacturing: ["passport", "fitness-stand", "safety", "medical"],
    cleaning: ["passport", "fitness-lift", "english-basic", "record"],
    security: ["passport", "english-basic", "record", "fitness-stand"],
    healthcare: ["passport", "english-basic", "record", "fitness-stand"],
    agriculture: ["passport", "fitness-outdoor", "english-basic", "safety"]
  };

  var countries = [
    {
      id: "norway",
      name: "Norway",
      flag: "🇳🇴",
      image: "https://images.unsplash.com/photo-1544085311-11a028465b03?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Bergen waterfront, Norway",
      label: "Popular",
      capital: "Oslo",
      currency: "Norwegian krone (NOK)",
      language: "Norwegian. English is common in many workplaces in the larger cities.",
      climate: "Cold winters and mild summers. Coastal cities are wet.",
      hours: "37.5 hours a week is the common full-time week.",
      leave: "25 working days of paid holiday is the statutory minimum.",
      salaryNote: "Some sample roles are shown in euro, around €2,300–€2,600 a month before tax, and some are shown in Norwegian kroner. A real contract can be higher or lower.",
      authority: "Norwegian Directorate of Immigration (UDI)",
      permit: "Work in Norway normally needs a job offer and a residence permit. UDI makes that decision. Euroza does not file it and does not guarantee the outcome.",
      study: "A study stay is a different permit from work. It usually starts with admission, funds, and a place to live, then a decision by UDI. Any job during study follows the student rules, not a full work permit. Euroza does not enrol you and does not decide the permit.",
      lifestyle: "Norway is known for high wages, a short full-time week, and strict rules on safety and fairness at work. Cities such as Oslo and Bergen have international shops and places of worship. Winter darkness and the cost of housing are the parts people most often underestimate.",
      costs: [
        ["Shared room", "Often quoted around NOK 7,000–12,000 a month in the larger cities"],
        ["Groceries", "Often quoted around NOK 3,000–5,000 a month for one person"],
        ["Local transport", "Often quoted around NOK 800–1,200 a month"]
      ]
    },
    {
      id: "germany",
      name: "Germany",
      flag: "🇩🇪",
      image: "https://images.unsplash.com/photo-1554072675-66db59dba46f?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Brandenburg Gate, Berlin, Germany",
      label: "In demand",
      capital: "Berlin",
      currency: "Euro (EUR)",
      language: "German. Some warehouses and hotels work in English. Many offices expect German.",
      climate: "Mild summers and cold winters, colder in the east and south.",
      hours: "40 hours a week is a common full-time contract.",
      leave: "At least 20 working days for a five-day week. Many contracts give more.",
      salaryNote: "Sample roles here are shown around €2,200–€2,400 a month before tax.",
      authority: "The local immigration office (Ausländerbehörde) and the Federal Employment Agency",
      permit: "A job offer is the usual starting point, then a visa or residence permit. The authority decides. Euroza does not guarantee a permit, a visa, or a job.",
      study: "Study and work are different files. A study route usually starts with admission from a recognised institution, then a visa or residence title from the embassy or the local immigration office. Euroza does not file it and does not guarantee it.",
      lifestyle: "Germany has strong worker protections, reliable trains in much of the country, and a large manufacturing and logistics sector. Learning some German makes daily life and most office jobs much easier.",
      costs: [
        ["Shared room", "Often quoted around €450–€800 a month, more in Munich and Hamburg"],
        ["Groceries", "Often quoted around €250–€400 a month for one person"],
        ["Local transport", "Often quoted around €50–€100 a month with a local pass"]
      ]
    },
    {
      id: "france",
      name: "France",
      flag: "🇫🇷",
      image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Paris, France",
      label: "Great lifestyle",
      capital: "Paris",
      currency: "Euro (EUR)",
      language: "French. English is common in some universities and tourist areas.",
      climate: "Mild on the coast, hotter in the south, cold winters inland.",
      hours: "35 hours a week is the legal full-time baseline. Overtime is regulated.",
      leave: "Five weeks of paid leave is the usual legal minimum.",
      salaryNote: "Sample roles here are shown around €1,900–€2,100 a month before tax.",
      authority: "The French consulate, then the prefecture and OFII after arrival",
      permit: "Euroza explains the student visa and the visit visa for France. It does not offer a work visa for France, and it does not decide either visa.",
      study: "A student long-stay visa usually starts with admission, often through the public Campus France path, then the consulate and later the prefecture. Euroza does not enrol anyone.",
      lifestyle: "On this site France is a student and visit destination. Housing in central Paris is expensive. Lyon and other cities are often more realistic on rent. A visit does not give the right to take a job.",
      costs: [
        ["Shared room", "Often quoted around €500–€900 a month, higher in central Paris"],
        ["Groceries", "Often quoted around €250–€400 a month for one person"],
        ["Local transport", "Often quoted around €40–€90 a month"]
      ]
    },
    {
      id: "italy",
      name: "Italy",
      flag: "🇮🇹",
      image: "https://images.unsplash.com/photo-1515542622106-78bda8ba0e5b?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "The Colosseum in Rome, Italy",
      label: "New options",
      capital: "Rome",
      currency: "Euro (EUR)",
      language: "Italian. Some factory and hotel teams use basic English as well.",
      climate: "Hot summers and mild winters in the south. Colder winters in the north.",
      hours: "40 hours a week is a common full-time contract.",
      leave: "At least four weeks of paid leave.",
      salaryNote: "Sample roles here are shown around €2,000–€2,150 a month before tax.",
      authority: "The sportello unico per l'immigrazione and the questura",
      permit: "An Italian work route depends on quotas, the employer, and the police headquarters. Timing is not fixed. Euroza does not control those offices.",
      study: "A study visa is requested at the consulate after a school accepts you. After arrival the local police headquarters records the stay. It is separate from a work permit. Euroza does not decide either.",
      lifestyle: "Work is concentrated in the north for factories and across tourist cities for kitchens and hotels. Public healthcare is available to legal residents. Italian helps with landlords, doctors, and supervisors.",
      costs: [
        ["Shared room", "Often quoted around €350–€650 a month outside the most tourist streets"],
        ["Groceries", "Often quoted around €200–€350 a month for one person"],
        ["Local transport", "Often quoted around €30–€60 a month"]
      ]
    },
    {
      id: "portugal",
      name: "Portugal",
      flag: "🇵🇹",
      image: "https://images.unsplash.com/photo-1585208798174-6cedd86e019a?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "A yellow tram in Lisbon, Portugal",
      label: "",
      capital: "Lisbon",
      currency: "Euro (EUR)",
      language: "Portuguese. Tourism jobs often need some English as well.",
      climate: "Mild winters and warm, dry summers.",
      hours: "40 hours a week is the common full-time limit.",
      leave: "22 working days of paid leave is the usual minimum.",
      salaryNote: "Sample roles here are shown around €1,700–€2,500 a month before tax. Construction samples sit at the top of that range.",
      authority: "AIMA, Portugal's agency for migration",
      permit: "A residence permit for work depends on a real job and AIMA's decision. Euroza does not issue permits.",
      study: "A study residence route goes through the consulate or AIMA after a school admits you. It is not the work permit above. Euroza does not issue it.",
      lifestyle: "Lisbon and Porto are the main job markets people ask about. Housing has become expensive in both. The climate and the food are the reasons many people still choose Portugal.",
      costs: [
        ["Shared room", "Often quoted around €400–€700 a month in Lisbon"],
        ["Groceries", "Often quoted around €200–€350 a month for one person"],
        ["Local transport", "Often quoted around €30–€50 a month"]
      ]
    },
    {
      id: "spain",
      name: "Spain",
      flag: "🇪🇸",
      image: "https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Madrid, Spain",
      label: "",
      capital: "Madrid",
      currency: "Euro (EUR)",
      language: "Spanish. English is useful in tourism, not a substitute for Spanish in most jobs.",
      climate: "Hot, dry summers inland. Milder and wetter in the north.",
      hours: "40 hours a week is the common full-time maximum.",
      leave: "30 calendar days of paid leave is the usual minimum.",
      salaryNote: "Sample roles here are shown around €1,800–€1,950 a month before tax.",
      authority: "The Spanish consulate and the extranjería office",
      permit: "Spain ties most first work permits to an employer and a specific process. The office decides. Euroza does not.",
      study: "A study stay in Spain is separate from a work permit. It usually starts with admission, funds, and health cover, then a decision by the consulate or the extranjería office. Any work during study is limited by the rule in force. Read that rule before you count on a wage. Euroza does not decide the visa.",
      lifestyle: "Madrid, Barcelona, and the coastal cities have hospitality and warehouse work. Afternoons are hot in summer, so outdoor roles need a realistic view of the climate. Public healthcare covers legal residents.",
      costs: [
        ["Shared room", "Often quoted around €400–€750 a month, higher in central Barcelona"],
        ["Groceries", "Often quoted around €200–€350 a month for one person"],
        ["Local transport", "Often quoted around €20–€60 a month"]
      ]
    },
    {
      id: "netherlands",
      name: "Netherlands",
      flag: "🇳🇱",
      image: "https://images.unsplash.com/photo-1534351590666-13e3e96b5017?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Amsterdam canals, the Netherlands",
      label: "Logistics",
      capital: "Amsterdam",
      currency: "Euro (EUR)",
      language: "Dutch. English is widely spoken, and some warehouses work in English.",
      climate: "Mild, wet, and windy, with short winters.",
      hours: "A full-time week is often 36 to 40 hours, depending on the contract.",
      leave: "At least four times your weekly working days. A five-day week means 20 days.",
      salaryNote: "Sample roles here are shown in euro. The range on each role is a planning figure, not an offer.",
      authority: "Immigration and Naturalisation Service (IND)",
      permit: "The employer is usually the sponsor. IND decides on the residence permit. Euroza cannot speed that up or promise it.",
      study: "IND handles study residence and work residence as different permits. Study usually needs a recognised school as sponsor. Euroza is not that sponsor and does not decide the permit.",
      lifestyle: "The Netherlands is flat, well connected by train and bicycle, and strict about contracts and payslips. Housing is the hard part, especially near Amsterdam and Rotterdam.",
      costs: [
        ["Shared room", "Often quoted around €600–€1,000 a month"],
        ["Groceries", "Often quoted around €250–€400 a month for one person"],
        ["Local transport", "Often quoted around €80–€120 a month, or a bicycle instead"]
      ]
    },
    {
      id: "sweden",
      name: "Sweden",
      flag: "🇸🇪",
      image: "https://images.unsplash.com/photo-1509356843151-3e7d96241e11?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Stockholm, Sweden",
      label: "Nordic",
      capital: "Stockholm",
      currency: "Swedish krona (SEK)",
      language: "Swedish. English is widely used, and free Swedish classes exist for many residents.",
      climate: "Cold, dark winters and bright summers.",
      hours: "40 hours a week is the common full-time week.",
      leave: "25 days of paid leave is the statutory minimum.",
      salaryNote: "Some sample roles are shown in euro and some in Swedish kronor. The figure on each role is a planning range, not an offer.",
      authority: "Swedish Migration Agency (Migrationsverket)",
      permit: "A Swedish work permit needs an offer that meets Swedish pay and insurance rules. Migrationsverket decides. Euroza does not.",
      study: "Migrationsverket decides student residence permits and work permits separately. A study application usually needs admission and enough funds. Euroza does not file it.",
      lifestyle: "Sweden ranks high on safety and worker protection. Unions are part of normal working life. Winter and the wait for a personal identity number are the practical hurdles after arrival.",
      costs: [
        ["Shared room", "Often quoted around SEK 5,000–9,000 a month"],
        ["Groceries", "Often quoted around SEK 3,000–4,500 a month for one person"],
        ["Local transport", "Often quoted around SEK 600–1,000 a month"]
      ]
    },
    {
      id: "poland",
      name: "Poland",
      flag: "🇵🇱",
      image: "https://images.unsplash.com/photo-1519197924294-4ba991a11128?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Warsaw, Poland",
      label: "Lower cost",
      capital: "Warsaw",
      currency: "Polish złoty (PLN)",
      language: "Polish. Some factories use a mix of Polish, English, and other languages on the line.",
      climate: "Warm summers and cold, snowy winters.",
      hours: "40 hours a week is the standard full-time week.",
      leave: "20 or 26 working days, depending on how long you have been employed.",
      salaryNote: "Some sample roles are shown in euro and some in Polish zloty. Living costs are often lower than in Norway or the Netherlands. The figure on each role is a planning range, not an offer.",
      authority: "The voivodeship office, and the Polish consulate for the visa",
      permit: "Poland uses work permits and, for some nationalities, a declaration from the employer. The office decides. Euroza does not guarantee a visa.",
      study: "A study visa and a work permit are different decisions, usually involving the consulate and the voivodeship office. Admission comes first for study. Euroza does not guarantee either outcome.",
      lifestyle: "Warsaw and the industrial cities around it have factory and warehouse work. Rent is lower than in Western Europe. Polish is important outside the workplace.",
      costs: [
        ["Shared room", "Often quoted around PLN 1,200–2,200 a month"],
        ["Groceries", "Often quoted around PLN 800–1,400 a month for one person"],
        ["Local transport", "Often quoted around PLN 100–200 a month"]
      ]
    },
    {
      id: "austria",
      name: "Austria",
      flag: "🇦🇹",
      image: "https://images.unsplash.com/photo-1609856878074-cf31e21ccb6b?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "The Hofburg in Vienna, Austria",
      label: "",
      capital: "Vienna",
      currency: "Euro (EUR)",
      language: "German. Vienna has international hotels, but daily life is in German.",
      climate: "Warm summers and cold, alpine winters.",
      hours: "40 hours a week is a common full-time contract.",
      leave: "Five weeks of paid leave is the legal minimum.",
      salaryNote: "Sample roles here are shown around €1,900–€2,200 a month before tax.",
      authority: "The provincial immigration office. In Vienna that is MA 35.",
      permit: "Austria has several work-residence routes, and most need an employer. The authority decides. Euroza does not issue Red-White-Red Cards or any other permit.",
      study: "A study residence title and a work residence title are different. Study usually starts with admission and a consulate or provincial-office decision, including MA 35 in Vienna. Euroza does not issue either title.",
      lifestyle: "Vienna is regularly ranked among the most liveable cities, with strong public transport and public healthcare for insured residents. Mountain regions add seasonal hotel and building work.",
      costs: [
        ["Shared room", "Often quoted around €450–€750 a month"],
        ["Groceries", "Often quoted around €250–€400 a month for one person"],
        ["Local transport", "Often quoted around €50–€70 a month in Vienna"]
      ]
    },
    {
      id: "belgium",
      name: "Belgium",
      flag: "🇧🇪",
      image: "https://images.unsplash.com/photo-1491557345352-5929e343eb89?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Dinant on the river, Belgium",
      label: "",
      capital: "Brussels",
      currency: "Euro (EUR)",
      language: "Dutch, French, and German, depending on the region. Brussels uses both Dutch and French.",
      climate: "Mild, cloudy, and rainy.",
      hours: "38 hours a week is a common full-time week.",
      leave: "20 working days is the statutory minimum, plus public holidays.",
      salaryNote: "Sample roles here are shown around €2,050–€2,200 a month before tax.",
      authority: "The Belgian Immigration Office, with the region involved in the work permit",
      permit: "Belgium splits the work authorisation and the visa. The region and the Immigration Office both have a say. Euroza does not decide either one.",
      study: "A student visa and a work authorisation are separate. The Immigration Office handles the stay, and a region may handle the work side. Euroza decides neither.",
      lifestyle: "Antwerp is a major port and logistics city. Brussels is more administrative and hospitality. The country is small, so weekend travel by train is easy. Language changes as soon as you cross a regional border.",
      costs: [
        ["Shared room", "Often quoted around €500–€800 a month"],
        ["Groceries", "Often quoted around €250–€400 a month for one person"],
        ["Local transport", "Often quoted around €50–€80 a month"]
      ]
    },
    {
      id: "ireland",
      name: "Ireland",
      flag: "🇮🇪",
      image: "https://images.unsplash.com/photo-1549918864-48ac978761a4?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Dublin, Ireland",
      label: "English",
      capital: "Dublin",
      currency: "Euro (EUR)",
      language: "English. Irish is also an official language.",
      climate: "Mild and wet all year, with little snow in the cities.",
      hours: "39 hours a week is a common full-time contract.",
      leave: "Four working weeks of paid annual leave.",
      salaryNote: "Sample roles here are shown around €2,300–€2,600 a month before tax. Rent in Dublin takes a large share of that.",
      authority: "The Department of Enterprise, Trade and Employment for employment permits",
      permit: "Ireland is not in Schengen. An employment permit is a separate step from permission to enter. The department decides. Euroza does not.",
      study: "Ireland treats study permission and employment permits as different decisions. Employment permits sit with the Department of Enterprise, Trade and Employment. Study permission sits with Irish immigration. Euroza decides neither.",
      lifestyle: "English is the working language, which is why many people look at Ireland first. Housing, especially in Dublin, is the main pressure. Cork and other cities are part of the same job market for hotels and sites.",
      costs: [
        ["Shared room", "Often quoted around €700–€1,200 a month in Dublin"],
        ["Groceries", "Often quoted around €250–€450 a month for one person"],
        ["Local transport", "Often quoted around €80–€130 a month"]
      ]
    },
    {
      id: "denmark",
      name: "Denmark",
      flag: "🇩🇰",
      image: "https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Nyhavn in Copenhagen, Denmark",
      label: "Nordic",
      capital: "Copenhagen",
      currency: "Danish krone (DKK)",
      language: "Danish. English is widely spoken, and Danish classes are available to many residents.",
      climate: "Cool, windy, and changeable, with dark winters.",
      hours: "37 hours a week is the common full-time week.",
      leave: "Five weeks of paid holiday.",
      salaryNote: "Sample roles here are shown around €2,800–€2,900 a month before tax. Tax and rent are both high.",
      authority: "SIRI, the Danish Agency for International Recruitment and Integration",
      permit: "Danish work schemes need a qualifying job and SIRI's approval. Euroza does not grant schemes or residence cards.",
      study: "SIRI handles several study and work schemes, and they are not interchangeable. A study stay usually needs admission and funds before SIRI decides. Euroza does not grant a scheme or a residence card.",
      lifestyle: "Denmark has a short working week, strong unions, and excellent cycling in the cities. Copenhagen is expensive. Aarhus has manufacturing and a slightly wider housing market.",
      costs: [
        ["Shared room", "Often quoted around DKK 5,000–8,000 a month"],
        ["Groceries", "Often quoted around DKK 2,500–4,000 a month for one person"],
        ["Local transport", "Often quoted around DKK 400–700 a month, or a bicycle"]
      ]
    },
    {
      id: "malta",
      name: "Malta",
      flag: "🇲🇹",
      image: "https://images.unsplash.com/photo-1546638004-a1ec1e8f1494?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Valletta and the sea, Malta",
      label: "Island",
      capital: "Valletta",
      currency: "Euro (EUR)",
      language: "Maltese and English. English is used in a lot of workplaces.",
      climate: "Hot, dry summers and mild winters.",
      hours: "40 hours a week is the common full-time week.",
      leave: "Holiday is set by the contract and Maltese employment rules. Read the contract.",
      salaryNote: "Sample roles on this page show a monthly range in euro. That range is for planning. It is not an offer and it is before tax.",
      authority: "Identity Malta",
      permit: "A Maltese work permit is decided by Identity Malta after an employer is involved. Euroza does not file the permit and does not decide it.",
      study: "A study stay is a different decision from a work permit. Identity Malta publishes the current rule. Euroza does not enrol you.",
      lifestyle: "Malta is a small island with tourism, shipping, and manufacturing. Housing is tight in the busier towns. Grand Harbour is the usual place people mean when they talk about ship repair.",
      costs: [
        ["Shared room", "Ask for a current local listing. Euroza does not quote rent."],
        ["Groceries", "Plan from a current shop receipt, not from this page."],
        ["Local transport", "Check the bus operator's own ticket price."]
      ]
    },
    {
      id: "romania",
      name: "Romania",
      flag: "🇷🇴",
      image: "https://images.unsplash.com/photo-1584646098378-0874589d76b1?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "A historic street in Bucharest, Romania",
      label: "EU",
      capital: "Bucharest",
      currency: "Romanian leu (RON)",
      language: "Romanian. English is useful in larger cities and is not guaranteed at work.",
      climate: "Hot summers and cold winters, with snow inland.",
      hours: "40 hours a week is the common full-time week.",
      leave: "Holiday is set by the contract and Romanian employment rules. Read the contract.",
      salaryNote: "No monthly pay figure was supplied for the Romania samples. A blank wage is not a wage. Ask the employer for the contract figure.",
      authority: "Inspectoratul General pentru Imigrări",
      permit: "A Romanian work permit is decided by the immigration inspectorate, usually with an employer. Euroza does not file it and does not decide it.",
      study: "A study stay is a different decision from a work permit. The inspectorate publishes the current rule. Euroza does not enrol you.",
      lifestyle: "Romania is in the EU. Bucharest is the largest job market. Other samples on this page use Cluj-Napoca, Timișoara, Constanța, Brașov, and Iași as example cities, not as promised postings.",
      costs: [
        ["Shared room", "Ask for a current local listing. Euroza does not quote rent."],
        ["Groceries", "Plan from a current shop receipt, not from this page."],
        ["Local transport", "Check the city's own ticket price."]
      ]
    },
    {
      id: "czechia",
      name: "Czech Republic",
      flag: "🇨🇿",
      image: "https://images.unsplash.com/photo-1541849546-216549ae216d?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Prague rooftops, Czech Republic",
      label: "EU",
      capital: "Prague",
      currency: "Czech koruna (CZK)",
      language: "Czech. English is common in Prague and less so on many sites.",
      climate: "Warm summers and cold winters.",
      hours: "40 hours a week is the common full-time week.",
      leave: "Holiday is set by the contract and Czech employment rules. Read the contract.",
      salaryNote: "No sample wage is stored for Czechia on this page. A work permit note is not a job offer.",
      authority: "Ministry of the Interior",
      permit: "A Czech work permit is decided by the Ministry of the Interior, usually with an employer. Euroza does not file it and does not decide it.",
      study: "A study stay was not part of the notes stored for Czechia. Where a study route exists, the Ministry of the Interior decides it. Euroza does not enrol you.",
      lifestyle: "The Czech Republic is in the EU. Prague is the capital. This page stores the work-permit route. It does not store sample roles yet.",
      costs: [
        ["Shared room", "Ask for a current local listing. Euroza does not quote rent."],
        ["Groceries", "Plan from a current shop receipt, not from this page."],
        ["Local transport", "Check the city's own ticket price."]
      ]
    },
    {
      id: "greece",
      name: "Greece",
      flag: "🇬🇷",
      image: "https://images.unsplash.com/photo-1555993539-1732b0258235?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "The Acropolis in Athens, Greece",
      label: "EU",
      capital: "Athens",
      currency: "Euro (EUR)",
      language: "Greek. English is common in tourism and less so on many sites.",
      climate: "Hot, dry summers and mild winters.",
      hours: "40 hours a week is the common full-time week.",
      leave: "Holiday is set by the contract and Greek employment rules. Read the contract.",
      salaryNote: "No sample wage is stored for Greece on this page. A work-permit note is not a job offer.",
      authority: "Ministry of Migration and Asylum",
      permit: "A Greek work permit is decided by the Ministry of Migration and Asylum, usually with an employer. Euroza does not file it and does not decide it.",
      study: "A study stay was not part of the notes stored for Greece. Where a study route exists, the ministry decides it. Euroza does not enrol you.",
      lifestyle: "Greece is in the EU. Athens is the capital. This page stores the work-permit route. It does not store sample roles yet.",
      costs: [
        ["Shared room", "Ask for a current local listing. Euroza does not quote rent."],
        ["Groceries", "Plan from a current shop receipt, not from this page."],
        ["Local transport", "Check the city's own ticket price."]
      ]
    },
    {
      id: "serbia",
      name: "Serbia",
      flag: "🇷🇸",
      image: "https://images.unsplash.com/photo-1665397323958-909c64f2e306?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "The rivers at Belgrade, seen from Kalemegdan",
      label: "Outside the EU",
      capital: "Belgrade",
      currency: "Serbian dinar (RSD)",
      language: "Serbian. English is useful in Belgrade and is not guaranteed at work.",
      climate: "Hot summers and cold winters.",
      hours: "40 hours a week is the common full-time week.",
      leave: "Holiday is set by the contract and Serbian employment rules. Read the contract.",
      salaryNote: "No sample wage is stored for Serbia on this page. A work-permit note is not a job offer.",
      authority: "Ministry of the Interior",
      permit: "Serbia is not in the European Union. A Serbian work permit is decided by the Ministry of the Interior, usually with an employer. Euroza does not file it and does not decide it.",
      study: "A study stay was not part of the notes stored for Serbia. Where a study route exists, the ministry decides it. Euroza does not enrol you.",
      lifestyle: "Belgrade is the capital and the largest job market. This page stores the work-permit route. It does not store sample roles yet.",
      costs: [
        ["Shared room", "Ask for a current local listing. Euroza does not quote rent."],
        ["Groceries", "Plan from a current shop receipt, not from this page."],
        ["Local transport", "Check the city's own ticket price."]
      ]
    },
    {
      id: "switzerland",
      name: "Switzerland",
      flag: "🇨🇭",
      image: "https://images.unsplash.com/photo-1527668752968-14dc70a27c95?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "An alpine lake in Switzerland",
      label: "Visit",
      capital: "Bern",
      currency: "Swiss franc (CHF)",
      language: "German, French, Italian, and Romansh, depending on the canton.",
      climate: "Cold winters in the mountains and milder weather in the low cities.",
      hours: "A full-time week is set by the contract. This page does not store a work role.",
      leave: "Holiday is set by the contract and Swiss employment rules, if a contract exists.",
      salaryNote: "No sample wage is stored for Switzerland. The route on this page is a visit, not a job.",
      authority: "State Secretariat for Migration (SEM)",
      permit: "Switzerland is not in the European Union. A work permit, where one is possible, is decided by the State Secretariat for Migration and the canton. Euroza does not file it and does not decide it. The route stored here is a visit.",
      study: "A study stay was not part of the notes stored for Switzerland. Admission and a visa are separate. Euroza does not enrol you.",
      lifestyle: "Switzerland is expensive, and a visit does not give the right to work. Bern is the capital. Zurich, Geneva, and Basel are the larger cities.",
      costs: [
        ["Shared room", "Ask for a current local listing. Euroza does not quote rent."],
        ["Groceries", "Plan from a current shop receipt, not from this page."],
        ["Local transport", "Check the rail and city ticket prices yourself."]
      ]
    }
  ];

  function job(fields) {
    return {
      hours: "40 hours a week",
      contract: "Full time",
      accommodation: "Not included",
      flight: "Not included",
      image: images[fields.category],
      requirements: fields.requirements || requirementSets[fields.category],
      duties: fields.duties || duties[fields.category],
      type: fields.type || "Full time",
      route: fields.route || "",
      categoryLabel: categoryName[fields.category],
      id: fields.id,
      title: fields.title,
      country: fields.country,
      city: fields.city,
      category: fields.category,
      salary: fields.salary,
      about: fields.about
    };
  }

  var jobs = [
    job({ id: "cleaning-oslo", title: "Cleaning Staff", country: "norway", city: "Oslo", category: "cleaning", type: "Contract", salary: "€2,300", about: "Sample cleaning role in Oslo. Commercial and residential shifts. Not a verified vacancy." }),
    job({ id: "warehouse-bergen", title: "Warehouse Associate", country: "norway", city: "Bergen", category: "logistics", salary: "€2,600", about: "Sample warehouse role in Bergen. Pick, pack, and shift work. Not a verified vacancy." }),
    job({ id: "office-assistant-berlin", title: "Office Assistant", country: "germany", city: "Berlin", category: "office", salary: "€2,400", about: "Sample office role in Berlin. Calls, files, and everyday admin. Not a verified vacancy." }),
    job({ id: "production-hamburg", title: "Production Worker", country: "germany", city: "Hamburg", category: "manufacturing", salary: "€2,200", about: "Sample production role in Hamburg. Line work in a factory setting. Not a verified vacancy." }),
    job({ id: "kitchen-assistant-paris", title: "Kitchen Assistant", country: "france", city: "Paris", category: "food", salary: "€2,100", about: "Sample kitchen role in Paris. Prep, wash-up, and service support. Not a verified vacancy." }),
    job({ id: "housekeeper-lyon", title: "Hotel Housekeeper", country: "france", city: "Lyon", category: "hospitality", salary: "€1,900", about: "Sample housekeeping role in Lyon. Rooms and public areas. Not a verified vacancy." }),
    job({ id: "production-milan", title: "Production Worker", country: "italy", city: "Milan", category: "manufacturing", salary: "€2,000", about: "Sample production role in Milan. Repetitive line work. Not a verified vacancy." }),
    job({ id: "construction-rome", title: "Construction Worker", country: "italy", city: "Rome", category: "construction", type: "Contract", salary: "€2,150", about: "Sample site role in Rome. Preparation, materials, and clear-up. Not a verified vacancy." }),
    job({ id: "construction-lisbon", title: "Construction Worker", country: "portugal", city: "Lisbon", category: "construction", type: "Contract", salary: "€2,500", about: "Sample site role in Lisbon. Physical outdoor work. Not a verified vacancy." }),
    job({ id: "kitchen-porto", title: "Kitchen Assistant", country: "portugal", city: "Porto", category: "food", salary: "€1,700", about: "Sample kitchen role in Porto. Prep and hygiene. Not a verified vacancy." }),
    job({ id: "warehouse-madrid", title: "Warehouse Associate", country: "spain", city: "Madrid", category: "logistics", salary: "€1,950", about: "Sample warehouse role in Madrid. Picking, packing, and loading. Not a verified vacancy." }),
    job({ id: "housekeeper-barcelona", title: "Hotel Housekeeper", country: "spain", city: "Barcelona", category: "hospitality", salary: "€1,800", about: "Sample housekeeping role in Barcelona. Rooms on a hotel rota. Not a verified vacancy." }),
    job({ id: "warehouse-rotterdam", title: "Warehouse Associate", country: "netherlands", city: "Rotterdam", category: "logistics", salary: "€2,300", about: "Sample warehouse role in Rotterdam, near the port. Not a verified vacancy." }),
    job({ id: "kitchen-amsterdam", title: "Kitchen Assistant", country: "netherlands", city: "Amsterdam", category: "food", salary: "€2,150", about: "Sample kitchen role in Amsterdam. Prep and service support. Not a verified vacancy." }),
    job({ id: "construction-stockholm", title: "Construction Worker", country: "sweden", city: "Stockholm", category: "construction", type: "Contract", salary: "€2,700", about: "Sample site role in Stockholm. Outdoor physical work. Not a verified vacancy." }),
    job({ id: "cleaning-gothenburg", title: "Cleaning Staff", country: "sweden", city: "Gothenburg", category: "cleaning", salary: "€2,200", about: "Sample cleaning role in Gothenburg. Early and late shifts. Not a verified vacancy." }),
    job({ id: "production-warsaw", title: "Production Worker", country: "poland", city: "Warsaw", category: "manufacturing", salary: "€1,300", about: "Sample production role in Warsaw. Line work. Not a verified vacancy." }),
    job({ id: "warehouse-krakow", title: "Warehouse Associate", country: "poland", city: "Krakow", category: "logistics", salary: "€1,200", about: "Sample warehouse role in Krakow. Pick and pack. Not a verified vacancy." }),
    job({ id: "housekeeper-vienna", title: "Hotel Housekeeper", country: "austria", city: "Vienna", category: "hospitality", salary: "€1,900", about: "Sample housekeeping role in Vienna. Hotel rota, including weekends. Not a verified vacancy." }),
    job({ id: "office-vienna", title: "Office Assistant", country: "austria", city: "Vienna", category: "office", salary: "€2,200", about: "Sample office role in Vienna. Email, files, and reception cover. Not a verified vacancy." }),
    job({ id: "warehouse-antwerp", title: "Warehouse Associate", country: "belgium", city: "Antwerp", category: "logistics", salary: "€2,200", about: "Sample warehouse role in Antwerp. Port-related goods handling. Not a verified vacancy." }),
    job({ id: "kitchen-brussels", title: "Kitchen Assistant", country: "belgium", city: "Brussels", category: "food", salary: "€2,050", about: "Sample kitchen role in Brussels. Prep and wash-up. Not a verified vacancy." }),
    job({ id: "housekeeper-dublin", title: "Hotel Housekeeper", country: "ireland", city: "Dublin", category: "hospitality", salary: "€2,300", about: "Sample housekeeping role in Dublin. English-speaking workplace. Not a verified vacancy." }),
    job({ id: "construction-cork", title: "Construction Worker", country: "ireland", city: "Cork", category: "construction", type: "Contract", salary: "€2,600", about: "Sample site role in Cork. Physical outdoor work. Not a verified vacancy." }),
    job({ id: "cleaning-copenhagen", title: "Cleaning Staff", country: "denmark", city: "Copenhagen", category: "cleaning", salary: "€2,800", about: "Sample cleaning role in Copenhagen. Checklist-based shifts. Not a verified vacancy." }),
    job({ id: "production-aarhus", title: "Production Worker", country: "denmark", city: "Aarhus", category: "manufacturing", salary: "€2,900", about: "Sample production role in Aarhus. Line work in a factory. Not a verified vacancy." }),
    job({ id: "security-oslo", title: "Security Guard", country: "norway", city: "Oslo", category: "security", salary: "€2,700", about: "Sample security role in Oslo. Entrances, floors, and a written log. Not a verified vacancy." }),
    job({ id: "care-bergen", title: "Care Worker", country: "norway", city: "Bergen", category: "healthcare", salary: "€2,500", about: "Sample care role in Bergen. Daily routines in a home or a ward. Not a verified vacancy." }),
    job({ id: "waiter-stavanger", title: "Waiter / Waitress", country: "norway", city: "Stavanger", category: "food", salary: "€2,400", about: "Sample front-of-house role in Stavanger. Tables, orders, and clearing. Not a verified vacancy." }),
    job({ id: "forklift-hamburg", title: "Forklift Operator", country: "germany", city: "Hamburg", category: "logistics", salary: "€2,300", about: "Sample forklift role in Hamburg. Moving pallets in a warehouse. Not a verified vacancy." }),
    job({ id: "care-munich", title: "Care Worker", country: "germany", city: "Munich", category: "healthcare", salary: "€2,200", about: "Sample care role in Munich. Support with daily living. Not a verified vacancy." }),
    job({ id: "delivery-cologne", title: "Delivery Driver", country: "germany", city: "Cologne", category: "logistics", salary: "€2,100", about: "Sample delivery role in Cologne. Short routes and a valid licence. Not a verified vacancy." }),
    job({ id: "security-paris", title: "Security Officer", country: "france", city: "Paris", category: "security", salary: "€2,000", about: "Sample security role in Paris. A site, a shop floor, or a hotel entrance. Not a verified vacancy." }),
    job({ id: "packaging-lyon", title: "Packaging Worker", country: "france", city: "Lyon", category: "manufacturing", salary: "€1,950", about: "Sample packaging role in Lyon. Packing finished goods on a line. Not a verified vacancy." }),
    job({ id: "waiter-marseille", title: "Waiter / Waitress", country: "france", city: "Marseille", category: "food", salary: "€1,850", about: "Sample restaurant role in Marseille. Service and clearing. Not a verified vacancy." }),
    job({ id: "steel-milan", title: "Steel Fixer", country: "italy", city: "Milan", category: "construction", type: "Contract", salary: "€2,100", about: "Sample steel-fixing role in Milan. Cutting, bending, and tying bars. Not a verified vacancy." }),
    job({ id: "cleaning-rome", title: "Cleaning Operative", country: "italy", city: "Rome", category: "cleaning", salary: "€1,700", about: "Sample cleaning role in Rome. Offices, hotels, or public rooms. Not a verified vacancy." }),
    job({ id: "driver-turin", title: "Delivery Driver", country: "italy", city: "Turin", category: "logistics", salary: "€1,900", about: "Sample delivery role in Turin. Local drops and a driving licence. Not a verified vacancy." }),
    job({ id: "housekeeper-lisbon", title: "Hotel Housekeeper", country: "portugal", city: "Lisbon", category: "hospitality", salary: "€1,800", about: "Sample housekeeping role in Lisbon. Rooms and linen on a hotel rota. Not a verified vacancy." }),
    job({ id: "factory-porto", title: "Factory Assembly Worker", country: "portugal", city: "Porto", category: "manufacturing", salary: "€1,650", about: "Sample assembly role in Porto. One step on a production line. Not a verified vacancy." }),
    job({ id: "painter-faro", title: "Painter and Decorator", country: "portugal", city: "Faro", category: "construction", type: "Contract", salary: "€1,900", about: "Sample decorating role in Faro. Preparation and paint on a site. Not a verified vacancy." }),
    job({ id: "waiter-madrid", title: "Waiter / Waitress", country: "spain", city: "Madrid", category: "food", salary: "€1,700", about: "Sample service role in Madrid. Tables in a restaurant or a hotel. Not a verified vacancy." }),
    job({ id: "care-barcelona", title: "Care Worker", country: "spain", city: "Barcelona", category: "healthcare", salary: "€1,750", about: "Sample care role in Barcelona. Daily support in a residence. Not a verified vacancy." }),
    job({ id: "forklift-valencia", title: "Forklift Operator", country: "spain", city: "Valencia", category: "logistics", salary: "€1,850", about: "Sample forklift role in Valencia. Pallets in a warehouse. Not a verified vacancy." }),
    job({ id: "greenhouse-rotterdam", title: "Greenhouse Worker", country: "netherlands", city: "Rotterdam", category: "agriculture", salary: "€2,100", about: "Sample greenhouse role near Rotterdam. Planting, picking, and packing. Not a verified vacancy." }),
    job({ id: "truck-amsterdam", title: "Truck Driver", country: "netherlands", city: "Amsterdam", category: "logistics", salary: "€2,400", about: "Sample driving role based in Amsterdam. A heavy-vehicle licence is the usual starting point. Not a verified vacancy." }),
    job({ id: "cleaning-hague", title: "Cleaning Operative", country: "netherlands", city: "The Hague", category: "cleaning", salary: "€2,000", about: "Sample cleaning role in The Hague. Offices and public buildings. Not a verified vacancy." }),
    job({ id: "welder-stockholm", title: "Metalworker / Welder", country: "sweden", city: "Stockholm", category: "manufacturing", salary: "€2,800", about: "Sample welding role in Stockholm. Trade experience is the usual ask. Not a verified vacancy." }),
    job({ id: "care-gothenburg", title: "Care Worker", country: "sweden", city: "Gothenburg", category: "healthcare", salary: "€2,400", about: "Sample care role in Gothenburg. Daily living support. Not a verified vacancy." }),
    job({ id: "picker-malmo", title: "Warehouse Picker", country: "sweden", city: "Malmo", category: "logistics", salary: "€2,300", about: "Sample picking role in Malmo. Lists, carts, and packing. Not a verified vacancy." }),
    job({ id: "packaging-warsaw", title: "Packaging Operative", country: "poland", city: "Warsaw", category: "manufacturing", salary: "€1,250", about: "Sample packaging role in Warsaw. Finished goods on a line. Not a verified vacancy." }),
    job({ id: "driver-krakow", title: "Delivery Driver", country: "poland", city: "Krakow", category: "logistics", salary: "€1,300", about: "Sample delivery role in Krakow. Local routes. Not a verified vacancy." }),
    job({ id: "kitchen-gdansk", title: "Kitchen Staff", country: "poland", city: "Gdansk", category: "food", salary: "€1,150", about: "Sample kitchen role in Gdansk. Prep, wash-up, and stock. Not a verified vacancy." }),
    job({ id: "security-vienna", title: "Security Guard", country: "austria", city: "Vienna", category: "security", salary: "€2,100", about: "Sample security role in Vienna. A building entrance or a shop floor. Not a verified vacancy." }),
    job({ id: "factory-graz", title: "Factory Worker", country: "austria", city: "Graz", category: "manufacturing", salary: "€2,000", about: "Sample factory role in Graz. One step on a line. Not a verified vacancy." }),
    job({ id: "labourer-salzburg", title: "Construction Labourer", country: "austria", city: "Salzburg", category: "construction", type: "Contract", salary: "€2,150", about: "Sample site role in Salzburg. Materials, preparation, and clear-up. Not a verified vacancy." }),
    job({ id: "food-antwerp", title: "Food Processing Worker", country: "belgium", city: "Antwerp", category: "manufacturing", salary: "€2,100", about: "Sample food-processing role in Antwerp. Packing and hygiene checks. Not a verified vacancy." }),
    job({ id: "plumber-brussels", title: "Plumber", country: "belgium", city: "Brussels", category: "construction", salary: "€2,300", about: "Sample plumbing role in Brussels. Trade experience is the usual ask. Not a verified vacancy." }),
    job({ id: "cleaning-ghent", title: "Cleaning Operative", country: "belgium", city: "Ghent", category: "cleaning", salary: "€1,950", about: "Sample cleaning role in Ghent. Offices and shared spaces. Not a verified vacancy." }),
    job({ id: "care-dublin", title: "Care Worker", country: "ireland", city: "Dublin", category: "healthcare", salary: "€2,400", about: "Sample care role in Dublin. Daily support in a residence. Not a verified vacancy." }),
    job({ id: "warehouse-cork", title: "Warehouse Operative", country: "ireland", city: "Cork", category: "logistics", salary: "€2,200", about: "Sample warehouse role in Cork. Picking, packing, and loading. Not a verified vacancy." }),
    job({ id: "kitchen-galway", title: "Kitchen Assistant", country: "ireland", city: "Galway", category: "food", salary: "€2,050", about: "Sample kitchen role in Galway. Prep and wash-up. Not a verified vacancy." }),
    job({ id: "security-copenhagen", title: "Security Officer", country: "denmark", city: "Copenhagen", category: "security", salary: "€2,700", about: "Sample security role in Copenhagen. A site or a public building. Not a verified vacancy." }),
    job({ id: "warehouse-odense", title: "Warehouse Operative", country: "denmark", city: "Odense", category: "logistics", salary: "€2,600", about: "Sample warehouse role in Odense. Goods in and goods out. Not a verified vacancy." }),
    job({ id: "malta-factory", title: "Factory Production Worker", country: "malta", city: "Marsa", category: "manufacturing", salary: "€1,150–1,500", about: "Sample production role in Malta: assembly, quality checks, and packing in pharmaceutical, electronics, or food plants. Indoor work. Not a vacancy you can accept today.", duties: ["Assemble parts on a production line", "Check quality and pack finished goods", "Follow the plant's hygiene and safety rules"] }),
    job({ id: "malta-ship", title: "Ship Repair Technician", country: "malta", city: "Grand Harbour", category: "manufacturing", salary: "€1,500–2,200", requirements: ["passport", "trade", "safety", "fitness-lift"], about: "Sample ship-repair role around Grand Harbour: welding, fitting, and dry-dock work. Trade experience is the usual ask. Not a vacancy you can accept today.", duties: ["Repair and fit parts on a vessel or in dry dock", "Weld or fabricate to the yard's procedure", "Follow the yard's height and hot-work rules"] }),
    job({ id: "malta-security", title: "Security Guard", country: "malta", city: "St Julian's", category: "security", salary: "€1,150–1,500", requirements: ["passport", "record", "english-spoken", "fitness-stand"], about: "Sample security role in hotels, shops, sites, or gaming venues. A Maltese security licence, where the law requires one, is issued in Malta. Euroza does not issue it. Not a vacancy you can accept today.", duties: ["Watch an entrance, a floor, or a site", "Report incidents in the site's own log", "Meet the local licence rule before working, where one applies"] }),
    job({ id: "malta-care", title: "Care Worker", country: "malta", city: "Sliema", category: "healthcare", salary: "€1,300–1,700", about: "Sample care role in a residential home or a private facility: personal care, mobility, and daily living. Not a vacancy you can accept today.", duties: ["Help with washing, dressing, and meals", "Support mobility and daily routines", "Record what the home asks you to record"] }),
    job({ id: "malta-delivery", title: "Delivery Driver", country: "malta", city: "Malta", category: "logistics", salary: "€1,200–1,600", requirements: ["passport", "licence-b", "record", "english-basic"], about: "Sample delivery role for food, retail, or courier drops across Malta. A valid driving licence is required. Converting a licence is the Maltese authority's decision, not Euroza's. Not a vacancy you can accept today.", duties: ["Collect and deliver orders on a local route", "Keep the vehicle and the paperwork in order", "Work to the company's time window"] }),
    job({ id: "malta-cleaning", title: "Cleaning Operative", country: "malta", city: "Valletta", category: "cleaning", salary: "€1,000–1,300", about: "Sample commercial cleaning in offices, hospitals, schools, and hotels. Day and evening shifts are both common in this kind of work. Not a vacancy you can accept today.", duties: ["Clean offices, wards, classrooms, or hotel areas", "Work a day or an evening shift", "Use the equipment the site supplies"] }),
    job({ id: "malta-warehouse", title: "Warehouse Operative", country: "malta", city: "Marsa", category: "logistics", salary: "€1,150–1,500", about: "Sample warehouse role: picking, packing, loading, and stock control. Shift work and overtime are common in this kind of work. Not a vacancy you can accept today.", duties: ["Pick, pack, and load orders", "Check stock against the list", "Work the shift the site publishes"] }),
    job({ id: "malta-steel", title: "Steel Fixer", country: "malta", city: "Malta", category: "construction", salary: "€1,400–1,900", requirements: ["passport", "experience-site", "safety", "fitness-lift"], about: "Sample steel-fixing role: cutting, bending, and tying reinforcement bars. Site experience is strongly preferred. Not a vacancy you can accept today.", duties: ["Cut and bend reinforcement bars", "Tie bars to the drawing", "Keep the work area clear"] }),
    job({ id: "malta-waiter", title: "Waiter / Waitress", country: "malta", city: "St Julian's", category: "food", salary: "€1,100–1,600", requirements: ["passport", "english-spoken", "hygiene", "fitness-stand"], about: "Sample service role in a restaurant, a hotel dining room, or a café. Spoken English is essential. Tips are common and are not a promised wage. Not a vacancy you can accept today.", duties: ["Take orders and serve tables", "Keep the section clean between guests", "Speak clearly in English with guests"] }),
    job({ id: "malta-construction", title: "Construction Worker", country: "malta", city: "Malta", category: "construction", salary: "€1,300–1,800", about: "Sample site role: concrete, blockwork, formwork, and site preparation for houses and commercial buildings. Not a vacancy you can accept today.", duties: ["Prepare a site and move materials", "Help with concrete, blockwork, and formwork", "Follow the site safety rules"] }),
    job({ id: "malta-housekeeper", title: "Hotel Housekeeper", country: "malta", city: "St Julian's", category: "hospitality", salary: "€1,100–1,400", about: "Sample housekeeping in 4- and 5-star hotels: rooms, linen, and guest floors. Shared staff accommodation is often offered in this kind of work and is not guaranteed. Not a vacancy you can accept today.", duties: ["Clean rooms and change linen", "Restock guest floors", "Report maintenance the hotel asks you to report"] }),
    job({ id: "malta-kitchen", title: "Kitchen Assistant", country: "malta", city: "Valletta", category: "food", salary: "€1,150–1,500", about: "Sample kitchen role in a hotel, a restaurant, or a catering company: preparation, dishwashing, stock, and hygiene. Not a vacancy you can accept today.", duties: ["Prepare food for the chef's list", "Wash up and rotate stock", "Keep the kitchen to the hygiene rules"] }),
    job({ id: "romania-packaging", title: "Packaging Worker", country: "romania", city: "Bucharest", category: "manufacturing", salary: "Not stated", requirements: ["passport", "fitness-stand", "english-basic", "hygiene"], about: "Sample blue-collar packaging role in Romania. A passport with at least 18 months of validity is the usual document people are asked to check. No monthly pay was supplied. Not a vacancy you can accept today.", duties: ["Pack goods on a line", "Check labels against the order", "Follow the plant's safety rules"] }),
    job({ id: "romania-care", title: "Care Worker", country: "romania", city: "Cluj-Napoca", category: "healthcare", salary: "Not stated", about: "Sample care role in Romania. A passport with at least 18 months of validity is the usual document people are asked to check. No monthly pay was supplied. Not a vacancy you can accept today.", duties: ["Help with daily living", "Support mobility", "Record what the home asks you to record"] }),
    job({ id: "romania-security", title: "Security Guard", country: "romania", city: "Timișoara", category: "security", salary: "Not stated", about: "Sample security role in Romania. A passport with at least 18 months of validity is the usual document people are asked to check. A local licence, where the law requires one, is issued in Romania. No monthly pay was supplied. Not a vacancy you can accept today.", duties: ["Watch an entrance or a site", "Report incidents in the site's own log", "Meet any local licence rule before working"] }),
    job({ id: "romania-kitchen", title: "Kitchen Assistant", country: "romania", city: "Brașov", category: "food", salary: "Not stated", about: "Sample kitchen role in Romania. A passport with at least 18 months of validity is the usual document people are asked to check. No monthly pay was supplied. Not a vacancy you can accept today.", duties: ["Prepare food and wash up", "Rotate stock", "Keep the kitchen to the hygiene rules"] }),
    job({ id: "romania-forklift", title: "Forklift Operator", country: "romania", city: "Constanța", category: "logistics", salary: "Not stated", requirements: ["passport", "forklift", "safety", "english-basic"], about: "Sample forklift role in Romania. A valid forklift licence is the usual ask. A passport with at least 18 months of validity is the usual document people are asked to check. No monthly pay was supplied. Not a vacancy you can accept today.", duties: ["Move pallets with a forklift", "Stack goods in the marked aisles", "Check the truck before the shift"] }),
    job({ id: "romania-driver", title: "Logistics Driver", country: "romania", city: "Bucharest", category: "logistics", salary: "Not stated", requirements: ["passport", "licence-b", "record", "english-basic"], about: "Sample driving role in Romania. A valid driving licence is required. A passport with at least 18 months of validity is the usual document people are asked to check. No monthly pay was supplied. Not a vacancy you can accept today.", duties: ["Drive the route the company assigns", "Load and unload with the warehouse team", "Keep the delivery paperwork in order"] }),
    job({ id: "romania-cleaning", title: "Cleaning Operative", country: "romania", city: "Iași", category: "cleaning", salary: "Not stated", about: "Sample cleaning role in Romania. A passport with at least 18 months of validity is the usual document people are asked to check. No monthly pay was supplied. Not a vacancy you can accept today.", duties: ["Clean the areas on the shift list", "Restock the cleaning stores", "Report damage the site asks you to report"] }),
    job({ id: "romania-warehouse", title: "Warehouse Operative", country: "romania", city: "Cluj-Napoca", category: "logistics", salary: "Not stated", about: "Sample warehouse role in Romania. A passport with at least 18 months of validity is the usual document people are asked to check. No monthly pay was supplied. Not a vacancy you can accept today.", duties: ["Pick and pack orders", "Load and unload vehicles", "Check stock against the list"] }),
    job({ id: "romania-assembly", title: "Factory Assembly Worker", country: "romania", city: "Timișoara", category: "manufacturing", salary: "Not stated", about: "Sample assembly role in Romania. A passport with at least 18 months of validity is the usual document people are asked to check. No monthly pay was supplied. Not a vacancy you can accept today.", duties: ["Assemble one step on a line", "Check the part before it moves on", "Follow the plant's safety rules"] }),
    job({ id: "romania-construction", title: "Construction Worker", country: "romania", city: "Bucharest", category: "construction", salary: "Not stated", about: "Sample construction role in Romania. A passport with at least 18 months of validity is the usual document people are asked to check. No monthly pay was supplied. Not a vacancy you can accept today.", duties: ["Move materials and prepare a site", "Help with concrete and blockwork", "Follow the site safety rules"] }),
    job({ id: "sweden-truck", title: "Truck Driver", country: "sweden", city: "Gothenburg", category: "logistics", salary: "SEK 30,000–40,000", requirements: ["passport", "licence-c", "record", "english-basic"], about: "Sample truck-driving role on routes inside Sweden. A category C licence is required. Pay is a planning range in kronor, not a union promise and not an offer.", duties: ["Drive the domestic route assigned", "Check the vehicle before the shift", "Complete the delivery paperwork"] }),
    job({ id: "sweden-care-home", title: "Care Worker", country: "sweden", city: "Malmo", category: "healthcare", salary: "SEK 26,000–34,000", about: "Sample elderly-care role in the kind of municipal home Sweden runs. Basic Swedish or English is the usual ask. The kronor range is for planning, not an offer.", duties: ["Support daily living in a care home", "Help with meals and mobility", "Follow the home's care plan"] }),
    job({ id: "sweden-kitchen", title: "Kitchen Staff", country: "sweden", city: "Stockholm", category: "food", salary: "SEK 24,000–30,000", about: "Sample kitchen role for restaurants and hotel kitchens, with Stockholm as the example city. The kronor range is for planning, not an offer.", duties: ["Prepare food and wash up", "Rotate stock", "Keep the kitchen to the hygiene rules"] }),
    job({ id: "sweden-cleaning", title: "Cleaning Operative", country: "sweden", city: "Stockholm", category: "cleaning", salary: "SEK 24,000–30,000", about: "Sample commercial cleaning in offices, hospitals, and public buildings. The kronor range is for planning, not an offer.", duties: ["Clean the areas on the contract", "Restock supplies", "Report damage the site asks you to report"] }),
    job({ id: "sweden-factory", title: "Factory Worker", country: "sweden", city: "Gothenburg", category: "manufacturing", salary: "SEK 25,000–33,000", about: "Sample production role in manufacturing or food processing. The kronor range is for planning, not an offer.", duties: ["Work one step on a line", "Pack and check the product", "Follow the plant's safety rules"] }),
    job({ id: "sweden-warehouse", title: "Warehouse Operative", country: "sweden", city: "Malmo", category: "logistics", salary: "SEK 26,000–34,000", about: "Sample picking and packing in an e-commerce or logistics warehouse. The kronor range is for planning, not an offer. Euroza does not place people with a named retailer.", duties: ["Pick and pack orders", "Load outbound goods", "Check counts against the list"] }),
    job({ id: "sweden-construction", title: "Construction Worker", country: "sweden", city: "Stockholm", category: "construction", salary: "SEK 28,000–40,000", about: "Sample general construction, with Stockholm, Gothenburg, and Malmö as the cities people usually ask about. The kronor range is for planning, not an offer.", duties: ["Prepare a site and move materials", "Help with concrete and formwork", "Follow the site safety rules"] }),
    job({ id: "netherlands-security", title: "Security Officer", country: "netherlands", city: "Amsterdam", category: "security", salary: "€2,300–3,000", about: "Sample security role at shopping centres, events, and commercial buildings. Training is often part of this kind of work and is not a promise from Euroza. Not a vacancy you can accept today.", duties: ["Watch a centre, an event, or a building", "Report incidents in the site's own log", "Complete any training the employer requires"] }),
    job({ id: "netherlands-hotel", title: "Hotel Staff", country: "netherlands", city: "Rotterdam", category: "hospitality", salary: "€2,000–2,500", about: "Sample hotel role in Amsterdam or Rotterdam: housekeeping, front desk, or food and beverage. Not a vacancy you can accept today.", duties: ["Work the department the hotel assigns", "Serve guests or clean rooms on that rota", "Follow the hotel's own standards"] }),
    job({ id: "netherlands-factory", title: "Factory Worker", country: "netherlands", city: "Eindhoven", category: "manufacturing", salary: "€2,300–3,000", about: "Sample production and assembly role in a Dutch factory. Not a vacancy you can accept today. Euroza does not place people with a named manufacturer.", duties: ["Assemble or pack on a line", "Check the part before it moves on", "Follow the plant's safety rules"] }),
    job({ id: "netherlands-cleaning", title: "Cleaning Professional", country: "netherlands", city: "Utrecht", category: "cleaning", salary: "€2,000–2,600", about: "Sample professional cleaning in offices, hospitals, and commercial buildings. Not a vacancy you can accept today.", duties: ["Clean the areas on the contract", "Use the equipment the site supplies", "Work the published shift"] }),
    job({ id: "netherlands-food", title: "Food Processing Worker", country: "netherlands", city: "Tilburg", category: "manufacturing", salary: "€2,200–2,800", requirements: ["passport", "hygiene", "fitness-stand", "english-basic"], about: "Sample food-factory role: meat, dairy, vegetables, or confectionery. The work is usually indoors. Not a vacancy you can accept today.", duties: ["Process or pack food on a line", "Follow the hygiene rules", "Keep the station clean"] }),
    job({ id: "netherlands-truck-eu", title: "Truck Driver (EU)", country: "netherlands", city: "Rotterdam", category: "logistics", salary: "€2,800–3,800", requirements: ["passport", "licence-c", "record", "english-basic"], about: "Sample truck-driving role based in the Netherlands, domestic or international. An EU category C licence is required. Not a vacancy you can accept today.", duties: ["Drive the assigned route", "Check the vehicle and the load", "Complete the delivery paperwork"] }),
    job({ id: "netherlands-construction", title: "Construction Worker", country: "netherlands", city: "The Hague", category: "construction", salary: "€2,500–3,500", about: "Sample general construction and civil works, with Amsterdam, Rotterdam, and The Hague as the cities people usually ask about. Not a vacancy you can accept today.", duties: ["Prepare a site and move materials", "Help with concrete and formwork", "Follow the site safety rules"] }),
    job({ id: "netherlands-warehouse", title: "Warehouse Worker", country: "netherlands", city: "Venlo", category: "logistics", salary: "€2,200–2,800", about: "Sample warehouse role: picking, packing, sorting, and dispatch. Weekend shifts are common in this kind of work. Not a vacancy you can accept today.", duties: ["Pick, pack, and sort orders", "Dispatch goods on the shift list", "Work the shift the site publishes, including weekends"] }),
    job({ id: "netherlands-logistics", title: "Logistics Operative", country: "netherlands", city: "Rotterdam", category: "logistics", salary: "€2,200–2,800", about: "Sample role at a logistics hub. Schiphol cargo and Rotterdam port are examples of the kind of place, not Euroza clients. Not a vacancy you can accept today.", duties: ["Sort and move freight in a hub", "Check labels against the manifest", "Work the shift the hub publishes"] }),
    job({ id: "netherlands-greenhouse", title: "Greenhouse / Horticulture Worker", country: "netherlands", city: "Westland", category: "agriculture", salary: "€2,000–2,800", about: "Sample greenhouse role with tomatoes, peppers, flowers, or herbs. Year-round hours are common in this kind of work and are not guaranteed. Not a vacancy you can accept today.", duties: ["Plant, pick, or pack greenhouse crops", "Keep the rows tidy", "Work the hours the nursery publishes"] }),
    job({ id: "poland-electronics", title: "Electronics Assembly", country: "poland", city: "Wroclaw", category: "manufacturing", salary: "PLN 5,000–6,500", requirements: ["passport", "fitness-stand", "english-basic", "hygiene"], about: "Sample electronics assembly in a Polish plant. Good eyesight and steady hands are the usual ask. The zloty range is for planning, not an offer.", duties: ["Assemble small electronic parts", "Check each piece before it moves on", "Keep the bench to the plant's standard"] }),
    job({ id: "poland-agriculture", title: "Agricultural Worker", country: "poland", city: "Lublin", category: "agriculture", salary: "PLN 4,500–6,000", about: "Sample farm work: fruit, vegetables, or a greenhouse. Accommodation is sometimes included in this kind of work and is not guaranteed. The zloty range is for planning, not an offer.", duties: ["Pick or harvest the crop", "Work in a field or a greenhouse", "Follow the farm's safety rules"] }),
    job({ id: "poland-welder", title: "Metalworker / Welder", country: "poland", city: "Katowice", category: "manufacturing", salary: "PLN 6,000–9,000", requirements: ["passport", "welding", "safety", "fitness-lift"], about: "Sample MIG/MAG welding and fabrication in a steel or manufacturing plant. A welding certificate is required. The zloty range is for planning, not an offer.", duties: ["Weld to the drawing and the procedure", "Fabricate and fit metal parts", "Follow the workshop's hot-work rules"] }),
    job({ id: "poland-cleaning", title: "Cleaning Operative", country: "poland", city: "Warsaw", category: "cleaning", salary: "PLN 4,500–5,500", about: "Sample commercial cleaning in offices, shopping centres, and public buildings. Early and evening shifts are both common. The zloty range is for planning, not an offer.", duties: ["Clean the areas on the shift list", "Work an early or an evening shift", "Restock the cleaning stores"] }),
    job({ id: "poland-labourer", title: "Construction Labourer", country: "poland", city: "Gdansk", category: "construction", salary: "PLN 5,500–7,500", about: "Sample general construction, with Warsaw, Krakow, and Gdansk as the cities people usually ask about. The zloty range is for planning, not an offer.", duties: ["Move materials and prepare a site", "Help the trades on the day's task", "Follow the site safety rules"] }),
    job({ id: "poland-truck", title: "Truck Driver (Category C)", country: "poland", city: "Poznan", category: "logistics", salary: "PLN 7,000–10,000", requirements: ["passport", "licence-ce", "record", "english-basic"], about: "Sample long-haul and local driving in Poland and across the EU. The description people use for this kind of work asks for a category C+E licence. The zloty range is for planning, not an offer.", duties: ["Drive the assigned route", "Check the vehicle and the trailer", "Complete the delivery paperwork"] }),
    job({ id: "poland-food", title: "Food Processing Worker", country: "poland", city: "Poznan", category: "manufacturing", salary: "PLN 5,000–6,500", requirements: ["passport", "hygiene", "fitness-stand", "english-basic"], about: "Sample food-factory role: meat, dairy, or packaged food. Work clothing and a meal are often provided in this kind of work and are not guaranteed. The zloty range is for planning, not an offer.", duties: ["Process or pack food on a line", "Follow the hygiene rules", "Keep the station clean"] }),
    job({ id: "poland-packaging", title: "Packaging Operative", country: "poland", city: "Lodz", category: "manufacturing", salary: "PLN 4,800–6,000", about: "Sample packaging and labelling on a production line. Many sites train new starters. The zloty range is for planning, not an offer.", duties: ["Pack and label products", "Check the count on each case", "Follow the line speed and the safety rules"] }),
    job({ id: "poland-delivery", title: "Delivery Driver", country: "poland", city: "Warsaw", category: "logistics", salary: "PLN 5,500–8,000", requirements: ["passport", "licence-b", "record", "english-basic"], about: "Sample courier and local delivery work. A category B licence is required. Overtime is common in this kind of work and is not guaranteed. Euroza does not place people with a named courier. The zloty range is for planning, not an offer.", duties: ["Deliver parcels on a local route", "Scan each drop", "Keep the vehicle tidy"] }),
    job({ id: "poland-forklift", title: "Forklift Operator", country: "poland", city: "Lodz", category: "logistics", salary: "PLN 5,500–7,500", requirements: ["passport", "forklift", "safety", "english-basic"], about: "Sample forklift role in a warehouse or a factory. A forklift licence is required. Some employers arrange training. Euroza does not. The zloty range is for planning, not an offer.", duties: ["Move pallets with a forklift", "Stack goods in the marked aisles", "Check the truck before the shift"] }),
    job({ id: "poland-picker", title: "Warehouse Picker & Packer", country: "poland", city: "Wroclaw", category: "logistics", salary: "PLN 5,000–6,500", about: "Sample picking and packing, with Warsaw, Lodz, and Wroclaw as the cities people usually ask about. No experience is the usual starting point for this kind of work. The zloty range is for planning, not an offer.", duties: ["Pick orders from the list", "Pack and dispatch them", "Report a short count"] }),
    job({ id: "poland-assembly", title: "Factory Assembly Worker", country: "poland", city: "Katowice", category: "manufacturing", salary: "PLN 5,000–7,000", about: "Sample assembly in automotive, electronics, or general manufacturing. A stable contract is what people hope for and is not promised here. The zloty range is for planning, not an offer.", duties: ["Assemble one step on a line", "Check the part before it moves on", "Follow the plant's safety rules"] }),
    job({ id: "norway-kitchen", title: "Kitchen Assistant", country: "norway", city: "Oslo", category: "food", salary: "NOK 21,000–26,000", about: "Sample kitchen role: food preparation, dishwashing, and stock. The kroner range is for planning, not an offer.", duties: ["Prepare food for the chef's list", "Wash up and rotate stock", "Keep the kitchen to the hygiene rules"] }),
    job({ id: "norway-roads", title: "Road Maintenance Worker", country: "norway", city: "Bergen", category: "construction", salary: "NOK 24,000–30,000", requirements: ["passport", "fitness-outdoor", "safety", "english-basic"], about: "Sample road and highway maintenance with municipalities or contractors. The kroner range is for planning, not an offer.", duties: ["Repair and maintain roads", "Set out signs and keep the site safe", "Work outdoors in the weather"] }),
    job({ id: "norway-cleaning", title: "Cleaning Operative", country: "norway", city: "Trondheim", category: "cleaning", salary: "NOK 20,000–25,000", about: "Sample cleaning, commercial or residential, with Oslo, Bergen, and Trondheim as the cities people usually ask about. Early and evening shifts are both common. The kroner range is for planning, not an offer.", duties: ["Clean the areas on the shift list", "Work an early or an evening shift", "Restock the cleaning stores"] }),
    job({ id: "norway-security", title: "Security Guard", country: "norway", city: "Bergen", category: "security", salary: "NOK 22,000–28,000", about: "Sample security at shopping centres, hotels, and commercial buildings. Training and a background check are usual. Euroza does not issue a licence. The kroner range is for planning, not an offer.", duties: ["Watch an entrance or a floor", "Report incidents in the site's own log", "Complete any training the employer requires"] }),
    job({ id: "norway-forklift", title: "Forklift Operator", country: "norway", city: "Stavanger", category: "logistics", salary: "NOK 24,000–30,000", requirements: ["passport", "forklift", "safety", "english-basic"], about: "Sample forklift role in a logistics or distribution building. A forklift licence is required. The kroner range is for planning, not an offer.", duties: ["Move pallets with a forklift", "Stack goods in the marked aisles", "Check the truck before the shift"] }),
    job({ id: "norway-driver", title: "Logistics Driver", country: "norway", city: "Oslo", category: "logistics", salary: "NOK 26,000–33,000", requirements: ["passport", "licence-bc", "record", "english-basic"], about: "Sample delivery driving for freight or online orders. A category B or C licence is required, depending on the vehicle. The kroner range is for planning, not an offer.", duties: ["Drive the assigned route", "Load and unload with the team", "Keep the delivery paperwork in order"] }),
    job({ id: "norway-assembly", title: "Factory Assembly Worker", country: "norway", city: "Stavanger", category: "manufacturing", salary: "NOK 22,000–27,000", about: "Sample assembly in food processing or general manufacturing. Many lines train new starters. The kroner range is for planning, not an offer.", duties: ["Assemble one step on a line", "Check the part before it moves on", "Follow the plant's safety rules"] }),
    job({ id: "norway-warehouse", title: "Warehouse Operative", country: "norway", city: "Trondheim", category: "logistics", salary: "NOK 22,000–28,000", about: "Sample warehouse role: picking, packing, inventory, and loading. Some shifts include a forklift, which needs a licence. The kroner range is for planning, not an offer.", duties: ["Pick, pack, and load orders", "Check stock against the list", "Work the shift the site publishes"] }),
    job({ id: "norway-plumber", title: "Plumber", country: "norway", city: "Oslo", category: "construction", salary: "NOK 28,000–38,000", requirements: ["passport", "trade", "safety", "fitness-lift"], about: "Sample plumbing in homes and commercial buildings. Experience is required. The kroner range is for planning, not an offer.", duties: ["Install and repair plumbing", "Work from the drawing and the building rules", "Leave the work area safe"] }),
    job({ id: "norway-scaffold", title: "Scaffolding Technician", country: "norway", city: "Bergen", category: "construction", salary: "NOK 26,000–34,000", requirements: ["passport", "safety", "fitness-lift", "english-basic"], about: "Sample scaffolding: putting up and taking down scaffold on commercial and residential sites. Height training is often given by the employer, not by Euroza. The kroner range is for planning, not an offer.", duties: ["Put up and take down scaffold", "Follow the height rules on the site", "Check ties and decks before use"] }),
    job({ id: "norway-painter", title: "Painter & Decorator", country: "norway", city: "Oslo", category: "construction", salary: "NOK 22,000–28,000", about: "Sample painting, inside and outside, for homes and commercial buildings. Oslo is the city people usually ask about. The kroner range is for planning, not an offer.", duties: ["Prepare surfaces and paint them", "Work indoors or outdoors as the job requires", "Keep the area tidy"] }),
    job({ id: "norway-construction", title: "Construction Worker", country: "norway", city: "Oslo", category: "construction", salary: "NOK 25,000–35,000", about: "Sample site role: concrete, carpentry, formwork, and preparation. Housing is sometimes provided by an employer and is not guaranteed. The kroner range is for planning, not an offer.", duties: ["Prepare a site and move materials", "Help with concrete, formwork, or carpentry", "Follow the site safety rules"] })
  ];


  var visitChecks = ["A visit does not give the right to take a job", "Read the consulate's own document list", "Euroza does not decide the visa"];
  var seekerChecks = ["A job-seeker stay is not permission to start work", "Check the authority's own funds and insurance rules", "Euroza does not decide the visa"];
  function routeFor(id, routes) {
    countries.forEach(function (country) {
      if (country.id === id) country.moreRoutes = routes;
    });
  }
  function visitRoute(place) {
    return {
      kicker: "VISIT",
      title: "Visit visa",
      body: "A visit to " + place + " is a short stay. It is not a work permit and it is not a student residence. The consulate decides. Euroza does not issue a visa.",
      checks: visitChecks
    };
  }
  function seekerRoute(place) {
    return {
      kicker: "JOB SEEKER",
      title: "Job seeker visa",
      body: "Where " + place + " offers a stay for looking for work, that stay is not a job offer and it is not a work permit. The migration authority decides. Euroza does not.",
      checks: seekerChecks
    };
  }
  var offered = {
    france: ["study", "visit"],
    spain: ["driving", "warehouse", "labour", "construction", "study", "visit"],
    italy: ["driving", "warehouse", "labour", "construction", "study"],
    czechia: ["driving", "warehouse", "labour", "construction"],
    greece: ["driving", "warehouse", "labour", "construction"],
    serbia: ["driving", "warehouse", "labour", "construction"],
    poland: ["driving", "warehouse", "labour", "construction"],
    sweden: ["seeker", "study", "visit"],
    germany: ["seeker", "study", "scholarship", "visit"],
    switzerland: ["visit"],
    netherlands: ["visit"],
    austria: ["visit"]
  };
  var offeredOrder = ["france", "spain", "italy", "czechia", "greece", "serbia", "poland", "sweden", "germany", "switzerland", "netherlands", "austria"];
  var workChecks = ["This is a sample service, not a job offer", "Read the authority's own page before you pay anyone", "Euroza does not decide the visa"];

  function countryByStoredId(id) {
    for (var i = 0; i < countries.length; i++) {
      if (countries[i].id === id) return countries[i];
    }
    return null;
  }

  function workVisaCard(kind, country) {
    var copy = {
      driving: ["Driving work visa", "A driving work visa is for delivery and goods vehicles. A valid driving licence is the usual starting point. "],
      warehouse: ["Warehouse work visa", "A warehouse work visa is for picking, packing, and loading. "],
      labour: ["Labour work visa", "A labour work visa is for general site labour. "],
      construction: ["Construction work visa", "A construction work visa is for building work. "]
    };
    return {
      id: kind,
      kicker: "WORK",
      title: copy[kind][0],
      body: copy[kind][1] + country.authority + " decides. Euroza does not file it and does not decide it.",
      checks: workChecks
    };
  }

  function studyCard(country) {
    return {
      id: "study",
      kicker: "STUDY",
      title: "Student visa",
      body: (country.services.indexOf("driving") === -1
        ? "A student visa is separate from a work visa. "
        : "A student visa is the second route, after the work visas where those are offered. ") + country.study,
      checks: (country.services.indexOf("driving") === -1
        ? ["A student visa is separate from a job-seeker stay and a visit", "Admission from a school is not a visa", "Euroza does not enrol you"]
        : ["A student visa is the second route, after the work visas", "Admission from a school is not a visa", "Euroza does not enrol you"])
    };
  }

  function scholarshipCard() {
    return {
      id: "scholarship",
      kicker: "SCHOLARSHIP",
      title: "Scholarship",
      body: "A scholarship is money from a school or a funder. It is not a visa and it is not a place at a school. Admission and the visa are still separate decisions. Euroza does not award scholarships.",
      checks: ["A scholarship letter is not a visa", "Admission and the visa are separate", "Euroza does not award funding"]
    };
  }

  countries = offeredOrder.map(function (id) {
    var country = countryByStoredId(id);
    country.services = offered[id];
    country.routes = country.services.map(function (kind) {
      if (kind === "study") return studyCard(country);
      if (kind === "visit") {
        var visit = visitRoute(country.name);
        visit.id = "visit";
        return visit;
      }
      if (kind === "seeker") {
        var seeker = seekerRoute(country.name);
        seeker.id = "seeker";
        return seeker;
      }
      if (kind === "scholarship") return scholarshipCard();
      return workVisaCard(kind, country);
    });
    if (country.services.indexOf("driving") === -1) {
      country.salaryNote = country.services.length > 1
        ? "Euroza does not offer a work visa for " + country.name + ". The routes on this page are listed below. Euroza does not decide them."
        : "Euroza does not offer a work visa for " + country.name + ". The route on this page is the one listed below. Euroza does not decide it.";
    } else {
      country.salaryNote = "The work visas Euroza can explain here are driving, warehouse, labour, and construction. Pay is not stated on the sample. Ask for the contract figure. A student visa, where this page lists one, is the second route.";
    }
    return country;
  });

  images.driving = "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=900&q=80";
  images.warehouse = "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80";
  images.labour = "https://images.unsplash.com/photo-1517581177682-a085bb7ffb15?auto=format&fit=crop&w=900&q=80";
  images.construction = "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80";
  categoryName.driving = "Driving work visa";
  categoryName.warehouse = "Warehouse work visa";
  categoryName.labour = "Labour work visa";
  categoryName.construction = "Construction work visa";

  var workPlaces = {
    france: ["Paris", "Lyon", "Marseille", "Lille"],
    spain: ["Madrid", "Barcelona", "Valencia", "Seville"],
    italy: ["Milan", "Rome", "Turin", "Bologna"],
    czechia: ["Prague", "Brno", "Ostrava", "Plzen"],
    greece: ["Athens", "Thessaloniki", "Patras", "Heraklion"],
    serbia: ["Belgrade", "Novi Sad", "Nis", "Kragujevac"],
    poland: ["Warsaw", "Krakow", "Gdansk", "Katowice"]
  };
  var workKinds = [
    { id: "driving", title: "Driving Work Visa", requirements: ["passport", "licence-b", "record", "english-basic"], duties: ["Drive the route a real employer assigns", "Keep the vehicle and the paperwork in order", "Hold the licence the vehicle needs. Euroza does not issue one."] },
    { id: "warehouse", title: "Warehouse Work Visa", requirements: ["passport", "fitness-lift", "safety", "english-basic"], duties: ["Pick, pack, and load goods", "Check counts against the list", "Work the shift a real employer publishes"] },
    { id: "labour", title: "Labour Work Visa", requirements: ["passport", "fitness-outdoor", "safety", "english-basic"], duties: ["Move materials and prepare a site", "Follow the supervisor's task for the day", "Wear the protective equipment the site requires"] },
    { id: "construction", title: "Construction Work Visa", requirements: ["passport", "experience-site", "safety", "fitness-lift"], duties: ["Help with concrete, blockwork, or formwork", "Keep the work area clear", "Follow the site safety rules"] }
  ];
  jobs = [];
  offeredOrder.forEach(function (countryId) {
    if (offered[countryId].indexOf("driving") === -1) return;
    var country = countryByStoredId(countryId);
    workKinds.forEach(function (kind, index) {
      jobs.push(job({
        id: countryId + "-" + kind.id,
        title: kind.title,
        country: countryId,
        city: workPlaces[countryId][index],
        category: kind.id,
        route: kind.id,
        salary: "Not stated",
        requirements: kind.requirements,
        duties: kind.duties,
        about: "Sample " + kind.title.toLowerCase() + " for " + country.name + ". It is one of the four work visas Euroza can explain. It is not a vacancy you can accept today, and Euroza does not decide the visa."
      }));
    });
  });

  return { countries: countries, jobs: jobs, requirements: requirements, categoryName: categoryName };
})();
