// Shared v3 shell for inner pages (articles, services): head assets, header, contact block and footer.
// Same markup and classes as the homepage header/footer, with absolute links so it works at any depth.

export const V3_VERSION = '20261205-inner';

const PHONE = '+79182383059';
const PHONE_LABEL = '+7 918 238-30-59';
const MAX_URL = 'https://max.ru/id234207648329_biz';
const TG_URL = 'https://t.me/verh_rem';
const QUIZ_URL = '/#calc';

export const PIXEL_VICTORY = `
    <!-- Pixel Victory -->
    <script type="text/javascript">
    (function (d, w) {
    var n = d.getElementsByTagName("script")[0],
    s = d.createElement("script");
    s.type = "text/javascript";
    s.async = true;
    s.src = "https://victorycorp.ru/index.php?ref="+d.referrer+"&page=" +
    encodeURIComponent(w.location.href);
    n.parentNode.insertBefore(s, n);
    })(document, window);
    </script>
    <!-- /Pixel Victory -->
`;

export const v3HeadAssets = (extraCss = []) => [
  '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap">',
  `<link rel="stylesheet" href="/assets/v3/home-v3.css?v=${V3_VERSION}">`,
  `<link rel="stylesheet" href="/assets/v3/home-v3-live.css?v=${V3_VERSION}">`,
  `<link rel="stylesheet" href="/assets/v3/inner-v3.css?v=${V3_VERSION}">`,
  ...extraCss.map(href => `<link rel="stylesheet" href="${href}">`),
  `<script src="/assets/v3/home-v3.js?v=${V3_VERSION}" defer></script>`,
].join('');

const NAV = [
  ['/#tariffs', 'Тарифы', null],
  ['/#projects', 'Объекты', null],
  ['/#reels', 'Видео', null],
  ['/uslugi/', 'Услуги', 'uslugi'],
  ['/#payments', 'Оплата', null],
  ['/stati/', 'Статьи', 'stati'],
];

const navLinks = active => NAV.map(([href, label, key]) =>
  `<a href="${href}"${key && key === active ? ' aria-current="page"' : ''}>${label}</a>`).join('');

const ICON_PHONE = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"></path></svg>';

export const v3Header = active => `<header class="v3 hdr dark" data-v3-header><div class="wrap hdr__row"><a class="hdr__logo" href="/" aria-label="ВЕРХ — на главную"><picture><source srcset="/assets/brand/verh-wordmark-white-transparent.webp" type="image/webp"><img src="/assets/brand/verh-wordmark-white-transparent.png" alt="ВЕРХ" width="3360" height="1060" decoding="async"></picture></a><nav class="hdr__nav" aria-label="Разделы сайта">${navLinks(active)}</nav><div class="hdr__actions"><a class="hdr__phone" href="tel:${PHONE}"><small>Игорь, руководитель</small>${PHONE_LABEL}</a><div class="ci ci--md ci--dark"><a class="ci__btn" href="${MAX_URL}" target="_blank" rel="noreferrer" aria-label="Написать Игорю в MAX" title="Написать в MAX"><img src="/assets/v3/img/max-logo.png" alt="" width="24" height="24"></a><a class="ci__btn" href="${TG_URL}" target="_blank" rel="noreferrer" aria-label="Написать в Telegram" title="Написать в Telegram"><img src="/assets/v3/img/telegram.svg" alt="" width="24" height="24"></a><a class="ci__btn ci__call" href="tel:${PHONE}" aria-label="Позвонить Игорю: ${PHONE_LABEL}" title="${PHONE_LABEL}">${ICON_PHONE}</a></div><a class="btn btn--accent hdr__cta" href="${QUIZ_URL}">Рассчитать ремонт</a><button class="icon-btn hdr__burger" type="button" aria-label="Меню" aria-expanded="false" aria-controls="mnav"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"></path></svg></button></div></div><nav id="mnav" class="mnav" aria-label="Меню" hidden>${navLinks(active)}<a class="btn btn--accent btn--block" href="${QUIZ_URL}">Рассчитать ремонт</a></nav></header>`;

export const v3Cta = ({title = 'Готов прикинуть бюджет своей квартиры?', text = 'Предварительный расчёт за пару минут. Или напиши Игорю напрямую — он отвечает за ремонт лично.', button = 'Рассчитать бюджет ремонта', href = QUIZ_URL} = {}) => `<section class="v3-section inner-cta"><div class="cta dark"><div class="cta__copy"><h2 class="h2">${title}</h2><p>${text}</p></div><div class="cta__actions"><a class="btn btn--accent btn--lg" href="${href}">${button}</a><div class="cta__row"><a class="btn btn--ghost-dark" href="${MAX_URL}" target="_blank" rel="noreferrer"><img src="/assets/v3/img/max-logo.png" alt="" width="20" height="20">MAX</a><a class="btn btn--ghost-dark" href="${TG_URL}" target="_blank" rel="noreferrer"><img src="/assets/v3/img/telegram.svg" alt="" width="20" height="20">Telegram</a><a class="btn btn--ghost-dark" href="tel:${PHONE}">Позвонить</a></div><div class="cta__phone">Игорь: <a href="tel:${PHONE}">${PHONE_LABEL}</a></div></div></div></section>`;

export const v3Footer = () => `<footer class="v3 ftr" id="contacts" aria-label="Юридическая информация" data-page-footer><div class="wrap ftr__grid"><div class="ftr__brand"><img src="/assets/brand/verh-wordmark-white-transparent.webp" alt="ВЕРХ" width="3360" height="1060" loading="lazy" decoding="async"><span>Заключаем договор на ремонтно-отделочные работы до выхода на объект.</span><span>© 2026 ВЕРХ ремонт</span></div><div><b>Работаем официально</b><span>ИП Пономаренко Игорь Владимирович</span><span>ИНН 234207648329 · ОГРНИП 324237500512814</span><a href="https://www.rusprofile.ru/ip/324237500512814" target="_blank" rel="noreferrer noopener">Проверить ИП на Rusprofile</a></div><div><a class="ftr__phone" href="tel:${PHONE}">${PHONE_LABEL}</a><a href="${TG_URL}" target="_blank" rel="noreferrer">Telegram</a><a href="${MAX_URL}" target="_blank" rel="noreferrer">MAX</a><a href="/uslugi/">Услуги</a><a href="/stati/">Статьи</a></div><nav aria-label="Правовые документы"><a href="/contract.html">Как оформляем договор</a><a href="/privacy.html">Политика обработки данных</a><a href="/consent.html">Согласие на обработку данных</a><a href="/#payments">Порядок оплаты</a></nav></div></footer>`;
