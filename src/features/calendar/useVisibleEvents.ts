import { useMemo } from 'react';

import { useMockDbStore } from '@/mocks/db';
import { useAuthStore } from '@/store';

/**
 * Calendar events the signed-in user should see: events of the classes they teach or have
 * joined, plus their personal events (no class).
 */
export function useVisibleEvents() {
  const user = useAuthStore((s) => s.user);
  const classes = useMockDbStore((s) => s.classes);
  const calendarEvents = useMockDbStore((s) => s.calendarEvents);
  const isLecturer = user?.role === 'lecturer';

  return useMemo(() => {
    const allowed = new Set(
      classes
        .filter((c) => (isLecturer ? c.lecturerId === (user?.id ?? 'lec-1') : c.enrollmentStatus === 'joined'))
        .map((c) => c.id)
    );
    return calendarEvents.filter((ev) => !ev.classId || allowed.has(ev.classId));
  }, [calendarEvents, classes, isLecturer, user?.id]);
}
