import { money } from '../lib/format.js'

export default function Money({ value, unit = 'جنيه' }) {
  return (
    <span className="money" dir="ltr">
      {money(value)} {unit}
    </span>
  )
}
