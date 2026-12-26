import { useCallback, useEffect, useRef, useState } from 'react'
import { CLUES, FLAGS, MOUNTAINS, TWIN_CITIES } from './data.js'

const NAV = [
  { id: 'unresolved', label: 'Unresolved', plate: '00' },
  { id: 'field-notes', label: 'Field Notes', plate: '02' },
  { id: 'vexillum', label: 'Vexillum', plate: '04' },
  { id: 'ground-truth', label: 'Ground Truth', plate: '06' },
]

const EXPERTISE = [
  {
    title: 'Political geography',
    note: 'Borders, subdivisions, and things that I love to learn.',
  },
  {
    title: 'Cartography',
    note: 'Projection, scale, and the quiet decisions every map makes.',
  },
  {
    title: 'Vexillology',
    note: 'Flag designs, color rules, and the geometry of each identity.',
  },
  {
    title: 'GeoGuessr meta',
    note: 'Bollards, road lines, recognizable mountains, and any other things that helps.',
  },
]

const CONTACTS = [
  { label: 'Discord', handle: 'enscaled', href: 'https://discord.com/users/1568898453742952508' },
  { label: 'Instagram', handle: '@enscaled', href: 'https://instagram.com/enscaled' },
  { label: 'TikTok', handle: '@enscaled', href: 'https://tiktok.com/@enscaled' },
  { label: 'Discord Server', handle: 'Tobago\'s Tobacco', href: 'https://discord.com/' },
]

const publicImage = (path) => `${import.meta.env.BASE_URL}${path}`

const handleImageError = (event, fallbackImage) => {
  if (fallbackImage && event.currentTarget.dataset.fallback !== 'used') {
    event.currentTarget.dataset.fallback = 'used'
    event.currentTarget.src = fallbackImage
    return
  }
  event.currentTarget.hidden = true
}

function App() {
  const [active, setActive] = useState('unresolved')
  const [glitching, setGlitching] = useState(false)
  const [progress, setProgress] = useState(0)
  const [soundOn, setSoundOn] = useState(true)
  const [critical, setCritical] = useState(false)
  const soundOnRef = useRef(soundOn)
  const previousActiveRef = useRef(active)
  const hasScrolledRef = useRef(false)
  const lastScrollYRef = useRef(null)
  const glitchAudioRef = useRef(null)
  const audioUnlockedRef = useRef(false)
  const playbackActiveRef = useRef(false)
  const playbackAttemptRef = useRef(0)
  const pendingGlitchRef = useRef(null)
  const clickCountRef = useRef(0)
  const clickTimerRef = useRef(null)

  const playGlitch = useCallback(() => {
    if (!soundOnRef.current) return
    if (!audioUnlockedRef.current) {
      pendingGlitchRef.current = true
      return
    }
    if (playbackActiveRef.current || pendingGlitchRef.current) return
    if (!glitchAudioRef.current) {
      const audio = new Audio(`${import.meta.env.BASE_URL}glitch.mp3`)
      audio.preload = 'auto'
      glitchAudioRef.current = audio
    }

    const audio = glitchAudioRef.current
    audio.pause()
    audio.currentTime = 0
    const attempt = playbackAttemptRef.current + 1
    playbackAttemptRef.current = attempt
    playbackActiveRef.current = true
    audio.onended = () => {
      if (playbackAttemptRef.current === attempt) playbackActiveRef.current = false
    }
    audio.play().then(() => {
      if (playbackAttemptRef.current === attempt) pendingGlitchRef.current = null
    }).catch((error) => {
      if (playbackAttemptRef.current !== attempt) return
      playbackActiveRef.current = false
      if (error.name === 'NotAllowedError') {
        pendingGlitchRef.current = true
      } else {
        pendingGlitchRef.current = null
        if (error.name !== 'AbortError') console.error('Unable to play glitch sound:', error)
      }
    })
  }, [])

  const triggerCritical = () => {
    setCritical(true)
  }

  const handleSecretClick = () => {
    if (critical) return
    clickCountRef.current += 1

    if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current)
    clickTimerRef.current = window.setTimeout(() => {
      clickCountRef.current = 0
    }, 1800)

    if (clickCountRef.current >= 3) {
      clickCountRef.current = 0
      triggerCritical()
    }
  }

  useEffect(() => {
    return () => {
      if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (glitchAudioRef.current) {
        glitchAudioRef.current.pause()
        glitchAudioRef.current.currentTime = 0
      }
      playbackActiveRef.current = false
      playbackAttemptRef.current += 1
    }
  }, [])

  useEffect(() => {
    const sections = NAV.map((item) => document.getElementById(item.id)).filter(Boolean)
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id)
        })
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0 },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const sectionChanged = previousActiveRef.current !== active
    previousActiveRef.current = active
    setGlitching(true)
    if (sectionChanged && hasScrolledRef.current) playGlitch()
    const timer = window.setTimeout(() => setGlitching(false), 520)
    return () => window.clearTimeout(timer)
  }, [active, playGlitch])

  useEffect(() => {
    const onScroll = () => {
      if (lastScrollYRef.current !== null && window.scrollY !== lastScrollYRef.current) {
        hasScrolledRef.current = true
      }
      lastScrollYRef.current = window.scrollY
      const height = document.documentElement.scrollHeight - window.innerHeight
      setProgress(height > 0 ? Math.min(window.scrollY / height, 1) : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const elements = document.querySelectorAll(
      '.section-head, .panel, .clue-card, .terrain-item, .expertise-item, .contact-card, .atlas-stage',
    )
    elements.forEach((element, index) => {
      element.classList.add('reveal-on-scroll')
      element.style.transitionDelay = `${Math.min(index * 45, 260)}ms`
    })

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            revealObserver.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12 },
    )

    elements.forEach((element) => revealObserver.observe(element))
    return () => revealObserver.disconnect()
  }, [])

  useEffect(() => {
    const unlockAudio = (event) => {
      audioUnlockedRef.current = true
      if (event.target instanceof Element && event.target.closest('.sound-toggle')) return
      if (!pendingGlitchRef.current || !soundOnRef.current) return
      pendingGlitchRef.current = null
      playGlitch()
    }
    window.addEventListener('pointerdown', unlockAudio)
    window.addEventListener('keydown', unlockAudio)
    return () => {
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
    }
  }, [playGlitch])

  return (
    <div className={`site-shell ${glitching ? 'is-glitching' : ''} ${critical ? 'is-critical' : ''}`}>
      <div className="grain" aria-hidden="true" />
      <div className="scanlines" aria-hidden="true" />
      <div className="glitch-overlay" aria-hidden="true" />
      <div className="scroll-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>

      <header className="topbar">
        <a className="brand" href="#unresolved" aria-label="enscaled error, back to top">
          <span className="brand-mark">/error</span>
          <span className="brand-name">Enscaled</span>
        </a>
        <div className="top-actions">
          <nav className="nav" aria-label="Sections">
          {NAV.map((item) => (
            <a
              key={item.id}
              className={`nav-link ${active === item.id ? 'is-active' : ''}`}
              href={`#${item.id}`}
            >
              <span className="nav-plate">{item.plate}</span>
              {item.label}
            </a>
          ))}
        </nav>
          <button
            className={`sound-toggle mono ${soundOn ? 'is-on' : ''}`}
            type="button"
            onClick={() => {
              const enabled = !soundOn
              soundOnRef.current = enabled
              if (!enabled) {
                pendingGlitchRef.current = null
                playbackAttemptRef.current += 1
                playbackActiveRef.current = false
                if (glitchAudioRef.current) {
                  glitchAudioRef.current.pause()
                  glitchAudioRef.current.currentTime = 0
                }
              }
              setSoundOn(enabled)
            }}
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Mute glitch sound' : 'Enable glitch sound'}
          >
            <span className="sound-dot" />
            SOUND {soundOn ? 'ON' : 'OFF'}
          </button>
        </div>
      </header>

      <main>
        <section id="unresolved" className="section hero">
          <div className="container hero-grid">
            <div className="hero-copy reveal">
              <p className="eyebrow">
                <span className="status-dot" /> PLATE 00 · STATUS: UNRESOLVED
              </p>
              <h1>
                Enscaled
                <br />
                <em className="hero-glitch" data-text="not found.">not found.</em>
              </h1>
              <p className="lede">
                50% love 50% hate of LATAM. And sometimes, I crashout when I did things that I hate the most.
              </p>
              <div className="hero-actions">  
                <a className="button button-solid" href="#field-notes">
                  Enter the map <span aria-hidden="true">→</span>
                </a>
                <a className="button button-ghost" href="#vexillum">
                  View the flags
                </a>
              </div>
            </div>

            <aside className="coordinate-card reveal" aria-label="Location readout" onClick={handleSecretClick}>
              <div className="coordinate-head">
                <span>LOCATION SERVICE</span>
                <span className="mono">ERR_08</span>
              </div>
              <div className="crosshair" aria-hidden="true">
                <span className="crosshair-h" />
                <span className="crosshair-v" />
                <span className="crosshair-ring" />
                <span className="crosshair-dot" />
              </div>
              <dl className="coordinate-data">
                <div>
                  <dt>LAT</dt>
                  <dd>00.0000° N</dd>
                </div>
                <div>
                  <dt>LON</dt>
                  <dd>00.0000° E</dd>
                </div>
                <div>
                  <dt>PLATE</dt>
                  <dd>08 / UNSTABLE</dd>
                </div>
                <div>
                  <dt>SIGNAL</dt>
                  <dd className="signal">acquiring…</dd>
                </div>
              </dl>
              <p className="coordinate-note">
                The map is aware of you. Please do not do anything stupid.
              </p>
            </aside>
          </div>
          <div className="fault-line container" aria-hidden="true">
            <span />
          </div>
        </section>

        <section id="field-notes" className="section">
          <div className="container">
            <div className="section-head">
              <p className="section-number">02</p>
              <div>
                <p className="eyebrow">TWO PLATES · ONE OBSESSION</p>
                <h2 className="glitch-title" data-text="Field Notes">Field Notes</h2>
                <p className="section-intro">
                  The terrain I return to, the twin cities that sit across borders, and the clues
                  that give a place away before the map does.
                </p>
              </div>
            </div>

            <div className="field-layout">
              <article className="panel">
                <div className="panel-head">
                  <span className="panel-label">TERRAIN</span>
                  <span className="mono muted">02 MOUNTAINS</span>
                </div>
                <p className="panel-lede">Two mountains I keep circling back to.</p>
                <div className="terrain-list">
                  {MOUNTAINS.map((mountain, index) => (
                    <div className="terrain-item" key={mountain.name}>
                      <span className="note-index">{String(index + 1).padStart(2, '0')}</span>
                      <div>
                        <div className="terrain-image">
                          <img
                            src={publicImage(mountain.image)}
                            alt={mountain.imageAlt}
                            loading="lazy"
                            onError={(event) => handleImageError(event, mountain.fallbackImage)}
                          />
                        </div>
                        <h3>{mountain.name}</h3>
                        <p className="terrain-location mono">{mountain.location}</p>
                        <p>{mountain.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              <article className="panel panel-offset">
                <div className="panel-head">
                  <span className="panel-label">TWIN CITIES</span>
                  <span className="mono muted">02 PAIRS</span>
                </div>
                <p className="panel-lede">Two city sharing the same name.</p>
                <div className="terrain-list">
                  {TWIN_CITIES.map((cityPair, index) => (
                    <div className="terrain-item" key={cityPair.name}>
                      <span className="note-index">{String(index + 1).padStart(2, '0')}</span>
                      <div>
                        <div className="terrain-image">
                          <img
                            src={publicImage(cityPair.image)}
                            alt={cityPair.imageAlt}
                            loading="lazy"
                            onError={(event) => handleImageError(event, cityPair.fallbackImage)}
                          />
                        </div>
                        <h3>{cityPair.name}</h3>
                        <p className="terrain-location mono">{cityPair.shape}</p>
                        <p>{cityPair.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              <article className="panel panel-wide">
                <div className="panel-head">
                  <span className="panel-label">CLUES</span>
                  <span className="mono muted">04 GEOGUESSR READS</span>
                </div>
                <div className="clue-grid">
                  {CLUES.map((clue, index) => (
                    <div className="clue-card" key={clue.region}>
                      <span className="note-index">{String(index + 1).padStart(2, '0')}</span>
                      <a
                        className="clue-image-link"
                        href={clue.streetViewUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open Google Maps for ${clue.region}`}
                      >
                        <div className="terrain-image clue-image">
                          <img
                            src={publicImage(clue.image)}
                            alt={clue.imageAlt}
                            loading="lazy"
                            onError={(event) => handleImageError(event, clue.fallbackImage)}
                          />
                        </div>
                      </a>
                      <p className="clue-region mono">{clue.region}</p>
                      <h3>{clue.clue}</h3>
                      <p>{clue.note}</p>
                    </div>
                  ))}
                </div>
                <div className="challenge-row">
                  <p className="mono muted"></p>
                  <a
                    className="button button-solid"
                    href="https://www.geoguessr.com/user/65c2708efb75a00be0d2d574"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Check my profile <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="vexillum" className="section">
          <div className="container">
            <div className="section-head">
              <p className="section-number">04</p>
              <div>
                <p className="eyebrow">EIGHT FLAGS · ELEGANT DESIGN</p>
                <h2 className="glitch-title" data-text="Vexillum">Vexillum</h2>
                <p className="section-intro">
                  Flags are geography compressed into cloth: color rules, elegancy and their icons.
                </p>
              </div>
            </div>

            <div className="atlas-stage">
              <div className="atlas-rule" aria-hidden="true" />
              <div className="atlas-octagon" aria-hidden="true" />
              <div className="atlas-legend mono">
                <span>FRACTURE MAP / 08 PLATES</span>
                <span>STATUS: SHIFTING</span>
              </div>
              <div className="atlas-grid">
                {FLAGS.map((flag, index) => (
                  <article
                    className="flag-plate"
                    key={flag.country}
                    style={{ '--plate-offset': `${(index % 3) * 7}px` }}
                  >
                    <div className="plate-head mono">
                      <span>PLATE 04.{String(index + 1).padStart(2, '0')}</span>
                      <span>{flag.coordinates}</span>
                    </div>
                    <div className="flag-shard" style={{ background: flag.gradient }}>
                      <img
                        src={publicImage(flag.image)}
                        alt={`${flag.country} flag`}
                        loading="lazy"
                        onError={(event) => handleImageError(event)}
                      />
                      <span className="flag-number mono">{String(index + 1).padStart(2, '0')}</span>
                    </div>
                    <div className="flag-meta">
                      <h3>{flag.country}</h3>
                      <p>{flag.note}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="ground-truth" className="section section-last">
          <div className="container">
            <div className="section-head">
              <p className="section-number">06</p>
              <div>
                <p className="eyebrow">PLATES 06 &amp; 08 · GROUND TRUTH</p>
                <h2 className="glitch-title" data-text="Ground Truth">Ground Truth</h2>
                <p className="section-intro">
                  The parts of geography I keep returning to, and I enjoy the most
                </p>
              </div>
            </div>

            <div className="ground-grid">
              <div className="expertise-panel">
                <div className="panel-head">
                  <span className="panel-label">EXPERTISE</span>
                  <span className="mono muted">FOUR FIELDS</span>
                </div>
                <div className="expertise-list">
                  {EXPERTISE.map((item, index) => (
                    <div className="expertise-item" key={item.title}>
                      <span className="note-index">{String(index + 1).padStart(2, '0')}</span>
                      <div>
                        <h3>{item.title}</h3>
                        <p>{item.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="contact-panel">
                <div className="panel-head">
                  <span className="panel-label">SIGNAL</span>
                  <span className="mono muted">04 CHANNELS</span>
                </div>
                <p className="contact-line">
                  My socials
                </p>
                <div className="contact-links">
                  {CONTACTS.map((contact) => (
                    <a
                      className="contact-card"
                      key={contact.label}
                      href={contact.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span>{contact.label}</span>
                      <span className="mono muted">{contact.handle}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {critical && (
        <div className="critical-overlay" role="dialog" aria-modal="true" aria-label="Critical map failure">
          <div className="critical-panel">
            <p className="mono critical-code">ERR_08 / CRITICAL FAULT</p>
            <h2>Site not found.</h2>
            <p className="critical-copy">
              Plate 08 has collapsed. The location service is losing track on who you are.
              Please track the correct coordinate first.
            </p>
            <div className="critical-stats mono">
              <span>LAT: ----</span>
              <span>LON: ----</span>
              <span>PLATE: 08 / FAILED</span>
            </div>
            <button className="button button-solid" type="button" onClick={() => setCritical(false)}>
              Relocate the coordinates
            </button>
            <p className="critical-hint mono">Click three times on the coordinate readout. You did this.</p>
          </div>
        </div>
      )}

      <div className="error-hud mono" aria-hidden="true">
        <span className="hud-dot" />
        <span>SYSTEM / PLATE DRIFT</span>
        <span>ERR_08</span>
        <span className="hud-flicker">UNRESOLVED</span>
      </div>

      <footer className="footer">
        <div className="container footer-inner">
          <p className="mono">ENSCALED / ERROR</p>
          <p className="mono muted">Still settling. Plate 08.</p>
          <p className="mono muted">© {new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  )
}

export default App
