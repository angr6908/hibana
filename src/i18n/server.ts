import type { Locale } from './locales'
import { loadMessages, type Messages } from './messages'

type LocaleProps = { locale: Locale; messages: Messages }

export async function getLocaleProps(locale: Locale): Promise<LocaleProps> {
  return { locale, messages: await loadMessages(locale) }
}
