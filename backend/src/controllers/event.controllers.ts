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
} from "../validators/event.validators.js";

export class EventController {
  constructor(
    private readonly eventService: EventService
  ) {}

  createEvent = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      // Validate and normalize request body
      const input = createEventSchema.parse(req.body);

      // Execute business logic
      const event =
        await this.eventService.createEvent(input);

      // Return successful response
      res.status(201).json({
        success: true,
        message: "Event created successfully",
        data: event,
      });
    } catch (error: unknown) {
      next(error);
    }
  };
}