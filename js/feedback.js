var API_BASE = "https://outdoor-event.ru";
var CLIENT_KEY = "bYX63tTmrIkjBgTyjXeD";
var counterId = 108234394;
var REQUEST_TIMEOUT = 10000; // мс
document.addEventListener('DOMContentLoaded', function() {
    initMobileMenu();
    initHeaderScroll();
    initScrollAnimations();
    initSmoothScroll();
    initContactForm();
});
function initMobileMenu() {
    var btn = document.getElementById('hamburgerBtn');
    var menu = document.getElementById('mobileMenu');
    if (!btn || !menu) return;
    function setMenu(open) {
        btn.classList.toggle('active', open);
        menu.classList.toggle('active', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function() {
        setMenu(!menu.classList.contains('active'));
    });
    document.querySelectorAll('.menu a').forEach(function(link) {
        link.addEventListener('click', function() {
            setMenu(false);
        });
    });
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && menu.classList.contains('active')) {
            setMenu(false);
            btn.focus();
        }
    });
}
function initHeaderScroll() {
    var header = document.querySelector('.header');
    window.addEventListener('scroll', function() {
        if (header) header.classList.toggle('scrolled', window.scrollY > 50);
    });
}
function initScrollAnimations() {
    var observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-on-scroll');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });
    document.querySelectorAll('.card, .split-layout, .hero-content').forEach(function(el) {
        observer.observe(el);
    });
}
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
        anchor.addEventListener('click', function(e) {
            var target = document.querySelector(this.getAttribute('href'));
            if (target) {
                e.preventDefault();
                window.scrollTo({
                    top: target.offsetTop - 80,
                    behavior: 'smooth'
                });
            }
        });
    });
}
// fetch с таймаутом: иначе при зависшем запросе кнопка навсегда
// остаётся в состоянии «Отправка...»
function fetchWithTimeout(url, options) {
    if (typeof AbortController === 'undefined') return fetch(url, options);
    var controller = new AbortController();
    var timer = setTimeout(function() { controller.abort(); }, REQUEST_TIMEOUT);
    return fetch(url, Object.assign({}, options, { signal: controller.signal }))
        .finally(function() { clearTimeout(timer); });
}
function initContactForm() {
    var form = document.getElementById('contactForm');
    if (!form) return;
    form.onsubmit = async function(e) {
        e.preventDefault();
        if (form.elements['h_pot'] && form.elements['h_pot'].value) return; // honeypot: отсекаем ботов
        var btn = document.getElementById('submitBtn');
        var msgBox = document.getElementById('formMessage');   
        msgBox.innerHTML = '';
        msgBox.className = '';
        if (form.name.value.length < 2 || form.phone.value.length < 10) {
            msgBox.innerHTML = 'Пожалуйста, заполните имя и телефон';
            msgBox.className = 'msg-error';
            return;
        }
        btn.classList.add('loading');
        btn.disabled = true;
        try {
            var nRes = await fetchWithTimeout(API_BASE + "/api/mbfeedback/nonce");
            if (!nRes.ok) throw new Error('Ошибка сервера');
            var nData = await nRes.json();
            var formData = new FormData(form);
            var payload = Object.fromEntries(formData);
            payload.timestamp = nData.timestamp;
            payload.nonce = nData.nonce;
            payload.signature = nData.signature;
            payload.client_key = CLIENT_KEY;
            var res = await fetchWithTimeout(API_BASE + "/api/mbfeedback", {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                msgBox.style.display = 'block'; 
                msgBox.className = 'msg-success'; 
                msgBox.innerHTML = 'Спасибо! Запрос успешно отправлен. Я свяжусь с вами в ближайшее время.';
                form.reset(); 
                if (typeof ym !== 'undefined') ym(counterId, 'reachGoal', 'form_success');
            } else {
            throw new Error('Ошибка сервера');
            }
        } catch (err) {
            msgBox.style.display = 'block';
            msgBox.className = 'msg-error';
            msgBox.innerHTML = 'Произошла ошибка. Попробуйте позже или позвоните мне.';
        } finally {
            btn.classList.remove('loading');
            btn.disabled = false;
        }
    };
}