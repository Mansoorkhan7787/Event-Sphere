import { AlertTriangle, ArrowLeft, Compass, ShieldX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Brand } from '../../components/Brand'

export function ErrorPage({ type = '404' }) {
  const config =
    type === '403'
      ? {
          icon: ShieldX,
          code: '403',
          eyebrow: 'Access restricted',
          title: 'This workspace belongs to another role.',
          text: 'Frontend guards improve the experience, while the production backend must enforce the actual authorization decision.',
        }
      : type === '500'
        ? {
            icon: AlertTriangle,
            code: '500',
            eyebrow: 'Something went wrong',
            title: 'The page could not finish loading.',
            text: 'Try again. If the problem continues, the production application will provide a support reference without exposing sensitive details.',
          }
        : {
            icon: Compass,
            code: '404',
            eyebrow: 'Page not found',
            title: 'This route is not on the floor plan.',
            text: 'The address may have changed, or the page is no longer part of this event experience.',
          }
  const Icon = config.icon
  return (
    <main className="error-page">
      <Brand />
      <div>
        <span className="error-page__code mono">{config.code}</span>
        <Icon />
        <span className="eyebrow">{config.eyebrow}</span>
        <h1>{config.title}</h1>
        <p>{config.text}</p>
        <div>
          <Link className="button button--primary" to="/">
            <ArrowLeft size={16} /> Back to home
          </Link>
          <Link className="button button--secondary" to="/contact">
            Contact support
          </Link>
        </div>
      </div>
    </main>
  )
}
