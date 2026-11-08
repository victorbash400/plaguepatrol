import { useRef } from 'react'
import styles from './VerificationCodeInput.module.css'

const digits = Array.from({ length: 6 }, (_, index) => index)

export function VerificationCodeInput({ value, onChange, disabled }: {
  value: string
  onChange: (value: string) => void
  disabled: boolean
}) {
  const fields = useRef<(HTMLInputElement | null)[]>([])

  function enter(index: number, text: string) {
    const incoming = [...text].filter(char => char >= '0' && char <= '9').slice(0, 6 - index).join('')
    if (!incoming) {
      onChange(value.slice(0, index))
      return
    }
    const start = Math.min(index, value.length)
    onChange(value.slice(0, start) + incoming + value.slice(start + incoming.length))
    fields.current[Math.min(start + incoming.length, 5)]?.focus()
  }

  return (
    <div className={styles.fields} role="group" aria-label="Verification code">
      {digits.map(index => (
        <input key={index} ref={element => { fields.current[index] = element }} aria-label={`Digit ${index + 1}`}
          inputMode="numeric" autoComplete={index === 0 ? 'one-time-code' : 'off'}
          value={value[index] ?? ''} disabled={disabled} onFocus={event => event.currentTarget.select()}
          onChange={event => enter(index, event.target.value)}
          onPaste={event => { event.preventDefault(); enter(index, event.clipboardData.getData('text')) }}
          onKeyDown={event => {
            if (event.key === 'Backspace' && !value[index] && index > 0) {
              event.preventDefault()
              onChange(value.slice(0, index - 1))
              fields.current[index - 1]?.focus()
            }
            if (event.key === 'ArrowLeft') fields.current[index - 1]?.focus()
            if (event.key === 'ArrowRight') fields.current[index + 1]?.focus()
          }}
        />
      ))}
    </div>
  )
}
