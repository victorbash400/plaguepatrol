import type { Outbreak } from './outbreaks'

type ReviewedReport = Outbreak & { publisher: string; scope?: string }

export const reviewedReports: readonly ReviewedReport[] = [
  {
    id: 'cdc-salmonella-oysters-2026-10',
    title: 'Salmonella outbreak linked to raw oysters',
    publishedAt: '2026-10-30',
    updatedAt: '2026-10-30',
    url: 'https://www.cdc.gov/salmonella/outbreaks/oysters-10-26/investigation.html',
    countries: [{ id: '840', name: 'United States of America' }],
    publisher: 'CDC',
  },
  {
    id: 'africa-cdc-bundibugyo-2026-09',
    title: 'Bundibugyo Ebola response and continental emergency review',
    publishedAt: '2026-09-17',
    updatedAt: '2026-09-17',
    url: 'https://africacdc.org/news-item/ebola-response-shows-progress-but-outbreak-remains-a-continental-emergency-african-scientists-say/',
    countries: [{ id: '180', name: 'Democratic Republic of the Congo' }],
    publisher: 'Africa CDC',
  },
  {
    id: 'paho-chikungunya-2026-02',
    title: 'Chikungunya epidemiological alert',
    publishedAt: '2026-02-11',
    updatedAt: '2026-02-11',
    url: 'https://www.paho.org/en/news/11-2-2026-chikungunya-cases-increasing-several-countries-americas-paho-recommends-preparedness',
    countries: [],
    publisher: 'PAHO',
    scope: 'Americas',
  },
  {
    id: 'paho-dengue-2026-02',
    title: 'Dengue epidemiological update',
    publishedAt: '2026-02-18',
    updatedAt: '2026-02-18',
    url: 'https://www.paho.org/en/documents/epidemiological-update-dengue-americas-region-18-february-2026',
    countries: [],
    publisher: 'PAHO',
    scope: 'Americas',
  },
  {
    id: 'who-sleeping-sickness-chad-2024',
    title: 'Sleeping sickness in Chad: elimination as a public health problem',
    publishedAt: '2024-06-20',
    updatedAt: '2024-06-20',
    url: 'https://www.who.int/news/item/20-06-2024-chad-eliminates-human-african-trypanosomiasis-as-a-public-health-problem',
    countries: [{ id: '148', name: 'Chad' }],
    publisher: 'WHO',
    scope: 'Elimination milestone',
  },
]

export const reviewedReportById = new Map(reviewedReports.map(report => [report.id, report]))
