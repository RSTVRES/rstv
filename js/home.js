document.addEventListener('DOMContentLoaded', async () => {
    const db = window.rstvSupabase;

    const rankingList = document.querySelector('#home-ranking-list');
    const matchesList = document.querySelector('#home-matches-list');
    const newsList = document.querySelector('#home-news-list');
    const rankingToggle = document.querySelector('.ranking-toggle');
    const homeTournament = document.querySelector('#home-tournament');

    if (!db) {
        console.error('RSTV: Supabase не подключён.');

        if (homeTournament) {
            homeTournament.textContent = 'Не удалось подключиться к базе данных.';
        }

        return;
    }

    function createCell(content, className = '') {
        const cell = document.createElement('td');
        cell.textContent = content;

        if (className) cell.className = className;

        return cell;
    }

    function showTableMessage(element, message, colspan) {
        if (!element) return;

        element.innerHTML = '';

        const row = document.createElement('tr');
        const cell = createCell(message, 'ranking-loading');

        cell.colSpan = colspan;
        row.appendChild(cell);
        element.appendChild(row);
    }

    // =====================================
    // NEWS
    // =====================================

    function showNewsMessage(message) {
        if (!newsList) return;

        newsList.innerHTML = '';

        const element = document.createElement('div');
        element.className = 'team-profile-empty';
        element.textContent = message;

        newsList.appendChild(element);

        const controls = document.querySelector('.news-controls');

        if (controls) {
            controls.style.display = 'none';
        }
    }

    function createNewsCard(news, index) {
        const safeLink = getSafeNewsLink(news.link);

        const card = safeLink
            ? document.createElement('a')
            : document.createElement('article');

        card.className = 'news-card';

        if (safeLink) {
            card.href = safeLink;
            card.setAttribute('aria-label', `Открыть новость: ${news.title || 'Новость RSTV'}`);
        }

        // IMAGE
        const imageContainer = document.createElement('div');
        imageContainer.className = 'news-image';

        if (news.image_url) {
            const image = document.createElement('img');

            image.src = news.image_url;
            image.alt = news.title || 'Новость RSTV';
            image.loading = 'lazy';
            image.style.width = '100%';
            image.style.height = '100%';
            image.style.objectFit = 'cover';

            image.onerror = () => {
                image.remove();

                const placeholder = document.createElement('span');
                placeholder.textContent =
                    `RSTV / ${String(index + 1).padStart(2, '0')}`;

                imageContainer.appendChild(placeholder);
            };

            imageContainer.appendChild(image);
        } else {
            const placeholder = document.createElement('span');
            placeholder.textContent =
                `RSTV / ${String(index + 1).padStart(2, '0')}`;

            imageContainer.appendChild(placeholder);
        }

        // NEWS INFO
        const info = document.createElement('div');
        info.className = 'news-info';

        const category = document.createElement('span');
        category.className = 'news-category';
        category.textContent = 'RSTV NEWS';

        const title = document.createElement('h3');
        title.textContent = news.title || 'Новость RSTV';

        const content = document.createElement('p');
        content.textContent = news.content || '';

        info.append(category, title, content);
        card.append(imageContainer, info);

        return card;
    }

    function getSafeNewsLink(value) {
        if (!value) return null;

        try {
            const url = new URL(value);

            if (!['http:', 'https:'].includes(url.protocol)) {
                return null;
            }

            return url.href;
        } catch {
            return null;
        }
    }

    function initializeNewsCarousel() {
        const carousel = document.querySelector('.news-carousel');

        if (!carousel || !newsList) return;

        const track = newsList;
        const dotsContainer = carousel.querySelector('.news-dots');
        const prevButton = carousel.querySelector('.news-prev');
        const nextButton = carousel.querySelector('.news-next');
        const controls = carousel.querySelector('.news-controls');

        if (!dotsContainer || !prevButton || !nextButton) return;

        const cards = Array.from(track.querySelectorAll('.news-card'));

        if (cards.length === 0) {
            if (controls) controls.style.display = 'none';
            return;
        }

        if (controls) controls.style.display = '';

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

            prevButton.disabled = maxIndex === 0;
            nextButton.disabled = maxIndex === 0;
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
            if (!cards.length) return;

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

        carousel.addEventListener('focusout', event => {
            if (!carousel.contains(event.relatedTarget)) {
                startAutoPlay();
            }
        });

        track.addEventListener('touchstart', event => {
            touchStartX = event.changedTouches[0].screenX;
        }, { passive: true });

        track.addEventListener('touchend', event => {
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

    async function loadHomeNews() {
        if (!newsList) return;

        const { data: news, error } = await db
            .from('rstv_news')
            .select('id, title, content, image_url, link, created_at')
            .order('created_at', { ascending: false })
            .limit(10);

        if (error) {
            console.error('Ошибка загрузки новостей:', error);
            showNewsMessage('Не удалось загрузить новости.');
            return;
        }

        if (!news || news.length === 0) {
            showNewsMessage('Опубликованных новостей пока нет.');
            return;
        }

        newsList.innerHTML = '';

        news.forEach((item, index) => {
            newsList.appendChild(createNewsCard(item, index));
        });

        initializeNewsCarousel();
    }

    // =====================================
    // TEAM RANKING
    // =====================================

    async function loadHomeRanking() {
        const { data: teams, error } = await db
            .from('teams')
            .select('id, name, tag, avatar_url, pts, wins, losses')
            .order('pts', { ascending: false })
            .order('wins', { ascending: false })
            .limit(10);

        if (error) {
            console.error('Ошибка загрузки команд:', error);
            showTableMessage(rankingList, 'Не удалось загрузить рейтинг.', 5);
            return;
        }

        if (!rankingList) return;

        rankingList.innerHTML = '';

        if (!teams || teams.length === 0) {
            showTableMessage(
                rankingList,
                'Пока нет зарегистрированных команд.',
                5
            );

            if (rankingToggle) {
                rankingToggle.style.display = 'none';
            }

            return;
        }

        teams.forEach((team, index) => {
            const row = document.createElement('tr');

            row.dataset.team = team.name;
            row.tabIndex = 0;
            row.setAttribute('role', 'link');
            row.setAttribute('aria-label', `Профиль команды ${team.name}`);

            if (index === 0) row.classList.add('ranking-first');
            if (index === 1) row.classList.add('ranking-second');
            if (index === 2) row.classList.add('ranking-third');
            if (index >= 5) row.classList.add('ranking-extra');

            if (index >= 5) row.hidden = true;

            row.appendChild(
                createCell(String(index + 1).padStart(2, '0'), 'rank-position')
            );

            row.appendChild(createRankingTeamCell(team));
            row.appendChild(createCell(String(team.pts), 'rank-points'));
            row.appendChild(createCell(String(team.wins)));
            row.appendChild(createCell(String(team.losses)));

            const openTeam = () => {
                window.location.href =
                    `team.html?team=${encodeURIComponent(team.name)}`;
            };

            row.addEventListener('click', openTeam);

            row.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openTeam();
                }
            });

            rankingList.appendChild(row);
        });

        if (rankingToggle) {
            const hasMoreTeams = teams.length > 5;

            rankingToggle.style.display = hasMoreTeams ? '' : 'none';
            rankingToggle.setAttribute('aria-expanded', 'false');
            rankingToggle.innerHTML = 'Показать полный рейтинг <span>↓</span>';
        }
    }

    // =====================================
    // RANKING EXPAND BUTTON
    // =====================================

    if (rankingToggle) {
        rankingToggle.addEventListener('click', () => {
            const expanded =
                rankingToggle.getAttribute('aria-expanded') === 'true';

            const extraRows = rankingList.querySelectorAll('.ranking-extra');

            extraRows.forEach(row => {
                row.hidden = expanded;
            });

            rankingToggle.setAttribute('aria-expanded', String(!expanded));

            rankingToggle.innerHTML = expanded
                ? 'Показать полный рейтинг <span>↓</span>'
                : 'Свернуть рейтинг <span>↑</span>';
        });
    }

    // =====================================
    // RECENT MATCHES
    // =====================================

    function formatMatchDate(dateValue) {
        if (!dateValue) return '—';

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) return '—';

        return new Intl.DateTimeFormat('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(date);
    }

    // =====================================
    // TEAM PLACEHOLDER
    // =====================================

    function createPlaceholder(team) {
        const placeholder = document.createElement('div');
        placeholder.className = 'team-placeholder';
        placeholder.textContent = team.name.charAt(0).toUpperCase();

        return placeholder;
    }

    // =====================================
    // HOME RANKING TEAM AVATAR
    // =====================================

    function createRankingTeamCell(team) {
        const cell = document.createElement('td');
        cell.className = 'rank-team';

        const wrapper = document.createElement('div');
        wrapper.className = 'rank-team-info';
        wrapper.style.display = 'flex';
        wrapper.style.alignItems = 'center';
        wrapper.style.gap = '12px';

        const avatar = document.createElement('div');
        avatar.className = 'rank-team-avatar';
        avatar.style.width = '38px';
        avatar.style.height = '38px';
        avatar.style.minWidth = '38px';
        avatar.style.borderRadius = '8px';
        avatar.style.overflow = 'hidden';
        avatar.style.display = 'flex';
        avatar.style.alignItems = 'center';
        avatar.style.justifyContent = 'center';
        avatar.style.background = '#292929';
        avatar.style.color = '#f5d000';
        avatar.style.fontWeight = '700';
        avatar.style.fontSize = '15px';

        const firstLetter = (team.name || '?').trim().charAt(0).toUpperCase();

        if (team.avatar_url) {
            const image = document.createElement('img');
            image.src = team.avatar_url;
            image.alt = `Аватар команды ${team.name}`;
            image.loading = 'lazy';
            image.style.width = '100%';
            image.style.height = '100%';
            image.style.objectFit = 'cover';

            image.onerror = () => {
                avatar.textContent = firstLetter;
            };

            avatar.appendChild(image);
        } else {
            avatar.textContent = firstLetter;
        }

        const name = document.createElement('span');
        name.textContent = team.name || 'Без названия';

        wrapper.append(avatar, name);
        cell.appendChild(wrapper);

        return cell;
    }

    // =====================================
    // CREATE MATCH CARD
    // =====================================

    function createMatchCard(match, teamsById) {
        const teamOne = teamsById.get(match.team_one_id);
        const teamTwo = teamsById.get(match.team_two_id);

        if (!teamOne || !teamTwo) return null;

        const card = document.createElement('a');
        card.href = `match.html?id=${encodeURIComponent(match.id)}`;
        card.className = 'full-match-card match-card-link';

        // TOP
        const top = document.createElement('div');
        top.className = 'full-match-top';

        const status = document.createElement('span');
        status.className = 'full-match-status completed';
        status.textContent = 'ЗАВЕРШЁН';

        const date = document.createElement('span');
        date.className = 'full-match-date';
        date.textContent = formatMatchDate(match.match_date);

        top.append(status, date);

        // CONTENT
        const content = document.createElement('div');
        content.className = 'full-match-content';

        function createTeam(team) {
            const wrapper = document.createElement('div');
            wrapper.className = 'full-match-team';

            if (team.avatar_url) {
                const image = document.createElement('img');

                image.src = team.avatar_url;
                image.alt = team.name;
                image.className = 'team-placeholder';
                image.style.objectFit = 'cover';
                image.loading = 'lazy';

                image.onerror = () => {
                    image.replaceWith(createPlaceholder(team));
                };

                wrapper.appendChild(image);
            } else {
                wrapper.appendChild(createPlaceholder(team));
            }

            const name = document.createElement('span');
            name.textContent = team.name;

            wrapper.appendChild(name);

            return wrapper;
        }

        const leftTeam = createTeam(teamOne);
        const rightTeam = createTeam(teamTwo);

        // SCORE
        const score = document.createElement('div');
        score.className = 'full-match-score';

        const scoreValue = document.createElement('strong');
        scoreValue.textContent =
            `${match.score_one} : ${match.score_two}`;

        const scoreLabel = document.createElement('span');
        scoreLabel.textContent = 'ИТОГОВЫЙ СЧЁТ';

        score.append(scoreValue, scoreLabel);

        content.append(leftTeam, score, rightTeam);

        // BOTTOM
        const bottom = document.createElement('div');
        bottom.className = 'full-match-bottom';

        const tournament = document.createElement('span');
        tournament.textContent = match.tournament || 'RSTV';

        const brand = document.createElement('span');
        brand.textContent = 'RSTV';

        bottom.append(tournament, brand);

        card.append(top, content, bottom);

        return card;
    }

    // =====================================
    // LOAD RECENT MATCHES
    // =====================================

    async function loadRecentMatches() {
        if (!matchesList) return;

        const { data: matches, error } = await db
            .from('rstv_matches')
            .select(`
                id,
                team_one_id,
                team_two_id,
                match_date,
                status,
                score_one,
                score_two,
                tournament
            `)
            .eq('status', 'completed')
            .order('match_date', { ascending: false })
            .limit(5);

        if (error) {
            console.error('Ошибка загрузки матчей:', error);
            matchesList.innerHTML = '';

            const message = document.createElement('div');
            message.className = 'team-profile-empty';
            message.textContent = 'Не удалось загрузить последние матчи.';

            matchesList.appendChild(message);
            return;
        }

        matchesList.innerHTML = '';

        if (!matches || matches.length === 0) {
            const message = document.createElement('div');
            message.className = 'team-profile-empty';
            message.textContent =
                'Завершённых матчей пока нет. Результаты появятся здесь после публикации первых матчей.';

            matchesList.appendChild(message);
            return;
        }

        const teamIds = [
            ...new Set(
                matches.flatMap(match => [
                    match.team_one_id,
                    match.team_two_id
                ])
            )
        ];

        const { data: teams, error: teamsError } = await db
            .from('teams')
            .select('id, name, avatar_url')
            .in('id', teamIds);

        if (teamsError) {
            console.error('Ошибка загрузки команд матчей:', teamsError);

            const message = document.createElement('div');
            message.className = 'team-profile-empty';
            message.textContent = 'Не удалось загрузить названия команд.';

            matchesList.appendChild(message);
            return;
        }

        const teamsById = new Map(
            teams.map(team => [team.id, team])
        );

        matches.forEach(match => {
            const card = createMatchCard(match, teamsById);

            if (card) {
                matchesList.appendChild(card);
            }
        });

        if (!matchesList.children.length) {
            const message = document.createElement('div');
            message.className = 'team-profile-empty';
            message.textContent = 'Матчи пока недоступны.';

            matchesList.appendChild(message);
        }
    }

    // =====================================
    // HOME TOURNAMENT
    // =====================================

    function formatTournamentDate(dateValue) {
        if (!dateValue) return 'RSTV';

        const date = new Date(`${dateValue}T00:00:00`);

        if (Number.isNaN(date.getTime())) return 'RSTV';

        return date.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    }

    function createHomeTournamentCard(tournament) {
        const statusLabels = {
            upcoming: 'UPCOMING',
            live: 'LIVE',
            completed: 'COMPLETED'
        };

        const statusClasses = {
            upcoming: 'upcoming',
            live: 'live',
            completed: 'completed'
        };

        const status = tournament.status || 'upcoming';

        const card = document.createElement('a');
        card.href = `tournament.html?id=${encodeURIComponent(tournament.id)}`;
        card.className = 'full-match-card tournament-card';

        // BANNER
        if (tournament.banner_url) {
            try {
                const bannerUrl = new URL(tournament.banner_url);

                if (['http:', 'https:'].includes(bannerUrl.protocol)) {
                    const banner = document.createElement('div');
                    banner.className = 'tournament-list-banner';
                    banner.style.backgroundImage = `url("${bannerUrl.href}")`;

                    card.appendChild(banner);
                }
            } catch (error) {
                console.warn('Некорректная ссылка на баннер турнира:', error);
            }
        }

        // TOP
        const top = document.createElement('div');
        top.className = 'full-match-top';

        const statusElement = document.createElement('span');
        statusElement.className =
            `full-match-status ${statusClasses[status] || 'upcoming'}`;
        statusElement.textContent = statusLabels[status] || 'UPCOMING';

        const date = document.createElement('span');
        date.className = 'full-match-date';
        date.textContent = formatTournamentDate(tournament.start_date);

        top.append(statusElement, date);

        // MAIN
        const main = document.createElement('div');
        main.className = 'tournament-card-main';

        const label = document.createElement('span');
        label.className = 'section-label';
        label.textContent = 'RSTV OFFICIAL TOURNAMENT';

        const name = document.createElement('h2');
        name.textContent = tournament.name || 'Турнир RSTV';

        const description = document.createElement('p');
        description.textContent =
            tournament.description || 'Официальный турнир RSTV.';

        const info = document.createElement('div');
        info.className = 'tournament-list-info';

        const participantCount = tournament.participant_count || 0;
        const teamLimit = tournament.team_limit || 0;

        const participants = document.createElement('span');
        participants.textContent = `${participantCount} / ${teamLimit} КОМАНД`;

        const bracket = document.createElement('span');
        bracket.textContent = `${teamLimit} TEAM BRACKET`;

        info.append(participants, bracket);
        main.append(label, name, description, info);

        // BOTTOM
        const bottom = document.createElement('div');
        bottom.className = 'full-match-bottom';

        const bottomName = document.createElement('span');
        bottomName.textContent = tournament.name || 'RSTV';

        const linkLabel = document.createElement('span');
        linkLabel.textContent = 'VIEW TOURNAMENT ↗';

        bottom.append(bottomName, linkLabel);

        card.append(top, main, bottom);

        return card;
    }

    async function loadHomeTournament() {
        if (!homeTournament) return;

        homeTournament.innerHTML = `
            <div class="team-profile-empty">
                Загрузка турнира...
            </div>
        `;

        try {
            const { data: tournaments, error } = await db
                .from('rstv_tournaments')
                .select(`
                    id,
                    name,
                    description,
                    banner_url,
                    team_limit,
                    status,
                    start_date,
                    created_at,
                    rstv_tournament_teams (
                        id
                    )
                `)
                .order('created_at', { ascending: false })
                .limit(1);

            if (error) {
                console.error('Ошибка загрузки турнира на главной:', error);

                homeTournament.textContent =
                    'Не удалось загрузить турнир. Попробуйте обновить страницу.';

                return;
            }

            if (!tournaments || tournaments.length === 0) {
                homeTournament.textContent = 'Пока нет созданных турниров.';
                return;
            }

            const tournament = tournaments[0];

            tournament.participant_count =
                tournament.rstv_tournament_teams?.length || 0;

            homeTournament.innerHTML = '';
            homeTournament.appendChild(
                createHomeTournamentCard(tournament)
            );

        } catch (error) {
            console.error('Ошибка при загрузке турнира:', error);

            homeTournament.textContent =
                'Не удалось загрузить турнир. Попробуйте обновить страницу.';
        }
    }

    // =====================================
    // START
    // =====================================

    await Promise.all([
        loadHomeNews(),
        loadHomeRanking(),
        loadRecentMatches(),
        loadHomeTournament()
    ]);
});