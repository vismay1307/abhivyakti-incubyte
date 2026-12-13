import {
  useEffect,
  useReducer,
} from "react";

import type {
  Event,
} from "../types/event.types";

import {
  getEventAvailability,
} from "../utils/event-availability";

const MAX_TIMEOUT = 2_147_483_647;

export function useEventAvailability(
  event: Pick<Event, "eventDate" | "availableSeats">
) {
  const [, refresh] = useReducer(
    (value: number) => value + 1,
    0
  );

  const eventDate = event.eventDate;

  useEffect(() => {
    const startTime = new Date(
      eventDate
    ).getTime();

    if (!Number.isFinite(startTime)) {
      return;
    }

    let timer: ReturnType<typeof setTimeout>;

    function scheduleUpdate() {
      const remaining =
        startTime - Date.now();

      if (remaining <= 0) {
        refresh();
        return;
      }

      timer = setTimeout(
        scheduleUpdate,
        Math.min(remaining, MAX_TIMEOUT)
      );
    }

    if (startTime > Date.now()) {
      scheduleUpdate();
    }

    return () => {
      clearTimeout(timer);
    };
  }, [eventDate]);

  return getEventAvailability(event);
}