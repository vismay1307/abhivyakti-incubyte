import axios, {
  type AxiosInstance,
} from "axios";

import { env } from "../config/env";

import { attachAuthInterceptor } from "./auth.interceptor";

export function createApiClient(
  baseURL: string
): AxiosInstance {
  const client = axios.create({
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

  attachAuthInterceptor(client, baseURL);

  return client;
}

export const apiClient = createApiClient(
  env.VITE_API_URL
);