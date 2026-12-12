import { apiClient } from "./client";

import type {
  CreateEventRequest,
  UpdateEventRequest,
  AddSeatsRequest,
  AdminEventResponse,
  DeleteEventResponse,
} from "../types/admin-event.types";

export async function createEvent(
  input: CreateEventRequest
) {
  const response =
    await apiClient.post<AdminEventResponse>(
      "/events",
      input
    );

  return response.data.data;
}

export async function updateEvent(
  eventId: string,
  input: UpdateEventRequest
) {
  const response =
    await apiClient.put<AdminEventResponse>(
      `/events/${eventId}`,
      input
    );

  return response.data.data;
}

export async function deleteEvent(
  eventId: string
): Promise<void> {
  await apiClient.delete<DeleteEventResponse>(
    `/events/${eventId}`
  );
}

export async function addEventSeats(
  eventId: string,
  input: AddSeatsRequest
) {
  const response =
    await apiClient.post<AdminEventResponse>(
      `/events/${eventId}/add-seats`,
      input
    );

  return response.data.data;
}