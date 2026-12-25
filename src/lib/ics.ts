import type { PublicFestivalEvent } from '@/lib/types';
import { getEffectiveTimes } from '@/lib/time';
import { site } from '@/config/site';

const calendarNote = "Calendar copies don't update if the schedule changes; check this page.";

function escapeIcs(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function foldLine(line: string): string {
  const chunks: string[] = [];
  let chunk = '';
  let bytes = 0;
  for (const character of line) {
    const size = new TextEncoder().encode(character).length;
    if (bytes + size > 75) {
      chunks.push(chunk);
      chunk = ` ${character}`;
      bytes = 1 + size;
    } else {
      chunk += character;
      bytes += size;
    }
  }
  chunks.push(chunk);
  return chunks.join('\r\n');
}

function utcStamp(value: string | Date): string {
  return (value instanceof Date ? value : new Date(value))
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
}

export function buildIcs(event: PublicFestivalEvent, dtstamp: Date | string = new Date()): string {
  const times = getEffectiveTimes(event);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${site.name}//IIT Mandi//EN`,
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.id}@telugu-community`,
    `DTSTAMP:${utcStamp(dtstamp)}`,
    `DTSTART:${utcStamp(times.startsAt)}`,
    `DTEND:${utcStamp(times.endsAt)}`,
    `SUMMARY:${escapeIcs(event.title.en)}`,
    `DESCRIPTION:${escapeIcs(`${event.description.en}\n${calendarNote}`)}`,
    `LOCATION:${escapeIcs(event.venue.en)}`,
    `STATUS:${event.manualStatus === 'cancelled' ? 'CANCELLED' : 'CONFIRMED'}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}

export function googleCalendarUrl(event: PublicFestivalEvent): string {
  const times = getEffectiveTimes(event);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title.en,
    dates: `${utcStamp(times.startsAt)}/${utcStamp(times.endsAt)}`,
    details: `${event.description.en}\n${calendarNote}`,
    location: event.venue.en,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
