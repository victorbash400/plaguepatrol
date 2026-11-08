import styles from './ChatRename.module.css'

export function ChatRename({ title, onSave }: { title: string; onSave: (name: string) => void }) {
  return (
    <form className={styles.form} onSubmit={event => {
      event.preventDefault()
      const name = new FormData(event.currentTarget).get('title')
      if (typeof name === 'string' && name.trim()) onSave(name.trim())
    }}>
      <input name="title" aria-label="Chat name" maxLength={80} defaultValue={title} required autoFocus />
      <button type="submit">Save</button>
    </form>
  )
}
