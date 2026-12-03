
document.addEventListener('DOMContentLoaded', async () => {
    const db = window.rstvSupabase;

    // =====================================
    // ELEMENTS
    // =====================================

    const elements = {
        statusLabel: document.querySelector('#match-status-label'),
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
        winner: document.querySelector('#match-winner'),
        statistics: document.querySelector('#match-statistics-content')
    };

    // =====================================
    // MOBILE NAVIGATION
    // =====================================

    const menuButton = document.querySelector('.menu-button');
    const navigation = document.querySelector('.navigation');

    if (menuButton && navigation) {
        menuButton.addEventListener('click', () => {
            navigation.classList.toggle('active');
            menuButton.classList.toggle('active');
        });

        navigation.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navigation.classList.remove('active');
                menuButton.classList.remove('active');
            });
        });
    }

    // =====================================
    // DATE FORMATTING
    // =====================================

    function formatDate(dateString) {
        const date = new Date(dateString);

        if (Number.isNaN(date.getTime())) return '—';

        return new Intl.DateTimeFormat('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(date);
    }

    function formatLongDate(dateString) {
        const date = new Date(dateString);

        if (Number.isNaN(date.getTime())) return '—';

        return new Intl.DateTimeFormat('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        }).format(date);
    }

    // =====================================
    // TEAM LOGOS
    // =====================================

    function setLogo(element, team) {
        if (!element || !team) return;

        element.replaceChildren();

        // Ограничиваем содержимое рамками логотипа
        element.style.position = 'relative';
        element.style.overflow = 'hidden';

        if (team.avatar_url) {
            const image = document.createElement('img');

            image.src = team.avatar_url;
            image.alt = team.name;
            image.loading = 'lazy';

            // Изображение занимает только блок логотипа
            image.style.cssText = `
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                max-width: 100%;
                max-height: 100%;
                object-fit: cover;
                display: block;
                border-radius: inherit;
            `;

            image.onerror = () => {
                element.replaceChildren();
                element.textContent = team.name.charAt(0).toUpperCase();
            };

            element.appendChild(image);
        } else {
            element.textContent = team.name.charAt(0).toUpperCase();
        }
    }

    // =====================================
    // ERROR MESSAGE
    // =====================================

    function showError(message) {
        const card = document.querySelector('.match-detail-card');

        if (card) {
            card.innerHTML = `
                <div style="padding: 50px 20px; text-align: center;">
                    <h2 style="margin-bottom: 12px;">${message}</h2>
                    <p>Проверь ссылку или вернись к списку матчей.</p>
                </div>
            `;
        }

        const infoSection = document.querySelector('.match-info-section');
        const statistics = document.querySelector('.match-statistics-section');

        if (infoSection) infoSection.style.display = 'none';
        if (statistics) statistics.style.display = 'none';
    }

    // =====================================
    // GET MATCH ID
    // =====================================

    const params = new URLSearchParams(window.location.search);
    const matchId = params.get('id');

    if (!matchId) {
        showError('МАТЧ НЕ НАЙДЕН');
        return;
    }

    if (!db) {
        showError('ОШИБКА ПОДКЛЮЧЕНИЯ К БАЗЕ');
        console.error('Supabase client не найден.');
        return;
    }

    // =====================================
    // LOAD MATCH
    // =====================================

    try {
        const { data: match, error: matchError } = await db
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
            .eq('id', matchId)
            .maybeSingle();

        if (matchError) throw matchError;

        if (!match) {
            showError('МАТЧ НЕ НАЙДЕН');
            return;
        }

        // =====================================
        // LOAD TEAMS
        // =====================================

        const { data: teams, error: teamsError } = await db
            .from('teams')
            .select('id, name, tag, avatar_url')
            .in('id', [match.team_one_id, match.team_two_id]);

        if (teamsError) throw teamsError;

        const teamOne = teams.find(team => team.id === match.team_one_id);
        const teamTwo = teams.find(team => team.id === match.team_two_id);

        if (!teamOne || !teamTwo) {
            showError('НЕ УДАЛОСЬ НАЙТИ КОМАНДЫ');
            return;
        }

        // =====================================
        // TEAM NAMES AND LOGOS
        // =====================================

        elements.teamOne.textContent = teamOne.name;
        elements.teamTwo.textContent = teamTwo.name;

        setLogo(elements.logoOne, teamOne);
        setLogo(elements.logoTwo, teamTwo);

        // =====================================
        // MATCH DATE
        // =====================================

        elements.date.textContent = formatDate(match.match_date);
        elements.infoDate.textContent = formatLongDate(match.match_date);

        // =====================================
        // TOURNAMENT
        // =====================================

        const tournament = match.tournament || 'Не указан';

        elements.tournament.textContent = tournament;
        elements.infoTournament.textContent = tournament;

        // =====================================
        // MATCH STATUS
        // =====================================

        if (match.status === 'completed') {
            elements.statusLabel.textContent = 'ЗАВЕРШЁН';
            elements.statusLabel.classList.remove('upcoming');
            elements.statusLabel.classList.add('completed');

            elements.infoStatus.textContent = 'Завершён';

            elements.scoreOne.textContent = match.score_one;
            elements.scoreTwo.textContent = match.score_two;
            elements.scoreSeparator.textContent = ':';

            elements.resultLabel.textContent = 'ИТОГОВЫЙ СЧЁТ';

            if (match.score_one > match.score_two) {
                elements.winner.textContent = teamOne.name;
            } else if (match.score_two > match.score_one) {
                elements.winner.textContent = teamTwo.name;
            } else {
                elements.winner.textContent = 'Ничья';
            }

        } else {
            elements.statusLabel.textContent = 'ПРЕДСТОЯЩИЙ';
            elements.statusLabel.classList.remove('completed');
            elements.statusLabel.classList.add('upcoming');

            elements.infoStatus.textContent = 'Предстоящий';

            elements.scoreOne.textContent = '—';
            elements.scoreTwo.textContent = '—';
            elements.scoreSeparator.textContent = 'VS';

            elements.resultLabel.textContent = 'МАТЧ ЕЩЁ НЕ НАЧАЛСЯ';
            elements.winner.textContent = '—';
        }

        // =====================================
        // PAGE TITLE
        // =====================================

        document.title = `${teamOne.name} vs ${teamTwo.name} | RSTV`;

    } catch (error) {
        console.error('Ошибка загрузки матча:', error);
        showError('ОШИБКА ЗАГРУЗКИ МАТЧА');
    }
});
