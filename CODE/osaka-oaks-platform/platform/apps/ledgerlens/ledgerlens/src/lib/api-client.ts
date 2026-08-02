/**
 * Centralized API client for all frontend API calls
 * Handles authentication, base URL, and common headers
 */

import { getSession } from 'next-auth/react';

// Use relative URLs in production, localhost in dev
const API_BASE_URL =
  typeof window !== 'undefined' && process.env.NODE_ENV === 'production'
    ? '/api'
    : process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002/api';

interface FetchOptions extends RequestInit {
  requireAuth?: boolean;
}

/**
 * Authenticated fetch wrapper
 * - Adds auth headers automatically
 * - Uses environment-aware base URL
 * - Throws on auth failures
 */
export async function apiFetch(
  endpoint: string,
  options: FetchOptions = {}
): Promise<Response> {
  const { requireAuth = true, headers = {}, ...fetchOptions } = options;

  // Get session if auth required
  let authHeaders: Record<string, string> = {};
  if (requireAuth) {
    const session = await getSession();
    if (!session?.user?.personId) {
      throw new Error('Authentication required');
    }
    authHeaders = {
      'x-user-id': session.user.personId,
    };
  }

  // Build full URL
  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  // Make request
  const response = await fetch(url, {
    ...fetchOptions,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...headers,
    },
  });

  return response;
}

/**
 * Type-safe API client methods
 */
export const apiClient = {
  /**
   * GET request with automatic auth
   */
  async get<T>(endpoint: string, options?: FetchOptions): Promise<T> {
    const response = await apiFetch(endpoint, {
      method: 'GET',
      ...options,
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    return response.json();
  },

  /**
   * POST request with automatic auth
   */
  async post<T>(
    endpoint: string,
    data?: unknown,
    options?: FetchOptions
  ): Promise<T> {
    const response = await apiFetch(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
      ...options,
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    return response.json();
  },

  /**
   * PATCH request with automatic auth
   */
  async patch<T>(
    endpoint: string,
    data?: unknown,
    options?: FetchOptions
  ): Promise<T> {
    const response = await apiFetch(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
      ...options,
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    return response.json();
  },

  /**
   * DELETE request with automatic auth
   */
  async delete<T>(endpoint: string, options?: FetchOptions): Promise<T> {
    const response = await apiFetch(endpoint, {
      method: 'DELETE',
      ...options,
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    return response.json();
  },
};
