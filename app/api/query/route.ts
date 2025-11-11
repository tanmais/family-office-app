import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db';
import { QueryParam } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { database, query, params = [] } = body;

    if (!query) {
      return NextResponse.json(
        {
          success: false,
          error: 'Query is required',
          message: 'No query provided',
        },
        { status: 400 }
      );
    }

    // Execute the query
    const result = await executeQuery(query, params as QueryParam[], database);

    if (result.success) {
      return NextResponse.json(result);
    } else {
      return NextResponse.json(result, { status: 500 });
    }
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        message: 'Query execution failed',
      },
      { status: 500 }
    );
  }
}
