import { useEffect, useRef } from "react";

const BASE = import.meta.env.BASE_URL;

function getFramePath(index: number) {
  const num = String(index + 1).padStart(3, "0");
  return `${BASE}frames/ezgif-frame-${num}.jpg`;
}

export default function ArchFitPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrollSectionRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const loaderBarRef = useRef<HTMLDivElement>(null);
  const loaderPercentRef = useRef<HTMLSpanElement>(null);
  const scrollIndicatorRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const cursorRingRef = useRef<HTMLDivElement>(null);
  const particlesCanvasRef = useRef<HTMLCanvasElement>(null);

  // HUD refs
  const hud0Ref = useRef<HTMLDivElement>(null);
  const hud1Ref = useRef<HTMLDivElement>(null);
  const hud2Ref = useRef<HTMLDivElement>(null);
  const hud3Ref = useRef<HTMLDivElement>(null);
  const hud4Ref = useRef<HTMLDivElement>(null);
  const hudCounterRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const FRAME_COUNT = 61;
    const frames: HTMLImageElement[] = [];
    let loadedCount = 0;
    let currentFrame = 0;
    let targetFrame = 0;
    let displayFrame = 0;
    let rafId: number;
    let loaderDone = false;

    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const loaderEl = loaderRef.current!;
    const loaderBar = loaderBarRef.current!;
    const loaderPct = loaderPercentRef.current!;
    const scrollSection = scrollSectionRef.current!;

    // Canvas sizing
    function setCanvasSize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    setCanvasSize();
    window.addEventListener("resize", () => {
      setCanvasSize();
      drawFrame(currentFrame);
    });

    // Draw frame
    function drawFrame(index: number) {
      const img = frames[index];
      if (!img || !img.complete || img.naturalWidth === 0) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const canvasRatio = canvas.width / canvas.height;
      let drawW: number, drawH: number, drawX: number, drawY: number;
      if (canvasRatio > imgRatio) {
        drawW = canvas.width;
        drawH = canvas.width / imgRatio;
      } else {
        drawH = canvas.height;
        drawW = canvas.height * imgRatio;
      }
      drawX = (canvas.width - drawW) / 2;
      drawY = (canvas.height - drawH) / 2;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    }

    // Preload frames
    function updateLoader(n: number) {
      const pct = Math.round((n / FRAME_COUNT) * 100);
      loaderBar.style.width = pct + "%";
      loaderPct.textContent = pct + "%";
    }

    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      img.src = getFramePath(i);
      frames.push(img);
      img.onload = () => {
        loadedCount++;
        updateLoader(loadedCount);
        if (i === 0) drawFrame(0);
        if (loadedCount === FRAME_COUNT && !loaderDone) {
          dismissLoader();
        }
      };
      img.onerror = () => {
        loadedCount++;
        updateLoader(loadedCount);
        if (loadedCount === FRAME_COUNT && !loaderDone) {
          dismissLoader();
        }
      };
    }

    // Dismiss loader after timeout or all frames loaded
    const loaderTimeout = setTimeout(() => {
      if (!loaderDone) dismissLoader();
    }, 5000);

    function dismissLoader() {
      loaderDone = true;
      clearTimeout(loaderTimeout);
      loaderEl.style.opacity = "0";
      setTimeout(() => { loaderEl.style.display = "none"; }, 800);
    }

    // Lerp animation loop
    function animateFrames() {
      displayFrame += (targetFrame - displayFrame) * 0.12;
      const rounded = Math.round(displayFrame);
      if (rounded !== currentFrame) {
        currentFrame = Math.max(0, Math.min(FRAME_COUNT - 1, rounded));
        drawFrame(currentFrame);
        if (hudCounterRef.current) {
          hudCounterRef.current.textContent =
            String(currentFrame + 1).padStart(3, "0") + " / 061";
        }
      }
      rafId = requestAnimationFrame(animateFrames);
    }
    animateFrames();

    // HUD logic
    const huds = [hud0Ref, hud1Ref, hud2Ref, hud3Ref, hud4Ref];
    function updateHUD(fraction: number) {
      const ranges = [
        [0.00, 0.15],
        [0.15, 0.35],
        [0.35, 0.55],
        [0.55, 0.80],
        [0.80, 1.00],
      ];
      ranges.forEach(([lo, hi], i) => {
        const el = huds[i].current;
        if (!el) return;
        if (fraction >= lo && fraction < hi) {
          el.classList.add("hud-active");
        } else {
          el.classList.remove("hud-active");
        }
      });
    }

    // Scroll handler
    function onScroll() {
      const scrollTop = window.scrollY;

      // Scroll indicator fade
      if (scrollIndicatorRef.current) {
        scrollIndicatorRef.current.style.opacity = scrollTop > 100 ? "0" : "1";
      }

      // Navbar scrolled state
      if (navRef.current) {
        if (scrollTop > 50) {
          navRef.current.classList.add("scrolled");
        } else {
          navRef.current.classList.remove("scrolled");
        }
      }

      // Scroll canvas
      const sectionTop = scrollSection.offsetTop;
      const sectionHeight = scrollSection.offsetHeight;
      const stickyHeight = window.innerHeight;
      const scrolled = scrollTop - sectionTop;
      const maxScroll = sectionHeight - stickyHeight;
      const fraction = Math.max(0, Math.min(1, scrolled / maxScroll));
      targetFrame = Math.min(FRAME_COUNT - 1, Math.floor(fraction * FRAME_COUNT));
      updateHUD(fraction);

      // Active nav section
      const sections = document.querySelectorAll("section[id]");
      const navLinks = document.querySelectorAll(".nav-links a");
      let currentSection = "";
      sections.forEach((s) => {
        const rect = s.getBoundingClientRect();
        if (rect.top <= 100) currentSection = s.id;
      });
      navLinks.forEach((link) => {
        const href = link.getAttribute("href") || "";
        if (href === "#" + currentSection) {
          link.classList.add("active");
        } else {
          link.classList.remove("active");
        }
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // IntersectionObserver for cards & sole columns
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).classList.add("visible");
          }
        });
      },
      { threshold: 0.15 }
    );
    document.querySelectorAll(".feature-card, .sole-text-col, .sole-image-col").forEach((el) => {
      observer.observe(el);
    });

    // Stats counter
    function animateCount(el: HTMLElement, target: number, duration = 1800) {
      const start = performance.now();
      function step(now: number) {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.floor(ease * target).toLocaleString();
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = target.toLocaleString();
      }
      requestAnimationFrame(step);
    }
    const statsObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            const target = parseInt(el.dataset.target || "0", 10);
            animateCount(el, target);
            statsObserver.unobserve(el);
          }
        });
      },
      { threshold: 0.5 }
    );
    document.querySelectorAll(".stat-number[data-target]").forEach((el) => {
      statsObserver.observe(el);
    });

    // Custom cursor
    const dot = cursorDotRef.current;
    const ring = cursorRingRef.current;
    if (dot && ring) {
      const onMouseMove = (e: MouseEvent) => {
        dot.style.left = e.clientX + "px";
        dot.style.top = e.clientY + "px";
        ring.style.left = e.clientX + "px";
        ring.style.top = e.clientY + "px";
      };
      document.addEventListener("mousemove", onMouseMove);

      const hoverEls = document.querySelectorAll("button, a, .feature-card, .sole-thumb, .nav-cta");
      hoverEls.forEach((el) => {
        el.addEventListener("mouseenter", () => {
          ring!.style.transform = "translate(-50%,-50%) scale(1.8)";
          ring!.style.borderColor = "#D10000";
          ring!.style.background = "rgba(209,0,0,0.08)";
        });
        el.addEventListener("mouseleave", () => {
          ring!.style.transform = "translate(-50%,-50%) scale(1)";
          ring!.style.background = "transparent";
          ring!.style.borderColor = "rgba(209,0,0,0.5)";
        });
      });
    }

    // Floating particles
    const pCanvas = particlesCanvasRef.current!;
    const pCtx = pCanvas.getContext("2d")!;
    let particles: { x: number; y: number; r: number; vx: number; vy: number; alpha: number }[] = [];
    function initParticles() {
      pCanvas.width = window.innerWidth;
      pCanvas.height = window.innerHeight;
      particles = [];
      for (let i = 0; i < 35; i++) {
        particles.push({
          x: Math.random() * pCanvas.width,
          y: Math.random() * pCanvas.height,
          r: Math.random() * 1.5 + 0.3,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          alpha: Math.random() * 0.4 + 0.1,
        });
      }
    }
    initParticles();
    window.addEventListener("resize", () => {
      pCanvas.width = window.innerWidth;
      pCanvas.height = window.innerHeight;
    });
    function animateParticles() {
      pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = pCanvas.width;
        if (p.x > pCanvas.width) p.x = 0;
        if (p.y < 0) p.y = pCanvas.height;
        if (p.y > pCanvas.height) p.y = 0;
        pCtx.beginPath();
        pCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        pCtx.fillStyle = `rgba(209,0,0,${p.alpha})`;
        pCtx.fill();
      });
      requestAnimationFrame(animateParticles);
    }
    animateParticles();

    // Mobile hamburger
    const hamburger = document.getElementById("hamburger");
    const mobileMenu = document.getElementById("mobile-menu");
    const mobileClose = document.getElementById("mobile-close");
    hamburger?.addEventListener("click", () => {
      mobileMenu?.classList.add("open");
    });
    mobileClose?.addEventListener("click", () => {
      mobileMenu?.classList.remove("open");
    });
    mobileMenu?.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => mobileMenu.classList.remove("open"));
    });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
      statsObserver.disconnect();
      clearTimeout(loaderTimeout);
    };
  }, []);

  return (
    <>
      {/* Particles */}
      <canvas ref={particlesCanvasRef} className="particles-canvas" aria-hidden="true" />

      {/* Custom Cursor */}
      <div ref={cursorDotRef} className="cursor-dot" aria-hidden="true" />
      <div ref={cursorRingRef} className="cursor-ring" aria-hidden="true" />

      {/* Loader */}
      <div ref={loaderRef} id="loader" role="status" aria-label="Loading">
        <div className="loader-content">
          <span className="loader-brand">ARCH FIT<sup>™</sup></span>
          <div className="loader-bar-track">
            <div ref={loaderBarRef} className="loader-bar" id="loader-bar" />
          </div>
          <span ref={loaderPercentRef} className="loader-percent" id="loader-percent">0%</span>
        </div>
      </div>

      {/* Mobile Menu */}
      <div id="mobile-menu" className="mobile-menu" role="dialog" aria-label="Navigation menu">
        <button id="mobile-close" style={{ position: "absolute", top: 24, right: 24, background: "none", border: "none", color: "#9A9A9A", fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, letterSpacing: "0.2em", cursor: "none" }}>CLOSE ✕</button>
        <a href="#story">Story</a>
        <a href="#technology">Technology</a>
        <a href="#feel">Feel</a>
        <a href="#sole">The Sole</a>
      </div>

      {/* NAVBAR */}
      <nav ref={navRef} className="site-nav" role="navigation" aria-label="Main navigation">
        <div className="nav-brand">
          ARCH FIT<sup>™</sup>
        </div>
        <ul className="nav-links">
          <li><a href="#story">STORY</a></li>
          <li><a href="#technology">TECHNOLOGY</a></li>
          <li><a href="#feel">FEEL</a></li>
          <li><a href="#sole">SOLE</a></li>
        </ul>
        <a href="https://www.skechers.com/en-us/womens/sport/arch-fit/" target="_blank" rel="noopener noreferrer" className="nav-cta">
          SHOP NOW
        </a>
        <button id="hamburger" className="nav-hamburger" aria-label="Open menu">
          <span /><span /><span />
        </button>
      </nav>

      {/* HERO */}
      <section id="story" className="hero-section">
        <div className="hero-grain" aria-hidden="true" />
        <img
          src={`${BASE}frames/ezgif-frame-001.jpg`}
          alt="Skechers Arch Fit sneaker"
          className="hero-shoe"
        />
        <div className="hero-text">
          <span className="hero-eyebrow">SKECHERS PRESENTS</span>
          <span className="hero-title-arch">ARCH</span>
          <span className="hero-title-fit">FIT</span>
          <span className="hero-tagline">Built Different. Worn Forever.</span>
          <span className="hero-tech-label">— ARCH FIT™ TECHNOLOGY · PODIATRIST CERTIFIED</span>
        </div>
        <div ref={scrollIndicatorRef} className="scroll-indicator" aria-hidden="true">
          <div className="scroll-line" />
          <span className="scroll-text">SCROLL</span>
        </div>
      </section>

      {/* SCROLL CANVAS */}
      <div ref={scrollSectionRef} id="scroll-section">
        <div className="scroll-sticky">
          <canvas ref={canvasRef} id="shoe-canvas" aria-label="Animated shoe showcase" />
          <div className="scroll-hud" aria-hidden="true">
            {/* Top bar — always visible */}
            <div className="hud-top-bar">
              <span className="hud-brand">SKECHERS</span>
              <span className="hud-precision">PRECISION ENGINEERING</span>
              <span ref={hudCounterRef} className="hud-counter">001 / 061</span>
            </div>

            {/* HUD 0: 0–15% */}
            <div ref={hud0Ref} className="hud-overlay" />

            {/* HUD 1: 15–35% */}
            <div ref={hud1Ref} className="hud-overlay hud-arch-fit-label">
              <span className="hud-arch-fit-title">ARCH FIT™</span>
              <span className="hud-arch-fit-sub">Podiatrist-Certified Comfort</span>
            </div>

            {/* HUD 2: 35–55% */}
            <div ref={hud2Ref} className="hud-overlay hud-sole-reveal">
              <div className="hud-sole-line" />
              <span className="hud-sole-text">SOLE TECHNOLOGY REVEAL</span>
            </div>

            {/* HUD 3: 55–80% */}
            <div ref={hud3Ref} className="hud-overlay hud-tech-right">
              <span className="hud-tech-line1">RESPONSIVE AIR™</span>
              <span className="hud-tech-line2">MEMORY FOAM INSOLE</span>
              <span className="hud-tech-line3">ARCH FIT INSOLE</span>
            </div>

            {/* HUD 4: 80–100% */}
            <div ref={hud4Ref} className="hud-overlay hud-anatomy">
              <span className="hud-anatomy-title">THE ANATOMY</span>
              <span className="hud-anatomy-sub">OF PERFECT FIT</span>
              <span className="hud-anatomy-caption">Three layers. One purpose. Unmatched support.</span>
            </div>
          </div>
        </div>
      </div>

      {/* FEATURES */}
      <section id="technology" className="features-section">
        <div className="section-inner" style={{ textAlign: "center" }}>
          <span className="section-eyebrow">ENGINEERING EXCELLENCE</span>
          <div className="eyebrow-line" />
          <h2 className="section-headline">
            BUILT FOR<br />
            <span className="red-glow" style={{ color: "#FFFFFF", textShadow: "0 0 60px rgba(209,0,0,0.4)" }}>REAL LIFE</span>
          </h2>
          <p className="section-subtext">
            Every detail of the Arch Fit is engineered to work with your body, not against it.
          </p>
        </div>
        <div className="section-inner">
          <div className="features-grid">
            <div className="feature-card" style={{ transitionDelay: "0s" }}>
              <div className="card-accent-line" />
              <span className="card-num">01</span>
              <h3 className="card-title">ARCH FIT™ INSOLE</h3>
              <p className="card-body">
                Co-designed with podiatrists, the Arch Fit insole delivers targeted arch support that reduces foot fatigue from the first step.
              </p>
              <svg className="card-icon" width="48" height="32" viewBox="0 0 48 32" fill="none">
                <path d="M4 28 Q12 8 24 6 Q36 4 44 28" stroke="#D10000" strokeWidth="2" fill="none" strokeLinecap="round" />
              </svg>
            </div>
            <div className="feature-card" style={{ transitionDelay: "0.15s" }}>
              <div className="card-accent-line" />
              <span className="card-num">02</span>
              <h3 className="card-title">MEMORY FOAM CUSHIONING</h3>
              <p className="card-body">
                High-density memory foam molds to the exact contours of your foot. Every stride is supported. Every landing is softened.
              </p>
              <svg className="card-icon" width="48" height="24" viewBox="0 0 48 24" fill="none">
                <path d="M0 12 Q6 4 12 12 Q18 20 24 12 Q30 4 36 12 Q42 20 48 12" stroke="#D10000" strokeWidth="2" fill="none" strokeLinecap="round" />
              </svg>
            </div>
            <div className="feature-card" style={{ transitionDelay: "0.3s" }}>
              <div className="card-accent-line" />
              <span className="card-num">03</span>
              <h3 className="card-title">ULTRA-LIGHT MESH UPPER</h3>
              <p className="card-body">
                The precision-woven mesh upper provides 360-degree breathability while locking your foot in a feather-light embrace.
              </p>
              <svg className="card-icon" width="40" height="40" viewBox="0 0 40 40" fill="none">
                {[0, 10, 20, 30, 40].map((x) => (
                  <line key={"v" + x} x1={x} y1="0" x2={x} y2="40" stroke="#D10000" strokeWidth="0.8" />
                ))}
                {[0, 10, 20, 30, 40].map((y) => (
                  <line key={"h" + y} x1="0" y1={y} x2="40" y2={y} stroke="#D10000" strokeWidth="0.8" />
                ))}
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* VIDEO 1 */}
      <section className="video-section">
        <div className="section-inner" style={{ textAlign: "center" }}>
          <span className="section-eyebrow">IN MOTION</span>
          <div className="eyebrow-line" />
          <h2 className="section-headline">
            EXPERIENCE THE <span style={{ color: "#D10000", textShadow: "0 0 40px rgba(209,0,0,0.5)" }}>ARCH FIT</span>
          </h2>
        </div>
        <div className="video-container">
          <div className="video-corners">
            <div className="corner tl" /><div className="corner tr" />
            <div className="corner bl" /><div className="corner br" />
          </div>
          <video
            src={`${BASE}video1.mp4`}
            autoPlay muted loop playsInline
            aria-label="Skechers Arch Fit luxury commercial"
          />
        </div>
      </section>

      {/* STATS */}
      <section className="stats-section">
        <div className="stats-grid">
          <div className="stat-item">
            <span className="stat-number" data-target="3000000">0</span>
            <span className="stat-label">Happy Feet<span className="stat-plus">+</span></span>
          </div>
          <div className="stat-item">
            <span className="stat-number" data-target="61">0</span>
            <span className="stat-label">Podiatrist Approved</span>
          </div>
          <div className="stat-item">
            <span className="stat-number" data-target="360">0</span>
            <span className="stat-label">Degree Breathability<span className="stat-plus">°</span></span>
          </div>
          <div className="stat-item">
            <span className="stat-number" data-target="1">0</span>
            <span className="stat-label">Perfect Fit. Always.</span>
          </div>
        </div>
      </section>

      {/* SOLE STORY */}
      <section id="sole" className="sole-section">
        <div className="sole-layout">
          <div className="sole-text-col">
            <span className="section-eyebrow" style={{ textAlign: "left" }}>THE SOLE</span>
            <div className="eyebrow-line" style={{ margin: "8px 0 0" }} />
            <h2 className="section-headline" style={{ textAlign: "left", fontSize: "clamp(42px, 7vw, 90px)" }}>
              LAYERS OF<br /><span className="red-text">BRILLIANCE</span>
            </h2>
            <p className="sole-desc">
              Three precision-engineered layers work in harmony — the Arch Fit insole cradles your arch, memory foam adapts to every contour, and the responsive outsole returns energy with every step.
            </p>
            <div className="sole-thumbs">
              <img src={`${BASE}frames/ezgif-frame-040.jpg`} alt="Sole layer detail" className="sole-thumb" />
              <img src={`${BASE}frames/ezgif-frame-045.jpg`} alt="Sole layer detail" className="sole-thumb" />
              <img src={`${BASE}frames/ezgif-frame-055.jpg`} alt="Sole layer detail" className="sole-thumb" />
            </div>
          </div>
          <div className="sole-image-col">
            <img
              src={`${BASE}frames/ezgif-frame-035.jpg`}
              alt="Skechers Arch Fit sole detail"
              style={{ width: "100%", height: "auto", display: "block", border: "1px solid rgba(255,255,255,0.08)" }}
            />
          </div>
        </div>
      </section>

      {/* VIDEO 2 */}
      <section id="feel" className="video2-section">
        <div className="section-inner" style={{ textAlign: "center" }}>
          <span className="section-eyebrow">CRAFTED FOR CHAMPIONS</span>
          <div className="eyebrow-line" />
          <h2 className="section-headline">
            FEEL IT<br /><span className="red-text">BEFORE YOU WEAR IT</span>
          </h2>
          <p className="section-tagline">
            <em>Some shoes you try on. The Arch Fit tries to understand you.</em>
          </p>
        </div>
        <div className="video-container video2-container">
          <div className="video-corners">
            <div className="corner tl" /><div className="corner tr" />
            <div className="corner bl" /><div className="corner br" />
          </div>
          <video
            src={`${BASE}video2.mp4`}
            autoPlay muted loop playsInline
            aria-label="Skechers Arch Fit feel video"
          />
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div style={{ position: "relative", zIndex: 1 }}>
          <img
            src={`${BASE}frames/ezgif-frame-001.jpg`}
            alt="Skechers Arch Fit"
            className="cta-shoe"
          />
          <h2 className="cta-headline">
            READY TO<br />
            <span className="red-text">FEEL THE</span><br />
            DIFFERENCE?
          </h2>
          <p className="cta-sub">The Arch Fit. Not just a shoe — a statement.</p>
          <a
            href="https://www.skechers.com/en-us/mens/sport/arch-fit/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <button className="cta-btn">
              <span>SHOP THE ARCH FIT</span>
            </button>
          </a>
          <p className="cta-footnote">Explore the full range at Skechers.com</p>
          <div className="cta-line" />
        </div>
      </section>

      {/* FOOTER */}
      <footer>
        <div className="footer-grid">
          <div className="footer-brand">
            <h3 className="footer-title">ARCH FIT<sup>™</sup></h3>
            <p>A Skechers Innovation. Designed with podiatrists for the ultimate in arch support and everyday performance.</p>
            <span className="footer-mono">PODIATRIST CERTIFIED · ARCH FIT TECHNOLOGY</span>
          </div>
          <div className="footer-col">
            <h4 className="footer-col-title">EXPLORE</h4>
            <a href="#story">Story</a>
            <a href="#technology">Technology</a>
            <a href="#sole">The Sole</a>
            <a href="#feel">Feel</a>
          </div>
          <div className="footer-col">
            <h4 className="footer-col-title">SHOP</h4>
            <a href="https://www.skechers.com/en-us/category/arch-fit/" target="_blank" rel="noopener noreferrer">
              Skechers.com
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2025 Arch Fit Experience. Product by Skechers.</span>
          <span className="footer-right-mono">BUILT WITH PASSION</span>
        </div>
      </footer>
    </>
  );
}
