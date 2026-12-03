
document.addEventListener('DOMContentLoaded', async () => {
    const db = window.rstvSupabase;

    const elements = {
        banner: document.querySelector('#tournament-banner'),
        status: document.querySelector('#tournament-status'),
        title: document.querySelector('#tournament-title'),
        description: document.querySelector('#tournament-description'),
        infoStatus: document.querySelector('#tournament-info-status'),
        date: document.querySelector('#tournament-date'),
        format: document.querySelector('#tournament-format'),
        teamsCount: document.querySelector('#tournament-teams-count'),
        teams: document.querySelector('#tournament-teams'),
        bracketFormat: document.querySelector('#tournament-bracket-format'),
        bracket: document.querySelector('#tournament-bracket'),
        matchesCount: document.querySelector('#tournament-matches-count'),
        matches: document.querySelector('#tournament-matches')
    };

    const params = new URLSearchParams(window.location.search);
    const tournamentId = Number(params.get('id'));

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
        if (!date) return 'Не объявлена';

        const parsed = new Date(`${date}T00:00:00`);

        if (Number.isNaN(parsed.getTime())) return 'Не объявлена';

        return parsed.toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    }

    function getStatus(status) {
        const statuses = {
            upcoming: 'Предстоящий',
            live: 'Идёт',
            completed: 'Завершён'
        };

        return statuses[status] || 'Предстоящий';
    }

    function showError(message) {
        document.querySelector('.tournament-detail-page').innerHTML = `
            <div class="container">
                <div class="tournament-empty" style="margin-top:50px;">
                    <strong>${escapeHTML(message)}</strong>
                    <p>Проверьте ссылку или вернитесь к списку турниров.</p>
                    <a href="tournaments.html" class="main-button" style="margin-top:20px;">
                        КО ВСЕМ ТУРНИРАМ
                    </a>
                </div>
            </div>
        `;
    }

    function teamName(team) {
        return team?.name || 'TBD';
    }

    function renderTeams(participants) {
        elements.teamsCount.textContent = `${participants.length} КОМАНД`;

        if (!participants.length) {
            elements.teams.innerHTML = `
                <div class="tournament-empty">
                    <strong>КОМАНДЫ ПОКА НЕ ЗАРЕГИСТРИРОВАНЫ</strong>
                    <p>Участники турнира появятся здесь.</p>
                </div>
            `;
            return;
        }

        const sorted = [...participants].sort((a, b) => {
            return (a.seed ?? 999) - (b.seed ?? 999);
        });

        elements.teams.innerHTML = `
            <div class="tournament-teams-list">
                ${sorted.map(participant => {
                    const team = participant.team;
                    const name = escapeHTML(teamName(team));
                    const tag = escapeHTML(team?.tag || '');
                    const pts = Number(team?.pts ?? 0);
                    const logo = team?.avatar_url
                        ? `<img src="${escapeHTML(team.avatar_url)}" alt="">`
                        : escapeHTML(name.slice(0, 2).toUpperCase());

                    return `
                        <div class="tournament-team">
                            <div class="tournament-team-logo">${logo}</div>
                            <div class="tournament-team-info">
                                <div class="tournament-team-name">${name}</div>
                                <div class="tournament-team-tag">
                                    ${tag ? `[${tag}]` : `SEED #${participant.seed || '—'}`}
                                </div>
                            </div>
                            <div class="tournament-team-pts">${pts} PTS</div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function renderBracket(matches, participants, teamLimit) {
        elements.bracketFormat.textContent = `${teamLimit} TEAM BRACKET`;

        if (!matches.length) {
            elements.bracket.innerHTML = `
                <div class="tournament-empty">
                    <strong>СЕТКА ПОКА НЕ СОЗДАНА</strong>
                    <p>Матчи появятся здесь после формирования турнирной сетки.</p>
                </div>
            `;
            return;
        }

        const rounds = {};

        matches.forEach(match => {
            if (!rounds[match.round_number]) {
                rounds[match.round_number] = [];
            }

            rounds[match.round_number].push(match);
        });

        const roundNames = {
            1: '1/8 ФИНАЛА',
            2: '1/4 ФИНАЛА',
            3: 'ПОЛУФИНАЛ',
            4: 'ФИНАЛ',
            5: 'ФИНАЛ'
        };

        const maxRound = Math.max(
            ...matches.map(match => Number(match.round_number))
        );

        const names = {
            8: {
                1: 'ЧЕТВЕРТЬФИНАЛ',
                2: 'ПОЛУФИНАЛ',
                3: 'ФИНАЛ'
            },
            16: {
                1: '1/8 ФИНАЛА',
                2: 'ЧЕТВЕРТЬФИНАЛ',
                3: 'ПОЛУФИНАЛ',
                4: 'ФИНАЛ'
            },
            32: {
                1: '1/16 ФИНАЛА',
                2: '1/8 ФИНАЛА',
                3: 'ЧЕТВЕРТЬФИНАЛ',
                4: 'ПОЛУФИНАЛ',
                5: 'ФИНАЛ'
            }
        };

        const roundName = round =>
            names[teamLimit]?.[round] ||
            roundNames[round] ||
            `РАУНД ${round}`;

        function renderMatch(match, round) {
            const team1 = match.team1;
            const team2 = match.team2;

            const winnerId = match.winner_id == null
                ? null
                : Number(match.winner_id);

            const team1Id = match.team1_id == null
                ? null
                : Number(match.team1_id);

            const team2Id = match.team2_id == null
                ? null
                : Number(match.team2_id);

            const team1Winner = winnerId !== null && winnerId === team1Id;
            const team2Winner = winnerId !== null && winnerId === team2Id;

            const score1 = match.team1_score ?? '—';
            const score2 = match.team2_score ?? '—';

            const status = match.status === 'completed'
                ? 'ЗАВЕРШЁН'
                : match.status === 'live'
                    ? 'LIVE'
                    : 'ОЖИДАЕТСЯ';

            const rowSpan = Math.pow(2, round - 1);

            return `
                <div class="bracket-match"
                     style="
                        grid-row: span ${rowSpan};
                        align-self: center;
                        width: 100%;
                     ">

                    <div class="bracket-match-number">
                        MATCH ${match.match_number}
                    </div>

                    <div class="bracket-match-team ${team1Winner ? 'winner' : ''}">
                        <span class="bracket-team-name">${escapeHTML(teamName(team1))}</span>
                        <span class="bracket-score">${escapeHTML(score1)}</span>
                    </div>

                    <div class="bracket-match-team ${team2Winner ? 'winner' : ''}">
                        <span class="bracket-team-name">${escapeHTML(teamName(team2))}</span>
                        <span class="bracket-score">${escapeHTML(score2)}</span>
                    </div>

                    <div class="bracket-match-status ${match.status === 'completed' ? 'completed' : ''}">
                        ${status}
                    </div>
                </div>
            `;
        }

        // Единая высота для всех раундов.
        // Следующие раунды занимают по несколько ячеек предыдущего.
        const firstRoundMatches = rounds[1]?.length || 1;
        const slotHeight = 150;
        const totalHeight = firstRoundMatches * slotHeight;

        elements.bracket.innerHTML = `
            <div class="bracket-scroll">
                <div class="bracket" style="align-items: flex-start;">

                    ${Array.from({ length: maxRound }, (_, index) => {
                        const round = index + 1;

                        const roundMatches = (rounds[round] || []).sort(
                            (a, b) => a.match_number - b.match_number
                        );

                        const slots = firstRoundMatches;

                        return `
                            <div class="bracket-round"
                                 style="
                                    width: 230px;
                                    flex-shrink: 0;
                                 ">

                                <div class="bracket-round-title"
                                     style="
                                        min-height: 30px;
                                        margin-bottom: 20px;
                                        display: flex;
                                        align-items: center;
                                     ">
                                    ${roundName(round)}
                                </div>

                                <div class="bracket-round-matches"
                                     style="
                                        display: grid;
                                        grid-template-rows: repeat(${slots}, minmax(130px, 1fr));
                                        height: ${totalHeight}px;
                                        gap: 0;
                                        flex: none;
                                        justify-content: initial;
                                     ">

                                    ${roundMatches.map(match =>
                                        renderMatch(match, round)
                                    ).join('')}

                                </div>
                            </div>
                        `;
                    }).join('')}

                </div>
            </div>
        `;
    }

    function renderMatches(matches) {
        elements.matchesCount.textContent = `${matches.length} МАТЧЕЙ`;

        if (!matches.length) {
            elements.matches.innerHTML = `
                <div class="tournament-empty">
                    <strong>МАТЧИ ЕЩЁ НЕ ДОБАВЛЕНЫ</strong>
                    <p>Расписание и результаты появятся здесь.</p>
                </div>
            `;
            return;
        }

        const sorted = [...matches].sort((a, b) => {
            if (a.round_number !== b.round_number) {
                return a.round_number - b.round_number;
            }

            return a.match_number - b.match_number;
        });

        elements.matches.innerHTML = sorted.map(match => {
            const status = match.status === 'completed'
                ? 'ЗАВЕРШЁН'
                : match.status === 'live'
                    ? 'LIVE'
                    : 'ОЖИДАЕТСЯ';

            return `
                <div class="bracket-match" style="margin-bottom:10px;">
                    <div class="bracket-match-number">
                        ${escapeHTML(`РАУНД ${match.round_number} · MATCH ${match.match_number}`)}
                    </div>

                    <div class="bracket-match-team">
                        <span class="bracket-team-name">${escapeHTML(teamName(match.team1))}</span>
                        <span class="bracket-score">${escapeHTML(match.team1_score ?? '—')}</span>
                    </div>

                    <div class="bracket-match-team">
                        <span class="bracket-team-name">${escapeHTML(teamName(match.team2))}</span>
                        <span class="bracket-score">${escapeHTML(match.team2_score ?? '—')}</span>
                    </div>

                    <div class="bracket-match-status ${match.status === 'completed' ? 'completed' : ''}">
                        ${status}
                    </div>
                </div>
            `;
        }).join('');
    }

    async function loadTournament() {
        if (!db) {
            showError('Не удалось подключиться к базе данных.');
            return;
        }

        if (!Number.isSafeInteger(tournamentId) || tournamentId <= 0) {
            showError('Неверная ссылка на турнир.');
            return;
        }

        const { data: tournament, error: tournamentError } = await db
            .from('rstv_tournaments')
            .select('*')
            .eq('id', tournamentId)
            .maybeSingle();

        if (tournamentError) {
            console.error('Ошибка загрузки турнира:', tournamentError);
            showError('Не удалось загрузить турнир.');
            return;
        }

        if (!tournament) {
            showError('Турнир не найден.');
            return;
        }

        document.title = `${tournament.name} — RSTV`;

        elements.title.textContent = tournament.name;
        elements.description.textContent =
            tournament.description || 'Официальный турнир RSTV.';

        elements.status.textContent = getStatus(tournament.status).toUpperCase();
        elements.status.className = 'tournament-status';

        if (tournament.status === 'live') {
            elements.status.classList.add('live');
        } else if (tournament.status === 'completed') {
            elements.status.classList.add('completed');
        }

        elements.infoStatus.textContent = getStatus(tournament.status);
        elements.date.textContent = formatDate(tournament.start_date);

        elements.format.textContent =
            `${tournament.team_limit} команд · Single Elimination`;

        if (tournament.banner_url) {
            elements.banner.src = tournament.banner_url;
            elements.banner.style.display = 'block';
        }

        const { data: participantRows, error: participantsError } = await db
            .from('rstv_tournament_teams')
            .select(`
                id,
                tournament_id,
                team_id,
                seed,
                team:teams (
                    id,
                    name,
                    tag,
                    pts,
                    avatar_url
                )
            `)
            .eq('tournament_id', tournamentId)
            .order('seed', { ascending: true });

        if (participantsError) {
            console.error('Ошибка загрузки участников:', participantsError);
            elements.teams.innerHTML = `
                <div class="tournament-empty">
                    <strong>НЕ УДАЛОСЬ ЗАГРУЗИТЬ КОМАНДЫ</strong>
                    <p>Попробуйте обновить страницу.</p>
                </div>
            `;
            return;
        }

        const participants = participantRows || [];

        renderTeams(participants);

        const { data: matchRows, error: matchesError } = await db
            .from('rstv_tournament_matches')
            .select(`
                id,
                tournament_id,
                round_number,
                match_number,
                team1_id,
                team2_id,
                team1_score,
                team2_score,
                winner_id,
                status,
                team1:teams!rstv_tournament_matches_team1_id_fkey (
                    id,
                    name,
                    tag
                ),
                team2:teams!rstv_tournament_matches_team2_id_fkey (
                    id,
                    name,
                    tag
                )
            `)
            .eq('tournament_id', tournamentId)
            .order('round_number', { ascending: true })
            .order('match_number', { ascending: true });

        if (matchesError) {
            console.error('Ошибка загрузки матчей:', matchesError);

            elements.bracket.innerHTML = `
                <div class="tournament-empty">
                    <strong>НЕ УДАЛОСЬ ЗАГРУЗИТЬ СЕТКУ</strong>
                    <p>Проверьте данные матчей в базе Supabase.</p>
                </div>
            `;

            elements.matches.innerHTML = `
                <div class="tournament-empty">
                    <strong>НЕ УДАЛОСЬ ЗАГРУЗИТЬ МАТЧИ</strong>
                    <p>Попробуйте обновить страницу.</p>
                </div>
            `;

            return;
        }

        const matches = matchRows || [];

        renderBracket(matches, participants, tournament.team_limit);
        renderMatches(matches);
    }

    await loadTournament();
});
