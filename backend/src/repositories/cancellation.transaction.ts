import {
  eq,
  and,
  lte,
  sql,
} from "drizzle-orm";

import type {
  NodePgDatabase,
} from "drizzle-orm/node-postgres";

import { bookings } from "../db/schema/bookings.js";
import { events } from "../db/schema/events.js";

import {
  BookingRepository,
} from "./booking.repository.js";

import type {
  CancellationTransaction,
  CancellationTransactionManager,
} from "../services/cancellation.service.js";

const MAX_SEATS = 2147483647;

export class PostgresCancellationTransactionManager
  implements CancellationTransactionManager {

  constructor(
    private readonly db: NodePgDatabase
  ) {}

  async run<T>(
    callback: (
      transaction: CancellationTransaction
    ) => Promise<T>
  ): Promise<T> {
    return this.db.transaction(async (tx) => {
      const bookingRepository =
        new BookingRepository(tx);

      const transaction: CancellationTransaction = {
        // Lock booking to prevent concurrent cancellation.
        findBookingForUpdate: async (id) => {
          const [booking] = await tx
            .select()
            .from(bookings)
            .where(eq(bookings.id, id))
            .for("update");

          return booking ?? null;
        },

        // Lock event to protect seat inventory.
        findEventForUpdate: async (id) => {
          const [event] = await tx
            .select()
            .from(events)
            .where(eq(events.id, id))
            .for("update");

          return event ?? null;
        },

        // Reuse existing repository method.
        markAsCancelled: (id) =>
          bookingRepository.markAsCancelled(id),

        // Restore seats without integer overflow.
        restoreSeats: async (eventId, tickets) => {
          const [updatedEvent] = await tx
            .update(events)
            .set({
              available_seats:
                sql<number>`${events.available_seats} + ${tickets}`,

              updated_at: new Date(),
            })
            .where(
              and(
                eq(events.id, eventId),

                lte(
                  events.available_seats,
                  MAX_SEATS - tickets
                )
              )
            )
            .returning({
              id: events.id,
            });

          return updatedEvent !== undefined;
        },
      };

      return callback(transaction);
    });
  }
}