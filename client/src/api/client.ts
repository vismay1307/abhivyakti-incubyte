import axios, { type AxiosInstance } from "axios";

import { env } from "../config/env";

export function createApiClient(
  baseURL: string
): AxiosInstance {
  return axios.create({
    baseURL,

    timeout: 10000,

    withCredentials: false,

    headers: {
      common: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    },
  });
}

export const apiClient = createApiClient(
  env.VITE_API_URL
);