/*
  Everything shown on the globe lives in this file.
  To add a person or a stop, copy a block and change the text.
    lat, lon : position of the building (right-click a spot in Google Maps to copy them)
    label    : short text beside the pin;  side: "left" or "right" of the pin
    map      : what to look up when someone clicks "Building on map"
*/
window.GLOBE_VIEWS = {
  mentors: {
    places: [
      {
        id: "sfu", label: "Taboada · Hedberg", side: "left",
        lat: 49.28017, lon: -122.91678,
        title: "Burnaby (Greater Vancouver), Canada",
        uni: "Simon Fraser University", uniUrl: "https://www.sfu.ca/",
        dept: "Linguistics", deptUrl: "https://www.sfu.ca/linguistics.html",
        building: "Robert C. Brown Hall", map: "Robert C. Brown Hall, Simon Fraser University, Burnaby",
        people: [
          { name: "Maite Taboada", url: "https://www.sfu.ca/linguistics/about/people/faculty/taboada.html",
            text: "Rhetorical Structure Theory (RST) and discourse coherence annotation." },
          { name: "Nancy Hedberg", url: "https://www.sfu.ca/~hedberg/",
            text: "Cognitive status and referring expressions across languages." }
        ]
      },
      {
        id: "uiuc", label: "Maskharashvili", side: "right",
        lat: 40.10621, lon: -88.22617,
        title: "Urbana-Champaign, United States",
        uni: "University of Illinois Urbana-Champaign", uniUrl: "https://illinois.edu/",
        dept: "Linguistics", deptUrl: "https://linguistics.illinois.edu/",
        building: "Literatures, Cultures & Linguistics Building", map: "707 S Mathews Ave, Urbana, IL 61801",
        people: [
          { name: "Aleksandre Maskharashvili", url: "https://linguistics.illinois.edu/directory/profile/am172",
            text: "LLM-based approaches to investigate discourse coherence." }
        ]
      },
      {
        id: "edinburgh", label: "Rohde", side: "left",
        lat: 55.94519, lon: -3.18782,
        title: "Edinburgh, United Kingdom",
        uni: "University of Edinburgh", uniUrl: "https://www.ed.ac.uk/",
        dept: "Philosophy, Psychology & Language Sciences", deptUrl: "https://ppls.ed.ac.uk/",
        building: "Dugald Stewart Building", map: "Dugald Stewart Building, 3 Charles Street, Edinburgh EH8 9AD",
        people: [
          { name: "Hannah Rohde", url: "https://pragmatics.ppls.ed.ac.uk/~hannah/",
            text: "Broader perspectives on coherence and discourse processing." }
        ]
      },
      {
        id: "oxford", label: "Altshuler", side: "right",
        lat: 51.76002, lon: -1.26387,
        title: "Oxford, United Kingdom",
        uni: "University of Oxford", uniUrl: "https://www.ox.ac.uk/",
        dept: "Linguistics, Philology & Phonetics", deptUrl: "https://www.ling-phil.ox.ac.uk/",
        building: "Schwarzman Centre for the Humanities", map: "Schwarzman Centre for the Humanities, Woodstock Road, Oxford OX2 6GG",
        people: [
          { name: "Daniel Altshuler", url: "https://www.ling-phil.ox.ac.uk/people/daniel-altshuler",
            text: "Segmented Discourse Representation Theory (SDRT), especially for discourse structure and interpretation in literature." }
        ]
      }
    ],
    routes: []
  },

  path: {
    places: [
      {
        id: "ubc", label: "UBC", side: "left",
        lat: 49.26398, lon: -123.25295,
        title: "Vancouver, Canada",
        uni: "University of British Columbia", uniUrl: "https://www.ubc.ca/",
        building: "Faculty of Education, Neville Scarfe Building", map: "Neville Scarfe Building, 2125 Main Mall, Vancouver",
        people: [{ name: "2015–2018", text: "M.Ed., Education (Applied Linguistics)." }]
      },
      {
        id: "sfu-study", label: "SFU", side: "right",
        lat: 49.28017, lon: -122.91678,
        title: "Burnaby (Greater Vancouver), Canada",
        uni: "Simon Fraser University", uniUrl: "https://www.sfu.ca/",
        building: "Burnaby campus", map: "Simon Fraser University, Burnaby",
        people: [{ name: "2018–2024", text: "B.Sc., Statistics major and Linguistics minor." }]
      },
      {
        id: "uiuc-study", label: "Illinois", side: "left",
        lat: 40.10621, lon: -88.22617,
        title: "Urbana-Champaign, United States",
        uni: "University of Illinois Urbana-Champaign", uniUrl: "https://illinois.edu/",
        building: "Literatures, Cultures & Linguistics Building", map: "707 S Mathews Ave, Urbana, IL 61801",
        people: [{ name: "2025–2030 (expected)", text: "Ph.D., Linguistics (Computational Linguistics track)." }]
      },
      {
        id: "uchicago", label: "UChicago", side: "right",
        lat: 41.79065, lon: -87.60282,
        title: "Chicago, United States",
        uni: "University of Chicago", uniUrl: "https://www.uchicago.edu/",
        building: "Computer Science, John Crerar Library", map: "John Crerar Library, 5730 S Ellis Ave, Chicago",
        people: [{ name: "2026", text: "Visiting Student, Computer Science (hosted by Prof. Mina Lee)." }]
      },
      {
        id: "zurich", label: "Zürich", side: "right",
        lat: 47.3769, lon: 8.5417,
        title: "Zürich, Switzerland",
        map: "Zürich, Switzerland",
        people: [{ name: "SIG Writing Research School, 2026", text: "Keystroke logging, keystroke data analysis and writing with AI." }]
      }
    ],
    routes: [["ubc", "sfu-study"], ["sfu-study", "uiuc-study"], ["uiuc-study", "uchicago"], ["uiuc-study", "zurich"]]
  }
};
