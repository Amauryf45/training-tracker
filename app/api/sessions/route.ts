import { NextRequest, NextResponse } from "next/server";
import { saveSession, getSessions, getSession, deleteSession } from "@/lib/kv";
import { requireWriteKey } from "@/lib/auth";
import { repairRunDistances } from "@/lib/migrations";
import { SessionLog } from "@/lib/types";

export async function GET(req: NextRequest) {
  await repairRunDistances();
  const params = req.nextUrl.searchParams;
  const id = params.get("id");
  if (id) {
    const session = await getSession(id);
    if (!session || session.deletedAt) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(session);
  }
  const countParam = params.get("count");
  const count = countParam ? Number.parseInt(countParam, 10) : undefined;
  const includeDeleted = params.get("includeDeleted") === "1" && requireWriteKey(req) === null;
  return NextResponse.json(await getSessions(count, includeDeleted));
}

export async function POST(req: NextRequest) {
  const denied = requireWriteKey(req);
  if (denied) return denied;

  const session: SessionLog = await req.json();
  if (!session.id || !session.dayType || !session.date || !session.exercises) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  await saveSession({ ...session, deletedAt: undefined });
  return NextResponse.json({ ok: true, id: session.id });
}

export async function DELETE(req: NextRequest) {
  const denied = requireWriteKey(req);
  if (denied) return denied;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  if (!(await deleteSession(id))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
