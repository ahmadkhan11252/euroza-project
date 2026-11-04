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
    record: { id: "record", label: "Able to provide a police certificate if the employer or authority asks" }
  };

  var images = {
    office: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80",
    food: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80",
    cleaning: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80",
    manufacturing: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=900&q=80",
    construction: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
    logistics: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80",
    hospitality: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80"
  };

  var categoryName = {
    hospitality: "Hospitality",
    construction: "Construction",
    logistics: "Logistics",
    food: "Food service",
    manufacturing: "Manufacturing",
    office: "Office support",
    cleaning: "Cleaning"
  };

  var duties = {
    office: ["Answer calls and keep a clear inbox", "Update files and simple spreadsheets", "Help the team with daily admin"],
    food: ["Prepare ingredients and keep the kitchen stocked", "Wash up and keep surfaces to the hygiene standard", "Support the cook during service"],
    hospitality: ["Clean guest rooms or public areas to the hotel standard", "Replace linen and report anything that needs repair", "Work the rota, including weekends in season"],
    construction: ["Help with site preparation, materials, and clear-up", "Follow the supervisor's instructions on tools and zones", "Wear the required protective equipment all shift"],
    logistics: ["Pick, pack, and move goods through the warehouse", "Check quantities against the list", "Load and unload with the team on shift"],
    manufacturing: ["Work a production step at the pace of the line", "Check the piece in front of you against the standard", "Stop and report anything that looks unsafe"],
    cleaning: ["Clean the assigned rooms or areas to the checklist", "Use the employer's products and equipment", "Work early, late, or weekend shifts when the rota says so"]
  };

  var requirementSets = {
    office: ["passport", "english-written", "computer", "experience-office"],
    food: ["passport", "hygiene", "fitness-stand", "english-basic"],
    hospitality: ["passport", "english-basic", "fitness-stand", "record"],
    construction: ["passport", "fitness-outdoor", "safety", "experience-site"],
    logistics: ["passport", "fitness-lift", "english-basic", "safety"],
    manufacturing: ["passport", "fitness-stand", "safety", "medical"],
    cleaning: ["passport", "fitness-lift", "english-basic", "record"]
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
      salaryNote: "Sample roles on this site are shown around €2,300–€2,600 a month before tax. A real contract can be higher or lower.",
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
      language: "French. English-only work is limited outside some hotels and international teams.",
      climate: "Mild on the coast, hotter in the south, cold winters inland.",
      hours: "35 hours a week is the legal full-time baseline. Overtime is regulated.",
      leave: "Five weeks of paid leave is the usual legal minimum.",
      salaryNote: "Sample roles here are shown around €1,900–€2,100 a month before tax.",
      authority: "The French consulate, then the prefecture and OFII after arrival",
      permit: "France checks the job, the employer, and your documents before a long-stay visa. Euroza can explain the public steps. It cannot promise the prefecture will approve them.",
      study: "A student long-stay visa is not the work route above. It usually starts with admission, often through the public Campus France path, then the consulate and later the prefecture. Euroza does not enrol anyone.",
      lifestyle: "France pairs strict labour rules with a high cost of housing in Paris. Lyon and other cities are often more realistic on rent. Food hygiene and service standards in kitchens are taken seriously.",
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
      salaryNote: "Sample roles here are shown around €2,150–€2,300 a month before tax.",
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
      salaryNote: "Sample roles here are shown around €2,200–€2,700 a month before tax.",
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
      salaryNote: "Sample roles here are shown around €1,200–€1,300 a month before tax. Living costs are lower than in Norway or the Netherlands.",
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
    }
  ];

  function job(fields) {
    return {
      hours: "40 hours a week",
      contract: "Full time",
      accommodation: "Not included",
      flight: "Not included",
      image: images[fields.category],
      requirements: requirementSets[fields.category],
      duties: duties[fields.category],
      type: fields.type || "Full time",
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
    job({ id: "production-aarhus", title: "Production Worker", country: "denmark", city: "Aarhus", category: "manufacturing", salary: "€2,900", about: "Sample production role in Aarhus. Line work in a factory. Not a verified vacancy." })
  ];

  return { countries: countries, jobs: jobs, requirements: requirements, categoryName: categoryName };
})();
