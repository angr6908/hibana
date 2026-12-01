import type { GetStaticPaths, GetStaticProps } from 'next'
import { useRouter } from 'next/router'
import type { ReactElement } from 'react'

import FileListing from '../../../components/FileListing'
import PageLayout from '../../../components/PageLayout'
import { isLocale, locales } from '../../../i18n/locales'
import { getPageProps, type PageProps } from '../../../utils/serverConfig'

function Drive() {
  const { query } = useRouter()

  return (
    <div className="mx-auto w-full max-w-5xl pt-1 pb-4 sm:px-4">
      <FileListing query={query} />
    </div>
  )
}

// Persistent layout. `_app` renders this around the page, and since both the index and folder pages
// return the same `PageLayout` at the same position, React keeps it (and the Navbar/logo) mounted
// across route changes — only the inner content swaps. Without this the navbar remounts on every
// `/` <-> `/folder` navigation, which is what makes the logo flicker.
Drive.getLayout = (page: ReactElement, { brandIcons }: PageProps) => (
  <PageLayout brandIcons={brandIcons} drive>
    {page}
  </PageLayout>
)
export default Drive

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: locales.map(lang => ({ params: { lang, path: [] } })),
  fallback: 'blocking',
})

// The props depend only on the language, never the path, so links inside the drive navigate with
// `shallow`: a click renders the new path straight away instead of first fetching its page data.
export const getStaticProps: GetStaticProps = async ({ params }) => {
  if (!isLocale(params?.lang)) return { notFound: true }
  return { props: await getPageProps(params.lang) }
}
