import type {
  AcademicYear,
  ActorRef,
  AlumniProfile,
  AuditEntry,
  CommitteeMember,
  Complaint,
  CoreTeamProfile,
  DemoState,
  EventItem,
  Festival,
  FestivalEvent,
  GuideSection,
  ISODateTime,
  MomentItem,
  AlumniTag,
  PaymentStatus,
  Registration,
  RegistrationConfig,
  SemesterCalendarItem,
  Term,
  Viewer,
  VolunteerSignup,
} from "@/lib/types";
import { site } from "@/config/site";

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
    feeText: "â‚¹150 via Google Form",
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
    description: `A friendly introduction to ${site.name} and campus life.`,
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
      `Look out for ${site.name} during orientation week for introductions, campus pointers, and a familiar face.`,
      "Reach out to current cohort representatives or join a community meetup to connect with students from Telangana and Andhra Pradesh.",
      "Ask seniors for practical pointers, and confirm academic, travel, and administrative details with official IIT Mandi sources.",
      "Join the official student and hostel communication channels shared by the institute for time-sensitive updates, and take settling in one step at a time.",
    ],
  },
];

export const coreTeam: readonly CoreTeamProfile[] = [
  {
    id: "team-4th-year-1",
    name: "Member 1",
    role: "",
    cohort: "4th Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-4th-year-2",
    name: "Member 2",
    role: "",
    cohort: "4th Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-4th-year-3",
    name: "Member 3",
    role: "",
    cohort: "4th Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-4th-year-4",
    name: "Member 4",
    role: "",
    cohort: "4th Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-4th-year-5",
    name: "Member 5",
    role: "",
    cohort: "4th Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-3rd-year-1",
    name: "Member 1",
    role: "",
    cohort: "3rd Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-3rd-year-2",
    name: "Member 2",
    role: "",
    cohort: "3rd Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-3rd-year-3",
    name: "Member 3",
    role: "",
    cohort: "3rd Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-3rd-year-4",
    name: "Member 4",
    role: "",
    cohort: "3rd Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-3rd-year-5",
    name: "Member 5",
    role: "",
    cohort: "3rd Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-2nd-year-1",
    name: "Member 1",
    role: "",
    cohort: "2nd Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-2nd-year-2",
    name: "Member 2",
    role: "",
    cohort: "2nd Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-2nd-year-3",
    name: "Member 3",
    role: "",
    cohort: "2nd Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-2nd-year-4",
    name: "Member 4",
    role: "",
    cohort: "2nd Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-2nd-year-5",
    name: "Member 5",
    role: "",
    cohort: "2nd Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-1st-year-1",
    name: "Member 1",
    role: "",
    cohort: "1st Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-1st-year-2",
    name: "Member 2",
    role: "",
    cohort: "1st Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-1st-year-3",
    name: "Member 3",
    role: "",
    cohort: "1st Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-1st-year-4",
    name: "Member 4",
    role: "",
    cohort: "1st Year",
    bio: "",
    branch: "Branch to be added",
  },
  {
    id: "team-1st-year-5",
    name: "Member 5",
    role: "",
    cohort: "1st Year",
    bio: "",
    branch: "Branch to be added",
  },
];

const demoActor: ActorRef = {
  id: "demo-admin-01",
  name: "Demo Admin 01",
  role: "admin",
};

const demoStudents: Viewer[] = [
  {
    id: "demo-student-y1",
    role: "student",
    name: "Demo Student Y1",
    email: "demo.y1@students.iitmandi.ac.in",
    year: "Y1",
  },
  {
    id: "demo-student-y3",
    role: "student",
    name: "Demo Student Y3",
    email: "demo.y3@students.iitmandi.ac.in",
    year: "Y3",
  },
  {
    id: "demo-student-pg",
    role: "student",
    name: "Demo Student PG",
    email: "demo.pg@students.iitmandi.ac.in",
    year: "PG",
  },
];

const terms: Term[] = [
  {
    id: "odd-2026",
    label: "Odd Sem 2026",
    academicYear: "2026-27",
    kind: "odd",
    startsAt: "2026-07-01T00:00:00.000Z",
    endsAt: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "even-2027",
    label: "Even Sem 2027",
    academicYear: "2026-27",
    kind: "even",
    startsAt: "2027-01-01T00:00:00.000Z",
    endsAt: "2027-06-01T00:00:00.000Z",
  },
];

function demoWindow(opensAt: ISODateTime, closesAt: ISODateTime) {
  return { opensAt, closesAt, override: "auto" as const };
}

// Telugu strings need native-speaker proofreading before launch.
const festivals: Festival[] = [
  {
    id: "freshers-meetup-2026",
    slug: "freshers-meetup-2026",
    termId: "odd-2026",
    name: { en: "Freshers' Meetup" },
    tagline: { en: "A familiar welcome at Kamand" },
    description: { en: "A friendly start to the year for Telugu students." },
    startsAt: "2026-08-12T10:00:00.000Z",
    endsAt: "2026-08-12T16:00:00.000Z",
    galleryUrl: null,
    volunteerWindow: demoWindow("2026-07-20T00:00:00.000Z", "2026-08-10T00:00:00.000Z"),
    deletedAt: null,
    updatedAt: "2026-08-01T08:00:00.000Z",
    updatedBy: demoActor,
  },
  {
    id: "ganesh-chaturthi-2026",
    slug: "ganesh-chaturthi-2026",
    termId: "odd-2026",
    name: { en: "Ganesh Chaturthi", te: "à°µà°¿à°¨à°¾à°¯à°• à°šà°µà°¿à°¤à°¿" },
    tagline: { en: "A festive evening together" },
    description: { en: "A community celebration with prayer, art, and a shared meal." },
    startsAt: "2026-09-06T10:00:00.000Z",
    endsAt: "2026-09-06T17:00:00.000Z",
    galleryUrl: null,
    volunteerWindow: demoWindow("2026-08-10T00:00:00.000Z", "2026-09-04T00:00:00.000Z"),
    deletedAt: null,
    updatedAt: "2026-08-25T10:00:00.000Z",
    updatedBy: demoActor,
  },
  {
    id: "sankranti-2027",
    slug: "sankranti-sambaralu-2027",
    termId: "even-2027",
    name: { en: "Sankranti Sambaralu", te: "à°¸à°‚à°•à±à°°à°¾à°‚à°¤à°¿" },
    tagline: { en: "Harvest traditions at Kamand" },
    description: { en: "Two days of Telugu folk performances, games, and shared food." },
    startsAt: "2027-01-13T18:30:00.000Z",
    endsAt: "2027-01-15T18:29:00.000Z",
    galleryUrl: null,
    volunteerWindow: demoWindow("2026-12-01T00:00:00.000Z", "2027-01-10T00:00:00.000Z"),
    deletedAt: null,
    updatedAt: "2026-12-01T09:00:00.000Z",
    updatedBy: demoActor,
  },
  {
    id: "ugadi-2027",
    slug: "ugadi-2027",
    termId: "even-2027",
    name: { en: "Ugadi", te: "à°‰à°—à°¾à°¦à°¿" },
    tagline: { en: "A new year, shared together" },
    description: { en: "Welcome the Telugu new year with food, stories, and community." },
    startsAt: "2027-03-19T10:00:00.000Z",
    endsAt: "2027-03-19T17:00:00.000Z",
    galleryUrl: null,
    volunteerWindow: demoWindow("2027-02-20T00:00:00.000Z", "2027-03-16T00:00:00.000Z"),
    deletedAt: null,
    updatedAt: "2027-02-25T09:00:00.000Z",
    updatedBy: demoActor,
  },
];

function makeEvent(
  id: string,
  festivalId: string,
  title: string,
  dates: readonly [ISODateTime, ISODateTime],
  category: FestivalEvent["category"],
  registration: RegistrationConfig,
  options: Partial<Pick<
    FestivalEvent,
    "manualStatus" | "statusNote" | "overrideStartsAt" | "overrideEndsAt" | "payment"
  >> = {},
): FestivalEvent {
  return {
    id,
    festivalId,
    title: { en: title },
    description: { en: `${title} is a fictional demo activity for ${site.name}.` },
    category,
    venue: { en: "North Campus, IIT Mandi" },
    startsAt: dates[0],
    endsAt: dates[1],
    rules: null,
    eligibility: null,
    manualStatus: null,
    statusNote: null,
    overrideStartsAt: null,
    overrideEndsAt: null,
    registration,
    payment: null,
    deletedAt: null,
    updatedAt: "2026-12-01T09:00:00.000Z",
    updatedBy: demoActor,
    ...options,
  };
}

function individual(maxCapacity: number | null = null): RegistrationConfig {
  return {
    mode: "individual",
    ...demoWindow("2026-01-01T00:00:00.000Z", "2027-12-31T23:59:00.000Z"),
    maxCapacity,
  };
}

function coreTeams(maxCapacity: number | null = null): RegistrationConfig {
  return {
    mode: "core_teams",
    ...demoWindow("2026-01-01T00:00:00.000Z", "2027-12-31T23:59:00.000Z"),
    maxCapacity,
  };
}

function selfTeams(maxCapacity: number | null = null): RegistrationConfig {
  return {
    mode: "self_teams",
    ...demoWindow("2026-01-01T00:00:00.000Z", "2027-12-31T23:59:00.000Z"),
    maxCapacity,
    minTeamSize: 2,
    maxTeamSize: 5,
  };
}

const events: FestivalEvent[] = [
  makeEvent("freshers-welcome-mixer", "freshers-meetup-2026", "Freshers' Welcome Mixer", ["2026-08-12T10:00:00.000Z", "2026-08-12T12:00:00.000Z"], "cultural", individual()),
  makeEvent("campus-quest", "freshers-meetup-2026", "Campus Quest", ["2026-08-12T12:00:00.000Z", "2026-08-12T14:00:00.000Z"], "game", coreTeams()),
  makeEvent("newcomer-quiz", "freshers-meetup-2026", "Newcomer Quiz Teams", ["2026-08-12T14:00:00.000Z", "2026-08-12T15:00:00.000Z"], "competition", selfTeams(12)),
  makeEvent("ganesh-puja", "ganesh-chaturthi-2026", "Ganesh Puja", ["2026-09-06T10:00:00.000Z", "2026-09-06T11:00:00.000Z"], "puja", { mode: "none" }),
  makeEvent("rangoli-contest", "ganesh-chaturthi-2026", "Rangoli Contest", ["2026-09-06T11:00:00.000Z", "2026-09-06T13:00:00.000Z"], "competition", individual(5)),
  makeEvent("modak-workshop", "ganesh-chaturthi-2026", "Modak Workshop", ["2026-09-06T13:00:00.000Z", "2026-09-06T15:00:00.000Z"], "food", individual()),
  makeEvent("sankranti-sambaralu", "sankranti-2027", "Sankranti Sambaralu", ["2027-01-14T11:30:00.000Z", "2027-01-14T16:00:00.000Z"], "cultural", { mode: "external", externalUrl: site.urls.eventRegistration }),
  makeEvent("kite-relay", "sankranti-2027", "Kite Relay", ["2027-01-14T09:00:00.000Z", "2027-01-14T11:00:00.000Z"], "game", coreTeams()),
  makeEvent("harvest-quiz", "sankranti-2027", "Harvest Quiz Teams", ["2027-01-14T10:00:00.000Z", "2027-01-14T11:00:00.000Z"], "competition", selfTeams()),
  makeEvent("sankranti-community-dinner", "sankranti-2027", "Sankranti Community Dinner", ["2027-01-14T14:00:00.000Z", "2027-01-14T16:00:00.000Z"], "food", individual(50), {
    payment: {
      amountInr: 150,
      payeeName: "Demo Community Collector",
      payeeUpiId: "demo.collector@upi",
      seatHoldHours: 4,
    },
  }),
  makeEvent("telugu-movie-night", "sankranti-2027", "Telugu Movie Night", ["2027-02-06T13:00:00.000Z", "2027-02-06T16:00:00.000Z"], "cultural", { mode: "none" }),
  makeEvent("ugadi-community-gathering", "ugadi-2027", "Ugadi Community Gathering", ["2027-03-19T10:00:00.000Z", "2027-03-19T13:00:00.000Z"], "cultural", { mode: "external", externalUrl: site.urls.eventRegistration }),
  makeEvent("ugadi-pachadi-cooking", "ugadi-2027", "Ugadi Pachadi Cooking", ["2027-03-19T13:00:00.000Z", "2027-03-19T15:00:00.000Z"], "food", individual(16), {
    manualStatus: "rescheduled",
    statusNote: { en: "The cooking session has a revised schedule." },
    overrideStartsAt: "2027-03-20T13:00:00.000Z",
    overrideEndsAt: "2027-03-20T15:00:00.000Z",
  }),
  makeEvent("ugadi-folk-games", "ugadi-2027", "Ugadi Folk Games", ["2027-03-19T14:00:00.000Z", "2027-03-19T16:00:00.000Z"], "game", selfTeams(), {
    manualStatus: "cancelled",
    statusNote: { en: "This fictional demo event is cancelled." },
  }),
  makeEvent("demo-live-checkin", "freshers-meetup-2026", "Demo Live Now: Community Check-In", ["2026-12-20T17:00:00.000Z", "2026-12-20T18:00:00.000Z"], "other", individual()),
];

const yearFor = (index: number): AcademicYear =>
  (["Y1", "Y2", "Y3", "Y4", "PG"] as const)[index % 5];

function makeRegistration(index: number, eventId: string): Registration {
  const event = events.find((item) => item.id === eventId);
  const paymentConfig = event?.payment ?? null;
  const paid = paymentConfig !== null;
  const isCoreTeamEvent = event?.registration.mode === "core_teams";
  const isSelfTeamEvent = event?.registration.mode === "self_teams";
  const year = yearFor(index);
  const status = index === 12 ? "withdrawn" : "active";
  const paymentStatus: PaymentStatus = paid
    ? (["pending_verification", "verified", "awaiting_utr"] as const)[index % 3]
    : "not_required";
  return {
    id: `demo-registration-${String(index + 1).padStart(2, "0")}`,
    eventId,
    userId: `demo-participant-${String(index + 1).padStart(2, "0")}`,
    userName: `Demo Participant ${String(index + 1).padStart(2, "0")}`,
    userEmail: `demo.participant${String(index + 1).padStart(2, "0")}@students.iitmandi.ac.in`,
    year,
    skill: isCoreTeamEvent ? ((index % 3) + 1) as 1 | 2 | 3 : null,
    playerRole: isCoreTeamEvent ? "Player" : null,
    teamId: isSelfTeamEvent ? `demo-team-${eventId}-${index}` : null,
    status,
    createdAt: "2026-12-10T10:00:00.000Z",
    withdrawnAt: status === "withdrawn" ? "2026-12-12T10:00:00.000Z" : null,
    withdrawnBy: null,
    payment: paid
      ? {
          status: paymentStatus,
          amountInr: paymentConfig?.amountInr ?? 0,
          payeeUpiId: paymentConfig?.payeeUpiId ?? "demo.collector@upi",
          utr:
            paymentStatus === "pending_verification" || paymentStatus === "verified"
              ? String(400000000000 + index + 1)
              : null,
          submittedAt:
            paymentStatus === "pending_verification" || paymentStatus === "verified"
              ? "2026-12-10T10:05:00.000Z"
              : null,
          verifiedAt:
            paymentStatus === "verified" ? "2026-12-10T12:00:00.000Z" : null,
          verifiedBy: null,
        }
      : null,
    checkedInAt: null,
    checkedInBy: null,
  };
}

const registrationEventCounts: readonly (readonly [string, number])[] = [
  ["freshers-welcome-mixer", 4],
  ["campus-quest", 4],
  ["newcomer-quiz", 4],
  ["rangoli-contest", 3],
  ["sankranti-community-dinner", 5],
  ["kite-relay", 4],
  ["harvest-quiz", 4],
  ["ugadi-pachadi-cooking", 4],
  ["ugadi-folk-games", 4],
  ["modak-workshop", 4],
];

const registrations = registrationEventCounts.flatMap(([eventId, count], groupIndex) =>
  Array.from({ length: count }, (_, localIndex) =>
    makeRegistration(
      registrationEventCounts
        .slice(0, groupIndex)
        .reduce((total, [, previousCount]) => total + previousCount, 0) + localIndex,
      eventId,
    ),
  ),
);

const committee: CommitteeMember[] = [
  ...Array.from({ length: 5 }, (_, index): CommitteeMember => ({
    id: `demo-admin-${String(index + 1).padStart(2, "0")}`,
    name: `Demo Admin ${String(index + 1).padStart(2, "0")}`,
    email: `demo.admin${String(index + 1).padStart(2, "0")}@students.iitmandi.ac.in`,
    role: "admin",
    active: true,
    addedAt: "2026-07-01T08:00:00.000Z",
    addedBy: null,
  })),
  {
    id: "demo-advisor-01",
    name: "Demo Faculty Advisor",
    email: "demo.advisor@iitmandi.ac.in",
    role: "advisor",
    active: true,
    addedAt: "2026-07-01T08:00:00.000Z",
    addedBy: null,
  },
];

const volunteers: VolunteerSignup[] = Array.from({ length: 6 }, (_, index) => ({
  id: `demo-volunteer-${index + 1}`,
  festivalId: festivals[index % festivals.length].id,
  userId: `demo-volunteer-user-${index + 1}`,
  userName: `Demo Volunteer ${String(index + 1).padStart(2, "0")}`,
  userEmail: `demo.volunteer${String(index + 1).padStart(2, "0")}@students.iitmandi.ac.in`,
  area: (["decoration", "food", "games", "registration_desk", "any", "food"] as const)[index],
  createdAt: "2026-12-05T10:00:00.000Z",
  withdrawnAt: null,
}));

const alumni: AlumniProfile[] = Array.from({ length: 8 }, (_, index) => ({
  id: `demo-alumni-${String(index + 1).padStart(2, "0")}`,
  name: `Demo Alumni ${String(index + 1).padStart(2, "0")}`,
  batch: String(2018 + index),
  org: `Demo Organization ${String(index + 1).padStart(2, "0")}`,
  linkedinUrl: null,
  canHelpWith: [
    ["internships"],
    ["ms_phd"],
    ["consulting"],
    ["startups"],
    ["other"],
    ["core_bio_tech"],
    ["internships"],
    ["ms_phd"],
  ][index] as AlumniTag[],
  status: index < 5 ? "approved" : "pending",
  submittedAt: "2026-10-01T08:00:00.000Z",
  consentGivenAt: "2026-10-01T08:00:00.000Z",
}));

const complaints: Complaint[] = [
  {
    id: "demo-complaint-01",
    channel: "confidential",
    target: "general",
    body: "Fictional demo complaint about event accessibility.",
    status: "new",
    route: "core_admins",
    readAt: null,
    readBy: null,
    caseCodeHash: null,
    createdAt: "2026-12-15T08:00:00.000Z",
    submittedBy: {
      userId: "demo-student-y1",
      name: "Demo Student Y1",
      email: "demo.y1@students.iitmandi.ac.in",
    },
  },
  {
    id: "demo-complaint-02",
    channel: "confidential",
    target: "core_member",
    body: "Fictional demo complaint routed to the advisor.",
    status: "new",
    route: "advisor_only",
    readAt: null,
    readBy: null,
    caseCodeHash: null,
    createdAt: "2026-12-16T08:00:00.000Z",
    submittedBy: {
      userId: "demo-student-y3",
      name: "Demo Student Y3",
      email: "demo.y3@students.iitmandi.ac.in",
    },
  },
  {
    id: "demo-complaint-03",
    channel: "anonymous",
    target: "event_or_festival",
    body: "Fictional anonymous demo complaint about event timing.",
    status: "new",
    route: "core_admins",
    readAt: null,
    readBy: null,
    caseCodeHash: null,
    createdDate: "2026-12-16",
  },
  {
    id: "demo-complaint-04",
    channel: "anonymous",
    target: "core_member",
    body: "Fictional anonymous demo complaint routed to the advisor.",
    status: "reviewing",
    route: "advisor_only",
    readAt: null,
    readBy: null,
    caseCodeHash: null,
    createdDate: "2026-12-17",
  },
  {
    id: "demo-complaint-05",
    channel: "confidential",
    target: "volunteers_or_logistics",
    body: "Fictional demo complaint already marked as reviewed.",
    status: "resolved",
    route: "core_admins",
    readAt: "2026-12-18T08:00:00.000Z",
    readBy: demoActor,
    caseCodeHash: null,
    createdAt: "2026-12-14T08:00:00.000Z",
    submittedBy: {
      userId: "demo-student-pg",
      name: "Demo Student PG",
      email: "demo.pg@students.iitmandi.ac.in",
    },
  },
  {
    id: "demo-complaint-06",
    channel: "anonymous",
    target: "general",
    body: "Fictional anonymous demo complaint awaiting review.",
    status: "new",
    route: "core_admins",
    readAt: null,
    readBy: null,
    caseCodeHash: null,
    createdDate: "2026-12-18",
  },
];

const audit: AuditEntry[] = [
  {
    id: "demo-audit-01",
    at: "2026-12-01T09:00:00.000Z",
    actor: demoActor,
    entity: "event",
    entityId: "sankranti-community-dinner",
    entityLabel: "Sankranti Community Dinner",
    action: "create",
    field: null,
    oldValue: null,
    newValue: "Created fictional dinner demo event",
  },
  {
    id: "demo-audit-02",
    at: "2026-12-03T11:00:00.000Z",
    actor: demoActor,
    entity: "festival",
    entityId: "sankranti-2027",
    entityLabel: "Sankranti Sambaralu",
    action: "update",
    field: "volunteerWindow",
    oldValue: "Closed",
    newValue: "Open",
  },
  {
    id: "demo-audit-03",
    at: "2026-12-05T13:00:00.000Z",
    actor: demoActor,
    entity: "complaint",
    entityId: "demo-complaint-02",
    entityLabel: "Confidential complaint",
    action: "update",
    field: "route",
    oldValue: "core_admins",
    newValue: "advisor_only",
  },
];

export const demoSeed: DemoState = {
  schemaVersion: 1,
  viewer: { id: null, role: "guest", name: "Guest", email: null, year: null },
  demoStudents,
  terms,
  festivals,
  events,
  registrations,
  teamSets: [],
  results: [],
  volunteers,
  communityMembers: Array.from({ length: 12 }, (_, index) => ({
    userId: `demo-community-member-${index + 1}`,
    joinedAt: "2026-08-01T08:00:00.000Z",
    leftAt: null,
  })),
  alumni,
  complaints,
  committee,
  audit,
};
