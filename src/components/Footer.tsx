import { useI18n } from '../i18n'
import { brandFont } from '../utils/brandFont'
import { getPublicRuntimeConfig } from '../utils/publicRuntimeConfig'

const className = `${brandFont.variable} w-full px-4 py-8 text-center text-muted-foreground text-xs [&_a]:link [&_a]:text-foreground [&_.brand]:font-(family-name:--font-brand) [&_.brand]:font-medium [&_.brand]:text-[0.8125rem] [&_.brand]:tracking-[0.01em]`

const Footer = () => {
  const { rich } = useI18n()
  const customFooter = getPublicRuntimeConfig().footer

  // A footer set with SITE_FOOTER is shown as written; the default one is translated.
  if (customFooter) return <footer className={className} dangerouslySetInnerHTML={{ __html: customFooter }} />

  return (
    <footer className={className}>
      {rich('Powered by <link>hibana</link>.', {
        link: chunk => (
          <a className="brand" href="https://github.com/angr6908/hibana" target="_blank" rel="noopener noreferrer">
            {chunk}
          </a>
        ),
      })}
    </footer>
  )
}

export default Footer
