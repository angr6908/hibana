import type { FC, ReactNode } from 'react'
import FileContentPreview from './FileContentPreview'

const TextPreview: FC<{ version?: string; footer?: (content: string) => ReactNode }> = ({ version, footer }) => (
  <FileContentPreview version={version} footer={footer}>
    {content => <pre className="scroll-thin overflow-x-auto font-mono text-control">{content}</pre>}
  </FileContentPreview>
)

export default TextPreview
