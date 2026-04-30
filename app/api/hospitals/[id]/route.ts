import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const hospital = await prisma.hospital.findUnique({
      where: { id, deletedAt: null },
      include: {
        state: { select: { name: true, code: true } },
        lga: { select: { name: true } },
        reviews: {
          where: { deletedAt: null },
          include: {
            user: { select: { name: true, image: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
      },
    })

    if (!hospital) {
      return NextResponse.json({ error: "Hospital not found" }, { status: 404 })
    }

    return NextResponse.json(hospital)
  } catch (error) {
    console.error("Error fetching hospital:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
