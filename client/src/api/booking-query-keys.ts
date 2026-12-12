export const bookingQueryKeys = {
  all: ["bookings"] as const,

  mine: (userId: string) =>
    ["bookings", "mine", userId] as const,
};