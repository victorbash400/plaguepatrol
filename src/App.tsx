import { AccountGate } from './components/account/AccountGate'
import { OutbreakWorkspace } from './components/shell/OutbreakWorkspace'

export default function App() {
  return (
    <AccountGate>
      {(user, signOut) => <OutbreakWorkspace key={user.id} accountId={user.id} accountName={user.name} onSignOut={signOut} />}
    </AccountGate>
  )
}
