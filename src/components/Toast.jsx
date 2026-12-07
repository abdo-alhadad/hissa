import { CheckIcon } from './icons.jsx'

export default function Toast({ message }) {
  return (
    <div className={'toast' + (message ? ' is-visible' : '')} role="status">
      <CheckIcon />
      {message}
    </div>
  )
}
