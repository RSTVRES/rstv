
document.addEventListener('DOMContentLoaded', async () => {
    const db = window.rstvSupabase;

    const matchesList = document.querySelector('#all-matches-list');
    const matchesCount = document.querySelector('#matches-count');
    const searchInput = document.querySelector('#team-search');
    const statusFilter = document.querySelector('#match-status');
    const tournamentFilter = document.querySelector('#match-tournament');

    if (!matchesList || !db) {
        console.error('RSTV: Supabase или список матчей не найден.');
        return;
    }

    let allMatches = [];

    // =====================================
    // MOBILE NAVIGATION
    // =====================================

    const menuButton = document.querySelector('.menu-button');
    const navigation = document.querySelector('.navigation');

    if (menuButton && navigation) {
        const styles = document.createElement('style');

        styles.textContent = `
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

        document.head.appendChild(styles);

        menuButton.addEventListener('click', () => {
            const isOpen = navigation.classList.toggle('mobile-open');

            menuButton.classList.toggle('active', isOpen);
            menuButton.setAttribute('aria-expanded', String(isOpen));
            menuButton.setAttribute(
                'aria-label',
                isOpen ? 'Закрыть меню' : 'Открыть меню'
            );
        });

        navigation.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navigation.classList.remove('mobile-open');
                menuButton.classList.remove('active');
                menuButton.setAttribute('aria-expanded', 'false');
            });
        });

        document.addEventListener('click', event => {
            if (
                !navigation.contains(event.target) &&
                !menuButton.contains(event.target)
            ) {
                navigation.classList.remove('mobile-open');
                menuButton.classList.remove('active');
                menuButton.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // =====================================
    // HELPERS
    // =====================================

    function formatDate(dateValue) {
        if (!dateValue) return '—';

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) return '—';

        return new Intl.DateTimeFormat('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(date);
    }

    function getMatchWord(count) {
        const lastTwo = count % 100;
        const last = count % 10;

        if (lastTwo >= 11 && lastTwo <= 14) return 'МАТЧЕЙ';
        if (last === 1) return 'МАТЧ';
        if (last >= 2 && last <= 4) return 'МАТЧА';

        return 'МАТЧЕЙ';
    }

    function showMessage(title, description) {
        matchesList.innerHTML = '';

        const message = document.createElement('div');
        message.className = 'matches-empty';

        const heading = document.createElement('span');
        heading.textContent = title;

        const paragraph = document.createElement('p');
        paragraph.textContent = description;

        message.append(heading, paragraph);
        matchesList.appendChild(message);
    }

    // =====================================
    // CREATE MATCH CARD
    // =====================================

    function createMatchCard(match) {
        const teamOne = match.teamOne;
        const teamTwo = match.teamTwo;

        if (!teamOne || !teamTwo) return null;

        const isCompleted = match.status === 'completed';

        const card = document.createElement('a');
        card.href = `match.html?id=${encodeURIComponent(match.id)}`;
        card.className = 'full-match-card match-card-link';

        card.dataset.status = match.status;
        card.dataset.tournament = match.tournament || '';
        card.dataset.search =
            `${teamOne.name} ${teamOne.tag} ${teamTwo.name} ${teamTwo.tag}`.toLowerCase();

        const top = document.createElement('div');
        top.className = 'full-match-top';

        const status = document.createElement('span');
        status.className = `full-match-status ${match.status}`;
        status.textContent = isCompleted ? 'ЗАВЕРШЁН' : 'ПРЕДСТОЯЩИЙ';

        const date = document.createElement('span');
        date.className = 'full-match-date';
        date.textContent = formatDate(match.match_date);

        top.append(status, date);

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

        function createPlaceholder(team) {
            const placeholder = document.createElement('div');
            placeholder.className = 'team-placeholder';
            placeholder.textContent = team.name.charAt(0).toUpperCase();

            return placeholder;
        }

        const leftTeam = createTeam(teamOne);
        const rightTeam = createTeam(teamTwo);

        const score = document.createElement('div');
        score.className = 'full-match-score';

        const scoreValue = document.createElement('strong');

        if (isCompleted) {
            scoreValue.textContent =
                `${match.score_one} : ${match.score_two}`;
        } else {
            scoreValue.textContent = 'VS';
        }

        const scoreLabel = document.createElement('span');
        scoreLabel.textContent = isCompleted
            ? 'ИТОГОВЫЙ СЧЁТ'
            : 'ОЖИДАЕТСЯ';

        score.append(scoreValue, scoreLabel);
        content.append(leftTeam, score, rightTeam);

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
    // FILTERS
    // =====================================

    function renderMatches() {
        const search = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value;
        const selectedTournament = tournamentFilter.value;

        const filtered = allMatches.filter(match => {
            const names =
                `${match.teamOne.name} ${match.teamOne.tag} ${match.teamTwo.name} ${match.teamTwo.tag}`
                    .toLowerCase();

            const matchesSearch = !search || names.includes(search);

            const matchesStatus =
                selectedStatus === 'all' ||
                match.status === selectedStatus;

            const matchesTournament =
                selectedTournament === 'all' ||
                (match.tournament || '') === selectedTournament;

            return matchesSearch && matchesStatus && matchesTournament;
        });

        matchesList.innerHTML = '';

        if (matchesCount) {
            matchesCount.textContent =
                `${filtered.length} ${getMatchWord(filtered.length)}`;
        }

        if (filtered.length === 0) {
            showMessage(
                'МАТЧИ НЕ НАЙДЕНЫ',
                'Попробуй изменить поисковый запрос или фильтры.'
            );
            return;
        }

        filtered.forEach(match => {
            const card = createMatchCard(match);

            if (card) {
                matchesList.appendChild(card);
            }
        });
    }

    searchInput.addEventListener('input', renderMatches);
    statusFilter.addEventListener('change', renderMatches);
    tournamentFilter.addEventListener('change', renderMatches);

    // =====================================
    // LOAD MATCHES
    // =====================================

    async function loadMatches() {
        showMessage('ЗАГРУЗКА МАТЧЕЙ', 'Получаем данные из базы RSTV...');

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
            .order('match_date', { ascending: false });

        if (error) {
            console.error('RSTV: Ошибка загрузки матчей:', error);

            showMessage(
                'ОШИБКА ЗАГРУЗКИ',
                'Не удалось получить матчи из базы данных.'
            );

            return;
        }

        if (!matches || matches.length === 0) {
            allMatches = [];

            if (matchesCount) {
                matchesCount.textContent = '0 МАТЧЕЙ';
            }

            showMessage(
                'МАТЧЕЙ ПОКА НЕТ',
                'Матчи появятся здесь после добавления через админ-панель RSTV.'
            );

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
            .select('id, name, tag, avatar_url')
            .in('id', teamIds);

        if (teamsError) {
            console.error('RSTV: Ошибка загрузки команд:', teamsError);

            showMessage(
                'ОШИБКА ЗАГРУЗКИ',
                'Не удалось получить информацию о командах.'
            );

            return;
        }

        const teamsById = new Map(
            teams.map(team => [team.id, team])
        );

        allMatches = matches
            .map(match => ({
                ...match,
                teamOne: teamsById.get(match.team_one_id),
                teamTwo: teamsById.get(match.team_two_id)
            }))
            .filter(match => match.teamOne && match.teamTwo);

        // Заполняем фильтр турниров данными из базы
        const tournaments = [
            ...new Set(
                allMatches
                    .map(match => match.tournament)
                    .filter(Boolean)
            )
        ].sort();

        tournaments.forEach(name => {
            const option = document.createElement('option');
            option.value = name;
            option.textContent = name;
            tournamentFilter.appendChild(option);
        });

        renderMatches();
    }

    await loadMatches();
});
