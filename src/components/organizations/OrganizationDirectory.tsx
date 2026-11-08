import { Building2, ExternalLink } from 'lucide-react'
import styles from './OrganizationDirectory.module.css'

const organizations = [
  { name: 'World Health Organization', area: 'Global', url: 'https://www.who.int/emergencies/disease-outbreak-news/' },
  { name: 'Africa Centres for Disease Control and Prevention', area: 'Africa', url: 'https://africacdc.org/' },
]

export function OrganizationDirectory({ query }: { query: string }) {
  const search = query.trim().toLowerCase()
  return (
    <table className={styles.directory} aria-label="Organizations">
      <thead><tr><th scope="col">Organization</th><th scope="col">Coverage</th><th scope="col">Website</th></tr></thead>
      <tbody>
        {organizations.filter(item => (item.name + ' ' + item.area).toLowerCase().includes(search)).map(item => (
          <tr key={item.name}>
            <th scope="row"><span><Building2 size={16} />{item.name}</span></th>
            <td>{item.area}</td>
            <td><a href={item.url} target="_blank" rel="noreferrer">Official site <ExternalLink size={13} /></a></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
