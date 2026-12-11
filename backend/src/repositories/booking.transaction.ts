import {
  eq,
  and,
  gte,
  sql,
} from "drizzle-orm";
import { AppError } from "../errors/app-error.js";

import { hasPostgresErrorCode } from "../utils/postgres-error.js";
import type {
  NodePgDatabase,
} from "drizzle-orm/node-postgres";

import { events } from "../db/schema/events.js";

import {
  BookingRepository,
} from "./booking.repository.js";

import type {
  BookingTransactionManager,
  BookingTransaction,
} from "../services/booking.service.js";


export class PostgresBookingTransactionManager
  implements BookingTransactionManager {

  constructor(
    private readonly db: NodePgDatabase
  ) {}


  async run<T>(
    callback: (transaction: BookingTransaction) => Promise<T>
  ): Promise<T> {

    return this.db.transaction(async (tx) => {

      // Repository uses the transaction instead of the main DB.
      const bookingRepository =
        new BookingRepository(tx);


      const transaction: BookingTransaction = {

        // Lock the event row until transaction completion.
        findEventForUpdate: async (id) => {
          const [event] = await tx
            .select()
            .from(events)
            .where(eq(events.id, id))
            .for("update");

          return event ?? null;
        },


        // Atomically deduct seats.
        deductSeats: async (eventId, tickets) => {
          const [updatedEvent] = await tx
            .update(events)
            .set({
              available_seats:
                sql<number>`${events.available_seats} - ${tickets}`,

              updated_at: new Date(),
            })
            .where(
              and(
                eq(events.id, eventId),
                gte(events.available_seats, tickets)
              )
            )
            .returning({
              id: events.id,
            });

          return updatedEvent !== undefined;
        },


        // Insert booking using the same transaction.
        createBooking: async (input) => {
          try {
            return await bookingRepository.createBooking(input);
          } catch (error: unknown) {
            // The event row is already locked.
            // A missing user can cause a foreign key violation.
            if (hasPostgresErrorCode(error, "23503")) {
              throw new AppError(
                401,
                "UNAUTHORIZED",
                "User account no longer exists"
              );
            }

            throw error;
          }
        },
      };


      // If callback throws, Drizzle rolls back the transaction.
      return callback(transaction);
    });
  }
}