/* Extra interactions. Loaded after script.js and uses its `reducedMotion` flag. */

/* ---------- Pipeline walkthrough ---------- */
const PIPELINE_STEPS = [
    'A student asks: "Why do plants need sunlight?"',
    'The query is classified, which sets top-K and the subject and grade filters.',
    'text-embedding-3-small turns the question into a vector.',
    'Pinecone returns the closest chunks by cosine similarity.',
    'GPT-4o-mini writes an answer from those chunks.',
    'The answer arrives in the browser piece by piece over server-sent events.',
];
const steps = [...document.querySelectorAll('.pipeline li')];
const pipeline = document.querySelector('.pipeline');
const caption = document.getElementById('pipelineCaption');
const runButton = document.getElementById('runPipeline');
let runTimer;

function showStep(index) {
    pipeline.classList.add('manual');
    steps.forEach((step, i) => {
        step.classList.toggle('current', i === index);
        step.classList.toggle('done', i < index);
    });
    caption.textContent = `${index + 1}/${steps.length}  ${PIPELINE_STEPS[index]}`;
}

steps.forEach((step, index) => {
    step.tabIndex = 0;
    const open = () => {
        clearInterval(runTimer);
        runButton.disabled = false;
        showStep(index);
    };
    step.addEventListener('click', open);
    step.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            open();
        }
    });
});

runButton.addEventListener('click', () => {
    let index = 0;
    clearInterval(runTimer);
    runButton.disabled = true;
    showStep(index);
    runTimer = setInterval(() => {
        showStep(++index);
        if (index === steps.length - 1) {
            clearInterval(runTimer);
            runButton.disabled = false;
        }
    }, 1600);
});

/* ---------- Project filters ---------- */
const filterButtons = [...document.querySelectorAll('.filters button')];
const projectCards = [...document.querySelectorAll('.projects-grid .project')];
const projectsGrid = document.querySelector('.projects-grid');
const featuredCard = document.querySelector('.featured');

filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
        const kind = button.dataset.filter;
        filterButtons.forEach((b) => b.setAttribute('aria-pressed', b === button));
        projectCards.forEach((card) => {
            card.hidden = kind !== 'all' && !card.dataset.kind.split(' ').includes(kind);
            card.classList.add('visible'); // never leave a filtered-in card waiting for scroll reveal
        });
        featuredCard.hidden = kind !== 'all' && kind !== 'ai';
        projectsGrid.classList.toggle('filtered', kind !== 'all');
    });
});

/* ---------- Cursor spotlight on cards ---------- */
document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
        const box = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - box.left}px`);
        card.style.setProperty('--my', `${e.clientY - box.top}px`);
    });
});

/* ---------- Stats count up when they come into view ---------- */
if (!reducedMotion) {
    const counter = new IntersectionObserver((entries) => {
        entries.forEach(({ isIntersecting, target }) => {
            if (!isIntersecting) return;
            counter.unobserve(target);
            const [, number, suffix] = target.dataset.value.match(/^(\d+)(.*)$/);
            const start = performance.now();
            const tick = (now) => {
                const t = Math.min(1, (now - start) / 900);
                target.textContent = Math.round(number * (1 - (1 - t) ** 3)) + suffix;
                if (t < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        });
    }, { threshold: 1 });
    document.querySelectorAll('.stats dd').forEach((stat) => {
        stat.dataset.value = stat.textContent;
        counter.observe(stat);
    });
}

/* ---------- Reading progress under the navbar ---------- */
const navbar = document.querySelector('.navbar');

function updateProgress() {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    navbar.style.setProperty('--progress', scrollable > 0 ? window.scrollY / scrollable : 0);
}

window.addEventListener('scroll', updateProgress, { passive: true });
updateProgress();
