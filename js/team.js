
document.addEventListener('DOMContentLoaded', async () => {
    const db = window.rstvSupabase;

    const elements = {
        logo: document.querySelector('#team-logo'),
        name: document.querySelector('#team-name'),
        breadcrumb: document.querySelector('#team-breadcrumb-name'),
        tag: document.querySelector('#team-tag'),
        position: document.querySelector('#team-position'),
        points: document.querySelector('#team-points'),
        wins: document.querySelector('#team-wins'),
        losses: document.querySelector('#team-losses'),
        rate: document.querySelector('#team-rate'),
        activeRoster: document.querySelector('#team-active-roster'),
        substitutes: document.querySelector('#team-substitutes'),
        matches: document.querySelector('#team-match-history')
    };

    const params = new URLSearchParams(window.location.search);
    const requestedTeam = (params.get('team') || '').trim();

    // =====================================
    // СТИЛИ ИСТОРИИ МАТЧЕЙ
    // =====================================

    const matchStyles = document.createElement('style');

    matchStyles.textContent = `
        .team-history-list {
            display: grid;
            gap: 9px;
        }

        .team-history-card {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 15px;
            padding: 14px 16px;
            background: #131313;
            border: 1px solid #292929;
            border-radius: 7px;
            transition: background .2s, border-color .2s;
        }

        .team-history-card:hover {
            background: #191919;
            border-color: #444;
        }

        .team-history-info {
            display: flex;
            flex-direction: column;
            gap: 5px;
            min-width: 0;
        }

        .team-history-opponent {
            color: #fff;
            font-size: 13px;
            font-weight: 800;
            overflow-wrap: anywhere;
        }

        .team-history-meta {
            color: #777;
            font-size: 10px;
        }

        .team-history-result {
            display: flex;
            align-items: center;
            gap: 12px;
            flex-shrink: 0;
        }

        .team-history-score {
            color: #fff;
            font-size: 19px;
            font-weight: 900;
            white-space: nowrap;
        }

        .team-history-badge {
            min-width: 34px;
            padding: 5px 7px;
            text-align: center;
            border-radius: 4px;
            font-size: 9px;
            font-weight: 900;
        }

        .team-history-badge.win {
            color: #65d58b;
            background: rgba(57, 190, 105, .12);
        }

        .team-history-badge.loss {
            color: #ff7777;
            background: rgba(220, 65, 65, .12);
        }

        .team-history-badge.draw {
            color: #aaa;
            background: rgba(150, 150, 150, .12);
        }

        .team-history-tournament {
            color: #f5d000;
            font-size: 9px;
            font-weight: 700;
            letter-spacing: .5px;
        }

        @media (max-width: 500px) {
            .team-history-card {
                padding: 12px;
                gap: 8px;
            }

            .team-history-result {
                gap: 7px;
            }

            .team-history-score {
                font-size: 16px;
            }

            .team-history-opponent {
                font-size: 12px;
            }
        }
    `;

    document.head.appendChild(matchStyles);

    // =====================================
    // ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
    // =====================================

    function showMessage(element, message) {
        element.innerHTML = '';

        const messageElement = document.createElement('div');
        messageElement.className = 'team-profile-empty';
        messageElement.textContent = message;

        element.appendChild(messageElement);
    }

    function showNotFound() {
        document.title = 'Команда не найдена — RSTV';

        elements.name.textContent = 'TEAM NOT FOUND';
        elements.breadcrumb.textContent = 'Не найдена';
        elements.tag.textContent = 'Команда не найдена';
        elements.logo.textContent = '?';

        elements.position.textContent = '—';
        elements.points.textContent = '—';
        elements.wins.textContent = '—';
        elements.losses.textContent = '—';
        elements.rate.textContent = '—';

        showMessage(elements.activeRoster, 'Состав команды пока недоступен.');
        showMessage(elements.substitutes, 'Запасные игроки пока недоступны.');
        showMessage(elements.matches, 'История матчей пока недоступна.');
    }

    function formatDate(dateValue) {
        if (!dateValue) return 'Дата не указана';

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return 'Дата не указана';
        }

        return date.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    }

    // =====================================
    // ЛОГОТИП
    // =====================================

    function renderLogo(team) {
        elements.logo.innerHTML = '';

        if (team.avatar_url) {
            const image = document.createElement('img');

            image.src = team.avatar_url;
            image.alt = `Логотип ${team.name}`;

            image.addEventListener('error', () => {
                elements.logo.innerHTML = '';
                elements.logo.textContent = team.name.charAt(0).toUpperCase();
            }, { once: true });

            elements.logo.appendChild(image);
        } else {
            elements.logo.textContent = team.name.charAt(0).toUpperCase();
        }
    }

    // =====================================
    // СТАТИСТИКА КОМАНДЫ
    // =====================================

    function renderStatistics(team, position) {
        const wins = Number(team.wins) || 0;
        const losses = Number(team.losses) || 0;
        const totalMatches = wins + losses;

        const winRate = totalMatches > 0
            ? `${((wins / totalMatches) * 100).toFixed(1)}%`
            : '—';

        elements.position.textContent = position ? `#${position}` : '—';
        elements.points.textContent = Number(team.pts).toLocaleString('en-US');
        elements.wins.textContent = wins;
        elements.losses.textContent = losses;
        elements.rate.textContent = winRate;
    }

    // =====================================
    // КАРТОЧКИ ИГРОКОВ
    // =====================================

    function createPlayerCard(player) {
        const card = document.createElement('div');
        card.className = 'team-roster-player';

        const info = document.createElement('div');
        info.className = 'team-roster-player-info';

        const nickname = document.createElement('span');
        nickname.className = 'team-roster-player-name';
        nickname.textContent = player.nickname;

        const gameId = document.createElement('span');
        gameId.className = 'team-roster-player-id';
        gameId.textContent = `ID: ${player.game_id}`;

        info.appendChild(nickname);
        info.appendChild(gameId);
        card.appendChild(info);

        if (player.is_captain) {
            const captain = document.createElement('span');
            captain.className = 'team-roster-captain';
            captain.textContent = 'CAPTAIN';

            card.appendChild(captain);
        }

        return card;
    }

    function renderPlayers(players) {
        elements.activeRoster.innerHTML = '';
        elements.substitutes.innerHTML = '';

        const activePlayers = players.filter(player => !player.is_substitute);
        const substitutePlayers = players.filter(player => player.is_substitute);

        if (activePlayers.length === 0) {
            showMessage(elements.activeRoster, 'Основной состав пока не добавлен.');
        } else {
            activePlayers.forEach(player => {
                elements.activeRoster.appendChild(createPlayerCard(player));
            });
        }

        if (substitutePlayers.length === 0) {
            showMessage(elements.substitutes, 'Запасные игроки пока не добавлены.');
        } else {
            substitutePlayers.forEach(player => {
                elements.substitutes.appendChild(createPlayerCard(player));
            });
        }
    }

    async function loadPlayers(teamId) {
        const { data: players, error } = await db
            .from('team_players')
            .select('nickname, game_id, is_substitute, is_captain, display_order')
            .eq('team_id', teamId)
            .order('display_order', { ascending: true });

        if (error) {
            console.error('Ошибка загрузки состава:', error);

            showMessage(elements.activeRoster, 'Не удалось загрузить основной состав.');
            showMessage(elements.substitutes, 'Не удалось загрузить запасных игроков.');
            return;
        }

        renderPlayers(players || []);
    }

    // =====================================
    // ПОСЛЕДНИЕ МАТЧИ КОМАНДЫ
    // =====================================

    function createMatchCard(match, team, opponent) {
        const card = document.createElement('div');
        card.className = 'team-history-card';

        const isFirstTeam = Number(match.team_one_id) === Number(team.id);

        const teamScore = Number(
            isFirstTeam ? match.score_one : match.score_two
        );

        const opponentScore = Number(
            isFirstTeam ? match.score_two : match.score_one
        );

        const info = document.createElement('div');
        info.className = 'team-history-info';

        const opponentName = document.createElement('span');
        opponentName.className = 'team-history-opponent';
        opponentName.textContent = opponent
            ? opponent.name
            : 'Неизвестная команда';

        const date = document.createElement('span');
        date.className = 'team-history-meta';
        date.textContent = formatDate(match.match_date);

        info.appendChild(opponentName);
        info.appendChild(date);

        if (match.tournament) {
            const tournament = document.createElement('span');
            tournament.className = 'team-history-tournament';
            tournament.textContent = match.tournament;

            info.appendChild(tournament);
        }

        const result = document.createElement('div');
        result.className = 'team-history-result';

        const score = document.createElement('span');
        score.className = 'team-history-score';
        score.textContent = `${teamScore} : ${opponentScore}`;

        const badge = document.createElement('span');
        badge.className = 'team-history-badge';

        if (teamScore > opponentScore) {
            badge.classList.add('win');
            badge.textContent = 'WIN';
        } else if (teamScore < opponentScore) {
            badge.classList.add('loss');
            badge.textContent = 'LOSS';
        } else {
            badge.classList.add('draw');
            badge.textContent = 'DRAW';
        }

        result.appendChild(score);
        result.appendChild(badge);

        card.appendChild(info);
        card.appendChild(result);

        return card;
    }

    async function loadMatchHistory(team) {
        showMessage(elements.matches, 'Загрузка матчей...');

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
            .or(`team_one_id.eq.${team.id},team_two_id.eq.${team.id}`)
            .eq('status', 'completed')
            .order('match_date', { ascending: false })
            .limit(5);

        if (error) {
            console.error('Ошибка загрузки истории матчей:', error);

            showMessage(
                elements.matches,
                'Не удалось загрузить историю матчей.'
            );
            return;
        }

        if (!matches || matches.length === 0) {
            showMessage(
                elements.matches,
                'У команды пока нет завершённых официальных матчей.'
            );
            return;
        }

        const opponentIds = [
            ...new Set(
                matches.map(match =>
                    Number(match.team_one_id) === Number(team.id)
                        ? match.team_two_id
                        : match.team_one_id
                )
            )
        ];

        const { data: opponents, error: opponentsError } = await db
            .from('teams')
            .select('id, name')
            .in('id', opponentIds);

        if (opponentsError) {
            console.error('Ошибка загрузки команд-соперников:', opponentsError);
        }

        const opponentMap = new Map(
            (opponents || []).map(opponent => [
                Number(opponent.id),
                opponent
            ])
        );

        elements.matches.innerHTML = '';

        const list = document.createElement('div');
        list.className = 'team-history-list';

        matches.forEach(match => {
            const opponentId =
                Number(match.team_one_id) === Number(team.id)
                    ? match.team_two_id
                    : match.team_one_id;

            const opponent = opponentMap.get(Number(opponentId));

            list.appendChild(
                createMatchCard(match, team, opponent)
            );
        });

        elements.matches.appendChild(list);
    }

    // =====================================
    // ЗАГРУЗКА ПРОФИЛЯ
    // =====================================

    async function loadTeam() {
        if (!db) {
            console.error('RSTV: Supabase не найден.');
            elements.name.textContent = 'Ошибка подключения';
            return;
        }

        if (!requestedTeam) {
            showNotFound();
            return;
        }

        const { data: team, error: teamError } = await db
            .from('teams')
            .select('id, name, tag, pts, wins, losses, avatar_url')
            .eq('name', requestedTeam)
            .maybeSingle();

        if (teamError) {
            console.error('Ошибка загрузки команды:', teamError);
            elements.name.textContent = 'Ошибка загрузки';
            return;
        }

        if (!team) {
            showNotFound();
            return;
        }

        document.title = `${team.name} — RSTV`;

        elements.name.textContent = team.name;
        elements.breadcrumb.textContent = team.name;
        elements.tag.textContent = `TAG: ${team.tag}`;

        renderLogo(team);

        // Позиция в рейтинге

        const { data: teams, error: rankingError } = await db
            .from('teams')
            .select('id, pts, wins')
            .order('pts', { ascending: false })
            .order('wins', { ascending: false });

        let position = null;

        if (rankingError) {
            console.error('Ошибка загрузки позиции команды:', rankingError);
        } else {
            const teamIndex = teams.findIndex(item => item.id === team.id);
            position = teamIndex >= 0 ? teamIndex + 1 : null;
        }

        renderStatistics(team, position);

        // Загружаем состав и историю матчей

        await Promise.all([
            loadPlayers(team.id),
            loadMatchHistory(team)
        ]);
    }

    await loadTeam();
});
