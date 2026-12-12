import type {
  EventSearchFilters,
} from "../types/event.types";

export const eventQueryKeys = {
  all: ["events"] as const,

  upcoming: () =>
    ["events", "upcoming"] as const,

  search: (filters: EventSearchFilters) =>
    ["events", "search", filters] as const,
};