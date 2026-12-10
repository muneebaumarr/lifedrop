import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router'
import { ButtonLink } from '../ui/Controls'

export function Brand() {
  return <Link to="/" className="brand"><img src="/logo.svg" alt="" width="38" height="38" />LifeDrop</Link>
}

function PublicLinks({ close }: { close(): void }) {
  return <>
    <Link to="/" onClick={close}>Home</Link>
    <Link to="/#how-it-works" onClick={close}>How it works</Link>
    <Link to="/#our-mission" onClick={close}>Our mission</Link>
  </>
}

export function Navbar() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return <header className="public-header">
    <nav className="page-shell nav-inner" aria-label="Main navigation">
      <Brand />
      <div className="nav-links"><PublicLinks close={close} /></div>
      <div className="nav-actions"><Link to="/login">Sign in</Link><ButtonLink to="/register">Join LifeDrop</ButtonLink></div>
      <button type="button" className="icon-button mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-controls="public-menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <X /> : <Menu />}
      </button>
      {open && <div id="public-menu" className="mobile-links" onKeyDown={(event) => { if (event.key === 'Escape') { close(); event.currentTarget.parentElement?.querySelector('button')?.focus() } }}>
        <PublicLinks close={close} /><Link to="/login" onClick={close}>Sign in</Link><ButtonLink to="/register" onClick={close}>Join LifeDrop</ButtonLink>
      </div>}
    </nav>
  </header>
}

export function PublicLayout() {
  const { hash, pathname } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [hash, pathname])

  return <>
    <a href="#main" className="skip-link">Skip to content</a>
    <Navbar />
    <main id="main" tabIndex={-1}><Outlet /></main>
    <footer className="public-footer">
      <div className="page-shell footer-inner">
        <div><Brand /><p className="mt-2 text-sm">Every drop carries hope.</p></div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-4 text-sm font-semibold"><PublicLinks close={() => {}} /></nav>
        <div className="text-sm">
          <p>LifeDrop coordinates requests. Medical professionals determine eligibility, compatibility and collection.</p>
          <p className="mt-2"><a href="https://www.pexels.com/photo/blood-donation-drive-in-piura-peru-37191923/" className="underline">Illustrative photo by Manuel Camacho-Navarro on Pexels</a>.</p>
        </div>
      </div>
    </footer>
  </>
}
