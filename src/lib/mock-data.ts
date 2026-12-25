import type {
  EventItem,
  GuideSection,
  MomentItem,
  SemesterCalendarItem,
  TeamMember,
} from "@/lib/types";

export const upcomingEvents: readonly EventItem[] = [
  {
    id: "sankranti-sambaralu-2027",
    title: "Sankranti Sambaralu 2027",
    summary:
      "Welcome the harvest season with Telugu folk performances, rangoli, traditional games, and a shared festive dinner.",
    date: "January 14, 2027",
    time: "5:00 PM",
    location: "North Campus OAT, IIT Mandi",
    category: "Festival",
    feeText: "₹150 via Google Form",
    featured: true,
  },
  {
    id: "telugu-movie-night-2027",
    title: "Telugu Movie Night",
    summary:
      "Settle in for a much-loved Telugu film, campus snacks, and an easy evening with the community.",
    date: "February 6, 2027",
    time: "6:30 PM",
    location: "North Campus, IIT Mandi",
    category: "Movie Night",
    feeText: "Free",
  },
  {
    id: "ugadi-pachadi-meetup-2027",
    title: "Ugadi Pachadi & Meetup",
    summary:
      "Share the flavours of Ugadi, meet new friends, and talk about the traditions that make the new year special.",
    date: "March 19, 2027",
    time: "4:30 PM",
    location: "North Campus, IIT Mandi",
    category: "Meetup",
    feeText: "Free",
  },
];

export const pastMoments: readonly MomentItem[] = [
  {
    id: "bathukamma-night-2026",
    title: "Bathukamma Night",
    date: "October 2026",
    location: "North Campus, IIT Mandi",
    description:
      "A circle of seasonal flowers, songs, and shared stories brought a piece of Telangana's Bathukamma celebration to Kamand.",
    category: "Festival",
  },
  {
    id: "freshers-2026",
    title: "Freshers' 2026",
    date: "August 2026",
    location: "IIT Mandi",
    description:
      "An informal welcome for new students, with introductions, campus tips, and plenty of time to find familiar faces.",
    category: "Community",
  },
  {
    id: "ugadi-cultural-eve-2026",
    title: "Ugadi Cultural Eve",
    date: "March 2026",
    location: "IIT Mandi",
    description:
      "Music, performances, and festive food made a warm gathering for students celebrating the Telugu new year.",
    category: "Festival",
  },
  {
    id: "hostel-chai-cricket-2026",
    title: "Hostel Chai & Cricket",
    date: "February 2026",
    location: "North Campus hostels, IIT Mandi",
    description:
      "A relaxed hostel-side meetup for chai, friendly cricket chatter, and catching up between classes.",
    category: "Campus life",
  },
];

export const semesterCalendar: readonly SemesterCalendarItem[] = [
  {
    id: "jan-2027",
    month: "January",
    date: "January 14",
    title: "Sankranti Sambaralu",
    description: "Harvest festival gathering with cultural performances and traditional games.",
  },
  {
    id: "feb-2027",
    month: "February",
    date: "February 6",
    title: "Telugu Movie Night",
    description: "A relaxed film evening and community catch-up.",
  },
  {
    id: "mar-2027",
    month: "March",
    date: "March 19",
    title: "Ugadi Pachadi & Meetup",
    description: "Celebrate the Telugu new year and share the flavours of Ugadi.",
  },
  {
    id: "apr-2027",
    month: "April",
    date: "To be announced",
    title: "End-of-Term Chai",
    description: "A low-key chance to connect before the semester break.",
  },
  {
    id: "may-2027",
    month: "May",
    date: "To be announced",
    title: "Summer Check-In",
    description: "An online catch-up for students away from campus.",
  },
  {
    id: "jun-2027",
    month: "June",
    date: "To be announced",
    title: "Monsoon Meetup",
    description: "Reconnect over snacks as the new academic term approaches.",
  },
  {
    id: "jul-2027",
    month: "July",
    date: "To be announced",
    title: "New Batch Welcome",
    description: "Meet incoming students and help them find their feet at IIT Mandi.",
  },
  {
    id: "aug-2027",
    month: "August",
    date: "To be announced",
    title: "Freshers' Gathering",
    description: "A friendly introduction to Telugu Community and campus life.",
  },
  {
    id: "sep-2027",
    month: "September",
    date: "To be announced",
    title: "Onam & Ganesh Chaturthi Catch-Up",
    description: "A cross-community seasonal gathering; details will follow campus schedules.",
  },
  {
    id: "oct-2027",
    month: "October",
    date: "To be announced",
    title: "Bathukamma Celebration",
    description: "Celebrate the floral festival with songs, colour, and community.",
  },
  {
    id: "nov-2027",
    month: "November",
    date: "To be announced",
    title: "Semester Wrap-Up",
    description: "Share a meal and look back on the semester together.",
  },
];

export const freshersGuide: readonly GuideSection[] = [
  {
    id: "reaching-kamand",
    title: "Reaching Kamand",
    introduction:
      "IIT Mandi's Kamand campus is in the Mandi district of Himachal Pradesh. Plan the connecting journey as carefully as your flight or train.",
    tips: [
      "Compare flights to Chandigarh and Delhi, then check current onward bus and road connections to Mandi before booking.",
      "Volvo and HRTC buses commonly connect travellers with Mandi; routes, schedules, and boarding points change, so confirm directly with the operator.",
      "From Mandi, arrange the final leg to Kamand using the current campus shuttle guidance or a local cab. Confirm availability and timings ahead of arrival.",
      "Share your expected arrival time with your hostel or student contact, especially if you will reach after dark, and keep your ID and admission documents handy.",
    ],
  },
  {
    id: "himachal-packing-list",
    title: "Himachal Packing List",
    introduction:
      "Kamand's mountain weather can shift quickly and feel very different from the plains. Pack layers and check the forecast for your arrival week.",
    tips: [
      "Pack winter thermals, warm layers, and a weatherproof outer layer for cold evenings and winter months.",
      "Bring rain gear such as a compact umbrella or rain jacket for the monsoon season.",
      "Comfortable walking or trekking shoes are useful on steep campus paths; break in new shoes before arriving.",
      "Bring personal medicines and a few hostel essentials, but check current institute and hostel instructions before packing bulky items.",
    ],
  },
  {
    id: "hostel-food-tips",
    title: "Hostel, Mess & Food Tips",
    introduction:
      "Give yourself time to settle into North or South Campus hostel routines and discover the food options around you.",
    tips: [
      "Check your hostel allocation and the latest hostel and mess notices for check-in times, room essentials, and dining arrangements.",
      "Ask Telugu seniors where to find familiar South Indian staples nearby; availability and shop hours can change with the term.",
      "If you have dietary needs or allergies, contact the relevant institute staff early to understand available support.",
      "Keep a reusable water bottle and a few familiar snacks for your first day while you learn campus routes and meal timings.",
    ],
  },
  {
    id: "settling-in-seniors",
    title: "Settling In & Seniors",
    introduction:
      "You do not need to figure everything out on day one. Telugu students across batches help incoming students feel at home, especially during orientation week.",
    tips: [
      "Look out for the Telugu Community during orientation week for introductions, campus pointers, and a familiar face.",
      "Reach out to current cohort representatives or join a community meetup to connect with students from Telangana and Andhra Pradesh.",
      "Ask seniors for practical pointers, and confirm academic, travel, and administrative details with official IIT Mandi sources.",
      "Join the official student and hostel communication channels shared by the institute for time-sensitive updates, and take settling in one step at a time.",
    ],
  },
];

export const coreTeam: readonly TeamMember[] = [
  {
    id: "team-4th-year",
    name: "4th Year Representative",
    role: "Community mentor",
    cohort: "4th Year",
    bio: "Helps preserve community traditions and supports cross-batch coordination.",
  },
  {
    id: "team-3rd-year",
    name: "3rd Year Representative",
    role: "Events coordinator",
    cohort: "3rd Year",
    bio: "Coordinates festival planning and helps bring student ideas to life.",
  },
  {
    id: "team-2nd-year",
    name: "2nd Year Representative",
    role: "Community coordinator",
    cohort: "2nd Year",
    bio: "Welcomes students into the community and keeps everyone connected.",
  },
  {
    id: "team-1st-year",
    name: "1st Year Representative",
    role: "Freshers' liaison",
    cohort: "1st Year",
    bio: "Shares a new student's perspective and helps incoming freshers feel at home.",
  },
];
