export interface EventItem {
  id: string;
  title: string;
  summary: string;
  date: string;
  time: string;
  location: string;
  category: string;
  feeText: string;
  registrationUrl?: string;
  featured?: boolean;
  coverImageUrl?: string;
}

export interface MomentItem {
  id: string;
  title: string;
  date: string;
  location: string;
  description: string;
  category: string;
  coverImageUrl?: string;
}

export interface SemesterCalendarItem {
  id: string;
  month: string;
  date: string;
  title: string;
  description: string;
}

export interface GuideSection {
  id: string;
  title: string;
  introduction: string;
  tips: readonly string[];
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  cohort: "4th Year" | "3rd Year" | "2nd Year" | "1st Year";
  bio: string;
  branch?: string;
  photoUrl?: string;
  contactUrl?: string;
}
