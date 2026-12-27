import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { AnimatedOutlet } from '../components/motion/MotionSystem'
import { ThemeToggle } from '../components/ThemeToggle'

export function AuthLayout() {
  return (
    <div className="auth-layout">
      <aside>
        <div className="auth-layout__image" />
        <div className="auth-layout__overlay" />
        <div className="auth-layout__aside-content">
          <Brand />
          <div>
            <span className="eyebrow">One connected event experience</span>
            <h1>Step into the rooms where industries move.</h1>
            <p>
              Manage the programme, build your presence, or plan your visit from one focused
              workspace.
            </p>
            <ul>
              <li>
                <CheckCircle2 /> Role-specific dashboards
              </li>
              <li>
                <CheckCircle2 /> Shared floor plans and schedules
              </li>
              <li>
                <CheckCircle2 /> Connected event experiences
              </li>
            </ul>
          </div>
          <small>EventSphere Management</small>
        </div>
      </aside>
      <main>
        <header>
          <Link to="/">
            <ArrowLeft size={17} /> Back to EventSphere
          </Link>
          <ThemeToggle />
        </header>
        <div className="auth-layout__content">
          <AnimatedOutlet className="route-stage--auth" />
        </div>
      </main>
    </div>
  )
}
