export interface NavigationLink {
  label: string;
  href: string;
}

export interface NavigationItem {
  label: string;
  href?: string;
  children?: readonly NavigationLink[];
}

export const site = {
  name: "Telugu Community",
  subtitle: "IIT Mandi",
  location: "Kamand Valley, IIT Mandi, Himachal Pradesh",
  coordinates: "31.78°N 77.00°E",
  urls: {
    instagram: "https://www.instagram.com/telugucommunity.iitmandi/",
    feedbackForm: "https://forms.gle/your-feedback-form",
    photoArchive: "https://photos.app.goo.gl/your-photo-archive",
    eventRegistration: "https://forms.gle/your-event-registration-form",
  },
} as const;

export const siteConfig = {
  feedbackFormUrl: site.urls.feedbackForm,
} as const;

export const navigation: readonly NavigationItem[] = [
  { label: "Home", href: "/" },
  {
    label: "Events",
    children: [
      { label: "Upcoming", href: "/events#upcoming" },
      { label: "Past & Gallery", href: "/events#past" },
      { label: "Semester Calendar", href: "/events#calendar" },
    ],
  },
  {
    label: "Community",
    children: [
      { label: "Freshers' Guide", href: "/community/freshers-guide" },
      { label: "Feedback", href: "/community#feedback" },
    ],
  },
  {
    label: "About",
    children: [
      { label: "Our Story", href: "/about#story" },
      { label: "Core Team", href: "/about#team" },
      { label: "Contact", href: "/about#contact" },
    ],
  },
];
