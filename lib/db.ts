import { Pool, PoolConfig } from 'pg';
import { QueryParam } from '@/types';

const pools: Map<string, Pool> = new Map();

export function getPool(database?: string): Pool {
  const dbName = database || process.env.POSTGRESQL_DATABASE || 'atlantis';

  if (pools.has(dbName)) {
    return pools.get(dbName)!;
  }

  const host = process.env.POSTGRESQL_HOST;
  const isAzureOrAWS = host?.includes('azure.com') || host?.includes('amazonaws.com');

  const config: PoolConfig = {
    host: process.env.POSTGRESQL_HOST,
    port: parseInt(process.env.POSTGRESQL_PORT || '5432'),
    database: dbName,
    user: process.env.POSTGRESQL_USERNAME,
    password: process.env.POSTGRESQL_PASSWORD,
    ssl: isAzureOrAWS ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  };

  const pool = new Pool(config);

  pool.on('error', (err) => {
    console.error('Unexpected error on idle client', err);
  });

  pools.set(dbName, pool);
  return pool;
}

export function convertParamValue(param: QueryParam): any {
  switch (param.type) {
    case 'integer':
      return parseInt(String(param.value));
    case 'float':
      return parseFloat(String(param.value));
    case 'boolean':
      return Boolean(param.value);
    case 'date':
    case 'timestamp':
      return param.value;
    case 'json':
      return typeof param.value === 'string' ? JSON.parse(param.value) : param.value;
    case 'string':
    default:
      return String(param.value);
  }
}

export async function executeQuery<T = any>(
  query: string,
  params: QueryParam[] = [],
  database?: string
) {
  const pool = getPool(database);
  const convertedParams = params.map(convertParamValue);

  try {
    const result = await pool.query(query, convertedParams);
    return {
      success: true,
      data: {
        rows: result.rows as T[],
        columns: result.fields.map(f => f.name),
        row_count: result.rowCount || 0,
      },
    };
  } catch (error: any) {
    console.error('Database query error:', error);
    return {
      success: false,
      error: error.message,
      message: 'Database query failed',
    };
  }
}

export async function closeAllPools() {
  for (const [dbName, pool] of pools.entries()) {
    await pool.end();
    pools.delete(dbName);
  }
}
