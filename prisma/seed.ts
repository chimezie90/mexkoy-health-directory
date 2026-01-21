import { PrismaClient } from "@prisma/client"
import { nigerianStates } from "../lib/nigeria-locations"
import { hash } from "bcryptjs"

const prisma = new PrismaClient()

const specialties = [
  { name: "General Practice", slug: "general-practice" },
  { name: "Cardiology", slug: "cardiology" },
  { name: "Dermatology", slug: "dermatology" },
  { name: "Endocrinology", slug: "endocrinology" },
  { name: "Gastroenterology", slug: "gastroenterology" },
  { name: "Gynecology", slug: "gynecology" },
  { name: "Internal Medicine", slug: "internal-medicine" },
  { name: "Nephrology", slug: "nephrology" },
  { name: "Neurology", slug: "neurology" },
  { name: "Obstetrics", slug: "obstetrics" },
  { name: "Oncology", slug: "oncology" },
  { name: "Ophthalmology", slug: "ophthalmology" },
  { name: "Orthopedics", slug: "orthopedics" },
  { name: "Otolaryngology (ENT)", slug: "ent" },
  { name: "Pediatrics", slug: "pediatrics" },
  { name: "Psychiatry", slug: "psychiatry" },
  { name: "Pulmonology", slug: "pulmonology" },
  { name: "Radiology", slug: "radiology" },
  { name: "Rheumatology", slug: "rheumatology" },
  { name: "Surgery", slug: "surgery" },
  { name: "Urology", slug: "urology" },
  { name: "Dentistry", slug: "dentistry" },
  { name: "Pharmacy", slug: "pharmacy" },
  { name: "Physiotherapy", slug: "physiotherapy" },
  { name: "Laboratory Science", slug: "laboratory-science" },
]

async function main() {
  console.log("Starting seed...")

  // Seed Nigerian States and LGAs
  console.log("Seeding Nigerian states and LGAs...")
  for (const stateData of nigerianStates) {
    const state = await prisma.nigerianState.upsert({
      where: { code: stateData.code },
      update: { name: stateData.name },
      create: {
        name: stateData.name,
        code: stateData.code,
      },
    })

    // Create LGAs for this state
    for (const lgaName of stateData.lgas) {
      await prisma.lGA.upsert({
        where: {
          name_stateId: {
            name: lgaName,
            stateId: state.id,
          },
        },
        update: {},
        create: {
          name: lgaName,
          stateId: state.id,
        },
      })
    }
  }
  console.log(`Seeded ${nigerianStates.length} states with LGAs`)

  // Seed Specialties
  console.log("Seeding medical specialties...")
  for (const specialty of specialties) {
    await prisma.specialty.upsert({
      where: { slug: specialty.slug },
      update: { name: specialty.name },
      create: specialty,
    })
  }
  console.log(`Seeded ${specialties.length} specialties`)

  // Seed Admin User
  console.log("Creating admin user...")
  const adminPassword = await hash("AdminPassword123!", 12)
  await prisma.user.upsert({
    where: { email: "admin@mexkoy.health" },
    update: {},
    create: {
      email: "admin@mexkoy.health",
      name: "Admin User",
      password: adminPassword,
      role: "ADMIN",
    },
  })
  console.log("Admin user created: admin@mexkoy.health")

  // Seed Sample Providers for Demo
  console.log("Creating sample providers...")

  // Get Lagos state and some LGAs
  const lagosState = await prisma.nigerianState.findUnique({
    where: { code: "LA" },
    include: { lgas: true },
  })

  const generalPractice = await prisma.specialty.findUnique({
    where: { slug: "general-practice" },
  })

  const cardiology = await prisma.specialty.findUnique({
    where: { slug: "cardiology" },
  })

  const dentistry = await prisma.specialty.findUnique({
    where: { slug: "dentistry" },
  })

  if (lagosState && generalPractice && cardiology && dentistry) {
    const ikejaLga = lagosState.lgas.find((l) => l.name === "Ikeja")
    const etiOsaLga = lagosState.lgas.find((l) => l.name === "Eti Osa")
    const surulereLga = lagosState.lgas.find((l) => l.name === "Surulere")

    // Sample Provider 1
    const providerPassword = await hash("Provider123!", 12)
    const provider1User = await prisma.user.upsert({
      where: { email: "dr.adebayo@mexkoy.health" },
      update: {},
      create: {
        email: "dr.adebayo@mexkoy.health",
        name: "Dr. Adebayo Ogundimu",
        password: providerPassword,
        role: "PROVIDER",
      },
    })

    if (ikejaLga) {
      await prisma.provider.upsert({
        where: { userId: provider1User.id },
        update: {},
        create: {
          userId: provider1User.id,
          licenseNumber: "MDCN/2015/12345",
          specialtyId: generalPractice.id,
          practiceName: "Ogundimu Medical Center",
          practiceType: "CLINIC",
          bio: "Experienced general practitioner with over 10 years of experience in family medicine. Specializes in preventive care and chronic disease management.",
          address: "15 Allen Avenue, Ikeja, Lagos",
          stateId: lagosState.id,
          lgaId: ikejaLga.id,
          latitude: 6.6018,
          longitude: 3.3515,
          consultationFee: 15000,
          isVerified: true,
          isAvailable: true,
          averageRating: 4.5,
          totalReviews: 23,
        },
      })
    }

    // Sample Provider 2
    const provider2User = await prisma.user.upsert({
      where: { email: "dr.nwosu@mexkoy.health" },
      update: {},
      create: {
        email: "dr.nwosu@mexkoy.health",
        name: "Dr. Chinedu Nwosu",
        password: providerPassword,
        role: "PROVIDER",
      },
    })

    if (etiOsaLga) {
      await prisma.provider.upsert({
        where: { userId: provider2User.id },
        update: {},
        create: {
          userId: provider2User.id,
          licenseNumber: "MDCN/2012/67890",
          specialtyId: cardiology.id,
          practiceName: "HeartCare Specialist Clinic",
          practiceType: "PRIVATE_PRACTICE",
          bio: "Board-certified cardiologist specializing in interventional cardiology and heart failure management. Trained at LUTH and Johns Hopkins University.",
          address: "42 Admiralty Way, Lekki Phase 1, Lagos",
          stateId: lagosState.id,
          lgaId: etiOsaLga.id,
          latitude: 6.4375,
          longitude: 3.4725,
          consultationFee: 50000,
          isVerified: true,
          isAvailable: true,
          averageRating: 4.8,
          totalReviews: 45,
        },
      })
    }

    // Sample Provider 3
    const provider3User = await prisma.user.upsert({
      where: { email: "dr.ibrahim@mexkoy.health" },
      update: {},
      create: {
        email: "dr.ibrahim@mexkoy.health",
        name: "Dr. Fatima Ibrahim",
        password: providerPassword,
        role: "PROVIDER",
      },
    })

    if (surulereLga) {
      await prisma.provider.upsert({
        where: { userId: provider3User.id },
        update: {},
        create: {
          userId: provider3User.id,
          licenseNumber: "MDCN/2018/11111",
          specialtyId: dentistry.id,
          practiceName: "Bright Smile Dental Clinic",
          practiceType: "CLINIC",
          bio: "Dental surgeon with expertise in cosmetic dentistry, orthodontics, and oral surgery. Committed to providing comfortable and pain-free dental care.",
          address: "8 Adeniran Ogunsanya Street, Surulere, Lagos",
          stateId: lagosState.id,
          lgaId: surulereLga.id,
          latitude: 6.4972,
          longitude: 3.3565,
          consultationFee: 10000,
          isVerified: true,
          isAvailable: true,
          averageRating: 4.6,
          totalReviews: 67,
        },
      })
    }

    console.log("Created 3 sample providers")
  }

  // Create sample patient
  const patientPassword = await hash("Patient123!", 12)
  const patientUser = await prisma.user.upsert({
    where: { email: "patient@mexkoy.health" },
    update: {},
    create: {
      email: "patient@mexkoy.health",
      name: "Test Patient",
      password: patientPassword,
      role: "PATIENT",
    },
  })

  await prisma.patient.upsert({
    where: { userId: patientUser.id },
    update: {},
    create: {
      userId: patientUser.id,
      gender: "MALE",
      bloodType: "O_POSITIVE",
    },
  })

  console.log("Created sample patient: patient@mexkoy.health")

  console.log("Seed completed successfully!")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
