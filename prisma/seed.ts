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
  { name: "Gynecology & Obstetrics", slug: "gynecology" },
  { name: "Internal Medicine", slug: "internal-medicine" },
  { name: "Nephrology", slug: "nephrology" },
  { name: "Neurology", slug: "neurology" },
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
  { name: "Family Medicine", slug: "family-medicine" },
  { name: "Emergency Medicine", slug: "emergency-medicine" },
  { name: "Infectious Disease", slug: "infectious-disease" },
  { name: "Hematology", slug: "hematology" },
]

// Comprehensive test provider data based on real Nigerian healthcare facilities
const testProviders = [
  // LAGOS - Major healthcare hub
  {
    email: "luth.gp@test.mexkoy.health",
    name: "Dr. Oluwaseun Adeyemi",
    specialty: "general-practice",
    practiceName: "Lagos University Teaching Hospital (LUTH)",
    practiceType: "HOSPITAL" as const,
    bio: "Senior Consultant at LUTH with 15+ years experience in general medicine. Specializes in tropical diseases and preventive healthcare common in Nigeria.",
    address: "Idi-Araba, Surulere, Lagos",
    stateCode: "LA",
    lgaName: "Surulere",
    lat: 6.5095,
    lng: 3.3711,
    fee: 8000,
    rating: 4.3,
    reviews: 156,
  },
  {
    email: "reddington.cardio@test.mexkoy.health",
    name: "Dr. Chukwuemeka Okafor",
    specialty: "cardiology",
    practiceName: "Reddington Hospital",
    practiceType: "HOSPITAL" as const,
    bio: "Interventional cardiologist trained at Cleveland Clinic. Expert in coronary interventions, pacemaker implantation, and heart failure management.",
    address: "12 Idowu Martins Street, Victoria Island, Lagos",
    stateCode: "LA",
    lgaName: "Eti Osa",
    lat: 6.4281,
    lng: 3.4219,
    fee: 75000,
    rating: 4.8,
    reviews: 89,
  },
  {
    email: "lagoon.peds@test.mexkoy.health",
    name: "Dr. Aisha Mohammed",
    specialty: "pediatrics",
    practiceName: "Lagoon Hospitals",
    practiceType: "HOSPITAL" as const,
    bio: "Pediatric specialist with focus on childhood nutrition, vaccinations, and developmental disorders. Over 12 years caring for Nigerian children.",
    address: "6 Tiamiyu Savage Street, Victoria Island, Lagos",
    stateCode: "LA",
    lgaName: "Eti Osa",
    lat: 6.4285,
    lng: 3.4198,
    fee: 45000,
    rating: 4.7,
    reviews: 234,
  },
  {
    email: "stnicolas.surgery@test.mexkoy.health",
    name: "Dr. Babatunde Fashola",
    specialty: "surgery",
    practiceName: "St. Nicholas Hospital",
    practiceType: "HOSPITAL" as const,
    bio: "General and laparoscopic surgeon with expertise in minimally invasive procedures. Fellow of West African College of Surgeons.",
    address: "57 Campbell Street, Lagos Island, Lagos",
    stateCode: "LA",
    lgaName: "Lagos Island",
    lat: 6.4541,
    lng: 3.3947,
    fee: 60000,
    rating: 4.6,
    reviews: 78,
  },
  {
    email: "evercare.neuro@test.mexkoy.health",
    name: "Dr. Ngozi Eze",
    specialty: "neurology",
    practiceName: "Evercare Hospital Lekki",
    practiceType: "HOSPITAL" as const,
    bio: "Consultant neurologist specializing in stroke management, epilepsy, and movement disorders. Trained in UK and Nigeria.",
    address: "1 Admiralty Road, Lekki Phase 1, Lagos",
    stateCode: "LA",
    lgaName: "Eti Osa",
    lat: 6.4478,
    lng: 3.4723,
    fee: 80000,
    rating: 4.9,
    reviews: 45,
  },
  {
    email: "ikeja.dental@test.mexkoy.health",
    name: "Dr. Funke Adesanya",
    specialty: "dentistry",
    practiceName: "Smile360 Dental Clinic",
    practiceType: "CLINIC" as const,
    bio: "Cosmetic and restorative dentist. Expert in dental implants, veneers, and Invisalign. Making Lagos smile brighter since 2010.",
    address: "23 Isaac John Street, GRA Ikeja, Lagos",
    stateCode: "LA",
    lgaName: "Ikeja",
    lat: 6.5833,
    lng: 3.3500,
    fee: 15000,
    rating: 4.5,
    reviews: 312,
  },
  {
    email: "yaba.derma@test.mexkoy.health",
    name: "Dr. Olumide Akintola",
    specialty: "dermatology",
    practiceName: "SkinFirst Dermatology Clinic",
    practiceType: "PRIVATE_PRACTICE" as const,
    bio: "Dermatologist specializing in African skin conditions, acne treatment, and cosmetic dermatology. Pioneer in laser treatments in Nigeria.",
    address: "45 Bode Thomas Street, Surulere, Lagos",
    stateCode: "LA",
    lgaName: "Surulere",
    lat: 6.4969,
    lng: 3.3544,
    fee: 25000,
    rating: 4.4,
    reviews: 189,
  },

  // ABUJA - Federal Capital Territory
  {
    email: "nha.internal@test.mexkoy.health",
    name: "Dr. Ibrahim Danladi",
    specialty: "internal-medicine",
    practiceName: "National Hospital Abuja",
    practiceType: "HOSPITAL" as const,
    bio: "Chief Consultant Physician at National Hospital. Expert in diabetes management, hypertension, and tropical medicine.",
    address: "Plot 132, Central Business District, Abuja",
    stateCode: "FC",
    lgaName: "Municipal Area Council",
    lat: 9.0579,
    lng: 7.4951,
    fee: 20000,
    rating: 4.2,
    reviews: 278,
  },
  {
    email: "cedarcrest.gynae@test.mexkoy.health",
    name: "Dr. Amina Yusuf",
    specialty: "gynecology",
    practiceName: "Cedarcrest Hospitals",
    practiceType: "HOSPITAL" as const,
    bio: "Consultant Obstetrician & Gynecologist. Specializes in high-risk pregnancies, fertility treatments, and gynecological surgeries.",
    address: "1 Uke Street, Off Usuma Street, Maitama, Abuja",
    stateCode: "FC",
    lgaName: "Municipal Area Council",
    lat: 9.0827,
    lng: 7.4922,
    fee: 50000,
    rating: 4.7,
    reviews: 167,
  },
  {
    email: "nisa.ortho@test.mexkoy.health",
    name: "Dr. Emeka Nnamdi",
    specialty: "orthopedics",
    practiceName: "NISA Premier Hospital",
    practiceType: "HOSPITAL" as const,
    bio: "Orthopedic surgeon with expertise in joint replacement, sports medicine, and trauma surgery. FIFA Medical Officer.",
    address: "Plot 1581, Jahi District, Abuja",
    stateCode: "FC",
    lgaName: "Municipal Area Council",
    lat: 9.0392,
    lng: 7.4441,
    fee: 55000,
    rating: 4.6,
    reviews: 92,
  },
  {
    email: "gwagwalada.peds@test.mexkoy.health",
    name: "Dr. Halima Bello",
    specialty: "pediatrics",
    practiceName: "University of Abuja Teaching Hospital",
    practiceType: "HOSPITAL" as const,
    bio: "Pediatric specialist focusing on childhood infectious diseases, malnutrition, and neonatal care in underserved communities.",
    address: "Gwagwalada, FCT, Abuja",
    stateCode: "FC",
    lgaName: "Gwagwalada",
    lat: 8.9432,
    lng: 7.0772,
    fee: 10000,
    rating: 4.1,
    reviews: 145,
  },

  // PORT HARCOURT - Rivers State
  {
    email: "upth.cardio@test.mexkoy.health",
    name: "Dr. Tamuno Briggs",
    specialty: "cardiology",
    practiceName: "University of Port Harcourt Teaching Hospital",
    practiceType: "HOSPITAL" as const,
    bio: "Consultant Cardiologist with special interest in rheumatic heart disease and hypertensive heart failure prevalent in the Niger Delta.",
    address: "East-West Road, Choba, Port Harcourt",
    stateCode: "RI",
    lgaName: "Obio-Akpor",
    lat: 4.8969,
    lng: 6.9230,
    fee: 25000,
    rating: 4.3,
    reviews: 87,
  },
  {
    email: "braithwaite.surgery@test.mexkoy.health",
    name: "Dr. Obinna Eze",
    specialty: "surgery",
    practiceName: "Braithwaite Memorial Specialist Hospital",
    practiceType: "HOSPITAL" as const,
    bio: "General surgeon with expertise in emergency surgery and burn management. Over 20 years serving Port Harcourt.",
    address: "Hospital Road, Port Harcourt",
    stateCode: "RI",
    lgaName: "Port Harcourt",
    lat: 4.7740,
    lng: 7.0134,
    fee: 35000,
    rating: 4.4,
    reviews: 156,
  },
  {
    email: "meridian.ent@test.mexkoy.health",
    name: "Dr. Joy Amadi",
    specialty: "ent",
    practiceName: "Meridian Hospital & Diagnostics",
    practiceType: "HOSPITAL" as const,
    bio: "ENT specialist treating hearing loss, sinusitis, and head & neck tumors. Skilled in endoscopic sinus surgery.",
    address: "18 Aba Road, GRA Phase 3, Port Harcourt",
    stateCode: "RI",
    lgaName: "Port Harcourt",
    lat: 4.7891,
    lng: 7.0241,
    fee: 20000,
    rating: 4.5,
    reviews: 78,
  },

  // KANO - Northern Nigeria
  {
    email: "aminu.nephro@test.mexkoy.health",
    name: "Dr. Abdullahi Sani",
    specialty: "nephrology",
    practiceName: "Aminu Kano Teaching Hospital",
    practiceType: "HOSPITAL" as const,
    bio: "Nephrologist specializing in kidney diseases, dialysis management, and kidney transplantation. Leading renal care in Northern Nigeria.",
    address: "Zaria Road, Kano",
    stateCode: "KN",
    lgaName: "Tarauni",
    lat: 11.9964,
    lng: 8.5167,
    fee: 15000,
    rating: 4.2,
    reviews: 134,
  },
  {
    email: "murtala.ped@test.mexkoy.health",
    name: "Dr. Fatima Garba",
    specialty: "pediatrics",
    practiceName: "Murtala Mohammed Specialist Hospital",
    practiceType: "HOSPITAL" as const,
    bio: "Pediatrician with extensive experience in childhood malaria, pneumonia, and malnutrition cases common in Northern Nigeria.",
    address: "Hospital Road, Kano",
    stateCode: "KN",
    lgaName: "Kano Municipal",
    lat: 12.0022,
    lng: 8.5127,
    fee: 8000,
    rating: 4.0,
    reviews: 267,
  },
  {
    email: "kano.eye@test.mexkoy.health",
    name: "Dr. Musa Ibrahim",
    specialty: "ophthalmology",
    practiceName: "Kano Eye Hospital",
    practiceType: "HOSPITAL" as const,
    bio: "Ophthalmologist specializing in cataract surgery, glaucoma management, and treatment of eye complications from diabetes.",
    address: "Hadejia Road, Kano",
    stateCode: "KN",
    lgaName: "Nassarawa",
    lat: 12.0111,
    lng: 8.5456,
    fee: 12000,
    rating: 4.3,
    reviews: 198,
  },

  // IBADAN - Oyo State
  {
    email: "uch.psych@test.mexkoy.health",
    name: "Dr. Adewale Ogunleye",
    specialty: "psychiatry",
    practiceName: "University College Hospital (UCH) Ibadan",
    practiceType: "HOSPITAL" as const,
    bio: "Consultant Psychiatrist at Africa's first teaching hospital. Expert in depression, anxiety disorders, and substance abuse treatment.",
    address: "Queen Elizabeth Road, Ibadan",
    stateCode: "OY",
    lgaName: "Ibadan North",
    lat: 7.4019,
    lng: 3.9039,
    fee: 15000,
    rating: 4.5,
    reviews: 112,
  },
  {
    email: "ringroad.gastro@test.mexkoy.health",
    name: "Dr. Folashade Adebisi",
    specialty: "gastroenterology",
    practiceName: "Ring Road State Hospital",
    practiceType: "HOSPITAL" as const,
    bio: "Gastroenterologist treating peptic ulcers, hepatitis B&C, and liver cirrhosis. Pioneer in therapeutic endoscopy in Ibadan.",
    address: "Ring Road, Ibadan",
    stateCode: "OY",
    lgaName: "Ibadan South-West",
    lat: 7.3775,
    lng: 3.8968,
    fee: 18000,
    rating: 4.2,
    reviews: 87,
  },

  // ENUGU - Eastern Nigeria
  {
    email: "unth.hema@test.mexkoy.health",
    name: "Dr. Chibueze Okonkwo",
    specialty: "hematology",
    practiceName: "University of Nigeria Teaching Hospital (UNTH)",
    practiceType: "HOSPITAL" as const,
    bio: "Hematologist with expertise in sickle cell disease management, leukemia treatment, and blood transfusion medicine.",
    address: "Ituku-Ozalla, Enugu",
    stateCode: "EN",
    lgaName: "Enugu South",
    lat: 6.4096,
    lng: 7.4560,
    fee: 20000,
    rating: 4.4,
    reviews: 156,
  },
  {
    email: "parkmedical.gp@test.mexkoy.health",
    name: "Dr. Nneka Okoro",
    specialty: "family-medicine",
    practiceName: "Park Medical Centre",
    practiceType: "CLINIC" as const,
    bio: "Family physician providing comprehensive primary care. Expert in managing chronic diseases and preventive healthcare.",
    address: "44 Zik Avenue, Enugu",
    stateCode: "EN",
    lgaName: "Enugu North",
    lat: 6.4584,
    lng: 7.5464,
    fee: 10000,
    rating: 4.6,
    reviews: 234,
  },

  // KADUNA - North Central
  {
    email: "barau.pulmo@test.mexkoy.health",
    name: "Dr. Yakubu Abubakar",
    specialty: "pulmonology",
    practiceName: "Barau Dikko Teaching Hospital",
    practiceType: "HOSPITAL" as const,
    bio: "Pulmonologist treating asthma, tuberculosis, and COVID-19 complications. Advocate for clean air initiatives in Northern Nigeria.",
    address: "Sabon Gari, Kaduna",
    stateCode: "KD",
    lgaName: "Kaduna North",
    lat: 10.5105,
    lng: 7.4165,
    fee: 15000,
    rating: 4.1,
    reviews: 98,
  },

  // BENIN CITY - Edo State
  {
    email: "ubth.oncology@test.mexkoy.health",
    name: "Dr. Osaze Osagie",
    specialty: "oncology",
    practiceName: "University of Benin Teaching Hospital (UBTH)",
    practiceType: "HOSPITAL" as const,
    bio: "Medical oncologist treating breast cancer, prostate cancer, and lymphomas. Bringing cancer care closer to South-South Nigeria.",
    address: "PMB 1111, Benin City",
    stateCode: "ED",
    lgaName: "Egor",
    lat: 6.3173,
    lng: 5.6145,
    fee: 30000,
    rating: 4.3,
    reviews: 67,
  },

  // Additional Lagos providers for variety
  {
    email: "festac.physio@test.mexkoy.health",
    name: "Dr. Tolu Adegoke",
    specialty: "physiotherapy",
    practiceName: "PhysioPlus Rehabilitation Center",
    practiceType: "CLINIC" as const,
    bio: "Sports physiotherapist and rehabilitation specialist. Works with professional athletes and post-surgery recovery patients.",
    address: "22 Festac Link Road, Amuwo Odofin, Lagos",
    stateCode: "LA",
    lgaName: "Amuwo Odofin",
    lat: 6.4598,
    lng: 3.2812,
    fee: 12000,
    rating: 4.7,
    reviews: 189,
  },
  {
    email: "ikoyi.endo@test.mexkoy.health",
    name: "Dr. Bukola Fashanu",
    specialty: "endocrinology",
    practiceName: "Ikoyi Diabetes & Hormone Centre",
    practiceType: "PRIVATE_PRACTICE" as const,
    bio: "Endocrinologist specializing in diabetes, thyroid disorders, and hormonal imbalances. First female endocrinologist in Lagos.",
    address: "15 Bourdillon Road, Ikoyi, Lagos",
    stateCode: "LA",
    lgaName: "Eti Osa",
    lat: 6.4520,
    lng: 3.4298,
    fee: 40000,
    rating: 4.8,
    reviews: 145,
  },
  {
    email: "maryland.lab@test.mexkoy.health",
    name: "Dr. Kayode Balogun",
    specialty: "laboratory-science",
    practiceName: "PathLab Diagnostics",
    practiceType: "DIAGNOSTIC_CENTER" as const,
    bio: "Clinical pathologist with expertise in molecular diagnostics, histopathology, and infectious disease testing.",
    address: "8 Mobolaji Bank Anthony Way, Maryland, Lagos",
    stateCode: "LA",
    lgaName: "Kosofe",
    lat: 6.5678,
    lng: 3.3712,
    fee: 5000,
    rating: 4.5,
    reviews: 456,
  },
  {
    email: "apapa.pharmacy@test.mexkoy.health",
    name: "Pharm. Chioma Udeze",
    specialty: "pharmacy",
    practiceName: "HealthFirst Pharmacy",
    practiceType: "PHARMACY" as const,
    bio: "Clinical pharmacist providing medication counseling, drug interaction checks, and chronic disease medication management.",
    address: "45 Wharf Road, Apapa, Lagos",
    stateCode: "LA",
    lgaName: "Apapa",
    lat: 6.4469,
    lng: 3.3595,
    fee: 2000,
    rating: 4.4,
    reviews: 567,
  },
  {
    email: "ajah.infectious@test.mexkoy.health",
    name: "Dr. Oluwadare Akinwale",
    specialty: "infectious-disease",
    practiceName: "Tropical Disease Specialists",
    practiceType: "CLINIC" as const,
    bio: "Infectious disease specialist treating malaria, typhoid, HIV/AIDS, and hepatitis. Consultant to WHO on tropical disease control.",
    address: "12 Addo Road, Ajah, Lagos",
    stateCode: "LA",
    lgaName: "Eti Osa",
    lat: 6.4667,
    lng: 3.5833,
    fee: 20000,
    rating: 4.6,
    reviews: 234,
  },
  {
    email: "mushin.emergency@test.mexkoy.health",
    name: "Dr. Segun Fashakin",
    specialty: "emergency-medicine",
    practiceName: "LifeSave Emergency Clinic",
    practiceType: "CLINIC" as const,
    bio: "Emergency medicine physician with trauma surgery training. Available 24/7 for medical emergencies in Mushin area.",
    address: "56 Agege Motor Road, Mushin, Lagos",
    stateCode: "LA",
    lgaName: "Mushin",
    lat: 6.5244,
    lng: 3.3492,
    fee: 15000,
    rating: 4.3,
    reviews: 189,
  },
  {
    email: "ojodu.rheum@test.mexkoy.health",
    name: "Dr. Folake Williams",
    specialty: "rheumatology",
    practiceName: "Joint & Bone Care Clinic",
    practiceType: "PRIVATE_PRACTICE" as const,
    bio: "Rheumatologist treating arthritis, lupus, and autoimmune disorders. Uses latest biologic therapies available in Nigeria.",
    address: "23 Ogunnusi Road, Ojodu, Lagos",
    stateCode: "LA",
    lgaName: "Kosofe",
    lat: 6.6321,
    lng: 3.3654,
    fee: 35000,
    rating: 4.5,
    reviews: 78,
  },
]

// Sample reviews to make the data more realistic
const sampleReviews = [
  "Very professional and caring doctor. Took time to explain everything.",
  "The wait time was a bit long, but the consultation was excellent.",
  "Highly recommend! Accurate diagnosis and effective treatment.",
  "Staff was friendly and the facility was clean.",
  "Dr. was patient and answered all my questions thoroughly.",
  "Great experience overall. Will definitely return.",
  "Very knowledgeable and up-to-date with latest treatments.",
  "The consultation fee is worth it for the quality of care.",
  "Helped me manage my condition much better than my previous doctor.",
  "I was nervous but the doctor made me feel comfortable.",
]

async function main() {
  console.log("🚀 Starting comprehensive seed...")
  console.log("📝 All data will be marked as TEST DATA (isTestData: true)")

  // Seed Nigerian States and LGAs
  console.log("\n📍 Seeding Nigerian states and LGAs...")
  for (const stateData of nigerianStates) {
    const state = await prisma.nigerianState.upsert({
      where: { code: stateData.code },
      update: { name: stateData.name },
      create: {
        name: stateData.name,
        code: stateData.code,
      },
    })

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
  console.log(`✅ Seeded ${nigerianStates.length} states with LGAs`)

  // Seed Specialties
  console.log("\n🏥 Seeding medical specialties...")
  for (const specialty of specialties) {
    await prisma.specialty.upsert({
      where: { slug: specialty.slug },
      update: { name: specialty.name },
      create: specialty,
    })
  }
  console.log(`✅ Seeded ${specialties.length} specialties`)

  // Seed Admin User
  console.log("\n👤 Creating admin user...")
  const adminPassword = await hash("AdminPassword123!", 12)
  await prisma.user.upsert({
    where: { email: "admin@mexkoy.health" },
    update: {},
    create: {
      email: "admin@mexkoy.health",
      name: "Admin User",
      password: adminPassword,
      role: "ADMIN",
      isTestData: true,
    },
  })
  console.log("✅ Admin: admin@mexkoy.health / AdminPassword123!")

  // Seed Test Providers
  console.log("\n👨‍⚕️ Creating test healthcare providers...")
  const providerPassword = await hash("TestProvider123!", 12)
  let createdCount = 0

  for (const provider of testProviders) {
    const state = await prisma.nigerianState.findUnique({
      where: { code: provider.stateCode },
      include: { lgas: true },
    })

    const specialty = await prisma.specialty.findUnique({
      where: { slug: provider.specialty },
    })

    if (!state || !specialty) {
      console.log(`⚠️ Skipping ${provider.name} - state or specialty not found`)
      continue
    }

    const lga = state.lgas.find((l) => l.name === provider.lgaName)
    if (!lga) {
      console.log(`⚠️ Skipping ${provider.name} - LGA ${provider.lgaName} not found in ${state.name}`)
      continue
    }

    // Create user
    const user = await prisma.user.upsert({
      where: { email: provider.email },
      update: {},
      create: {
        email: provider.email,
        name: provider.name,
        password: providerPassword,
        role: "PROVIDER",
        isTestData: true,
      },
    })

    // Create provider profile
    await prisma.provider.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        licenseNumber: `MDCN/TEST/${Math.floor(10000 + Math.random() * 90000)}`,
        specialtyId: specialty.id,
        practiceName: provider.practiceName,
        practiceType: provider.practiceType,
        bio: provider.bio,
        address: provider.address,
        stateId: state.id,
        lgaId: lga.id,
        latitude: provider.lat,
        longitude: provider.lng,
        consultationFee: provider.fee,
        isVerified: Math.random() > 0.3, // 70% verified
        isAvailable: Math.random() > 0.1, // 90% available
        averageRating: provider.rating,
        totalReviews: provider.reviews,
        isTestData: true,
      },
    })

    createdCount++
    process.stdout.write(`\r   Created ${createdCount}/${testProviders.length} providers...`)
  }
  console.log(`\n✅ Created ${createdCount} test providers`)

  // Create sample patient
  console.log("\n🧑‍🤝‍🧑 Creating test patients...")
  const patientPassword = await hash("TestPatient123!", 12)

  const patientUser = await prisma.user.upsert({
    where: { email: "patient@test.mexkoy.health" },
    update: {},
    create: {
      email: "patient@test.mexkoy.health",
      name: "Test Patient",
      password: patientPassword,
      role: "PATIENT",
      isTestData: true,
    },
  })

  const lagosState = await prisma.nigerianState.findUnique({
    where: { code: "LA" },
  })

  await prisma.patient.upsert({
    where: { userId: patientUser.id },
    update: {},
    create: {
      userId: patientUser.id,
      gender: "MALE",
      bloodType: "O_POSITIVE",
      stateId: lagosState?.id,
    },
  })
  console.log("✅ Patient: patient@test.mexkoy.health / TestPatient123!")

  // Create sample reviews
  console.log("\n⭐ Creating sample reviews...")
  const providers = await prisma.provider.findMany({
    where: { isTestData: true },
    take: 10,
  })

  let reviewCount = 0
  for (const provider of providers) {
    // Create 2-5 reviews per provider
    const numReviews = Math.floor(Math.random() * 4) + 2
    for (let i = 0; i < numReviews; i++) {
      const rating = Math.floor(Math.random() * 2) + 4 // 4 or 5 stars
      const comment = sampleReviews[Math.floor(Math.random() * sampleReviews.length)]

      try {
        await prisma.review.create({
          data: {
            userId: patientUser.id,
            providerId: provider.id,
            rating,
            title: rating === 5 ? "Excellent doctor!" : "Good experience",
            comment,
            isVerified: Math.random() > 0.5,
          },
        })
        reviewCount++
      } catch {
        // Skip duplicate reviews (same user-provider combo)
      }
    }
  }
  console.log(`✅ Created ${reviewCount} sample reviews`)

  console.log("\n" + "=".repeat(50))
  console.log("🎉 SEED COMPLETED SUCCESSFULLY!")
  console.log("=".repeat(50))
  console.log("\n📊 Summary:")
  console.log(`   • ${nigerianStates.length} Nigerian states with LGAs`)
  console.log(`   • ${specialties.length} medical specialties`)
  console.log(`   • ${createdCount} healthcare providers`)
  console.log(`   • ${reviewCount} patient reviews`)
  console.log("\n🔐 Test Credentials:")
  console.log("   Admin:    admin@mexkoy.health / AdminPassword123!")
  console.log("   Provider: [any]@test.mexkoy.health / TestProvider123!")
  console.log("   Patient:  patient@test.mexkoy.health / TestPatient123!")
  console.log("\n⚠️  All provider/patient data is marked with isTestData: true")
  console.log("   To remove: DELETE FROM providers WHERE isTestData = true")
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
