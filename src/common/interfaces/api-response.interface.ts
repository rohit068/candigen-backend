/**
 * Generic API response shape for success responses.
 */
export interface ApiResponse<T = unknown> {
  success: true;
  statusCode: number;
  data: T;
  message?: string;
  timestamp: string;
}

/**
 * Generic API error response shape.
 */
export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  error?: string;
  timestamp: string;
  path?: string;
}
