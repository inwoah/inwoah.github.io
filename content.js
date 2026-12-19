// Everything the room shows lives here. Edit this file to update the site.
// Anything in [BRACKETS] is a placeholder waiting for your real info.
window.SITE = {
  name: "In Woo Park",
  title: "Senior IT Specialist",
  intro: "IT operations, DevOps and security in Hawaiʻi.",
  email: "inwoo@hawaii.edu",
  links: {
    github: "https://github.com/inwoah",
    linkedin: "https://www.linkedin.com/in/inwoopark/",
    resume: "https://drive.google.com/file/d/1ZhVfGvIJAl4fgeYftpUZkD0DeSm3zKnM/view?usp=sharing",
    youtube: "https://www.youtube.com/@inwoah"
  },

  // Computer
  projects: [
    { name: "Massively Learning Activities", text: "A guide to configuring SAS on-prem at UH TASI, providing data analytics for agencies in the Pacific Islands.", url: "https://github.com/inwoah/Massively-Learning-Activities" },
    { name: "High Performance Computing", text: "Teaching parallelism in POSIX C with OpenMP and MPI, through a simplified brute-force dictionary attack.", url: "https://github.com/inwoah/ICS632_High-Performance-Computing" },
    { name: "Machine Learning and AI", text: "TrashGO, a garbage locator concept using YOLO object detection and transfer learning, plus Kaggle work like Titanic survival.", url: "https://github.com/inwoah/ICS635_Machine-Learning" },
    { name: "Human-Centered AI", text: "Coursework on designing AI systems around the people who use them.", url: "https://github.com/inwoah/ICS691_Human-Centered-AI" }
  ],

  // Camera. Use the ID from a YouTube link: youtube.com/watch?v=THIS_PART
  // From the playlist https://www.youtube.com/playlist?list=PL3CrFUktxCZSH3IWU-Jb4WXzNHgOjrIAq
  channel: { name: "INWOAH", handle: "@inwoah", playlist: "PL3CrFUktxCZSH3IWU-Jb4WXzNHgOjrIAq" },
  videos: [
    { title: "A Modded PSP in 2026 Can Do WHAT?!", id: "aUeiXNk1RlM" },
    { title: "The $60 Retro Headphones Everyone Is Buying", id: "Cx7dRdOWLuM" },
    { title: "Is the DJI Pocket 4 Actually Worth It? (3 Months Later)", id: "0vAXNkmhmuw" },
    { title: "MacBook Neo 1 Month Review: The ULTIMATE Travel Laptop?", id: "CpKaIq79E1g" },
    { title: "Desk Cable Management Guide | Under $1000", id: "1bOGMSL1KcI" },
    { title: "Downsizing my GAMING PC in 10 minutes ?! (ft. Kendrick Lamar)", id: "fCbvk8GaN8I" },
    { title: "I spent $400 to find your next mouse", id: "WB2hp7jjcPc" },
    { title: "3 reasons why the cloud SUCKS (i built a NAS to prove it)", id: "XQpOv94n7TU" },
    { title: "i quit my job as a senior IT specialist to live in the mountains of Alaska (100 SUBSCRIBER SPECIAL!)", id: "SVORQY5WhOo" },
    { title: "i broke my iphone while sleeping??? (GENUINE CRASH OUT)", id: "2t_fBkCB0pQ" },
    { title: "8 Things to Know BEFORE Studying CS (2025 YAP EDITION)", id: "ExNq9IGW3_M" },
  ],

  // Closet
  designs: [
    { name: "VBCH Hawaii", text: "Tee design: front chest hit and back print.", images: ["designs/vbch-2.webp", "designs/vbch-1.webp", "designs/vbch-3.webp"] }
    // { name: "Brand name", text: "What it is", images: ["designs/brand1.webp"] }
  ],

  // Storage cart. Shown oldest to newest, like a badge case.
  achievements: [
    { year: "2021", name: "B.S. Computer Science", text: "Bachelor's degree in computer science.", kind: "edu" },
    { year: "[YEAR]", name: "IT Systems Support", text: "Migrated websites, tracked malware, configured servers, and led DevOps projects like an ELK Stack deployment.", kind: "job" },
    { year: "2023", name: "M.S. Computer Science", text: "Master's degree in computer science.", kind: "edu" },
    { year: "2023", name: "IT Specialist: Customer Support", text: "Monitored operational security trends and wrote the SOP for onboarding, training and Tier 2 troubleshooting.", kind: "job" },
    { year: "2023", name: "CompTIA Security+", text: "Core cybersecurity principles and practice.", kind: "cert" },
    { year: "2023", name: "CompTIA Linux+", text: "Linux administration and operation.", kind: "cert" },
    { year: "2024", name: "AWS Developer – Associate", text: "Building and deploying applications on AWS.", kind: "cert" },
    { year: "2025", name: "Sr. IT Specialist · Telecom Administrator", text: "Managing desk phones, SVoIPs, iPhones and tablets, and ECVoIP phones across HQ-INDOPACOM.", kind: "job" },
    { year: "2025", name: "CompTIA CySA+", text: "Cybersecurity analyst: threat detection, analysis and response.", kind: "cert" },
    { year: "2025", name: "IT Specialist (GS-11)", text: "Promoted to GS-11.", kind: "job" },
    { year: "2026", name: "IT Specialist (GS-12)", text: "Promoted to GS-12.", kind: "job" },
    { year: "2027", name: "IT Specialist (GS-13)", text: "Next goal: GS-13.", kind: "job" },
    { year: "2027", name: "CompTIA SecurityX", text: "Next goal: expert-level security architecture and engineering.", kind: "cert" }
  ],

  // Walkman: plays this song's 30-second Apple Music preview right in the page (looped).
  // Looked up by name on Apple's public iTunes Search. Set to null to use the playlist below instead.
  song: { title: "REVIVAL'S IN THE AIR", artist: "Forrest Frank", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/dc/e0/8d/dce08d36-6254-7c56-5284-850679de843b/mzaf_3539992652588454857.plus.aac.p.m4a" },

  // Walkman. The headphones open this playlist in a player docked at the bottom.
  // Paste any Apple Music or Spotify playlist/album/artist link here.
  // Apple Music and Spotify play 30-second previews unless the visitor is signed in.
  playlist: {
    title: "Forrest Frank Essentials",
    url: "https://music.apple.com/us/playlist/forrest-frank-essentials/pl.ec51bd4e66d041ec93d4595f97389702"
  },

  // Optional: your own audio files in /music. Used only if playlist.url is empty;
  // with neither, the Walkman plays built-in chiptune.
  music: [
    // { title: "Song", artist: "Artist", src: "music/song.mp3" }
  ]
};
