import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const stateId = request.nextUrl.searchParams.get("stateId")

    if (!stateId) {
      return NextResponse.json(
        { error: "stateId is required" },
        { status: 400 }
      )
    }

    const lgas = await prisma.lGA.findMany({
      where: { stateId },
      select: {
        id: true,
        name: true,
      },
      orderBy: { name: "asc" },
    })

    return NextResponse.json({ lgas })
  } catch (error) {
    console.error("Failed to fetch LGAs:", error)
    return NextResponse.json({ error: "Failed to fetch LGAs" }, { status: 500 })
  }
}
