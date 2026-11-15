import { memo } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import widget from './WispWidgets.module.css'
import styles from './ChatMessageText.module.css'

export const ChatMessageText = memo(function ChatMessageText({ text }: { text: string }) {
  return (
    <div className={styles.text}>
      <Markdown remarkPlugins={[remarkGfm]} skipHtml components={{
        a: ({ children }) => <span>{children}</span>,
        img: ({ alt }) => alt ? <span>{alt}</span> : null,
        table: ({ children }) => <div className={styles.table}><table className={widget.resultTable}>{children}</table></div>,
      }}>
        {text}
      </Markdown>
    </div>
  )
})
