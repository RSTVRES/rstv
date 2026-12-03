document.addEventListener('DOMContentLoaded', () => {

    /* =====================================
       MOBILE NAVIGATION
    ===================================== */

    const menuButton = document.querySelector('.menu-button');
    const navigation = document.querySelector('.navigation');

    if (menuButton && navigation) {

        // Стили мобильного меню
        const mobileMenuStyles = document.createElement('style');

        mobileMenuStyles.textContent = `
            @media (max-width: 700px) {
                .header-content {
                    position: relative;
                }

                .menu-button {
                    display: flex !important;
                    align-items: center;
                    justify-content: center;
                    flex-direction: column;
                    gap: 6px;
                    width: 40px;
                    height: 40px;
                    padding: 8px;
                    background: transparent;
                    border: 1px solid #292929;
                    border-radius: 6px;
                    cursor: pointer;
                    z-index: 1002;
                }

                .menu-button span {
                    display: block;
                    width: 18px;
                    height: 2px;
                    background: #ffffff;
                    transition: transform 0.2s ease;
                }

                .menu-button.active span:first-child {
                    transform: translateY(4px) rotate(45deg);
                }

                .menu-button.active span:last-child {
                    transform: translateY(-4px) rotate(-45deg);
                }

                .navigation {
                    display: none !important;
                    position: absolute;
                    top: calc(100% + 10px);
                    left: 0;
                    right: 0;
                    flex-direction: column;
                    align-items: stretch;
                    gap: 0 !important;
                    padding: 8px 16px;
                    background: #111111;
                    border: 1px solid #292929;
                    border-radius: 8px;
                    z-index: 1001;
                    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
                }

                .navigation.mobile-open {
                    display: flex !important;
                }

                .navigation a {
                    display: block;
                    padding: 14px 4px;
                    font-size: 13px !important;
                    border-bottom: 1px solid #292929;
                }

                .navigation a:last-child {
                    border-bottom: none;
                }
            }

            @media (min-width: 701px) {
                .menu-button {
                    display: none !important;
                }

                .navigation {
                    display: flex !important;
                }
            }
        `;

        document.head.appendChild(mobileMenuStyles);

        function closeMenu() {
            navigation.classList.remove('mobile-open');
            menuButton.classList.remove('active');
            menuButton.setAttribute('aria-expanded', 'false');
            menuButton.setAttribute('aria-label', 'Открыть меню');
        }

        menuButton.addEventListener('click', () => {
            const isOpen = navigation.classList.toggle('mobile-open');

            menuButton.classList.toggle('active', isOpen);
            menuButton.setAttribute('aria-expanded', String(isOpen));
            menuButton.setAttribute(
                'aria-label',
                isOpen ? 'Закрыть меню' : 'Открыть меню'
            );
        });

        // Закрываем меню после перехода по ссылке
        navigation.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', closeMenu);
        });

        // Закрываем меню при нажатии за его пределами
        document.addEventListener('click', (event) => {
            if (
                !navigation.contains(event.target) &&
                !menuButton.contains(event.target)
            ) {
                closeMenu();
            }
        });

        // Закрываем меню при переходе на десктопную ширину
        window.addEventListener('resize', () => {
            if (window.innerWidth > 700) {
                closeMenu();
            }
        });
    }


    /* =====================================
       NEWS CAROUSEL
    ===================================== */

    const carousel = document.querySelector('.news-carousel');

    if (carousel) {
        const track = carousel.querySelector('.news-track');
        const dotsContainer = carousel.querySelector('.news-dots');
        const prevButton = carousel.querySelector('.news-prev');
        const nextButton = carousel.querySelector('.news-next');

        if (track && dotsContainer && prevButton && nextButton) {
            const cards = Array.from(track.querySelectorAll('.news-card'));

            if (cards.length > 0) {
                let currentIndex = 0;
                let visibleCards = 2;
                let maxIndex = 0;
                let autoPlay = null;

                let touchStartX = 0;
                let touchEndX = 0;

                const AUTOPLAY_DELAY = 5000;

                function updateVisibleCards() {
                    visibleCards = window.innerWidth <= 700 ? 1 : 2;
                    maxIndex = Math.max(0, cards.length - visibleCards);
                    currentIndex = Math.min(currentIndex, maxIndex);

                    createDots();
                    updateCarousel();
                }

                function createDots() {
                    dotsContainer.innerHTML = '';

                    for (let i = 0; i <= maxIndex; i++) {
                        const dot = document.createElement('button');

                        dot.className = 'news-dot';
                        dot.type = 'button';
                        dot.setAttribute(
                            'aria-label',
                            `Перейти к позиции ${i + 1}`
                        );

                        dot.addEventListener('click', () => {
                            goToSlide(i);
                            restartAutoPlay();
                        });

                        dotsContainer.appendChild(dot);
                    }
                }

                function updateCarousel() {
                    const cardWidth = cards[0].getBoundingClientRect().width;
                    const gap = parseFloat(getComputedStyle(track).gap) || 0;
                    const offset = currentIndex * (cardWidth + gap);

                    track.style.transform = `translateX(-${offset}px)`;

                    const dots = dotsContainer.querySelectorAll('.news-dot');

                    dots.forEach((dot, index) => {
                        dot.classList.toggle(
                            'active',
                            index === currentIndex
                        );

                        dot.setAttribute(
                            'aria-current',
                            index === currentIndex ? 'true' : 'false'
                        );
                    });
                }

                function goToSlide(index) {
                    currentIndex = Math.max(0, Math.min(index, maxIndex));
                    updateCarousel();
                }

                function nextSlide() {
                    currentIndex = currentIndex >= maxIndex
                        ? 0
                        : currentIndex + 1;

                    updateCarousel();
                }

                function prevSlide() {
                    currentIndex = currentIndex <= 0
                        ? maxIndex
                        : currentIndex - 1;

                    updateCarousel();
                }

                function startAutoPlay() {
                    stopAutoPlay();

                    if (cards.length <= visibleCards) return;

                    autoPlay = setInterval(nextSlide, AUTOPLAY_DELAY);
                }

                function stopAutoPlay() {
                    if (autoPlay) {
                        clearInterval(autoPlay);
                        autoPlay = null;
                    }
                }

                function restartAutoPlay() {
                    startAutoPlay();
                }

                nextButton.addEventListener('click', () => {
                    nextSlide();
                    restartAutoPlay();
                });

                prevButton.addEventListener('click', () => {
                    prevSlide();
                    restartAutoPlay();
                });

                carousel.addEventListener('mouseenter', stopAutoPlay);
                carousel.addEventListener('mouseleave', startAutoPlay);
                carousel.addEventListener('focusin', stopAutoPlay);

                carousel.addEventListener('focusout', (event) => {
                    if (!carousel.contains(event.relatedTarget)) {
                        startAutoPlay();
                    }
                });

                track.addEventListener('touchstart', (event) => {
                    touchStartX = event.changedTouches[0].screenX;
                }, { passive: true });

                track.addEventListener('touchend', (event) => {
                    touchEndX = event.changedTouches[0].screenX;

                    const difference = touchStartX - touchEndX;

                    if (Math.abs(difference) < 50) return;

                    if (difference > 0) {
                        nextSlide();
                    } else {
                        prevSlide();
                    }

                    restartAutoPlay();
                }, { passive: true });

                let resizeTimeout;

                window.addEventListener('resize', () => {
                    clearTimeout(resizeTimeout);

                    resizeTimeout = setTimeout(() => {
                        updateVisibleCards();
                        startAutoPlay();
                    }, 150);
                });

                updateVisibleCards();
                startAutoPlay();
            }
        }
    }


    /* =====================================
       TEAM RANKING
    ===================================== */

    const rankingButton = document.querySelector('.ranking-toggle');
    const extraRows = document.querySelectorAll('.ranking-extra');

    if (rankingButton && extraRows.length > 0) {
        let rankingExpanded = false;

        rankingButton.addEventListener('click', () => {
            rankingExpanded = !rankingExpanded;

            extraRows.forEach((row) => {
                row.hidden = !rankingExpanded;
            });

            rankingButton.textContent = rankingExpanded
                ? 'Свернуть рейтинг ↑'
                : 'Показать полный рейтинг ↓';

            rankingButton.setAttribute(
                'aria-expanded',
                String(rankingExpanded)
            );
        });
    }


    /* =====================================
       TEAM PROFILE LINKS
    ===================================== */

    const rankingRows = document.querySelectorAll(
        '.ranking-table tbody tr[data-team]'
    );

    rankingRows.forEach((row) => {
        const teamName = row.dataset.team;

        if (!teamName) return;

        row.style.cursor = 'pointer';
        row.setAttribute('role', 'link');
        row.setAttribute('tabindex', '0');
        row.setAttribute(
            'aria-label',
            `Открыть профиль команды ${teamName}`
        );

        function openTeamProfile() {
            window.location.href =
                `team.html?team=${encodeURIComponent(teamName)}`;
        }

        row.addEventListener('click', (event) => {
            // Не перехватываем нажатия по вложенным ссылкам и кнопкам
            if (event.target.closest('a, button')) return;

            openTeamProfile();
        });

        row.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openTeamProfile();
            }
        });
    });


    /* =====================================
       MATCHES FILTERS
    ===================================== */

    const matchesList = document.querySelector('#all-matches-list');

    if (matchesList) {
        const searchInput = document.querySelector('#team-search');
        const statusFilter = document.querySelector('#match-status');
        const tournamentFilter = document.querySelector('#match-tournament');
        const matchesCount = document.querySelector('#matches-count');
        const noResults = document.querySelector('#matches-no-results');

        const matchCards = Array.from(
            matchesList.querySelectorAll('.full-match-card')
        );

        function getMatchWord(count) {
            const lastTwoDigits = count % 100;
            const lastDigit = count % 10;

            if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
                return 'МАТЧЕЙ';
            }

            if (lastDigit === 1) {
                return 'МАТЧ';
            }

            if (lastDigit >= 2 && lastDigit <= 4) {
                return 'МАТЧА';
            }

            return 'МАТЧЕЙ';
        }

        function filterMatches() {
            const searchValue = searchInput
                ? searchInput.value.trim().toLowerCase()
                : '';

            const selectedStatus = statusFilter
                ? statusFilter.value
                : 'all';

            const selectedTournament = tournamentFilter
                ? tournamentFilter.value
                : 'all';

            let visibleCount = 0;

            matchCards.forEach((card) => {
                const teamNames = (card.dataset.search || '').toLowerCase();
                const matchStatus = (card.dataset.status || '').toLowerCase();
                const matchTournament = (card.dataset.tournament || '').toLowerCase();

                const matchesSearch =
                    searchValue === '' || teamNames.includes(searchValue);

                const matchesStatus =
                    selectedStatus === 'all' ||
                    matchStatus === selectedStatus;

                const matchesTournament =
                    selectedTournament === 'all' ||
                    matchTournament === selectedTournament;

                const isVisible =
                    matchesSearch &&
                    matchesStatus &&
                    matchesTournament;

                card.hidden = !isVisible;

                if (isVisible) {
                    visibleCount++;
                }
            });

            if (matchesCount) {
                matchesCount.textContent =
                    `${visibleCount} ${getMatchWord(visibleCount)}`;
            }

            if (noResults) {
                noResults.hidden = visibleCount !== 0;
            }
        }

        if (searchInput) {
            searchInput.addEventListener('input', filterMatches);
        }

        if (statusFilter) {
            statusFilter.addEventListener('change', filterMatches);
        }

        if (tournamentFilter) {
            tournamentFilter.addEventListener('change', filterMatches);
        }

        filterMatches();
    }


    /* =====================================
       MATCH DETAIL PAGE
    ===================================== */

    const matchDetailPage = document.querySelector('.match-detail-page');

    if (matchDetailPage) {

        const matches = {
            1: {
                teamOne: 'NOVA',
                teamTwo: 'VORTEX',
                date: '30.11.2026',
                fullDate: '30 ноября 2026',
                scoreOne: 13,
                scoreTwo: 9,
                status: 'completed'
            },

            2: {
                teamOne: 'PHANTOM',
                teamTwo: 'RAVEN',
                date: '29.11.2026',
                fullDate: '29 ноября 2026',
                scoreOne: 8,
                scoreTwo: 13,
                status: 'completed'
            },

            3: {
                teamOne: 'TITANS',
                teamTwo: 'ECLIPSE',
                date: '28.11.2026',
                fullDate: '28 ноября 2026',
                scoreOne: 13,
                scoreTwo: 11,
                status: 'completed'
            },

            4: {
                teamOne: 'FALCONS',
                teamTwo: 'LEGION',
                date: '27.11.2026',
                fullDate: '27 ноября 2026',
                scoreOne: 7,
                scoreTwo: 13,
                status: 'completed'
            },

            5: {
                teamOne: 'STORM',
                teamTwo: 'ZENITH',
                date: '26.11.2026',
                fullDate: '26 ноября 2026',
                scoreOne: 13,
                scoreTwo: 5,
                status: 'completed'
            },

            6: {
                teamOne: 'NOVA',
                teamTwo: 'TITANS',
                date: '03.12.2026',
                fullDate: '3 декабря 2026',
                scoreOne: null,
                scoreTwo: null,
                status: 'upcoming'
            }
        };

        const params = new URLSearchParams(window.location.search);
        const matchId = params.get('id');
        const match = matches[matchId];

        if (!match) {
            matchDetailPage.innerHTML = `
                <div class="container">
                    <div class="match-detail-heading">
                        <span class="section-label">RSTV MATCH CENTER</span>
                        <h1>МАТЧ НЕ НАЙДЕН</h1>
                        <p>Проверьте ссылку или вернитесь к списку матчей.</p>
                        <a href="matches.html" class="match-back-button">
                            ← ВЕРНУТЬСЯ КО ВСЕМ МАТЧАМ
                        </a>
                    </div>
                </div>
            `;
        } else {

            const elements = {
                status: document.querySelector('#match-status-label'),
                date: document.querySelector('#match-date'),
                teamOne: document.querySelector('#match-team-one'),
                teamTwo: document.querySelector('#match-team-two'),
                logoOne: document.querySelector('#match-logo-one'),
                logoTwo: document.querySelector('#match-logo-two'),
                scoreOne: document.querySelector('#match-score-one'),
                scoreTwo: document.querySelector('#match-score-two'),
                scoreSeparator: document.querySelector('#match-score-separator'),
                resultLabel: document.querySelector('#match-result-label'),
                tournament: document.querySelector('#match-tournament'),
                infoStatus: document.querySelector('#match-info-status'),
                infoDate: document.querySelector('#match-info-date'),
                infoTournament: document.querySelector('#match-info-tournament'),
                winner: document.querySelector('#match-winner')
            };

            const isUpcoming = match.status === 'upcoming';

            elements.status.textContent = isUpcoming ? 'СКОРО' : 'ЗАВЕРШЁН';
            elements.status.classList.remove('completed', 'upcoming');
            elements.status.classList.add(match.status);

            elements.date.textContent = match.date;

            elements.teamOne.textContent = match.teamOne;
            elements.teamTwo.textContent = match.teamTwo;

            elements.logoOne.textContent = match.teamOne.charAt(0);
            elements.logoTwo.textContent = match.teamTwo.charAt(0);

            elements.scoreOne.textContent = isUpcoming ? '—' : match.scoreOne;
            elements.scoreTwo.textContent = isUpcoming ? '—' : match.scoreTwo;

            elements.scoreSeparator.textContent = isUpcoming ? 'VS' : ':';

            elements.resultLabel.textContent = isUpcoming
                ? 'МАТЧ ЕЩЁ НЕ НАЧАЛСЯ'
                : 'ИТОГОВЫЙ СЧЁТ';

            elements.tournament.textContent = 'RSTV DEMO MATCHES';

            elements.infoStatus.textContent = isUpcoming
                ? 'Предстоящий'
                : 'Завершён';

            elements.infoDate.textContent = match.fullDate;
            elements.infoTournament.textContent = 'Демо-матчи';

            if (isUpcoming) {
                elements.winner.textContent = '—';
            } else {
                elements.winner.textContent =
                    match.scoreOne > match.scoreTwo
                        ? match.teamOne
                        : match.teamTwo;
            }

            document.title = `${match.teamOne} vs ${match.teamTwo} | RSTV`;
        }
    }

});