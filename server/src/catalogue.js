const work = (id, title, summary) => ({
  id,
  title,
  visaType: "work_permit",
  programName: "",
  summary,
  group: "work"
});

const route = (id, title, visaType, summary, programName = "") => ({
  id,
  title,
  visaType,
  programName,
  summary,
  group: id === "study" ? "study" : "other"
});

function country(entry) {
  return entry;
}

export const catalogue = [
  country({
    id: "france",
    name: "France",
    flag: "🇫🇷",
    capital: "Paris",
    image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Paris, France",
    summary: "Work visas, a student visa, and a visit.",
    routes: [
      work("driving", "Driving work visa", "For delivery and goods vehicles. A valid driving licence is the usual starting point."),
      work("warehouse", "Warehouse work visa", "For picking, packing, and loading."),
      work("labour", "Labour work visa", "For general site labour."),
      work("construction", "Construction work visa", "For building work."),
      route("study", "Student visa", "student", "The second route, after the work visas. Admission is not a visa."),
      route("visit", "Visit visa", "visit", "A short stay. It is not a work permit and it is not a student residence.")
    ]
  }),
  country({
    id: "spain",
    name: "Spain",
    flag: "🇪🇸",
    capital: "Madrid",
    image: "https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Madrid, Spain",
    summary: "Work visas, a student visa, and a visit.",
    routes: [
      work("driving", "Driving work visa", "For delivery and goods vehicles. A valid driving licence is the usual starting point."),
      work("warehouse", "Warehouse work visa", "For picking, packing, and loading."),
      work("labour", "Labour work visa", "For general site labour."),
      work("construction", "Construction work visa", "For building work."),
      route("study", "Student visa", "student", "The second route, after the work visas. Admission is not a visa."),
      route("visit", "Visit visa", "visit", "A short stay. It is not a work permit and it is not a student residence.")
    ]
  }),
  country({
    id: "italy",
    name: "Italy",
    flag: "🇮🇹",
    capital: "Rome",
    image: "https://images.unsplash.com/photo-1515542622106-78bda8ba0e5b?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Rome, Italy",
    summary: "Work visas and a student visa.",
    routes: [
      work("driving", "Driving work visa", "For delivery and goods vehicles. A valid driving licence is the usual starting point."),
      work("warehouse", "Warehouse work visa", "For picking, packing, and loading."),
      work("labour", "Labour work visa", "For general site labour."),
      work("construction", "Construction work visa", "For building work."),
      route("study", "Student visa", "student", "The second route, after the work visas. Admission is not a visa.")
    ]
  }),
  country({
    id: "czechia",
    name: "Czech Republic",
    flag: "🇨🇿",
    capital: "Prague",
    image: "https://images.unsplash.com/photo-1541849546-216549ae216d?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Prague, Czech Republic",
    summary: "Four work visas.",
    routes: [
      work("driving", "Driving work visa", "For delivery and goods vehicles. A valid driving licence is the usual starting point."),
      work("warehouse", "Warehouse work visa", "For picking, packing, and loading."),
      work("labour", "Labour work visa", "For general site labour."),
      work("construction", "Construction work visa", "For building work.")
    ]
  }),
  country({
    id: "greece",
    name: "Greece",
    flag: "🇬🇷",
    capital: "Athens",
    image: "https://images.unsplash.com/photo-1555993539-1732b0258235?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Athens, Greece",
    summary: "Four work visas.",
    routes: [
      work("driving", "Driving work visa", "For delivery and goods vehicles. A valid driving licence is the usual starting point."),
      work("warehouse", "Warehouse work visa", "For picking, packing, and loading."),
      work("labour", "Labour work visa", "For general site labour."),
      work("construction", "Construction work visa", "For building work.")
    ]
  }),
  country({
    id: "serbia",
    name: "Serbia",
    flag: "🇷🇸",
    capital: "Belgrade",
    image: "https://images.unsplash.com/photo-1665397323958-909c64f2e306?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Belgrade, Serbia",
    summary: "Four work visas.",
    routes: [
      work("driving", "Driving work visa", "For delivery and goods vehicles. A valid driving licence is the usual starting point."),
      work("warehouse", "Warehouse work visa", "For picking, packing, and loading."),
      work("labour", "Labour work visa", "For general site labour."),
      work("construction", "Construction work visa", "For building work.")
    ]
  }),
  country({
    id: "poland",
    name: "Poland",
    flag: "🇵🇱",
    capital: "Warsaw",
    image: "https://images.unsplash.com/photo-1519197924294-4ba991a11128?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Warsaw, Poland",
    summary: "Four work visas.",
    routes: [
      work("driving", "Driving work visa", "For delivery and goods vehicles. A valid driving licence is the usual starting point."),
      work("warehouse", "Warehouse work visa", "For picking, packing, and loading."),
      work("labour", "Labour work visa", "For general site labour."),
      work("construction", "Construction work visa", "For building work.")
    ]
  }),
  country({
    id: "sweden",
    name: "Sweden",
    flag: "🇸🇪",
    capital: "Stockholm",
    image: "https://images.unsplash.com/photo-1509356843151-3e7d96241e11?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Stockholm, Sweden",
    summary: "A job seeker visa, a student visa, and a visit.",
    routes: [
      route("seeker", "Job seeker visa", "job_seeker", "A stay for looking for work. It is not a job offer and it is not a work permit."),
      route("study", "Student visa", "student", "A student visa is separate from a job-seeker stay and a visit."),
      route("visit", "Visit visa", "visit", "A short stay. It is not a work permit.")
    ]
  }),
  country({
    id: "germany",
    name: "Germany",
    flag: "🇩🇪",
    capital: "Berlin",
    image: "https://images.unsplash.com/photo-1554072675-66db59dba46f?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Berlin, Germany",
    summary: "A job seeker visa, a student visa, a scholarship note, and a visit.",
    routes: [
      route("seeker", "Job seeker visa", "job_seeker", "A stay for looking for work. It is not a job offer and it is not a work permit."),
      route("study", "Student visa", "student", "A student visa is separate from a job-seeker stay and a visit."),
      route("scholarship", "Scholarship", "student", "A scholarship is funding. It is not a visa and it is not a place at a school.", "Scholarship"),
      route("visit", "Visit visa", "visit", "A short stay. It is not a work permit.")
    ]
  }),
  country({
    id: "switzerland",
    name: "Switzerland",
    flag: "🇨🇭",
    capital: "Bern",
    image: "https://images.unsplash.com/photo-1527668752968-14dc70a27c95?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Switzerland",
    summary: "A visit visa.",
    routes: [
      route("visit", "Visit visa", "visit", "A short stay. Euroza does not offer a work visa for Switzerland.")
    ]
  }),
  country({
    id: "netherlands",
    name: "Netherlands",
    flag: "🇳🇱",
    capital: "Amsterdam",
    image: "https://images.unsplash.com/photo-1534351590666-13e3e96b5017?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Amsterdam, the Netherlands",
    summary: "A visit visa.",
    routes: [
      route("visit", "Visit visa", "visit", "A short stay. Euroza does not offer a work visa for the Netherlands.")
    ]
  }),
  country({
    id: "austria",
    name: "Austria",
    flag: "🇦🇹",
    capital: "Vienna",
    image: "https://images.unsplash.com/photo-1609856878074-cf31e21ccb6b?auto=format&fit=crop&w=1400&q=80",
    imageAlt: "Vienna, Austria",
    summary: "A visit visa.",
    routes: [
      route("visit", "Visit visa", "visit", "A short stay. Euroza does not offer a work visa for Austria.")
    ]
  })
];

export function findRoute(countryId, routeId) {
  const place = catalogue.find((item) => item.id === countryId);
  if (!place) return null;
  const chosen = place.routes.find((item) => item.id === routeId);
  if (!chosen) return null;
  return { country: place, route: chosen };
}
