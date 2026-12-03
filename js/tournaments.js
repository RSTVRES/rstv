
document.addEventListener('DOMContentLoaded', async () => {
    const db = window.rstvSupabase;

    const tournamentsList = document.querySelector('#tournaments-list');
    const tournamentsCount = document.querySelector('#tournaments-count');

    if (!db || !tournamentsList || !tournamentsCount) return;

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

    function escapeHTML(value) {
        return String(value ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        })[char]);
    }

    function formatDate(date) {
        if (!date) return 'RSTV';

        const parsedDate = new Date(`${date}T00:00:00`);

        if (Number.isNaN(parsedDate.getTime())) return 'RSTV';

        return parsedDate.toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    }

    function renderTournament(tournament) {
        const name = escapeHTML(tournament.name);
        const description = escapeHTML(
            tournament.description || 'Официальный турнир RSTV.'
        );

        const status = tournament.status || 'upcoming';
        const statusLabel = statusLabels[status] || 'UPCOMING';
        const statusClass = statusClasses[status] || 'upcoming';

        const banner = tournament.banner_url
            ? `
                <div class="tournament-list-banner"
                     style="background-image: url('${escapeHTML(tournament.banner_url)}')">
                </div>
            `
            : '';

        const participantCount = tournament.participant_count || 0;
        const teamLimit = tournament.team_limit || 0;

        return `
            <a href="tournament.html?id=${encodeURIComponent(tournament.id)}"
               class="full-match-card tournament-card">

                ${banner}

                <div class="full-match-top">
                    <span class="full-match-status ${statusClass}">
                        ${statusLabel}
                    </span>

                    <span class="full-match-date">
                        ${formatDate(tournament.start_date)}
                    </span>
                </div>

                <div class="tournament-card-main">
                    <span class="section-label">RSTV OFFICIAL TOURNAMENT</span>

                    <h2>${name}</h2>

                    <p>${description}</p>

                    <div class="tournament-list-info">
                        <span>${participantCount} / ${teamLimit} КОМАНД</span>
                        <span>${teamLimit} TEAM BRACKET</span>
                    </div>
                </div>

                <div class="full-match-bottom">
                    <span>${name}</span>
                    <span>VIEW TOURNAMENT ↗</span>
                </div>

            </a>
        `;
    }

    async function loadTournaments() {
        tournamentsList.innerHTML = `
            <div class="empty-state">Загрузка турниров...</div>
        `;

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
                rstv_tournament_teams (
                    id
                )
            `)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Ошибка загрузки турниров:', error);

            tournamentsList.innerHTML = `
                <div class="empty-state">
                    Не удалось загрузить турниры. Попробуйте обновить страницу.
                </div>
            `;

            tournamentsCount.textContent = '—';
            return;
        }

        if (!tournaments || tournaments.length === 0) {
            tournamentsCount.textContent = '0 ТУРНИРОВ';

            tournamentsList.innerHTML = `
                <div class="empty-state">
                    Пока нет созданных турниров.
                </div>
            `;

            return;
        }

        tournamentsCount.textContent = `${tournaments.length} ТУРНИРОВ`;

        const preparedTournaments = tournaments.map(tournament => ({
            ...tournament,
            participant_count: tournament.rstv_tournament_teams?.length || 0
        }));

        tournamentsList.innerHTML = preparedTournaments
            .map(renderTournament)
            .join('');
    }

    await loadTournaments();
});
