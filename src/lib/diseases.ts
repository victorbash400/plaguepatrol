type Disease = { id: string; name: string }

// Reviewed against the disease named by each WHO Disease Outbreak News report.
const reportsByDisease = [
  {
    id: 'bundibugyo',
    name: 'Bundibugyo virus disease',
    reports: [
      'africa-cdc-bundibugyo-2026-09', '2026-DON625', '2026-DON622', '2026-DON621', '2026-DON619', '2026-DON617', '2026-DON616',
      '2026-DON615', '2026-DON614', '2026-DON613', '2026-DON612', '2026-DON608', '2026-DON607',
      '2026-DON606', '2026-DON605', '2026-DON603', '2026-DON602',
    ],
  },
  { id: 'ebola', name: 'Ebola virus disease', reports: ['2025-DON589'] },
  { id: 'yellow-fever', name: 'Yellow fever', reports: ['2026-DON624', '2026-DON610'] },
  { id: 'shamonda', name: 'Shamonda virus', reports: ['2026-DON623'] },
  { id: 'mers', name: 'MERS', reports: ['2026-DON618', '2025-DON591'] },
  { id: 'hantavirus', name: 'Hantavirus', reports: ['2026-DON611', '2026-DON604', '2026-DON601', '2026-DON600', '2026-DON599'] },
  { id: 'nipah', name: 'Nipah virus disease', reports: ['2026-DON609', '2026-DON594', '2026-DON593'] },
  { id: 'measles', name: 'Measles', reports: ['2026-DON598'] },
  { id: 'avian-influenza', name: 'Avian influenza', reports: ['2026-DON597', '2025-DON590'] },
  { id: 'mpox', name: 'Mpox', reports: ['2026-DON595', '2025-DON587'] },
  { id: 'marburg', name: 'Marburg virus disease', reports: ['2026-DON592'] },
  { id: 'seasonal-influenza', name: 'Seasonal influenza', reports: ['2025-DON586'] },
  { id: 'sleeping-sickness', name: 'Sleeping sickness', reports: ['who-sleeping-sickness-chad-2024'] },
  { id: 'salmonella', name: 'Salmonella', reports: ['cdc-salmonella-oysters-2026-10'] },
  { id: 'dengue', name: 'Dengue', reports: ['paho-dengue-2026-02'] },
  { id: 'chikungunya', name: 'Chikungunya', reports: ['paho-chikungunya-2026-02'] },
  { id: 'diphtheria', name: 'Diphtheria', reports: ['DON588'] },
]

export const diseases: Disease[] = reportsByDisease.map(({ id, name }) => ({ id, name }))
const byReport = new Map<string, Disease>(reportsByDisease.flatMap(({ id, name, reports }) =>
  reports.map(reportId => [reportId, { id, name }] as const),
))

export function diseaseForReport(reportId: string) {
  return byReport.get(reportId)
}
