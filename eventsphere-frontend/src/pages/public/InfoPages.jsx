import { useState } from 'react'
import { ArrowUpRight, CheckCircle2, MapPin } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../../components/ui'
import { apiClient } from '../../api/axiosClient'

const content = {
  about: {
    eyebrow: 'About EventSphere',
    title: 'Bringing people and ideas together.',
    intro:
      'EventSphere helps organizers, exhibitors and attendees make more of every exhibition, expo and trade show.',
    sections: [
      [
        'Our purpose',
        'We bring event programmes, exhibitors and attendees together in one clear and convenient place.',
      ],
      [
        'How we work',
        'Organizers can manage events, exhibitors can showcase their work and attendees can discover opportunities that matter to them.',
      ],
      [
        'A connected experience',
        'From exploring an expo to planning a visit and starting a conversation, EventSphere keeps the experience connected.',
      ],
    ],
  },
  privacy: {
    eyebrow: 'Privacy policy',
    title: 'Privacy principles for a platform still in development.',
    intro:
      'This page is a product-facing draft and is not certified legal advice or a claim of regulatory compliance.',
    sections: [
      [
        'Data minimization',
        'Only data necessary for an event workflow should be requested, displayed, or retained.',
      ],
      [
        'Consent and visibility',
        'Public exhibitor contact information must respect explicit sharing preferences. Private messages and documents remain restricted.',
      ],
      [
        'Backend responsibility',
        'The production backend must enforce authentication, authorization, retention, encryption, and deletion requirements.',
      ],
    ],
  },
  terms: {
    eyebrow: 'Terms and conditions',
    title: 'A clear placeholder for the final service terms.',
    intro:
      'These development terms describe intended product behavior only and require review by qualified legal counsel before production use.',
    sections: [
      [
        'Accounts',
        'Users are responsible for accurate account information and for activity performed through their authorized access.',
      ],
      [
        'Event information',
        'Organizers remain responsible for the accuracy of published expo, schedule, capacity, and venue information.',
      ],
      [
        'Platform availability',
        'Development mock features do not represent completed real-world registrations, reservations, payments, or communications.',
      ],
    ],
  },
}

export function AboutPage() {
  return <EditorialPage {...content.about} />
}
export function PrivacyPage() {
  return <EditorialPage {...content.privacy} />
}
export function TermsPage() {
  return <EditorialPage {...content.terms} />
}

function EditorialPage({ eyebrow, title, intro, sections }) {
  return (
    <article className="editorial-page">
      <header>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{intro}</p>
      </header>
      <div className="editorial-page__body">
        {sections.map(([heading, text], index) => (
          <section key={heading}>
            <span className="mono">0{index + 1}</span>
            <div>
              <h2>{heading}</h2>
              <p>{text}</p>
            </div>
          </section>
        ))}
      </div>
    </article>
  )
}

export function ContactPage() {
  const [sent, setSent] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    setPending(true)
    try {
      await apiClient.post('/contact', values)
      setSent(true)
      toast.success('Your inquiry has been submitted')
    } catch (failure) {
      setError(failure.message || 'Unable to send your inquiry. Please try again.')
    } finally {
      setPending(false)
    }
  }
  return (
    <section className="contact-page">
      <div className="contact-page__intro">
        <span className="eyebrow">Contact EventSphere</span>
        <h1>Let’s make the next event easier to run.</h1>
        <p>
          Tell us what you’re planning or what you need help with. Our team will review your
          inquiry.
        </p>
        <div>
          <span>
            <MapPin /> Karachi, Pakistan
          </span>
        </div>
      </div>
      <form className="contact-form" onSubmit={submit}>
        {sent ? (
          <div className="success-panel">
            <CheckCircle2 />
            <h2>Thanks — your inquiry is noted.</h2>
            <p>Your inquiry has been received by the support team.</p>
            <Button type="button" onClick={() => setSent(false)}>
              Send another inquiry
            </Button>
          </div>
        ) : (
          <>
            <div className="field-row">
              <label>
                <span>Full name</span>
                <input
                  name="fullName"
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  placeholder="Your name"
                />
              </label>
              <label>
                <span>Work email</span>
                <input
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  placeholder="name@company.com"
                />
              </label>
            </div>
            <label>
              <span>Subject</span>
              <select name="subject" required defaultValue="">
                <option value="" disabled>
                  Select a topic
                </option>
                <option>Plan an expo</option>
                <option>Exhibitor support</option>
                <option>Attendee help</option>
                <option>Technical inquiry</option>
              </select>
            </label>
            <label>
              <span>Message</span>
              <textarea
                name="description"
                required
                minLength={5}
                maxLength={5000}
                rows="6"
                placeholder="How can we help?"
              />
            </label>
            {error && (
              <p className="contact-form__error" role="alert">
                {error}
              </p>
            )}
            <Button size="lg" type="submit" loading={pending} disabled={pending}>
              Send inquiry <ArrowUpRight size={17} />
            </Button>
          </>
        )}
      </form>
    </section>
  )
}

export function FaqPage() {
  const faqs = [
    [
      'Who can create an EventSphere account?',
      'The public registration experience supports exhibitor and attendee roles. Organizer provisioning is reserved for an authorized backend process until the final contract is agreed.',
    ],
    [
      'Can exhibitors choose their own booth?',
      'Approved exhibitors can browse eligible availability and request a reservation. The backend must confirm the final allocation safely.',
    ],
    [
      'Can attendees register for individual workshops?',
      'Yes. Events and sessions are separate registration flows with their own capacities, deadlines, and conflict responses.',
    ],
    [
      'Does EventSphere support multiple exhibition halls?',
      'Yes. The shared floor-plan system supports multiple halls and permission-based organizer, exhibitor, and attendee modes.',
    ],
    [
      'Is demo data real?',
      'No. Mock mode is explicitly identified throughout the authenticated interface. It never silently replaces a failed real API call.',
    ],
    [
      'Is this page legal or accessibility certification?',
      'No. The application targets WCAG 2.2 AA practices where practical, but it does not claim formal certification.',
    ],
  ]
  return (
    <article className="faq-page">
      <header>
        <span className="eyebrow">Questions, answered</span>
        <h1>What to know before you begin.</h1>
        <p>
          Practical answers about registration, roles, booths, schedules, data, and integration.
        </p>
      </header>
      <div>
        {faqs.map(([q, a], index) => (
          <details key={q} open={index === 0}>
            <summary>
              {q}
              <span>+</span>
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </article>
  )
}
