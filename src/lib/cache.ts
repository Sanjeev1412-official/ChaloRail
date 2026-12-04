import Redis from "ioredis";

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const globalForCache = globalThis as unknown as {
  __chaloRailMemoryCache?: Map<string, MemoryEntry>;
  __chaloRailRedis?: Redis | null;
};

const memoryCache: Map<string, MemoryEntry> =
  globalForCache.__chaloRailMemoryCache ?? new Map<string, MemoryEntry>();
globalForCache.__chaloRailMemoryCache = memoryCache;

function getRedisClient(): Redis | null {
  const redisUrl = process.env.REDIS_URL?.trim();
  if (!redisUrl) return null;

  if (globalForCache.__chaloRailRedis !== undefined) {
    return globalForCache.__chaloRailRedis;
  }

  try {
    const client = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
    });
    client.on("error", () => {
      // Fall back silently to in-memory cache if Redis is unavailable
    });
    globalForCache.__chaloRailRedis = client;
    return client;
  } catch {
    globalForCache.__chaloRailRedis = null;
    return null;
  }
}

export async function getCached<T>(key: string): Promise<T | null> {
  const redis = getRedisClient();
  if (redis) {
    try {
      const raw = await redis.get(`chalorail:${key}`);
      if (raw) {
        return JSON.parse(raw) as T;
      }
    } catch {
      // Fallback to memory cache
    }
  }

  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  try {
    return JSON.parse(entry.value) as T;
  } catch {
    memoryCache.delete(key);
    return null;
  }
}

export async function setCached<T>(
  key: string,
  value: T,
  ttlSeconds: number
): Promise<void> {
  const serialized = JSON.stringify(value);
  memoryCache.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });

  // Prevent unbounded growth in long-running Node processes
  if (memoryCache.size > 1000) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }

  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.set(`chalorail:${key}`, serialized, "EX", ttlSeconds);
    } catch {
      // Ignore Redis write error; memory cache remains valid
    }
  }
}
