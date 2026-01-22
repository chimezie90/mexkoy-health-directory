// Hospital data scraped from approved nursing internship hospitals in Nigeria
// Source: https://www.fellownurses.com/2025/03/approved-hospitals-for-nursing-internship-in-nigeria-2025-updated-list.html

export type HospitalTypeCode =
  | "TEACHING_HOSPITAL"
  | "FEDERAL_MEDICAL_CENTRE"
  | "GENERAL_HOSPITAL"
  | "SPECIALIST_HOSPITAL"
  | "MILITARY_HOSPITAL"
  | "DISTRICT_HOSPITAL"
  | "PRIVATE_HOSPITAL"

export interface HospitalDataEntry {
  name: string
  location: string
  type: HospitalTypeCode
  stateCode: string
}

// Map of Nigerian state codes (for reference, actual codes are used in data entries)
export const STATE_CODES: Record<string, string> = {
  "Lagos": "LA",
  "Abia": "AB",
  "Bauchi": "BA",
  "Kaduna": "KD",
  "Kano": "KN",
  "Anambra": "AN",
  "Benue": "BE",
  "Plateau": "PL",
  "Delta": "DE",
  "Ebonyi": "EB",
  "Imo": "IM",
  "Osun": "OS",
  "Oyo": "OY",
  "Ogun": "OG",
  "Bayelsa": "BY",
  "Edo": "ED",
  "Cross River": "CR",
  "Kwara": "KW",
  "Borno": "BO",
  "Enugu": "EN",
  "Rivers": "RI",
  "Akwa Ibom": "AK",
  "Sokoto": "SO",
  "FCT": "FC",
  "Abuja": "FC",
  "Niger": "NI",
  "Kebbi": "KB",
  "Jigawa": "JI",
  "Katsina": "KT",
  "Nasarawa": "NA",
  "Kogi": "KO",
  "Yobe": "YO",
  "Ondo": "ON",
  "Zamfara": "ZA",
  "Taraba": "TA",
  "Gombe": "GO",
  "Ekiti": "EK",
  "Adamawa": "AD",
}

export const NURSING_INTERNSHIP_HOSPITALS: HospitalDataEntry[] = [
  // ============================================
  // TEACHING HOSPITALS (32)
  // ============================================
  { name: "48th Armed Forces Hospital", location: "Lagos", type: "MILITARY_HOSPITAL", stateCode: "LA" },
  { name: "68th Armed Forces Hospital", location: "Lagos", type: "MILITARY_HOSPITAL", stateCode: "LA" },
  { name: "Abia State University Teaching Hospital", location: "Aba", type: "TEACHING_HOSPITAL", stateCode: "AB" },
  { name: "Abubakar Tafawa Balewa University Teaching Hospital", location: "Bauchi", type: "TEACHING_HOSPITAL", stateCode: "BA" },
  { name: "Ahmadu Bello University Teaching Hospital", location: "Zaria", type: "TEACHING_HOSPITAL", stateCode: "KD" },
  { name: "Aminu Kano Teaching Hospital", location: "Kano", type: "TEACHING_HOSPITAL", stateCode: "KN" },
  { name: "Anambra State University Teaching Hospital", location: "Amaku Awka", type: "TEACHING_HOSPITAL", stateCode: "AN" },
  { name: "Babcock University Teaching Hospital", location: "Ilishan-Remo", type: "TEACHING_HOSPITAL", stateCode: "OG" },
  { name: "Benue State University Teaching Hospital", location: "Makurdi", type: "TEACHING_HOSPITAL", stateCode: "BE" },
  { name: "Bingham University Teaching Hospital", location: "Jos", type: "TEACHING_HOSPITAL", stateCode: "PL" },
  { name: "Delta State University Teaching Hospital", location: "Oghara", type: "TEACHING_HOSPITAL", stateCode: "DE" },
  { name: "Alex-Ekwueme University Teaching Hospital", location: "Abakaliki", type: "TEACHING_HOSPITAL", stateCode: "EB" },
  { name: "Imo State University Teaching Hospital", location: "Orlu", type: "TEACHING_HOSPITAL", stateCode: "IM" },
  { name: "Jos University Teaching Hospital", location: "Jos", type: "TEACHING_HOSPITAL", stateCode: "PL" },
  { name: "Lagos State University Teaching Hospital", location: "Ikeja", type: "TEACHING_HOSPITAL", stateCode: "LA" },
  { name: "Lagos University Teaching Hospital", location: "Idi-Araba", type: "TEACHING_HOSPITAL", stateCode: "LA" },
  { name: "LAUTECH Teaching Hospital", location: "Osogbo", type: "TEACHING_HOSPITAL", stateCode: "OS" },
  { name: "Madonna University Teaching Hospital", location: "Elele", type: "TEACHING_HOSPITAL", stateCode: "RI" },
  { name: "Niger Delta University Teaching Hospital", location: "Okolobiri", type: "TEACHING_HOSPITAL", stateCode: "BY" },
  { name: "Nnamdi Azikiwe University Teaching Hospital", location: "Nnewi", type: "TEACHING_HOSPITAL", stateCode: "AN" },
  { name: "Obafemi Awolowo University Teaching Hospital", location: "Ile-Ife", type: "TEACHING_HOSPITAL", stateCode: "OS" },
  { name: "Olabisi Onabanjo University Teaching Hospital", location: "Sagamu", type: "TEACHING_HOSPITAL", stateCode: "OG" },
  { name: "University College Hospital", location: "Ibadan", type: "TEACHING_HOSPITAL", stateCode: "OY" },
  { name: "University of Abuja Teaching Hospital", location: "Gwagwalada", type: "TEACHING_HOSPITAL", stateCode: "FC" },
  { name: "University of Benin Teaching Hospital", location: "Benin City", type: "TEACHING_HOSPITAL", stateCode: "ED" },
  { name: "University of Calabar Teaching Hospital", location: "Calabar", type: "TEACHING_HOSPITAL", stateCode: "CR" },
  { name: "University of Ilorin Teaching Hospital", location: "Ilorin", type: "TEACHING_HOSPITAL", stateCode: "KW" },
  { name: "University of Maiduguri Teaching Hospital", location: "Maiduguri", type: "TEACHING_HOSPITAL", stateCode: "BO" },
  { name: "University of Nigeria Teaching Hospital", location: "Enugu", type: "TEACHING_HOSPITAL", stateCode: "EN" },
  { name: "University of Port Harcourt Teaching Hospital", location: "Port Harcourt", type: "TEACHING_HOSPITAL", stateCode: "RI" },
  { name: "University of Uyo Teaching Hospital", location: "Uyo", type: "TEACHING_HOSPITAL", stateCode: "AK" },
  { name: "Usmanu Danfodiyo University Teaching Hospital", location: "Sokoto", type: "TEACHING_HOSPITAL", stateCode: "SO" },

  // ============================================
  // FEDERAL MEDICAL CENTRES (22)
  // ============================================
  { name: "Federal Medical Centre Abeokuta", location: "Abeokuta", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "OG" },
  { name: "Federal Medical Centre Abuja", location: "Abuja", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "FC" },
  { name: "Federal Medical Centre Asaba", location: "Asaba", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "DE" },
  { name: "Federal Medical Centre Azare", location: "Azare", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "BA" },
  { name: "Federal Medical Centre Bida", location: "Bida", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "NI" },
  { name: "Federal Medical Centre Birnin-Kebbi", location: "Birnin-Kebbi", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "KB" },
  { name: "Federal Medical Centre Birnin-Kudu", location: "Birnin-Kudu", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "JI" },
  { name: "Federal Medical Centre Ebute-Metta", location: "Ebute-Metta", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "LA" },
  { name: "Federal Medical Centre Katsina", location: "Katsina", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "KT" },
  { name: "Federal Medical Centre Keffi", location: "Keffi", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "NA" },
  { name: "Federal Medical Centre Lokoja", location: "Lokoja", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "KO" },
  { name: "Federal Medical Centre Makurdi", location: "Makurdi", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "BE" },
  { name: "Federal Medical Centre Nguru", location: "Nguru", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "YO" },
  { name: "Federal Medical Centre Owerri", location: "Owerri", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "IM" },
  { name: "Federal Medical Centre Owo", location: "Owo", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "ON" },
  { name: "Federal Medical Centre Umuahia", location: "Umuahia", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "AB" },
  { name: "Federal Medical Centre Yenagoa", location: "Yenagoa", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "BY" },
  { name: "Federal Medical Centre Yola", location: "Yola", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "AD" },
  { name: "Federal Medical Centre Gusau", location: "Gusau", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "ZA" },
  { name: "Federal Medical Centre Jalingo", location: "Jalingo", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "TA" },
  { name: "Federal Teaching Hospital Ido-Ekiti", location: "Ido-Ekiti", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "EK" },
  { name: "Federal Teaching Hospital Gombe", location: "Gombe", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "GO" },

  // ============================================
  // GENERAL, MILITARY & SPECIALIST HOSPITALS (50+)
  // ============================================
  { name: "Aso Rock Clinic", location: "Abuja", type: "SPECIALIST_HOSPITAL", stateCode: "FC" },
  { name: "Baptist Medical Centre", location: "Saki", type: "GENERAL_HOSPITAL", stateCode: "OY" },
  { name: "Barau Dikko Specialist Hospital", location: "Kaduna", type: "SPECIALIST_HOSPITAL", stateCode: "KD" },
  { name: "Braithewaite Memorial Hospital", location: "Port Harcourt", type: "GENERAL_HOSPITAL", stateCode: "RI" },
  { name: "Central Hospital Agbor", location: "Agbor", type: "GENERAL_HOSPITAL", stateCode: "DE" },
  { name: "Central Hospital Benin", location: "Benin City", type: "GENERAL_HOSPITAL", stateCode: "ED" },
  { name: "Central Hospital Sapele", location: "Sapele", type: "GENERAL_HOSPITAL", stateCode: "DE" },
  { name: "Central Hospital Ughelli", location: "Ughelli", type: "GENERAL_HOSPITAL", stateCode: "DE" },
  { name: "Central Hospital Warri", location: "Warri", type: "GENERAL_HOSPITAL", stateCode: "DE" },
  { name: "Dalhatu Araf Hospital", location: "Lafia", type: "GENERAL_HOSPITAL", stateCode: "NA" },
  { name: "Dental Centre Complex Ibadan", location: "Dugbe, Ibadan", type: "SPECIALIST_HOSPITAL", stateCode: "OY" },
  { name: "Duro Soleye Hospital", location: "Ikeja", type: "GENERAL_HOSPITAL", stateCode: "LA" },
  { name: "Eko Hospital", location: "Ikeja", type: "PRIVATE_HOSPITAL", stateCode: "LA" },
  { name: "First Consultant Medical Centre", location: "Obalende", type: "GENERAL_HOSPITAL", stateCode: "LA" },
  { name: "Garki Hospital", location: "Abuja", type: "GENERAL_HOSPITAL", stateCode: "FC" },
  { name: "General Hospital Onitsha", location: "Onitsha", type: "GENERAL_HOSPITAL", stateCode: "AN" },
  { name: "General Hospital Ikot-Ekpene", location: "Ikot-Ekpene", type: "GENERAL_HOSPITAL", stateCode: "AK" },
  { name: "General Hospital Minna", location: "Minna", type: "GENERAL_HOSPITAL", stateCode: "NI" },
  { name: "General Hospital Lagos Island", location: "Lagos Island", type: "GENERAL_HOSPITAL", stateCode: "LA" },
  { name: "Island Maternity Hospital", location: "Lagos Island", type: "SPECIALIST_HOSPITAL", stateCode: "LA" },
  { name: "Massey Children's Hospital", location: "Lagos Island", type: "SPECIALIST_HOSPITAL", stateCode: "LA" },
  { name: "Havanah Specialist Hospital", location: "Surulere", type: "SPECIALIST_HOSPITAL", stateCode: "LA" },
  { name: "Holy Rosary Hospital", location: "Emekuku", type: "GENERAL_HOSPITAL", stateCode: "IM" },
  { name: "Igbinedion University Teaching Hospital", location: "Okada", type: "TEACHING_HOSPITAL", stateCode: "ED" },
  { name: "Immanuel General Hospital", location: "Eket", type: "GENERAL_HOSPITAL", stateCode: "AK" },
  { name: "Lily Hospital Warri", location: "Warri", type: "PRIVATE_HOSPITAL", stateCode: "DE" },
  { name: "Lily Hospital Benin", location: "Benin City", type: "PRIVATE_HOSPITAL", stateCode: "ED" },
  { name: "Memphys Hospital for Neurosurgery", location: "Enugu", type: "SPECIALIST_HOSPITAL", stateCode: "EN" },
  { name: "Military Base Hospital Benin", location: "Benin City", type: "MILITARY_HOSPITAL", stateCode: "ED" },
  { name: "Motayo Hospital", location: "Ikeja", type: "GENERAL_HOSPITAL", stateCode: "LA" },
  { name: "NAF Hospital Ikeja", location: "Ikeja", type: "MILITARY_HOSPITAL", stateCode: "LA" },
  { name: "National Hospital Abuja", location: "Abuja", type: "GENERAL_HOSPITAL", stateCode: "FC" },
  { name: "Naval Hospital Ojo", location: "Ojo", type: "MILITARY_HOSPITAL", stateCode: "LA" },
  { name: "Oriafor Medical Centre", location: "Uromi", type: "GENERAL_HOSPITAL", stateCode: "ED" },
  { name: "Parklane General Hospital", location: "Enugu", type: "GENERAL_HOSPITAL", stateCode: "EN" },
  { name: "Plateau Hospital Jos", location: "Jos", type: "GENERAL_HOSPITAL", stateCode: "PL" },
  { name: "Police Hospital Falomo", location: "Falomo", type: "MILITARY_HOSPITAL", stateCode: "LA" },
  { name: "Ring Road Specialist Hospital", location: "Ibadan", type: "SPECIALIST_HOSPITAL", stateCode: "OY" },
  { name: "Seventh-Day Adventist Hospital", location: "Ile-Ife", type: "GENERAL_HOSPITAL", stateCode: "OS" },
  { name: "Sobi Specialist Hospital", location: "Ilorin", type: "SPECIALIST_HOSPITAL", stateCode: "KW" },
  { name: "St. Nicholas Hospital", location: "Lagos", type: "PRIVATE_HOSPITAL", stateCode: "LA" },
  { name: "State Hospital Asubiaro", location: "Osogbo", type: "GENERAL_HOSPITAL", stateCode: "OS" },
  { name: "State Hospital Abeokuta", location: "Abeokuta", type: "GENERAL_HOSPITAL", stateCode: "OG" },
  { name: "State Hospital Akure", location: "Akure", type: "GENERAL_HOSPITAL", stateCode: "ON" },
  { name: "State Hospital Ijebu-Ode", location: "Ijebu-Ode", type: "GENERAL_HOSPITAL", stateCode: "OG" },
  { name: "House Medical Centre Abuja", location: "Abuja", type: "GENERAL_HOSPITAL", stateCode: "FC" },
  { name: "State Specialist Hospital Ikere-Ekiti", location: "Ikere-Ekiti", type: "SPECIALIST_HOSPITAL", stateCode: "EK" },

  // ============================================
  // FCT DISTRICT HOSPITALS (4)
  // ============================================
  { name: "Asokoro District Hospital", location: "Asokoro, Abuja", type: "DISTRICT_HOSPITAL", stateCode: "FC" },
  { name: "Maitama District Hospital", location: "Maitama, Abuja", type: "DISTRICT_HOSPITAL", stateCode: "FC" },
  { name: "Wuse District Hospital", location: "Wuse, Abuja", type: "DISTRICT_HOSPITAL", stateCode: "FC" },
  { name: "Kubwa District Hospital", location: "Kubwa, Abuja", type: "DISTRICT_HOSPITAL", stateCode: "FC" },
]

export function getHospitalsByType(type: HospitalTypeCode): HospitalDataEntry[] {
  return NURSING_INTERNSHIP_HOSPITALS.filter((h) => h.type === type)
}

export function getHospitalsByState(stateCode: string): HospitalDataEntry[] {
  return NURSING_INTERNSHIP_HOSPITALS.filter((h) => h.stateCode === stateCode)
}

export function getHospitalStats() {
  const byType = NURSING_INTERNSHIP_HOSPITALS.reduce(
    (acc, h) => {
      acc[h.type] = (acc[h.type] || 0) + 1
      return acc
    },
    {} as Record<HospitalTypeCode, number>
  )

  const byState = NURSING_INTERNSHIP_HOSPITALS.reduce(
    (acc, h) => {
      acc[h.stateCode] = (acc[h.stateCode] || 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  return {
    total: NURSING_INTERNSHIP_HOSPITALS.length,
    byType,
    byState,
  }
}
