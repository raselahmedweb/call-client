import { tokenStorage } from './tokenStorage';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL!;

interface RequestConfig extends RequestInit {
  params?: Record<string, string | number | boolean>;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown;
}

class ApiClient {
  private baseUrl: string;
  private isRefreshing = false;
  private refreshQueue: Array<(token: string | null) => void> = [];

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private buildUrl(path: string, params?: Record<string, string | number | boolean>): string {
    const url = new URL(`${this.baseUrl}${path}`);
    if (params) {
      Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
    }
    return url.toString();
  }

  private async getAuthHeaders(): Promise<Record<string, string>> {
    const token = await tokenStorage.getAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  private async handleTokenRefresh(): Promise<string | null> {
    if (this.isRefreshing) {
      return new Promise((resolve) => this.refreshQueue.push(resolve));
    }

    this.isRefreshing = true;
    try {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (!refreshToken) throw new Error('No refresh token');

      const res = await fetch(`${this.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error('Refresh failed');

      const { accessToken, refreshToken: newRefresh } = data.data;
      await tokenStorage.saveTokens(accessToken, newRefresh);

      this.refreshQueue.forEach((cb) => cb(accessToken));
      this.refreshQueue = [];
      return accessToken;
    } catch {
      await tokenStorage.clearTokens();
      this.refreshQueue.forEach((cb) => cb(null));
      this.refreshQueue = [];
      return null;
    } finally {
      this.isRefreshing = false;
    }
  }

  async request<T>(path: string, config: RequestConfig = {}, retry = true): Promise<T> {
    const { params, ...fetchConfig } = config;
    const url = this.buildUrl(path, params);
    const authHeaders = await this.getAuthHeaders();

    const response = await fetch(url, {
      ...fetchConfig,
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
        ...fetchConfig.headers,
      },
    });

    if (response.status === 401 && retry) {
      const newToken = await this.handleTokenRefresh();
      if (newToken) {
        return this.request<T>(path, config, false);
      }
      throw new ApiError('Session expired', 401);
    }

    const json: ApiResponse<T> = await response.json();

    if (!response.ok) {
      throw new ApiError(json.message ?? 'Request failed', response.status, json.errors);
    }

    return json.data;
  }

  get<T>(path: string, params?: Record<string, string | number | boolean>) {
    return this.request<T>(path, { method: 'GET', params });
  }

  post<T>(path: string, body?: unknown) {
    return this.request<T>(path, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  patch<T>(path: string, body?: unknown) {
    return this.request<T>(path, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  put<T>(path: string, body?: unknown) {
    return this.request<T>(path, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  delete<T>(path: string) {
    return this.request<T>(path, { method: 'DELETE' });
  }

  async upload<T>(path: string, formData: FormData): Promise<T> {
    const authHeaders = await this.getAuthHeaders();
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: { ...authHeaders },
      body: formData,
    });

    const json: ApiResponse<T> = await response.json();
    if (!response.ok) throw new ApiError(json.message ?? 'Upload failed', response.status);
    return json.data;
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public errors?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const api = new ApiClient(BASE_URL);
