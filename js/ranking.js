
document.addEventListener('DOMContentLoaded', async () => {
    const db = window.rstvSupabase;

    const rankingList = document.querySelector('#ranking-list');
    const rankingCount = document.querySelector('#ranking-count');

    if (!db || !rankingList) {
        console.error('RSTV: Supabase или элементы рейтинга не найдены.');
        return;
    }

    function createCell(content, className = '') {
        const cell = document.createElement('td');

        if (className) {
            cell.className = className;
        }

        cell.textContent = content;

        return cell;
    }

    function createTeamRow(team, index) {
        const row = document.createElement('tr');

        row.dataset.team = team.name;
        row.tabIndex = 0;
        row.setAttribute('role', 'link');
        row.setAttribute(
            'aria-label',
            `Профиль команды ${team.name}`
        );

        if (index === 0) row.classList.add('ranking-first');
        if (index === 1) row.classList.add('ranking-second');
        if (index === 2) row.classList.add('ranking-third');

        const position = String(index + 1).padStart(2, '0');

        row.appendChild(
            createCell(position, 'rank-position')
        );

        const nameCell = document.createElement('td');
        nameCell.className = 'rank-team';

        const teamLink = document.createElement('a');
        teamLink.className = 'ranking-team-link';
        teamLink.href = `team.html?team=${encodeURIComponent(team.name)}`;
        teamLink.textContent = team.name;

        nameCell.appendChild(teamLink);
        row.appendChild(nameCell);

        row.appendChild(
            createCell(String(team.pts), 'rank-points')
        );

        const wins = Number(team.wins) || 0;
        const losses = Number(team.losses) || 0;
        const totalMatches = wins + losses;

        const winCell = document.createElement('td');
        const winBadge = document.createElement('span');

        winBadge.className = 'ranking-stat-badge ranking-stat-win';
        winBadge.textContent = String(wins);

        winCell.appendChild(winBadge);
        row.appendChild(winCell);

        const lossCell = document.createElement('td');
        const lossBadge = document.createElement('span');

        lossBadge.className = 'ranking-stat-badge ranking-stat-loss';
        lossBadge.textContent = String(losses);

        lossCell.appendChild(lossBadge);
        row.appendChild(lossCell);

        let winRate = '—';

        if (totalMatches > 0) {
            winRate = `${((wins / totalMatches) * 100).toFixed(1)}%`;
        }

        row.appendChild(
            createCell(winRate)
        );

        const openTeam = () => {
            window.location.href =
                `team.html?team=${encodeURIComponent(team.name)}`;
        };

        row.addEventListener('click', event => {
            if (event.target.closest('a')) return;
            openTeam();
        });

        row.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openTeam();
            }
        });

        return row;
    }

    async function loadRanking() {
        rankingList.innerHTML = '';

        const loadingRow = document.createElement('tr');
        const loadingCell = createCell(
            'Загрузка рейтинга...',
            'ranking-loading'
        );

        loadingCell.colSpan = 6;
        loadingRow.appendChild(loadingCell);
        rankingList.appendChild(loadingRow);

        const { data: teams, error } = await db
            .from('teams')
            .select('id, name, tag, pts, wins, losses, avatar_url')
            .order('pts', { ascending: false })
            .order('wins', { ascending: false });

        if (error) {
            console.error('Ошибка загрузки рейтинга:', error);

            rankingList.innerHTML = '';

            const errorRow = document.createElement('tr');
            const errorCell = createCell(
                'Не удалось загрузить рейтинг. Попробуйте обновить страницу.',
                'ranking-empty'
            );

            errorCell.colSpan = 6;
            errorRow.appendChild(errorCell);
            rankingList.appendChild(errorRow);

            rankingCount.textContent = 'ОШИБКА';

            return;
        }

        rankingList.innerHTML = '';

        if (!teams || teams.length === 0) {
            const emptyRow = document.createElement('tr');
            const emptyCell = createCell(
                'Пока нет зарегистрированных команд.',
                'ranking-empty'
            );

            emptyCell.colSpan = 6;
            emptyRow.appendChild(emptyCell);
            rankingList.appendChild(emptyRow);

            rankingCount.textContent = '0 КОМАНД';

            return;
        }

        teams.forEach((team, index) => {
            rankingList.appendChild(
                createTeamRow(team, index)
            );
        });

        rankingCount.textContent = `${teams.length} КОМАНД`;
    }

    await loadRanking();
});
