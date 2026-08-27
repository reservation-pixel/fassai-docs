/**
 * Landing screen: one cubic tile per brand, logo only, in a centred vertical
 * column — then the prep kitchens as a horizontal pair beneath.
 *
 * The brand marks carry the identity, so those tiles hold nothing else. The prep
 * kitchens have no logo and are a different kind of unit, so they are labelled
 * and shaped differently rather than pretending to be brands.
 */
import { Link } from 'react-router-dom'
import { ChefHat } from 'lucide-react'
import { useApp } from '../../lib/store'
import { Spinner } from '../../components/ui'
import { ViewBody, ViewHeader, ViewPage } from './ViewShared'

export function ViewBrands() {
  const { brands, loading } = useApp()

  const restaurants = brands.filter((b) => b.kind !== 'prep')
  const preps = brands.filter((b) => b.kind === 'prep')

  return (
    <ViewPage>
      <ViewHeader />
      <ViewBody>
        {loading ? <Spinner /> : (
          <>
            <div className="flex flex-col items-center gap-[2vh]">
              {restaurants.map((brand) => (
                <Link
                  key={brand.id}
                  to={`/view/${brand.id}`}
                  aria-label={brand.name}
                  /*
                   * Sizes itself to the screen: the height term keeps all three
                   * tiles, the prep row and their gaps inside the viewport below
                   * the header; the width term stops them going wide on a short
                   * landscape screen. aspect-square keeps each one cubic.
                   */
                  style={{ width: 'min(62vw, calc((100dvh - 17rem) / 3.25))' }}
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

            {preps.length > 0 && (
              <div className="mx-auto mt-[2vh] grid w-full max-w-[330px] grid-cols-2 gap-3">
                {preps.map((prep) => (
                  <Link
                    key={prep.id}
                    /* No outlets beneath a prep kitchen, so straight to its documents. */
                    to={`/view/${prep.id}/brand`}
                    className="press card flex flex-col items-center justify-center gap-1.5 px-2 py-4 text-center"
                  >
                    <ChefHat size={20} className="text-brand" />
                    <span className="text-[13px] font-semibold leading-tight text-ink">{prep.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </ViewBody>
    </ViewPage>
  )
}
