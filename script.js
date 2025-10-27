document.addEventListener('DOMContentLoaded', () => {
	// Smooth scroll for internal links
	document.querySelectorAll('a[href^="#"]').forEach(link => {
		link.addEventListener('click', (e) => {
			const hash = link.getAttribute('href');
			if (!hash || hash === '#') return;
			const target = document.querySelector(hash);
			if (target) {
				e.preventDefault();
				target.scrollIntoView({ behavior: 'smooth', block: 'start' });
				// accessibility: move focus
				target.setAttribute('tabindex', '-1');
				target.focus({ preventScroll: true });
			}
			// if nav on mobile is open, close it
			const navLinks = document.querySelector('.nav-links');
			const toggle = document.querySelector('.nav-toggle');
			if (navLinks && navLinks.classList.contains('show')) {
				navLinks.classList.remove('show');
				if (toggle) toggle.setAttribute('aria-expanded', 'false');
			}
		});
	});

	// Mobile nav toggle
	const navToggle = document.querySelector('.nav-toggle');
	const navLinks = document.querySelector('.nav-links');
	if (navToggle && navLinks) {
			navToggle.addEventListener('click', (e) => {
				// prevent the document click handler from immediately closing it
				e.stopPropagation();
				const isOpen = navLinks.classList.toggle('show');
				navToggle.setAttribute('aria-expanded', String(isOpen));
				// swap hamburger to X
				navToggle.textContent = isOpen ? '✕' : '☰';
				// when opening, ensure focus goes into menu for accessibility
				if (isOpen) {
					// focus the first link
					const firstLink = navLinks.querySelector('a');
					if (firstLink) firstLink.focus();
				}
			});
			// close nav when clicking outside
			document.addEventListener('click', (e) => {
				if (!navLinks.contains(e.target) && !navToggle.contains(e.target)) {
					if (navLinks.classList.contains('show')) {
						navLinks.classList.remove('show');
						navToggle.setAttribute('aria-expanded', 'false');
						navToggle.textContent = '☰';
					}
				}
			});
		// close on escape
		document.addEventListener('keydown', (e) => {
			if (e.key === 'Escape' && navLinks.classList.contains('show')) {
				navLinks.classList.remove('show');
				navToggle.setAttribute('aria-expanded', 'false');
					navToggle.textContent = '☰';
				navToggle.focus();
			}
		});
	}

	// Contact form: submit to backend (tries relative /api/contact then localhost) and fall back to localStorage
	const form = document.querySelector('.contact-form');
	const BACKEND_ENDPOINTS = ['/api/contact', 'http://localhost:3000/api/contact'];
	if (form) {
		form.addEventListener('submit', async (ev) => {
			ev.preventDefault();
			const submit = form.querySelector('button[type="submit"]');
			if (submit) {
				submit.disabled = true;
				const prev = submit.textContent;
				submit.textContent = 'Sending...';
				const data = {
					name: (form.querySelector('input[name="name"]') || {}).value || '',
					email: (form.querySelector('input[name="email"]') || {}).value || '',
					phone: (form.querySelector('input[name="phone"]') || {}).value || '',
					message: (form.querySelector('textarea[name="message"]') || {}).value || '',
					timestamp: new Date().toISOString()
				};

				// Basic client-side validation
				if (!data.name || !data.email || !data.message) {
					showToast('Please complete the required fields.');
					submit.disabled = false;
					submit.textContent = prev;
					return;
				}

				try {
					let ok = false;
					for (const url of BACKEND_ENDPOINTS) {
						try {
							const res = await fetch(url, {
								method: 'POST',
								headers: { 'Content-Type': 'application/json' },
								body: JSON.stringify(data),
								mode: 'cors'
							});
							if (res && res.ok) { ok = true; break; }
						} catch (e) {
							// try next endpoint
						}
					}

					if (ok) {
						form.reset();
						showThankYouMessage();
						showToast('Message sent — we will contact you soon!');
					} else {
						// fallback: save locally
						saveSubmission(data);
						showToast('Could not reach server; saved locally.');
					}
				} catch (err) {
					console.error('Submission error', err);
					saveSubmission(data);
					showToast('Submission failed; saved locally.');
				} finally {
					submit.disabled = false;
					submit.textContent = prev;
				}
			}
		});

		function showThankYouMessage() {
			let msg = document.querySelector('.thank-you-message');
			if (!msg) {
				msg = document.createElement('div');
				msg.className = 'thank-you-message';
				msg.style.marginTop = '1.2em';
				msg.style.background = '#eafaf1';
				msg.style.color = '#1a7f4f';
				msg.style.padding = '1em 1.2em';
				msg.style.borderRadius = '8px';
				msg.style.fontWeight = '500';
				msg.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)';
				form.parentNode.insertBefore(msg, form.nextSibling);
			}
			msg.textContent = 'Thank you for contacting us! We have received your message and will get back to you soon.';
			msg.style.display = 'block';
			setTimeout(() => { msg.style.display = 'none'; }, 7000);
		}
	}

	/**
	 * Persist a submission to localStorage under key 'dreamers_submissions'.
	 * Keeps an array of submissions; handles JSON errors and quota exceptions.
	 */
	function saveSubmission(submission) {
		const key = 'dreamers_submissions';
		try {
			const raw = localStorage.getItem(key);
			const list = raw ? JSON.parse(raw) : [];
			list.push(submission);
			localStorage.setItem(key, JSON.stringify(list));
			console.info('Saved submission to localStorage', submission);
		} catch (err) {
			console.error('Could not save submission', err);
			showToast('Could not save locally (storage error).');
		}
	}

	// Toast helper
	function showToast(message, timeout = 3000) {
		const t = document.createElement('div');
		t.className = 'site-toast';
		t.setAttribute('role', 'status');
		t.textContent = message;
		Object.assign(t.style, {
			position: 'fixed',
			right: '20px',
			bottom: '20px',
			background: 'rgba(0,0,0,0.85)',
			color: '#fff',
			padding: '10px 14px',
			borderRadius: '8px',
			zIndex: 9999,
			opacity: '0',
			transition: 'opacity 220ms ease, transform 220ms ease',
			transform: 'translateY(8px)'
		});
		document.body.appendChild(t);
		requestAnimationFrame(() => {
			t.style.opacity = '1';
			t.style.transform = 'translateY(0)';
		});
		setTimeout(() => {
			t.style.opacity = '0';
			t.style.transform = 'translateY(8px)';
			t.addEventListener('transitionend', () => t.remove(), { once: true });
		}, timeout);
	}

	// Back-to-top button
	const back = document.createElement('button');
	back.className = 'back-to-top';
	back.title = 'Back to top';
	back.innerHTML = '\u25B2';
	Object.assign(back.style, {
		position: 'fixed', right: '18px', bottom: '80px', width: '44px', height: '44px',
		borderRadius: '50%', border: 'none', background: '#00b894', color: '#fff',
		cursor: 'pointer', boxShadow: '0 6px 18px rgba(0,0,0,0.15)', zIndex: 9998,
		display: 'none', alignItems: 'center', justifyContent: 'center', fontSize: '18px'
	});
	back.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
	document.body.appendChild(back);

	// Show/hide back & shrink nav on scroll
	const nav = document.querySelector('.navbar');
	function onScroll() {
		const y = window.scrollY || window.pageYOffset;
		back.style.display = (y > 400) ? 'flex' : 'none';
		if (nav) {
			if (y > 60) {
				nav.style.padding = '0.9rem 6vw 0.6rem 6vw';
				nav.style.boxShadow = '0 4px 18px rgba(0,0,0,0.08)';
			} else {
				nav.style.padding = '';
				nav.style.boxShadow = '';
			}
		}
	}
	onScroll();
	window.addEventListener('scroll', onScroll, { passive: true });

	// Lazy reveal images
	const imgs = Array.from(document.querySelectorAll('img'));
	if ('IntersectionObserver' in window && imgs.length) {
		imgs.forEach(img => {
			img.style.opacity = '0';
			img.style.transition = 'opacity 420ms ease, transform 420ms ease';
			img.style.transform = 'translateY(8px)';
			img.loading = img.loading || 'lazy';
		});
		const io = new IntersectionObserver((entries, obs) => {
			entries.forEach(entry => {
				if (entry.isIntersecting) {
					const el = entry.target;
					el.style.opacity = '1';
					el.style.transform = 'translateY(0)';
					obs.unobserve(el);
				}
			});
		}, { root: null, threshold: 0.08 });
		imgs.forEach(i => io.observe(i));
	} else {
		imgs.forEach(i => { i.style.opacity = '1'; });
	}

	// Reveal listing cards with stagger
	const cards = Array.from(document.querySelectorAll('.listing-card'));
	cards.forEach((c, idx) => {
		c.style.opacity = '0';
		c.style.transform = 'translateY(10px)';
		c.style.transition = 'opacity 420ms ease, transform 420ms ease';
		setTimeout(() => {
			c.style.opacity = '1';
			c.style.transform = 'translateY(0)';
		}, 120 + idx * 80);
	});

});

// end

