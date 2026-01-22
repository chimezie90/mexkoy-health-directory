import { PrismaClient, HospitalType } from "@prisma/client"
import { NURSING_INTERNSHIP_HOSPITALS } from "../lib/hospital-data"

const prisma = new PrismaClient()

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
}

async function seedHospitals() {
  console.log("🏥 Seeding hospitals...")

  let created = 0
  let skipped = 0
  const errors: string[] = []

  // Cache state lookups for efficiency
  const stateCache = new Map<string, { id: string; lgas: { id: string; name: string }[] }>()

  for (const hospital of NURSING_INTERNSHIP_HOSPITALS) {
    // Check cache first
    let state = stateCache.get(hospital.stateCode)

    if (!state) {
      // Find state by code
      const foundState = await prisma.nigerianState.findUnique({
        where: { code: hospital.stateCode },
        include: { lgas: true },
      })

      if (!foundState) {
        const msg = `⚠️ State not found: ${hospital.stateCode} for ${hospital.name}`
        console.warn(msg)
        errors.push(msg)
        skipped++
        continue
      }

      state = foundState
      stateCache.set(hospital.stateCode, foundState)
    }

    // Try to match LGA from location string
    const lga = state.lgas.find((l) =>
      hospital.location.toLowerCase().includes(l.name.toLowerCase())
    )

    const slug = slugify(hospital.name)

    try {
      await prisma.hospital.upsert({
        where: { slug },
        update: {},
        create: {
          name: hospital.name,
          slug,
          type: hospital.type as HospitalType,
          address: hospital.location,
          stateId: state.id,
          lgaId: lga?.id,
          accreditedFor: ["nursing_internship"],
          accreditationBody: "NMCN",
          isTestData: true,
          dataSource: "fellownurses_scrape",
        },
      })

      created++
      process.stdout.write(`\r✅ Created ${created} hospitals...`)
    } catch (error) {
      const msg = `❌ Failed to create ${hospital.name}: ${error}`
      console.error(msg)
      errors.push(msg)
      skipped++
    }
  }

  console.log(`\n\n✅ Seeded ${created} hospitals (${skipped} skipped)`)

  if (errors.length > 0) {
    console.log("\n⚠️ Errors encountered:")
    errors.forEach((e) => console.log(`  ${e}`))
  }
}

async function main() {
  try {
    await seedHospitals()
  } catch (error) {
    console.error("Error seeding hospitals:", error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

main()
