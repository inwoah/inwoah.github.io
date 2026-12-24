// Everything the room shows lives here. Edit this file to update the site.
// Anything in [BRACKETS] is a placeholder waiting for your real info.
window.SITE = {
  name: "In Woo Park",
  title: "Senior IT Specialist",
  intro: "IT operations, DevOps and security in Hawaiʻi.",
  email: "inwoo@hawaii.edu",
  links: {
    blog: "https://inwoah.github.io/blog/",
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
  // Backyard boombox playlist.
  // Just a title and artist is enough: the 30-second Apple preview is looked up automatically (or paste a "preview" URL).
  backyard: [   // from the "Absolute Jammers" YouTube playlist; a random one plays each time you walk out or press the boombox
    { title: "Kyouran Hey Kids!!", artist: "THE ORAL CIGARETTES", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/02/da/c8/02dac8e6-70b5-fc0a-d31d-bf4cab7bc4c2/mzaf_4998254113717568575.plus.aac.p.m4a" },
    { title: "Black Catcher", artist: "Vickeblanka", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/72/1f/81/721f8150-9e02-bc81-ae38-004baf64bd2a/mzaf_13307220116577833618.plus.aac.p.m4a" },
    { title: "Racing Into The Night", artist: "YOASOBI", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/4e/73/ae/4e73ae7f-96d6-5100-d3d3-3c50c28a1f19/mzaf_6031201848020469124.plus.aac.p.m4a" },
    { title: "Shinsekai", artist: "BUMP OF CHICKEN", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d4/09/89/d40989d5-2a83-d5b2-c7ff-a00ecf95be16/mzaf_10565189092432625763.plus.aac.p.m4a" },
    { title: "Crying for Rain", artist: "Minami", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/9f/5b/42/9f5b426a-412b-7521-0675-212b1a1bf2c4/mzaf_7871027098730379402.plus.aac.p.m4a" },
    { title: "Gurenge", artist: "LiSA", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/d7/45/22/d7452274-6107-7ace-420b-1b509d55d067/mzaf_15546458713313472040.plus.aac.p.m4a" },
    { title: "Haru wo Tsugeru", artist: "yama", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/8c/0b/fc/8c0bfcfb-6826-6b13-3659-b138d034fb49/mzaf_3569587622401082027.plus.aac.p.m4a" },
    { title: "Kaikai Kitan", artist: "Eve", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/c7/4b/36/c74b3683-4214-1047-27be-23663e9ed170/mzaf_15298360588835377886.plus.aac.p.m4a" },
    { title: "Halzion", artist: "YOASOBI", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/91/a1/c3/91a1c3c2-57f7-c6ba-3ec3-a379c456ab32/mzaf_18358454491248791452.plus.aac.p.m4a" },
    { title: "A Cruel Angel's Thesis", artist: "Yoko Takahashi", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/bc/73/1b/bc731b20-2b4a-aa0a-08e3-cdead8d612bf/mzaf_2050640833676529854.plus.aac.p.m4a" },
    { title: "Homura", artist: "LiSA", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/0b/4a/47/0b4a47b3-159e-fdb0-c2a2-608a1c3a8bb1/mzaf_4434592051303284611.plus.aac.p.m4a" },
    { title: "Compared Child", artist: "TUYU", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/27/04/9f/27049f97-393b-1ae4-7402-9157beb834f9/mzaf_9838437107261446467.plus.aac.p.m4a" },
    { title: "Hello, world!", artist: "BUMP OF CHICKEN", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/da/ca/41/daca4181-71c8-684b-533d-2cf0719e92f1/mzaf_9735568930787133942.plus.aac.p.m4a" },
    { title: "Heart Forecast", artist: "Eve", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/69/bd/69/69bd69df-f400-e6a3-eb64-9c6cb069dc22/mzaf_5820278921751129410.plus.aac.p.m4a" },
    { title: "Inferno", artist: "Mrs. GREEN APPLE", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ac/c0/17/acc017cc-c110-03bb-c94a-8195e6568698/mzaf_17290573489629338079.plus.aac.p.m4a" },
    { title: "Gunjo", artist: "YOASOBI", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/08/0d/94/080d94eb-4af2-1416-d4fe-4aaa2fb2919d/mzaf_17295798808182675603.plus.aac.p.m4a" },
    { title: "Fairy Tail Main Theme", artist: "Yasuharu Takanashi", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/89/f1/f1/89f1f1a4-4c8d-87f6-9a49-2d48eddababe/mzaf_17015993820667492339.plus.aac.p.m4a" },
    { title: "Taisho Roman", artist: "YOASOBI", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/aa/06/65/aa06655f-672a-6063-26f6-d6064c3eb922/mzaf_13425059487982096067.plus.aac.p.m4a" },
    { title: "Naimononedari", artist: "KANA-BOON", preview: "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/95/f8/ba/95f8ba35-0719-4dda-ccaf-05a323a421dc/mzaf_16478884303782496246.plus.aac.p.m4a" }
  ],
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
