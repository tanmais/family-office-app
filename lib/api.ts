import { ApiResponse, QueryParam, QueryResult } from '@/types';

export async function apiQuery<T = any>(
  query: string,
  params: QueryParam[] = [],
  database?: string
): Promise<ApiResponse<QueryResult<T>>> {
  try {
    const response = await fetch('/api/query', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        database: database || 'atlantis',
        query,
        params,
      }),
    });

    const data = await response.json();
    return data;
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      message: 'Failed to execute query',
    };
  }
}

export async function apiLogin(username: string, password: string, database: string): Promise<ApiResponse> {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password, database }),
    });

    const data = await response.json();
    return data;
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      message: 'Login failed',
    };
  }
}

export async function apiLogout(): Promise<ApiResponse> {
  try {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
    });

    const data = await response.json();
    return data;
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
      message: 'Logout failed',
    };
  }
}

// Helper function to build parameterized queries
export function buildParams(values: any[], types: QueryParam['type'][]): QueryParam[] {
  return values.map((value, index) => ({
    value,
    type: types[index],
  }));
}
