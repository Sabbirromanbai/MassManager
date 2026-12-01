import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { auth } from "@/lib/auth";
import { getOrLinkMember, isCurrentManagerMember } from "@/lib/currentMember";
import { createGuestPaymentRequestSchema } from "@/lib/schemas";
import { COLLECTIONS, GuestPayment, Member } from "@/lib/models";

async function getSessionMember(): Promise<{
  user: { id: string; name: string; email: string } | null;
  member: Member | null;
}> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return { user: null, member: null };

  const user = session.user;
  const member = await getOrLinkMember({
    id: user.id,
    name: user.name,
    email: user.email ?? "",
  });

  return {
    user: { id: user.id, name: user.name, email: user.email ?? "" },
    member,
  };
}

/**
 * Manager-only. Records a payment collected from the guest against the
 * meals billed for that month. Payments only reduce the guest's displayed
 * due (billed − paid); they never affect the meal-rate calculation.
 */
export async function POST(request: NextRequest) {
  try {
    const sessionMember = await getSessionMember();
    if (!sessionMember.user || !sessionMember.member) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isCurrentManagerMember(sessionMember.member)) {
      return NextResponse.json(
        { error: "Only managers can record guest payments" },
        { status: 403 }
      );
    }

    const body: unknown = await request.json();
    const validation = createGuestPaymentRequestSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }

    const { month, date, amount } = validation.data;

    const db = await getDb();
    const members = db.collection<Member>(COLLECTIONS.members);
    const guestPayments = db.collection<GuestPayment>(
      COLLECTIONS.guestPayments
    );

    const guestMember = await members.findOne({
      type: "guest",
      isActive: true,
    });
    if (!guestMember) {
      return NextResponse.json(
        { error: "No active guest member found" },
        { status: 400 }
      );
    }

    const manager = sessionMember.member;
    const result = await guestPayments.insertOne({
      guestName: guestMember.name,
      month,
      date,
      amount,
      createdBy:
        manager._id instanceof ObjectId
          ? manager._id
          : new ObjectId(String(manager._id)),
      createdAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      id: result.insertedId.toString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to record guest payment" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const sessionMember = await getSessionMember();
    if (!sessionMember.user || !sessionMember.member) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isCurrentManagerMember(sessionMember.member)) {
      return NextResponse.json(
        { error: "Only managers can delete guest payments" },
        { status: 403 }
      );
    }

    const body: unknown = await request.json();
    const id =
      typeof body === "object" && body !== null && "id" in body
        ? (body as { id?: unknown }).id
        : undefined;

    if (typeof id !== "string" || id.length === 0) {
      return NextResponse.json(
        { error: "Entry ID is required" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const guestPayments = db.collection<GuestPayment>(
      COLLECTIONS.guestPayments
    );

    const existing = await guestPayments.findOne({ _id: new ObjectId(id) });
    if (!existing) {
      return NextResponse.json(
        { error: "Guest payment not found" },
        { status: 404 }
      );
    }

    await guestPayments.deleteOne({ _id: new ObjectId(id) });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete guest payment" },
      { status: 500 }
    );
  }
}
