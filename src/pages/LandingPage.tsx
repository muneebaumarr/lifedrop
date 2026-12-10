import { ArrowDown, ArrowRight, ClipboardList, HandHeart, HeartHandshake, ShieldCheck, UserRoundPlus } from 'lucide-react'
import { ButtonLink } from '../components/ui/Controls'

const steps = [
  { icon: UserRoundPlus, title: 'Join the community', body: 'Create a donor or requester profile and tell us where you’re based.' },
  { icon: ClipboardList, title: 'Find or create a blood request', body: 'Browse by city and blood group, or share what your hospital needs.' },
  { icon: HeartHandshake, title: 'Connect and make a difference', body: 'Volunteer when you can and coordinate the next steps with the hospital.' },
]

export function LandingPage() {
  return <>
    <section className="hero page-shell">
      <div className="hero-copy">
        <p className="eyebrow"><HandHeart size={17} aria-hidden="true" /> A community built on kindness</p>
        <h1>Hope begins with a <em>single drop.</em></h1>
        <p className="hero-lead">Somewhere, someone is waiting for a helping hand. Your small act of kindness could make a difference.</p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink to="/register?role=donor">I want to donate <ArrowRight size={18} aria-hidden="true" /></ButtonLink>
          <ButtonLink to="/register?role=requester" tone="secondary">I need blood</ButtonLink>
        </div>
        <a href="#how-it-works" className="hero-jump"><ArrowDown size={15} aria-hidden="true" /> See how it works</a>
      </div>
      <figure className="hero-photo">
        <img src="/images/community-donor.jpg" alt="A volunteer donating blood at a community drive" fetchPriority="high" />
      </figure>
    </section>
    <section id="how-it-works" className="steps-section">
      <div className="page-shell section-space">
        <div className="section-intro">
          <p className="eyebrow">How it works</p>
          <h2>From a request to a helping hand.</h2>
        </div>
        <div className="step-grid">
          {steps.map(({ icon: Icon, title, body }) => <article key={title} className="step">
            <span className="feature-icon"><Icon size={24} aria-hidden="true" /></span>
            <h3>{title}</h3><p>{body}</p>
          </article>)}
        </div>
      </div>
    </section>
    <section id="our-mission" className="page-shell section-space mission">
      <div>
        <p className="eyebrow">Our mission</p>
        <h2>Small acts.<br />Meaningful impact.</h2>
      </div>
      <div>
        <p>Finding a willing donor can mean calling friends, searching group chats and checking whether old requests are still open. LifeDrop brings current requests and volunteer responses together so families and donors can find each other sooner.</p>
        <p className="mt-4">Voluntary donation gives people a way to help even when they don’t know the person who needs blood. Local requests make it easier to see where your time could help.</p>
        <p className="mt-6 flex items-start gap-2 font-semibold text-forest"><ShieldCheck size={21} className="shrink-0" aria-hidden="true" /> Hospitals guide eligibility, testing and collection.</p>
      </div>
    </section>
    <section className="page-shell pb-16 sm:pb-24">
      <div className="final-cta">
        <HandHeart size={38} aria-hidden="true" />
        <h2>You can be someone’s reason to hope.</h2>
        <ButtonLink to="/register" tone="secondary">Join LifeDrop <ArrowRight size={18} aria-hidden="true" /></ButtonLink>
      </div>
    </section>
  </>
}
