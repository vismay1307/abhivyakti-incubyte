import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type {
  EventService,
} from "../services/event.service.js";

import {
  createEventSchema,
  updateEventSchema,
  eventIdSchema,
  searchEventSchema,
  addSeatsSchema,
} from "../validators/event.validators.js";
export class EventController {
  constructor(
    private readonly eventService: EventService
  ) {}

  // POST /api/events
  createEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const input = createEventSchema.parse(req.body);

      const event =
        await this.eventService.createEvent(input);

      res.status(201).json({
        success: true,
        message: "Event created successfully",
        data: event,
      });
    } catch (error: unknown) {
      next(error);
    }
  };

  // GET /api/events
  getUpcomingEvents = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const events =
        await this.eventService.getUpcomingEvents();

      res.status(200).json({
        success: true,
        data: events,
      });
    } catch (error: unknown) {
      next(error);
    }
  };

  // PUT /api/events/:id
updateEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = eventIdSchema.parse(req.params.id);

    const input = updateEventSchema.parse(req.body);

    const event =
      await this.eventService.updateEvent(id, input);

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: event,
    });
  } catch (error: unknown) {
    next(error);
  }
};
// DELETE /api/events/:id
deleteEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = eventIdSchema.parse(req.params.id);

    await this.eventService.deleteEvent(id);

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error: unknown) {
    next(error);
  }
};
// GET /api/events/search
searchEvents = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Validate query parameters instead of request body
    const filters = searchEventSchema.parse(req.query);

    const events =
      await this.eventService.searchEvents(filters);

    res.status(200).json({
      success: true,
      data: events,
    });
  } catch (error: unknown) {
    next(error);
  }
};
// POST /api/events/:id/add-seats
addSeats = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Validate event UUID
    const id = eventIdSchema.parse(req.params.id);

    // Validate requested seat count
    const input = addSeatsSchema.parse(req.body);

    // Execute business logic
    const event = await this.eventService.addSeats(
      id,
      input
    );

    res.status(200).json({
      success: true,
      message: "Seats added successfully",
      data: event,
    });
  } catch (error: unknown) {
    next(error);
  }
};
}