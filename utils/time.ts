import { format, isToday, isYesterday, isThisWeek, parseISO } from 'date-fns';

export const formatChatTime = (dateStr: string): string => {
  const date = parseISO(dateStr);
  if (isToday(date)) return format(date, 'h:mm a');
  if (isYesterday(date)) return 'Yesterday';
  if (isThisWeek(date)) return format(date, 'EEE');
  return format(date, 'MM/dd/yy');
};

export const formatMessageTime = (dateStr: string): string => {
  return format(parseISO(dateStr), 'h:mm a');
};

export const formatLastSeen = (dateStr: string | null): string => {
  if (!dateStr) return 'last seen recently';
  const date = parseISO(dateStr);
  if (isToday(date)) return `last seen today at ${format(date, 'h:mm a')}`;
  if (isYesterday(date)) return `last seen yesterday at ${format(date, 'h:mm a')}`;
  return `last seen ${format(date, 'MMM d')}`;
};

export const formatCallDuration = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
};
