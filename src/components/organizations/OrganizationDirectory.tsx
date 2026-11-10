import { Building2, ExternalLink } from '../icons'
import { searchOrganizations } from '../../lib/organizations'
import table from '../ui/WorkspaceTable.module.css'
import styles from './OrganizationDirectory.module.css'

export function OrganizationDirectory({ query }: { query: string }) {
  return (
    <table className={`${table.table} ${styles.directory}`} aria-label="Organizations">
      <thead><tr><th scope="col">Organization</th><th scope="col">Coverage</th><th scope="col">Website</th></tr></thead>
      <tbody>
        {searchOrganizations(query).map(item => (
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
