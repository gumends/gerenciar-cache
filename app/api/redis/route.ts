import Redis from "ioredis";
import { NextResponse } from "next/server";

function getRedisInstance(host?: string, port?: string) {
  return new Redis({
    host: host || process.env.HOST,
    port: port ? parseInt(port) : 6379,
    password: process.env.REDIS_PASSWORD,
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key");
  const host = searchParams.get("host");
  const port = searchParams.get("port");

  const redis = getRedisInstance(host ?? "", port ?? "");

  try {
    if (!key) return NextResponse.json({ error: "Chave não informada" }, { status: 400 });

    const keys = await redis.keys(`*${key}*`);
    const results: any[] = [];

    for (const k of keys) {
      const rawValue = await redis.get(k);
      let value: any = rawValue;
      if (rawValue) {
        try {
          value = JSON.parse(rawValue);
          if (typeof value === "string" && (value.startsWith("{") || value.startsWith("["))) {
            value = JSON.parse(value);
          }
        } catch {
          value = rawValue;
        }
      }
      results.push({ key: k, value });
    }

    return NextResponse.json(results);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  } finally {
    redis.disconnect();
  }
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key");
  const host = searchParams.get("host");
  const port = searchParams.get("port");

  const redis = getRedisInstance(host ?? "", port ?? "");

  try {
    if (!key) return NextResponse.json({ error: "Chave não informada" }, { status: 400 });
    await redis.del(key);
    return NextResponse.json({ message: `Chave ${key} removida` });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  } finally {
    redis.disconnect();
  }
}

export async function PUT(req: Request) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get("key");
  const host = searchParams.get("host");
  const port = searchParams.get("port");

  const redis = getRedisInstance(host ?? "", port ?? "");
  const body = await req.json();
  const value = body.value;

  try {
    if (!key) return NextResponse.json({ error: "Chave não informada" }, { status: 400 });
    if (value === undefined) return NextResponse.json({ error: "Valor não informado" }, { status: 400 });

    let finalValue: string;

    if (typeof value === "string" && value.trim().startsWith("[{\"")) {
      finalValue = value;
    } else {
      const jsonData = typeof value === "string" ? JSON.parse(value) : value;
      finalValue = JSON.stringify(JSON.stringify(jsonData));
    }

    await redis.set(key, finalValue);

    return NextResponse.json({ message: `Chave ${key} atualizada com sucesso` });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  } finally {
    redis.disconnect();
  }
}
