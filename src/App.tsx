import { lazy } from 'react'
import { AccountGate } from './components/account/AccountGate'

const OutbreakWorkspace = lazy(async () => {
  const workspace = await import('./components/shell/OutbreakWorkspace')
  return { default: workspace.OutbreakWorkspace }
})

export default function App() {
  return (
    <AccountGate>
      {(user, signOut) => <OutbreakWorkspace key={user.id} accountId={user.id} accountName={user.name} onSignOut={signOut} />}
    </AccountGate>
  )
}
