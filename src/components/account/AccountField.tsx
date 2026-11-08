import { Eye, EyeOff, type LucideIcon } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import styles from './AccountField.module.css'

export function AccountField({ label, icon: Icon, type, ...input }: ComponentProps<'input'> & {
  label: string
  icon: LucideIcon
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className={styles.field}>
      <label>
        <span className={styles.icon}><Icon size={17} aria-hidden="true" /></span>
        <input {...input} type={type === 'password' && visible ? 'text' : type} placeholder={label} aria-label={label} />
      </label>
      {type === 'password' && <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>}
    </div>
  )
}
