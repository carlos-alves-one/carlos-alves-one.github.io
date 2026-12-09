/**
 * SiteHeader — used by /book/, /confirmation/ and /privacy/.
 *
 * Restyled to match the redesigned site header (see RedesignChrome):
 * same deep-green/gold bar, logo mark + wordmark, icon nav with
 * Services/Sectors dropdowns, gold Book a Consultation button, gold
 * wave line, sticky, hamburger menu on narrow screens. The markup and
 * styles come from RedesignChrome so the two headers cannot drift.
 *
 * The greeter choice bar below is passed through unchanged: it is
 * hidden by default and revealed only by /greeter/greeter.js, which
 * loads solely on pages carrying the greeter and only after its config
 * check says the greeter is enabled — so the kill switch removes the
 * bar too, and on pages without the greeter (e.g. /book/) it never
 * appears. Its styles live in /greeter/greeter.css (.gr-bar*).
 */

import { RedesignStyle, RedesignHeader } from './RedesignChrome'

const greeterChoiceBar = (
  <div className="gr-bar" data-gr-bar hidden>
    <div className="gr-bar-in">
      <div className="gr-bar-btns">
        <button type="button" className="gr-bar-browse" data-gr-bar-browse>
          Look around the site
        </button>
        <button type="button" className="gr-bar-talk" data-gr-bar-talk>
          Talk to Mira
        </button>
      </div>
      <button
        type="button"
        className="gr-bar-x"
        data-gr-bar-dismiss
        aria-label="Dismiss the talk-or-browse bar"
      >
        &times;
      </button>
    </div>
  </div>
)

export default function SiteHeader() {
  return (
    <div className="rd">
      <RedesignStyle />
      <RedesignHeader topBar={greeterChoiceBar} />
    </div>
  )
}
