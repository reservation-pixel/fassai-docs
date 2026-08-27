/**
 * Landing screen: one square tile per brand, logo only.
 *
 * The brand marks carry the identity, so the tiles hold nothing else; names and
 * counts live one level in, where they are actually being read.
 */
import { Link } from 'react-router-dom'
import { useApp } from '../../lib/store'
import { Spinner } from '../../components/ui'
import { ViewBody, ViewHeader, ViewPage } from './ViewShared'

export function ViewBrands() {
  const { brands, loading } = useApp()

  return (
    <ViewPage>
      <ViewHeader />
      <ViewBody>
        {loading ? <Spinner /> : (
          /* One centred vertical column. */
          <div className="flex flex-col items-center gap-[2vh]">
            {brands.map((brand) => (
              <Link
                key={brand.id}
                to={`/view/${brand.id}`}
                aria-label={brand.name}
                /*
                 * Sizes itself to the screen: the height term keeps all three
                 * tiles plus their gaps inside the viewport below the header,
                 * and the width term stops them going comically wide on a short
                 * landscape screen. aspect-square keeps each one cubic.
                 */
                style={{ width: 'min(68vw, calc((100dvh - 13rem) / 3.25))' }}
                className="press card flex aspect-square items-center justify-center overflow-hidden p-3"
              >
                {brand.logo ? (
                  <img src={brand.logo} alt="" className="h-full w-full rounded-xl object-contain" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center rounded-xl bg-brand text-xl font-bold text-white">
                    {brand.code}
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
      </ViewBody>
    </ViewPage>
  )
}
