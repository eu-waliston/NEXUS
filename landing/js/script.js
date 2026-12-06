
// Scroll reveal
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
        }
    });
}, { threshold: 0.1 });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// Nav background on scroll
const nav = document.querySelector('nav');
window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
        nav.style.background = 'rgba(5, 7, 13, 0.92)';
        nav.style.borderBottomColor = 'rgba(0, 229, 255, 0.3)';
    } else {
        nav.style.background = 'rgba(5, 7, 13, 0.6)';
        nav.style.borderBottomColor = 'rgba(0, 229, 255, 0.15)';
    }
});

// Glitch effect on hero title on hover
const heroTitle = document.querySelector('.hero h1');
heroTitle.addEventListener('mouseenter', () => {
    heroTitle.style.animation = 'none';
    let count = 0;
    const glitch = setInterval(() => {
        heroTitle.style.transform = `translate(${(Math.random() - 0.5) * 4}px, ${(Math.random() - 0.5) * 4}px)`;
        heroTitle.style.filter = `drop-shadow(${(Math.random() - 0.5) * 20}px 0 40px rgba(255,0,168,0.6)) drop-shadow(${(Math.random() - 0.5) * 20}px 0 40px rgba(0,229,255,0.6))`;
        count++;
        if (count > 8) {
            clearInterval(glitch);
            heroTitle.style.transform = 'none';
            heroTitle.style.filter = '';
            heroTitle.style.animation = 'heroGlow 4s ease-in-out infinite';
        }
    }, 50);
});
