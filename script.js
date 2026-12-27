const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Dark / light theme ---------- */
const themeToggle = document.querySelector('.theme-toggle');

function applyTheme(theme) {
    const root = document.documentElement;
    root.dataset.theme = theme;
    const label = `Switch to ${theme === 'light' ? 'dark' : 'light'} theme`;
    themeToggle.setAttribute('aria-label', label);
    themeToggle.title = label;
    themeToggle.querySelector('i').className = `fas fa-${theme === 'light' ? 'moon' : 'sun'}`;
    // Keep the browser's own toolbar colour in step with the page
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
}

applyTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

themeToggle.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(theme);
    try {
        localStorage.setItem('theme', theme);
    } catch (e) { /* storage blocked: the choice lasts for this visit only */ }
});

/* ---------- Mobile menu ---------- */
const burger = document.querySelector('.burger');
const navMenu = document.querySelector('.nav-menu');

function setMenu(open) {
    navMenu.classList.toggle('active', open);
    burger.classList.toggle('toggle', open);
    burger.setAttribute('aria-expanded', open);
}

burger.addEventListener('click', () => setMenu(!navMenu.classList.contains('active')));
navMenu.addEventListener('click', (e) => {
    if (e.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMenu(false);
});

/* ---------- Active nav link ---------- */
const sections = [...document.querySelectorAll('main section')];
const navLinks = document.querySelectorAll('.nav-links a');

function markActiveLink() {
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    const current = atBottom
        ? sections[sections.length - 1]
        : sections.filter((s) => s.getBoundingClientRect().top <= 150).pop() || sections[0];
    navLinks.forEach((link) => link.classList.toggle('active', link.hash === `#${current.id}`));
}

window.addEventListener('scroll', markActiveLink, { passive: true });
markActiveLink();

/* ---------- Scroll reveal ---------- */
if (!reducedMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
        });
    });
    document.querySelectorAll('main section:not(.hero) .card, .timeline-item, .section-header').forEach((el) => {
        el.classList.add('reveal');
        observer.observe(el);
    });
}

/* ---------- WhatsApp button: only while the contact section is on screen ---------- */
const whatsappButton = document.querySelector('.whatsapp-button');

if ('IntersectionObserver' in window) {
    // The bottom margin waits until the section is well into view
    new IntersectionObserver(([entry]) => whatsappButton.classList.toggle('show', entry.isIntersecting), {
        rootMargin: '0px 0px -30% 0px',
    }).observe(document.getElementById('contact'));
} else {
    whatsappButton.classList.add('show');
}

/* ---------- "Ask my portfolio": BM25 search over the page text ---------- */
const STOPWORDS = new Set(('a an and are as at be been built by can did do does for from has have how i in is it know me my of on or ' +
    'our that the their them there this to us was we what when where which who will with work you your').split(' '));

// Words a visitor might use, mapped to words the page uses
const SYNONYMS = {
    ai: ['rag', 'llm', 'chatbot', 'genai'],
    llm: ['rag', 'openai', 'anthropic'],
    led: ['lead', 'leadership', 'team', 'mentoring', 'guiding'],
    lead: ['leadership', 'team', 'mentoring', 'guiding'],
    database: ['mysql', 'mongodb', 'postgresql', 'redis'],
    hire: ['available', 'availability', 'freelance'],
    contact: ['email', 'phone'],
    study: ['education', 'engineering'],
    degree: ['education', 'engineering'],
};

function tokenize(text) {
    return (text.toLowerCase().match(/[a-z0-9]+/g) || [])
        .filter((word) => !STOPWORDS.has(word))
        .map((word) => (word.length > 3 ? word.replace(/(ing|es|ed|s)$/, '') : word));
}

const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const joined = (root, selector) => [...root.querySelectorAll(selector)].map(text).join('. ').replace(/\.\./g, '.');

function buildIndex() {
    const chunks = [];
    const add = (source, body, keywords = '', isList = false) => {
        const tokens = tokenize(`${source} ${keywords} ${body}`);
        chunks.push({ source, body, tokens, isList });
    };

    document.querySelectorAll('.project').forEach((card) => {
        const featured = card.classList.contains('featured') ? 'ai llm ' : '';
        add(text(card.querySelector('h3')), joined(card, '.project-desc, .bullets li'),
            `${featured}project built system ${joined(card, '.project-meta, .tags li, .pipeline li')}`);
    });
    document.querySelectorAll('.timeline-item').forEach((job) => {
        const company = text(job.querySelector('.company'));
        job.querySelectorAll('.bullets li').forEach((li) => add(company, text(li), 'experience'));
    });
    document.querySelectorAll('.skill-group').forEach((group) => {
        const name = text(group.querySelector('h3'));
        const items = [...group.querySelectorAll('li')].map(text).join(', ');
        add(`Skills: ${name}`, items, name === 'Databases' ? 'database' : 'skill', true);
    });
    add('Education', text(document.querySelector('.education p')), 'degree college');
    add('Availability', text(document.querySelector('.availability')), 'hire available');
    add('Contact', joined(document, '.contact-list li'), 'contact email phone reach location');
    return chunks;
}

const chunks = buildIndex();
const averageLength = chunks.reduce((sum, c) => sum + c.tokens.length, 0) / chunks.length;

function search(query) {
    const words = (query.toLowerCase().match(/[a-z0-9]+/g) || []);
    const expanded = words.flatMap((w) => [w, ...(SYNONYMS[w] || [])]);
    const terms = [...new Set(tokenize(expanded.join(' ')))];
    // Skill lists answer "which / what do you know" questions; otherwise prefer sentences that show the work
    const wantsList = /\b(which|know|skills?|stack|tools?|languages?|used?)\b/i.test(query);

    return chunks
        .map((chunk) => {
            let score = 0;
            for (const term of terms) {
                const tf = chunk.tokens.filter((t) => t === term).length;
                if (!tf) continue;
                const df = chunks.filter((c) => c.tokens.includes(term)).length;
                const idf = Math.log(1 + (chunks.length - df + 0.5) / (df + 0.5));
                score += idf * (tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * chunk.tokens.length / averageLength));
            }
            const weight = chunk.isList ? (wantsList ? 1.4 : 0.35) : 1;
            return { ...chunk, score: score * weight };
        })
        .filter((chunk) => chunk.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);
}

const output = document.getElementById('consoleOutput');
const queryInput = document.getElementById('consoleQuery');
let streamTimer;

function line(className, content) {
    const el = document.createElement('p');
    el.className = className;
    el.textContent = content;
    output.appendChild(el);
    return el;
}

// textContent only: visitor input is never parsed as HTML
function ask(query) {
    clearInterval(streamTimer);
    output.replaceChildren();
    line('query', `> ${query}`);

    const results = search(query);
    if (!results.length) {
        line('answer', 'Nothing on this page matches that. Try different words, or ask me through the contact form.');
        output.setAttribute('aria-busy', 'false');
        return;
    }

    line('source', `retrieved ${results.length} of ${chunks.length} chunks`);
    results.forEach((result) => {
        const row = line('source', result.source);
        const score = document.createElement('b');
        score.textContent = result.score.toFixed(2);
        row.appendChild(score);
    });

    const answer = line('answer', '');
    const words = results[0].body.split(' ');
    if (reducedMotion) {
        answer.textContent = results[0].body;
        return;
    }
    let i = 0;
    output.setAttribute('aria-busy', 'true');
    streamTimer = setInterval(() => {
        answer.textContent += (i ? ' ' : '') + words[i];
        output.scrollTop = output.scrollHeight;
        if (++i === words.length) {
            clearInterval(streamTimer);
            output.setAttribute('aria-busy', 'false');
        }
    }, 35);
}

document.getElementById('consoleForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const query = queryInput.value.trim();
    if (query) ask(query);
});

document.querySelectorAll('.console-chips button').forEach((chip) => {
    chip.addEventListener('click', () => ask(chip.textContent));
});

ask('What AI systems have you built?');

/* ---------- Contact form ---------- */
const contactForm = document.getElementById('contactForm');
const formStatus = contactForm.querySelector('.form-status');

function validateForm(formData) {
    const email = formData.get('email').trim();
    const name = formData.get('name').trim();
    const message = formData.get('message').trim();

    if (!email || !name || !message) return 'Please fill in all fields';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address';
    if (name.length < 2) return 'Name must be at least 2 characters long';
    if (message.length < 10) return 'Message must be at least 10 characters long';
    return null;
}

function showFormStatus(message, isError = false, fallbackUrl = '') {
    formStatus.textContent = message;
    formStatus.classList.toggle('error', isError);
    if (fallbackUrl) {
        const link = document.createElement('a');
        link.href = fallbackUrl;
        link.textContent = 'Send it from your email app instead.';
        formStatus.append(' ', link);
    }
}

function mailtoUrl(to, { name, email, message }) {
    const subject = encodeURIComponent(`Portfolio enquiry from ${name}`);
    const body = encodeURIComponent(`${message.replace(/\r?\n/g, '\r\n')}\r\n\r\nFrom: ${name} <${email}>`);
    return `mailto:${to}?subject=${subject}&body=${body}`;
}

// FormSubmit (formsubmit.co) forwards the message to the address in the form's data-to
contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(contactForm);
    const error = validateForm(formData);
    if (error) {
        showFormStatus(error, true);
        return;
    }

    const to = contactForm.dataset.to;
    const fields = {
        name: formData.get('name').trim(),
        email: formData.get('email').trim(),
        message: formData.get('message').trim(),
    };
    const submitButton = contactForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Sending...';
    showFormStatus('');

    try {
        const response = await fetch(`https://formsubmit.co/ajax/${to}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
                ...fields,
                _subject: `Portfolio enquiry from ${fields.name}`,
                _template: 'table',
                _captcha: 'false',
                _honey: formData.get('_honey'),
            }),
            signal: AbortSignal.timeout(15000),
        });
        const result = await response.json();
        // Only an explicit success counts, so a failed send is never reported as sent
        if (!response.ok || String(result.success) !== 'true') throw new Error(result.message);

        showFormStatus('Message sent. I will get back to you soon.');
        contactForm.reset();
    } catch (err) {
        console.warn('Contact form:', err.message);
        showFormStatus('Your message could not be sent.', true, mailtoUrl(to, fields));
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Send message';
    }
});
