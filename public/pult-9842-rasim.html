<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="robots" content="noindex, nofollow">
    <title>Пульт наставника — Баланс тела</title>
    <link rel="manifest" href="/manifest-pult.json">
    <style>
        * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; -webkit-tap-highlight-color: transparent; }
        html, body { margin: 0; padding: 0; width: 100%; max-width: 100vw; height: 100%; background: #060b14; color: #f8fafc; overflow: hidden; }
        body { position: fixed; inset: 0; margin: 0 auto; width: 100%; max-width: 820px; display: flex; flex-direction: column; background: #0f172a; border-left: 1px solid #1e293b; border-right: 1px solid #1e293b; box-shadow: 0 0 50px rgba(0, 0, 0, 0.75); padding-top: env(safe-area-inset-top); }

        .topbar { position: relative; z-index: 20; background: #1e293b; border-bottom: 1px solid #334155; padding: 10px 12px; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-shrink: 0; width: 100%; max-width: 100%; }

        body { position: fixed; inset: 0; display: flex; flex-direction: column; padding-top: env(safe-area-inset-top); }
        .topbar { position: relative; z-index: 20; background: #1e293b; border-bottom: 1px solid #334155; padding: 10px 12px; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-shrink: 0; width: 100%; max-width: 100vw; }
        .topbar h1 { margin: 0; font-size: 16px; color: #38bdf8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; min-width: 0; pointer-events: none; }
        #refresh-btn { position: relative; z-index: 5; flex-shrink: 0; padding: 8px 12px; font-size: 15px; transition: transform 0.35s ease; }
        #refresh-btn.spinning { transform: rotate(360deg); }

        .pult-burger-btn { background: #0f172a; color: #f8fafc; border: 1px solid #475569; border-radius: 9px; padding: 7px 11px; font-size: 15px; font-weight: 700; cursor: pointer; flex-shrink: 0; }
        .pult-drawer-backdrop { display: none; position: fixed; inset: 0; background: rgba(2, 6, 23, 0.72); z-index: 900; }
        .pult-drawer-backdrop.open { display: block; }
        .pult-left-drawer { position: fixed; top: 0; left: 0; bottom: 0; width: 280px; max-width: 84vw; background: #131c31; border-right: 1px solid #334155; z-index: 950; transform: translateX(-100%); transition: transform 0.22s ease; display: flex; flex-direction: column; padding: calc(14px + env(safe-area-inset-top)) 12px 16px; gap: 8px; overflow-y: auto; }
        .pult-left-drawer.open { transform: translateX(0); }
        .pult-menu-item { width: 100%; text-align: left; padding: 11px 12px; border-radius: 10px; border: 1px solid #334155; background: #1e293b; color: #f8fafc; font-size: 14px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 10px; }
        .pult-menu-item.active-nav { border: 2px solid #ffffff !important; box-shadow: 0 0 12px rgba(56, 189, 248, 0.35); }
        .btn { background: #0284c7; color: #fff; border: none; border-radius: 8px; padding: 7px 10px; font-size: 13px; font-weight: 700; cursor: pointer; white-space: nowrap; }
        .btn-warn { background: #f59e0b; color: #0f172a; }
        .btn-green { background: #10b981; color: #fff; }
        #login-box { margin: auto; background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 20px; width: 92%; max-width: 360px; }
        input, textarea { width: 100%; max-width: 100%; background: #0f172a; color: #fff; border: 1px solid #475569; border-radius: 10px; padding: 10px 12px; font-size: 16px; outline: none; }
        #app-box { display: none; flex: 1; min-height: 0; width: 100%; max-width: 100vw; overflow: hidden; }
        .layout { display: flex; height: 100%; width: 100%; max-width: 100vw; min-height: 0; overflow: hidden; }
        .sidebar { width: 320px; border-right: 1px solid #334155; background: #131c31; display: flex; flex-direction: column; flex-shrink: 0; min-height: 0; min-width: 0; }
        .search-wrap { padding: 8px 10px; border-bottom: 1px solid #334155; flex-shrink: 0; }
        .user-list { flex: 1; overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; }
        .user-item { padding: 12px 10px; border-bottom: 1px solid #1e293b; cursor: pointer; display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; width: 100%; }
        .user-item.active { background: #0284c726; border-left: 3px solid #38bdf8; }
        .unread-dot { width: 9px; height: 9px; border-radius: 50%; background: #38bdf8; flex-shrink: 0; margin-top: 5px; }
        .chat-pane { flex: 1; display: flex; flex-direction: column; background: #0f172a; width: 100%; min-width: 0; min-height: 0; overflow: hidden; }
        .chat-header { padding: 8px 10px; background: #1e293b; border-bottom: 1px solid #334155; display: flex; align-items: center; gap: 8px; flex-shrink: 0; width: 100%; min-width: 0; }
        .back-btn { display: none; background: #334155; color: #fff; border: none; border-radius: 8px; padding: 7px 10px; font-size: 13px; font-weight: 700; cursor: pointer; flex-shrink: 0; }
        .messages-area { flex: 1; overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; padding: 10px 8px; display: flex; flex-direction: column; gap: 8px; min-height: 0; width: 100%; }
        .msg-client { align-self: flex-start; background: #1e293b; border: 1px solid #334155; color: #f8fafc; padding: 10px 12px; border-radius: 14px 14px 14px 4px; max-width: 92%; font-size: 15px; line-height: 1.45; overflow-wrap: anywhere; }
        .msg-mentor { align-self: flex-end; background: #0284c7; color: #fff; padding: 10px 12px; border-radius: 14px 14px 4px 14px; max-width: 92%; font-size: 15px; line-height: 1.45; overflow-wrap: anywhere; }
        .msg-time { font-size: 10px; opacity: 0.75; margin-top: 4px; text-align: right; }
        .composer { padding: 8px 8px calc(10px + env(safe-area-inset-bottom)); background: #1e293b; border-top: 1px solid #334155; display: flex; gap: 6px; align-items: flex-end; flex-shrink: 0; width: 100%; }
        .composer textarea { flex: 1; min-width: 0; }
        .empty-state { margin: auto; color: #64748b; text-align: center; padding: 20px; font-size: 14px; }
               .users-pane, .club-mod-pane, .tool-pane { display: none; flex: 1; flex-direction: column; background: #0f172a; width: 100%; min-width: 0; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 14px; gap: 12px; }
        .users-pane > *, .club-mod-pane > * { width: 100%; max-width: 820px; margin-left: auto; margin-right: auto; }

        .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
        .stat-card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 10px 8px; text-align: center; }
        .stat-val { font-size: 20px; font-weight: 800; color: #38bdf8; }
        .stat-lbl { font-size: 11px; color: #94a3b8; margin-top: 2px; }
              .manual-reset-bar { display: flex; gap: 6px; background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 8px; }
        .acc-list { display: flex; flex-direction: column; gap: 6px; }
               .acc-swipe-wrap { position: relative; border-radius: 11px; overflow: hidden; background: #dc2626; }
        .acc-swipe-del { position: absolute; top: 0; right: 0; bottom: 0; width: 92px; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 13px; cursor: pointer; user-select: none; }
        .acc-item { position: relative; z-index: 2; background: #1e293b; border: 1px solid #334155; border-radius: 11px; overflow: hidden; transition: transform 0.2s ease; touch-action: pan-y; }
        .acc-item.open { border-color: #38bdf8; }
        .acc-head { padding: 11px 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer; user-select: none; }
        .acc-head-left { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1; }
        .acc-name { font-weight: 700; font-size: 14px; color: #f8fafc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .acc-id { font-family: monospace; font-size: 12px; color: #38bdf8; flex-shrink: 0; }
        .acc-body { display: none; padding: 10px 12px 12px; border-top: 1px solid #0f172a; background: #162033; font-size: 13px; color: #cbd5e1; flex-direction: column; gap: 8px; }
        .acc-item.open .acc-body { display: flex; }
        .acc-grid { display: flex; flex-wrap: wrap; justify-content: space-around; gap: 10px 14px; font-size: 12.5px; background: rgba(15, 23, 42, 0.45); border: 1px solid rgba(51, 65, 85, 0.7); border-radius: 9px; padding: 10px 8px; }
        .acc-cell { flex: 1 1 38%; min-width: 125px; text-align: center; line-height: 1.4; }
        .acc-actions { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-top: 4px; }
        .acc-actions .btn { flex: 1 1 130px; padding: 8px 10px; font-size: 12.5px; }

        .pagination-bar { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; padding: 8px 0 16px; }
        .page-btn { background: #1e293b; color: #cbd5e1; border: 1px solid #334155; border-radius: 8px; padding: 6px 11px; font-size: 13px; font-weight: 700; cursor: pointer; }
        .page-btn.active { background: #0284c7; color: #fff; border-color: #38bdf8; }
        .badge-active { background: rgba(16,185,129,0.18); color: #34d399; border: 1px solid rgba(16,185,129,0.4); padding: 2px 7px; border-radius: 999px; font-size: 11px; font-weight: 700; flex-shrink: 0; }
        .badge-visited { background: rgba(148,163,184,0.15); color: #cbd5e1; border: 1px solid rgba(148,163,184,0.3); padding: 2px 7px; border-radius: 999px; font-size: 11px; flex-shrink: 0; }
        .badge-banned { background: rgba(239,68,68,0.2); color: #fca5a5; border: 1px solid rgba(239,68,68,0.45); padding: 2px 7px; border-radius: 999px; font-size: 11px; font-weight: 700; flex-shrink: 0; }

        .club-mod-card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; }
        .club-mod-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; color: #94a3b8; }
        .club-mod-actions { display: flex; gap: 6px; margin-top: 4px; }
        .tool-card { background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 18px 16px; max-width: 480px; width: 100%; margin: auto; display: flex; flex-direction: column; gap: 12px; }
        @media (max-width: 720px) {
            .sidebar { width: 100%; max-width: 100vw; border-right: none; }
            .chat-pane { display: none; width: 100%; max-width: 100vw; }
            .layout.mobile-chat-open .sidebar { display: none; }
            .layout.mobile-chat-open .chat-pane { display: flex; }
            .back-btn { display: inline-block; }
            .table-wrap { background: transparent; border: none; overflow: visible; }
            .users-table, .users-table tbody, .users-table tr, .users-table td { display: block; width: 100%; }
            .users-table thead { display: none; }
            .users-table tr { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 10px 12px; margin-bottom: 8px; }
            .users-table td { padding: 3px 0; border: none; white-space: normal; font-size: 13px; }
            .users-table td:last-child { margin-top: 8px; padding-top: 8px; border-top: 1px solid #0f172a; }
            .users-table td:last-child .btn { width: 100%; padding: 8px; font-size: 13px; }
        }

    </style>
</head>
<body>

<div id="pult-drawer-backdrop" class="pult-drawer-backdrop"></div>
<aside id="pult-left-drawer" class="pult-left-drawer">
    <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:1px solid #334155;margin-bottom:4px;">
        <strong style="color:#38bdf8;font-size:15px;">🏅 Управление</strong>
        <button type="button" id="pult-drawer-close" style="background:none;border:none;color:#94a3b8;font-size:24px;cursor:pointer;">&times;</button>
    </div>
<button type="button" id="back-to-cabinet-btn" class="pult-menu-item" onclick="localStorage.removeItem('bt_admin_test_mode'); const k = localStorage.getItem('bt_papa_key') || savedPass || ''; window.location.href = k ? ('/?papa=' + encodeURIComponent(k)) : '/';" style="background:#92400e;border-color:#d97706;">👑 В кабинет админа</button>
<button type="button" id="pult-to-user-btn" class="pult-menu-item" onclick="localStorage.setItem('bt_admin_test_mode', '1'); window.location.href = '/';" style="background:#1e3a8a;border-color:#3b82f6;">🧪 В кабинет юзера</button>


    <button type="button" id="toggle-users-tab-btn" class="pult-menu-item" style="background:#3730a3;border-color:#6366f1;">👥 Юзеры и статистика</button>
    <button type="button" id="nav-chats-btn" class="pult-menu-item">💬 Личные чаты</button>
    <button type="button" id="toggle-club-tab-btn" class="pult-menu-item" style="background:#115e59;border-color:#0d9488;">🤝 Клуб единомышленников</button>
    <button type="button" id="mentor-push-btn" class="pult-menu-item" style="background:#92400e;border-color:#f59e0b;">🔔 Уведомления</button>
    <button type="button" id="clear-chats-btn" class="pult-menu-item" style="background:#7f1d1d;border-color:#dc2626;margin-top:auto;">🗑️ Очистить диалоги</button>
</aside>

<div class="topbar">
    <button type="button" id="pult-burger-btn" class="pult-burger-btn" style="display:none;">☰</button>
    <button type="button" class="btn" style="background:#1e293b;border:1px solid #475569;padding:7px 12px;font-size:13px;" onclick="localStorage.removeItem('bt_admin_test_mode'); const k = localStorage.getItem('bt_papa_key') || savedPass || ''; window.location.href = k ? ('/?papa=' + encodeURIComponent(k)) : '/';">← Назад</button>
    <h1 id="pult-topbar-title" style="text-align:right;">🏅 Пульт</h1>
    <button type="button" id="refresh-btn" class="btn" style="display:none;">🔄</button>
</div>



<div id="login-box">
    <h2 style="margin:0 0 12px;font-size:18px;color:#38bdf8;">Вход для наставника</h2>
    <input type="password" id="mentor-pass" placeholder="Введите MENTOR_PASSWORD...">
    <button type="button" id="login-btn" class="btn" style="width:100%;margin-top:12px;padding:11px;">Войти</button>
</div>

<div id="app-box">
    <div id="layout" class="layout">
        <div class="sidebar">
            <div class="search-wrap">
                <input type="text" id="search-input" placeholder="🔍 Поиск по имени клиента...">
            </div>
            <div id="user-list" class="user-list"></div>
        </div>

        <div class="chat-pane">
            <div id="chat-header" class="chat-header" style="display:none;">
                <button type="button" id="back-btn" class="back-btn">← Список</button>
                <div style="min-width:0;flex:1;">
                    <div id="active-user-name" style="font-weight:700;font-size:15px;color:#38bdf8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"></div>
                    <div id="active-user-meta" style="font-size:12px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"></div>
                </div>
                <button type="button" class="btn" style="background:#7f1d1d;border:1px solid #dc2626;padding:6px 10px;font-size:12px;flex-shrink:0;" onclick="clearSingleChat()">🗑️ Очистить</button>
            </div>


            <div id="messages-area" class="messages-area">
                <div class="empty-state">Выберите клиента слева, чтобы открыть переписку</div>
            </div>

            <div id="composer" class="composer" style="display:none;">
                <textarea id="reply-input" rows="2" placeholder="Написать ответ клиенту (Enter — отправить)..." style="resize:none;"></textarea>
                <button type="button" id="send-reply-btn" class="btn btn-green" style="height:46px;padding:0 18px;">Отправить</button>
            </div>
        </div>
    </div>

    <div id="users-pane" class="users-pane">
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-val" id="stat-total-visited">0</div>
                <div class="stat-lbl">Всего зашло</div>
            </div>
            <div class="stat-card">
                <div class="stat-val" id="stat-with-program" style="color:#10b981;">0</div>
                <div class="stat-lbl">Получили программу</div>
            </div>
            <div class="stat-card">
                <div class="stat-val" id="stat-active-today" style="color:#f59e0b;">0</div>
                <div class="stat-lbl">Активны сегодня</div>
            </div>
        </div>

                 <input type="search" id="users-filter-input" name="bt_users_search_q" autocomplete="off" autocapitalize="off" spellcheck="false" readonly onfocus="this.removeAttribute('readonly');" placeholder="🔍 Поиск по имени или ID..." style="font-size:13px;padding:8px 10px;flex-shrink:0;background:#0f172a;color:#fff;">

        <div id="users-accordion-list" class="acc-list">
            <div class="empty-state">Загрузка списка участников...</div>
        </div>

        <div id="users-pagination" class="pagination-bar"></div>
    </div>

    <!-- ПОЛНОЭКРАННАЯ КАРТОЧКА ЮЗЕРА -->
    <div id="user-card-fullscreen" style="display:none;position:fixed;inset:0;z-index:980;background:#0f172a;flex-direction:column;width:100%;max-width:820px;margin:0 auto;padding-top:env(safe-area-inset-top);">
        <div style="background:#1e293b;border-bottom:1px solid #334155;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-shrink:0;">
            <button type="button" class="btn" style="background:#334155;" onclick="closeUserCardModal()">← Назад к списку</button>
            <strong id="uc-header-title" style="font-size:15px;color:#38bdf8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Карточка юзера</strong>
            <span id="uc-vip-badge" class="badge-visited">Старт</span>
        </div>
        <div id="uc-body" style="flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px;display:flex;flex-direction:column;gap:12px;"></div>
    </div>



    <div id="club-mod-pane" class="club-mod-pane">
        <div class="manual-reset-bar">
            <input type="text" id="manual-ban-id" placeholder="Вставьте clientId для бана..." style="font-size:13px;padding:8px 10px;">
            <button type="button" id="manual-ban-btn" class="btn" style="background:#dc2626;">🚫 Бан по ID</button>
            <button type="button" class="btn" style="background:#7f1d1d;border:1px solid #dc2626;" onclick="clearAllClubMsgs()">🗑️ Очистить чат</button>
        </div>

        <div id="club-banned-box" style="display:none;background:#1e293b;border:1px solid #475569;border-radius:12px;padding:10px;font-size:12.5px;"></div>
        <div id="club-mod-list" style="display:flex;flex-direction:column;gap:8px;">
            <div class="empty-state">Загрузка сообщений клуба...</div>
        </div>
    </div>

    <div id="vip-pane" class="tool-pane">
        <div class="tool-card">
            <div style="font-size:17px;font-weight:800;color:#34d399;">🎟️ Генератор VIP-кода на 60 дней</div>
            <div style="font-size:13.5px;color:#cbd5e1;line-height:1.5;">
                Создайте персональный одноразовый VIP-код. Код привязывается к устройству клиента при первой активации и открывает личный чат с наставником на 60 дней.
            </div>
            <button type="button" id="create-vip-code-action-btn" class="btn btn-green" style="padding:12px;font-size:14px;">
                ✨ Сгенерировать новый VIP-код
            </button>
            <div id="vip-code-result-box" style="display:none;background:#0f172a;border:1px solid #10b981;border-radius:12px;padding:12px;text-align:center;">
                <div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">Ваш новый код (скопирован в буфер):</div>
                <div id="vip-code-value" style="font-family:monospace;font-size:18px;font-weight:800;color:#fbbf24;letter-spacing:1px;"></div>
            </div>
        </div>
    </div>

    <div id="push-pane" class="tool-pane">
        <div class="tool-card">
            <div style="font-size:17px;font-weight:800;color:#fbbf24;">🔔 Push-уведомления наставника</div>
            <div style="font-size:13.5px;color:#cbd5e1;line-height:1.55;">
                Получайте мгновенные уведомления на экран телефона, когда участник задаёт новый вопрос в личном чате.
            </div>
            <div style="background:#0f172a;border:1px solid #334155;border-radius:10px;padding:10px 12px;font-size:12.5px;color:#94a3b8;line-height:1.5;">
                🍏 <strong>Для iPhone:</strong> Push-уведомления работают только с ярлыка на экране «Домой». Нажмите внизу Safari <strong>«Поделиться» → «На экран „Домой“»</strong>, откройте пульт с иконки и нажмите кнопку ниже.
            </div>
            <button type="button" id="enable-mentor-push-action-btn" class="btn btn-warn" style="padding:12px;font-size:14px;">
                🔔 Включить уведомления на этом устройстве
            </button>
            <div id="push-status-msg" style="font-size:13px;color:#34d399;text-align:center;"></div>
        </div>
    </div>

    <div id="clear-pane" class="tool-pane">
        <div class="tool-card" style="border-color:rgba(220,38,38,0.5);">
            <div style="font-size:17px;font-weight:800;color:#f87171;">🗑️ Очистка личных диалогов</div>
            <div style="font-size:13.5px;color:#cbd5e1;line-height:1.5;">
                Удаляет все тестовые и старые переписки из раздела «Личные чаты». Сами программы пользователей, база участников и активные VIP-коды останутся без изменений.
            </div>
            <button type="button" id="confirm-clear-chats-action-btn" class="btn" style="background:#dc2626;padding:12px;font-size:14px;">
                🗑️ Удалить все личные диалоги
            </button>
            <div id="clear-status-msg" style="font-size:13px;color:#34d399;text-align:center;"></div>
        </div>
    </div>
</div>
<script>
    const goalLabels = {
        'weight-loss': 'Снижение веса',
        'muscle-gain': 'Набор массы',
        'endurance': 'Выносливость',
        'health': 'Оздоровление'
    };

    let savedPass = localStorage.getItem('bt_mentor_pass') || '';
    let allChats = [];
    let selectedClientId = null;

    const loginBox = document.getElementById('login-box');
    const appBox = document.getElementById('app-box');
    const pultBurgerBtn = document.getElementById('pult-burger-btn');
    const pultRefreshBtn = document.getElementById('refresh-btn');
    const pultLeftDrawer = document.getElementById('pult-left-drawer');
    const pultDrawerBackdrop = document.getElementById('pult-drawer-backdrop');
    const layoutEl = document.getElementById('layout');
    const userListEl = document.getElementById('user-list');
    const searchInput = document.getElementById('search-input');

    function togglePultDrawer(open) {
        pultLeftDrawer?.classList.toggle('open', open);
        pultDrawerBackdrop?.classList.toggle('open', open);
    }
    pultBurgerBtn?.addEventListener('click', () => togglePultDrawer(true));
    document.getElementById('pult-drawer-close')?.addEventListener('click', () => togglePultDrawer(false));
    pultDrawerBackdrop?.addEventListener('click', () => togglePultDrawer(false));

    function esc(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function formatTime(ts) {
        if (!ts) return '';
        return new Date(ts).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    }

    function renderUserList() {
        const q = searchInput.value.trim().toLowerCase();
        const filtered = allChats.filter(c => {
            const name = String(c.userData?.name || 'Клиент').toLowerCase();
            return !q || name.includes(q);
        });

        if (filtered.length === 0) {
            userListEl.innerHTML = '<div class="empty-state">Диалогов не найдено</div>';
            return;
        }

        userListEl.innerHTML = filtered.map(c => {
            const u = c.userData || {};
            const lastMsg = c.messages?.at(-1);
            const isUnread = lastMsg && lastMsg.sender === 'client';
            const isActive = c.clientId === selectedClientId;
            const preview = lastMsg ? (lastMsg.sender === 'mentor' ? 'Вы: ' : '') + lastMsg.text : 'Нет сообщений';

            return `<div class="user-item ${isActive ? 'active' : ''}" onclick="selectClient('${esc(c.clientId)}')">
                <div style="min-width:0;flex:1;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                        <strong style="font-size:14px;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(u.name || 'Клиент')}</strong>
                        <span style="font-size:11px;color:#64748b;flex-shrink:0;">${formatTime(lastMsg?.time)}</span>
                    </div>
                    <div style="font-size:12px;color:#94a3b8;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(preview)}</div>
                </div>
                ${isUnread ? '<div class="unread-dot" title="Ждёт ответа"></div>' : ''}
            </div>`;
        }).join('');
    }

    function renderActiveChat() {
        const chatHeader = document.getElementById('chat-header');
        const messagesArea = document.getElementById('messages-area');
        const composer = document.getElementById('composer');

        const chat = allChats.find(c => c.clientId === selectedClientId);
        if (!chat) {
            chatHeader.style.display = 'none';
            composer.style.display = 'none';
            messagesArea.innerHTML = '<div class="empty-state">Выберите клиента слева, чтобы открыть переписку</div>';
            return;
        }

        chatHeader.style.display = 'flex';
        composer.style.display = 'flex';

        const u = chat.userData || {};
        document.getElementById('active-user-name').textContent = `${u.name || 'Клиент'} (${u.gender === 'female' ? 'Ж' : 'М'}, ${u.age || '?'} л.)`;
        document.getElementById('active-user-meta').textContent = `День ${chat.dayNumber || 1}/60 • ${u.weight || '?'} кг / ${u.height || '?'} см • ${goalLabels[u.goal] || u.goal || '—'}${u.additionalInfo ? ' • ' + u.additionalInfo : ''}`;

        const msgs = chat.messages || [];
        messagesArea.innerHTML = msgs.map(m => {
            const cls = m.sender === 'mentor' ? 'msg-mentor' : 'msg-client';
            return `<div class="${cls}">
                <div>${esc(m.text)}</div>
                <div class="msg-time">${formatTime(m.time)}</div>
            </div>`;
        }).join('');
        messagesArea.scrollTop = messagesArea.scrollHeight;
    }

    window.selectClient = function(clientId) {
        selectedClientId = clientId;
        layoutEl.classList.add('mobile-chat-open');
        renderUserList();
        renderActiveChat();
    };

    document.getElementById('back-btn').addEventListener('click', () => {
        layoutEl.classList.remove('mobile-chat-open');
    });

    async function loadChats() {
        try {
            const res = await fetch('/api/mentor/chats', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass })
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                alert(data.error || 'Неверный пароль');
                localStorage.removeItem('bt_mentor_pass');
                return;
            }
            localStorage.setItem('bt_mentor_pass', savedPass);
            loginBox.style.display = 'none';
            appBox.style.display = 'flex';
            if (pultBurgerBtn) pultBurgerBtn.style.display = 'inline-block';
            if (pultRefreshBtn) pultRefreshBtn.style.display = 'inline-block';

            allChats = (data.chats || []).sort((a, b) => {
                const lastA = a.messages?.at(-1)?.time || 0;
                const lastB = b.messages?.at(-1)?.time || 0;
                return lastB - lastA;
            });

            renderUserList();
            if (selectedClientId) renderActiveChat();
        } catch (e) {}
    }

    async function sendCurrentReply() {
        if (!selectedClientId) return;
        const inp = document.getElementById('reply-input');
        const replyText = inp.value.trim();
        if (!replyText) return;
        inp.value = '';

        const res = await fetch('/api/mentor/reply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: savedPass, clientId: selectedClientId, replyText })
        });
        const data = await res.json();
        if (data.success) await loadChats();
        else alert(data.error || 'Ошибка отправки');
    }

    document.getElementById('send-reply-btn').addEventListener('click', sendCurrentReply);
    document.getElementById('reply-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendCurrentReply();
        }
    });

    document.getElementById('login-btn').addEventListener('click', () => {
        savedPass = document.getElementById('mentor-pass').value.trim();
        if (savedPass) loadChats().then(() => setAdminTab('users'));
    });

    let activeAdminMode = 'users';
    let usersViewActive = false;
    let clubViewActive = false;
    let allUsersStats = [];

    const usersPane = document.getElementById('users-pane');
    const clubModPane = document.getElementById('club-mod-pane');
    const vipPane = document.getElementById('vip-pane');
    const pushPane = document.getElementById('push-pane');
    const clearPane = document.getElementById('clear-pane');

    function setAdminTab(mode) {
        togglePultDrawer(false);
        activeAdminMode = mode;
        usersViewActive = mode === 'users';
        clubViewActive = mode === 'club';

        layoutEl.style.display = mode === 'chats' ? 'flex' : 'none';
        usersPane.style.display = mode === 'users' ? 'flex' : 'none';
        clubModPane.style.display = mode === 'club' ? 'flex' : 'none';
        if (vipPane) vipPane.style.display = mode === 'vip' ? 'flex' : 'none';
        if (pushPane) pushPane.style.display = mode === 'push' ? 'flex' : 'none';
        if (clearPane) clearPane.style.display = mode === 'clear' ? 'flex' : 'none';

        const navMap = {
            chats: 'nav-chats-btn',
            users: 'toggle-users-tab-btn',
            club: 'toggle-club-tab-btn',
            vip: 'gen-vip-btn',
            push: 'mentor-push-btn',
            clear: 'clear-chats-btn'
        };
        Object.values(navMap).forEach((id) => document.getElementById(id)?.classList.remove('active-nav'));
        if (navMap[mode]) document.getElementById(navMap[mode])?.classList.add('active-nav');

        const titleMap = {
            chats: '💬 Личные чаты',
            users: '👥 Юзеры и статистика',
            club: '🤝 Клуб единомышленников',
            vip: '🎟️ Создать VIP-код',
            push: '🔔 Уведомления',
            clear: '🗑️ Очистить диалоги'
        };
        const titleEl = document.getElementById('pult-topbar-title');
        if (titleEl) titleEl.textContent = titleMap[mode] || '🏅 Пульт наставника';

        if (usersViewActive) loadUsersStats();
        if (clubViewActive) loadClubMod();
    }
    let expandedUserId = null;
    let usersCurrentPage = 1;
    const USERS_PER_PAGE = 15;

    window.toggleUserAccordion = function(clientId) {
        expandedUserId = (expandedUserId === clientId) ? null : clientId;
        renderUsersStatsTable();
    };

    window.goUsersPage = function(pageNum) {
        usersCurrentPage = pageNum;
        expandedUserId = null;
        renderUsersStatsTable();
        if (usersPane) usersPane.scrollTop = 0;
    };

    function renderUsersStatsTable() {
        const listEl = document.getElementById('users-accordion-list');
        const pagEl = document.getElementById('users-pagination');
        if (!listEl) return;

        const q = (document.getElementById('users-filter-input')?.value || '').trim().toLowerCase();
        const filtered = allUsersStats.filter(u => {
            if (!q) return true;
            return String(u.name || '').toLowerCase().includes(q) || String(u.clientId || '').toLowerCase().includes(q);
        });

        if (filtered.length === 0) {
            listEl.innerHTML = '<div class="empty-state">Участники не найдены</div>';
            if (pagEl) pagEl.innerHTML = '';
            return;
        }

        const totalPages = Math.max(1, Math.ceil(filtered.length / USERS_PER_PAGE));
        if (usersCurrentPage > totalPages) usersCurrentPage = totalPages;
        const startIdx = (usersCurrentPage - 1) * USERS_PER_PAGE;
        const pageSlice = filtered.slice(startIdx, startIdx + USERS_PER_PAGE);

        listEl.innerHTML = pageSlice.map(u => {
            const fullId = String(u.clientId || '');
            const safeFullId = esc(fullId);
            const shortId = esc(fullId.slice(0, 8));
            const isOpen = expandedUserId === fullId;
            const gText = u.gender === 'female' ? 'Ж' : (u.gender === 'male' ? 'М' : '—');
            const visitDateStr = (u.firstSeenAt || u.lastSeenAt)
                ? new Date(u.firstSeenAt || u.lastSeenAt).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                : '—';
            const regDateStr = u.cycleStart
                ? new Date(u.cycleStart).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                : 'Ещё не получал';
            const dayStr = u.dayNumber ? `День ${u.dayNumber} из 60` : '—';
            const locStr = esc(u.location || '—');
            const sourceStr = esc(u.entrySource || 'Прямой заход');
            const deviceAppStr = esc(u.deviceApp || '—');

            let statusHtml = '<span class="badge-visited">Визит</span>';
            if (u.isBanned) statusHtml = '<span class="badge-banned">Забанен</span>';
            else if (u.hasProgram) statusHtml = '<span class="badge-active">Активен</span>';

            const banBtnHtml = u.isBanned
                ? `<button type="button" class="btn btn-green" onclick="banUserById('${safeFullId}', true)">✅ Разбанить</button>`
                : `<button type="button" class="btn" style="background:#7f1d1d;" onclick="banUserById('${safeFullId}', false)">🚫 Забанить навсегда</button>`;
            return `<div class="acc-swipe-wrap" data-swipe-id="${safeFullId}">
                <div class="acc-swipe-del" onclick="deleteUserById('${safeFullId}')">🗑️ Удалить</div>
                <div class="acc-item ${isOpen ? 'open' : ''}">
                                <div class="acc-head" onclick="openUserCardModal('${safeFullId}')">

                    <div class="acc-head-left">
                        <span style="font-size:12px;color:#94a3b8;">${isOpen ? '▼' : '▶'}</span>
                        <span class="acc-name">${esc(u.name || 'Без имени')}</span>
                        <span class="acc-id">#${shortId}</span>
                    </div>
                    ${statusHtml}
                </div>
                <div class="acc-body">
                    <div class="acc-grid">
                        <div class="acc-cell"><strong>Вход (дата/время):</strong><br>${visitDateStr}</div>
                        <div class="acc-cell"><strong>Откуда:</strong><br>${locStr}</div>
                        <div class="acc-cell"><strong>Источник перехода:</strong><br>${sourceStr}</div>
                        <div class="acc-cell"><strong>Устройство / Приложение:</strong><br>${deviceAppStr}</div>
                        <div class="acc-cell"><strong>Получил план:</strong><br>${regDateStr}</div>
                        <div class="acc-cell"><strong>Прогресс:</strong><br>${dayStr}</div>
                        <div class="acc-cell"><strong>Пол / Возраст:</strong><br>${gText} / ${esc(u.age)}</div>
                        <div class="acc-cell"><strong>Цель:</strong><br>${esc(goalLabels[u.goal] || u.goal || '—')}</div>
                    </div>


                    <div style="font-size:11.5px;color:#94a3b8;word-break:break-all;cursor:pointer;text-align:center;" onclick="navigator.clipboard?.writeText('${safeFullId}')">
                        <strong>Полный ID (нажми для копии):</strong> <span style="font-family:monospace;color:#38bdf8;">${safeFullId}</span>
                    </div>
                    <div class="acc-actions">
                        ${u.hasProgram ? `<button type="button" class="btn btn-green" onclick="startDirectChat('${safeFullId}')">💬 Написать лично</button>` : ''}
                        <button type="button" class="btn btn-warn" onclick="resetUserById('${safeFullId}')">🔄 Сбросить</button>
                        ${banBtnHtml}
                        <button type="button" class="btn" style="background:#dc2626;" onclick="deleteUserById('${safeFullId}')">🗑️ Удалить</button>
                    </div>


                </div>
            </div></div>`;
        }).join('');
        bindUserSwipeHandlers();


        if (pagEl) {
            if (totalPages <= 1) {
                pagEl.innerHTML = '';
            } else {
                let btns = '';
                for (let p = 1; p <= totalPages; p++) {
                    btns += `<button type="button" class="page-btn ${p === usersCurrentPage ? 'active' : ''}" onclick="goUsersPage(${p})">${p}</button>`;
                }
                pagEl.innerHTML = btns;
            }
        }
    }

    async function loadUsersStats() {
        try {
            const res = await fetch('/api/mentor/' + 'users-stats', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass })
            });
            const data = await res.json();
            if (!res.ok || !data.success) return;
            document.getElementById('stat-total-visited').textContent = data.summary?.totalVisited ?? 0;
            document.getElementById('stat-with-program').textContent = data.summary?.withProgram ?? 0;
            document.getElementById('stat-active-today').textContent = data.summary?.activeToday ?? 0;
            allUsersStats = data.users || [];
            renderUsersStatsTable();
        } catch (e) {}
    }

       window.startDirectChat = function(clientId) {
        const cleanId = String(clientId || '').trim();
        if (!cleanId) return;
        const user = allUsersStats.find(u => u.clientId === cleanId) || {};
        let existingChat = allChats.find(c => c.clientId === cleanId);
        if (!existingChat) {
            existingChat = {
                clientId: cleanId,
                userData: {
                    name: user.name || 'Участник',
                    gender: user.gender || 'male',
                    age: user.age || '',
                    weight: user.weight || '',
                    height: user.height || '',
                    goal: user.goal || ''
                },
                dayNumber: user.dayNumber || 1,
                messages: []
            };
            allChats.unshift(existingChat);
        }
        selectedClientId = cleanId;
        setAdminTab('chats');
        layoutEl.classList.add('mobile-chat-open');
        renderUserList();
        renderActiveChat();
        setTimeout(() => document.getElementById('reply-input')?.focus(), 80);
    };

    window.resetUserById = async function(clientId) {

        const cleanId = String(clientId || '').trim();
        if (!cleanId) return;
        if (!confirm(`Сбросить программы и лимиты пользователя ${cleanId.slice(0, 8)}...?`)) return;
        try {
            const res = await fetch('/api/mentor/' + 'reset-user', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass, clientId: cleanId })
            });
            const data = await res.json();
            if (data.success) {
                alert('✅ Пользователь сброшен!');
                await loadUsersStats();
            } else {
                alert(data.error || 'Ошибка сброса');
            }
        } catch (e) {
            alert('Ошибка сети');
        }
    };

    window.banUserById = async function(clientId, unban) {
        const cleanId = String(clientId || '').trim();
        if (!cleanId) return;
        const msg = unban
            ? `Разбанить пользователя ${cleanId.slice(0, 8)}... и вернуть ему доступ к сайту и клубу?`
            : `Забанить пользователя ${cleanId.slice(0, 8)}... навсегда (закрыть генерацию программ, клуб и чаты)?`;
        if (!confirm(msg)) return;
        try {
            const res = await fetch('/api/mentor/' + 'ban-user', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass, clientId: cleanId, unban: Boolean(unban) })
            });
            const data = await res.json();
            if (data.success) {
                alert(unban ? '✅ Пользователь разбанен.' : '🚫 Пользователь забанен навсегда.');
                await loadUsersStats();
            } else {
                alert(data.error || 'Ошибка');
            }
               } catch (e) {
            alert('Ошибка сети');
        }
    };

    window.deleteUserById = async function(clientId) {
        const cleanId = String(clientId || '').trim();
        if (!cleanId) return;
        if (!confirm(`Удалить пользователя ${cleanId.slice(0, 8)}... из списка и базы навсегда?`)) return;
        try {
            const res = await fetch('/api/mentor/' + 'delete-user', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass, clientId: cleanId })
            });
            const data = await res.json();
            if (data.success) {
                await loadUsersStats();
            } else {
                alert(data.error || 'Ошибка удаления');
            }
        } catch (e) {
            alert('Ошибка сети');
        }
    };

    function bindUserSwipeHandlers() {
        document.querySelectorAll('.acc-swipe-wrap').forEach((wrap) => {
            const card = wrap.querySelector('.acc-item');
            const cid = wrap.dataset.swipeId;
            if (!card || !cid) return;
            let startX = 0, currentX = 0, swiping = false;

            card.addEventListener('touchstart', (e) => {
                if (!e.touches || !e.touches[0]) return;
                startX = e.touches[0].clientX;
                currentX = startX;
                swiping = true;
                card.style.transition = 'none';
            }, { passive: true });

            card.addEventListener('touchmove', (e) => {
                if (!swiping || !e.touches || !e.touches[0]) return;
                currentX = e.touches[0].clientX;
                const dx = currentX - startX;
                if (dx < 0) {
                    card.style.transform = `translateX(${Math.max(-110, dx)}px)`;
                }
            }, { passive: true });

            card.addEventListener('touchend', () => {
                if (!swiping) return;
                swiping = false;
                card.style.transition = 'transform 0.2s ease';
                const dx = currentX - startX;
                if (dx < -75) {
                    card.style.transform = 'translateX(-92px)';
                } else {
                    card.style.transform = 'translateX(0)';
                }
            });
        });
    }


    async function loadClubMod() {

        try {
            const res = await fetch('/api/mentor/' + 'club-messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass })
            });
            const data = await res.json();
            if (!res.ok || !data.success) return;

            const bannedBox = document.getElementById('club-banned-box');
            const bannedIds = data.bannedIds || [];
            if (bannedBox) {
                if (bannedIds.length === 0) {
                    bannedBox.style.display = 'none';
                } else {
                    bannedBox.style.display = 'block';
                    bannedBox.innerHTML = `<div style="font-weight:700;color:#fca5a5;margin-bottom:6px;">🚫 Заблокированы в клубе (${bannedIds.length}):</div>` +
                        bannedIds.map(bid => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0;border-top:1px solid #334155;">
                            <span style="font-family:monospace;color:#cbd5e1;">${esc(bid)}</span>
                            <button type="button" class="btn btn-green" style="padding:3px 8px;font-size:11px;" onclick="toggleClubBan('${esc(bid)}', true)">✅ Разбанить</button>
                        </div>`).join('');
                }
            }

            const listEl = document.getElementById('club-mod-list');
            const msgs = (data.messages || []).slice().reverse();
            if (!listEl) return;
            if (msgs.length === 0) {
                listEl.innerHTML = '<div class="empty-state">В общем чате клуба пока нет сообщений</div>';
                return;
            }

            listEl.innerHTML = msgs.map(m => {
                const fullCid = esc(m.clientId || '');
                const shortCid = fullCid.slice(0, 8);
                return `<div class="club-mod-card">
                    <div class="club-mod-head">
                        <span><strong style="color:#38bdf8;">${esc(m.authorName || 'Участник')}</strong> • День ${Number(m.dayNumber) || 1}/60 • <span title="${fullCid}" style="font-family:monospace;cursor:pointer;" onclick="navigator.clipboard?.writeText('${fullCid}')">ID: ${shortCid}</span></span>
                        <span>${formatTime(m.time)}</span>
                    </div>
                    <div style="font-size:14px;color:#f8fafc;line-height:1.45;word-break:break-word;">${esc(m.text)}</div>
                    <div class="club-mod-actions">
                        <button type="button" class="btn" style="background:#475569;padding:4px 9px;font-size:11.5px;" onclick="deleteClubMsg('${esc(m.id)}')">🗑️ Удалить</button>
                        <button type="button" class="btn" style="background:#dc2626;padding:4px 9px;font-size:11.5px;" onclick="toggleClubBan('${fullCid}', false)">🚫 Бан</button>
                    </div>
                </div>`;
            }).join('');
        } catch (e) {}
    }
    window.clearAllClubMsgs = async function() {
        if (!confirm('Очистить и удалить ВСЕ сообщения из общего чата «Клуб единомышленников»?')) return;
        try {
            const res = await fetch('/api/mentor/' + 'club-delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass, clearAll: true })
            });
            const data = await res.json();
            if (data.success) await loadClubMod();
        } catch (e) {}
    };

    window.deleteClubMsg = async function(msgId) {
        if (!confirm('Удалить это сообщение из общего чата?')) return;

        try {
            const res = await fetch('/api/mentor/' + 'club-delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass, msgId })
            });
            const data = await res.json();
            if (data.success) await loadClubMod();
        } catch (e) {}
    };

    window.toggleClubBan = async function(clientId, unban) {
        const cleanId = String(clientId || '').trim();
        if (!cleanId) return alert('Укажите clientId');
        const q = unban
            ? `Разбанить пользователя ${cleanId.slice(0, 8)}...?`
            : `Забанить пользователя ${cleanId.slice(0, 8)}... и удалить все его сообщения из клуба?`;
        if (!confirm(q)) return;

        try {
            const res = await fetch('/api/mentor/' + 'club-ban', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass, clientId: cleanId, unban: Boolean(unban) })
            });
            const data = await res.json();
            if (data.success) await loadClubMod();
        } catch (e) {}
    };

    document.getElementById('back-to-cabinet-btn')?.addEventListener('click', () => {
        if (savedPass) localStorage.setItem('bt_papa_key', savedPass);
        localStorage.removeItem('bt_admin_test_mode');
        window.location.href = '/';
    });

    document.getElementById('nav-chats-btn')?.addEventListener('click', () => setAdminTab('chats'));
    document.getElementById('toggle-users-tab-btn')?.addEventListener('click', () => setAdminTab('users'));
    document.getElementById('toggle-club-tab-btn')?.addEventListener('click', () => setAdminTab('club'));
    document.getElementById('gen-vip-btn')?.addEventListener('click', () => setAdminTab('vip'));
    document.getElementById('mentor-push-btn')?.addEventListener('click', () => setAdminTab('push'));
    document.getElementById('clear-chats-btn')?.addEventListener('click', () => setAdminTab('clear'));

    document.getElementById('manual-ban-btn')?.addEventListener('click', () => {
        const val = document.getElementById('manual-ban-id')?.value.trim() || '';
        window.toggleClubBan(val, false);
    });

    document.getElementById('users-filter-input')?.addEventListener('input', () => {
        usersCurrentPage = 1;
        expandedUserId = null;
        renderUsersStatsTable();
    });


    document.getElementById('refresh-btn')?.addEventListener('click', async function() {
        this.classList.add('spinning');
        setTimeout(() => this.classList.remove('spinning'), 400);
        await loadChats();
        if (usersViewActive) await loadUsersStats();
        if (clubViewActive) await loadClubMod();
    });


    searchInput.addEventListener('input', renderUserList);

    document.getElementById('enable-mentor-push-action-btn')?.addEventListener('click', async () => {
        const msgEl = document.getElementById('push-status-msg');
        try {
            if (typeof Notification === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
                if (msgEl) {
                    msgEl.style.color = '#fbbf24';
                    msgEl.textContent = '⚠️ На iPhone добавьте пульт на экран «Домой» через меню Safari «Поделиться» и откройте с ярлыка.';
                }
                return;
            }
            const perm = await Notification.requestPermission();
            if (perm !== 'granted') {
                if (msgEl) { msgEl.style.color = '#f87171'; msgEl.textContent = 'Разрешите уведомления в настройках браузера.'; }
                return;
            }
            const reg = await navigator.serviceWorker.register('/sw.js');
            await navigator.serviceWorker.ready;
            const keyRes = await fetch('/api/' + 'vapid-public-key');
            const { publicKey } = await keyRes.json();
            const padding = '='.repeat((4 - publicKey.length % 4) % 4);
            const raw = atob((publicKey + padding).replace(/-/g, '+').replace(/_/g, '/'));
            const keyArr = Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
            const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyArr });
            const res = await fetch('/api/mentor/' + 'subscribe-push', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass, subscription: sub })
            });
            const data = await res.json();
            if (msgEl) {
                msgEl.style.color = data.success ? '#34d399' : '#f87171';
                msgEl.textContent = data.success ? '✅ Уведомления наставника успешно включены!' : 'Ошибка подписки';
            }
        } catch (e) {
            if (msgEl) { msgEl.style.color = '#f87171'; msgEl.textContent = 'Ошибка: ' + e.message; }
        }
    });

    document.getElementById('create-vip-code-action-btn')?.addEventListener('click', async () => {
        const res = await fetch('/api/mentor/' + 'create-vip-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: savedPass })
        });
        const data = await res.json();
        if (data.success) {
            try { await navigator.clipboard.writeText(data.code); } catch (e) {}
            const box = document.getElementById('vip-code-result-box');
            const valEl = document.getElementById('vip-code-value');
            if (valEl) valEl.textContent = data.code;
            if (box) box.style.display = 'block';
        } else {
            alert(data.error || 'Ошибка');
        }
    });

    document.getElementById('confirm-clear-chats-action-btn')?.addEventListener('click', async () => {
        if (!confirm('Удалить ВСЕ личные диалоги из пульта? Программы и VIP-доступы пользователей сохранятся.')) return;
        const res = await fetch('/api/mentor/' + 'clear-chats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: savedPass })
        });
        const data = await res.json();
        const msgEl = document.getElementById('clear-status-msg');
        if (data.success) {
            selectedClientId = null;
            allChats = [];
            if (layoutEl) layoutEl.classList.remove('mobile-chat-open');
            renderUserList();
            renderActiveChat();
            if (msgEl) { msgEl.style.color = '#34d399'; msgEl.textContent = '✅ Все личные диалоги удалены!'; }
        } else if (msgEl) {
            msgEl.style.color = '#f87171';
            msgEl.textContent = data.error || 'Ошибка очистки';
        }
    });

    function connectChatStream() {
        const es = new EventSource('/api/' + 'chat-stream');
        es.onmessage = (ev) => {
            if (!savedPass || appBox.style.display !== 'flex') return;
            let payload = {};
            try { payload = JSON.parse(ev.data || '{}'); } catch (e) {}
            if (payload.type === 'club_update') {
                if (clubViewActive) loadClubMod();
                return;
            }
            if (payload.type === 'users_update') {
                if (usersViewActive) loadUsersStats();
                return;
            }
            loadChats();

        };
        es.onerror = () => {
            es.close();
            setTimeout(connectChatStream, 1500);
        };
    }
    connectChatStream();

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && savedPass && appBox.style.display === 'flex') {
            loadChats();
        }
    });

    let currentCardUserId = null;

    window.closeUserCardModal = function() {
        currentCardUserId = null;
        const el = document.getElementById('user-card-fullscreen');
        if (el) el.style.display = 'none';
    };

    window.openUserCardModal = async function(clientId) {
        const cleanId = String(clientId || '').trim();
        const u = allUsersStats.find(item => item.clientId === cleanId);
        if (!u) return;
        currentCardUserId = cleanId;

        const screen = document.getElementById('user-card-fullscreen');
        const titleEl = document.getElementById('uc-header-title');
        const badgeEl = document.getElementById('uc-vip-badge');
        const bodyEl = document.getElementById('uc-body');
        if (!screen || !bodyEl) return;

        const gText = u.gender === 'female' ? 'Ж' : (u.gender === 'male' ? 'М' : '—');
        const visitDateStr = (u.firstSeenAt || u.lastSeenAt)
            ? new Date(u.firstSeenAt || u.lastSeenAt).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
            : '—';
        const regDateStr = u.cycleStart
            ? new Date(u.cycleStart).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
            : 'Ещё не получал';
        const dayStr = u.dayNumber ? `День ${u.dayNumber} из 60` : '—';

        if (titleEl) titleEl.textContent = `${u.name || 'Без имени'} (#${cleanId.slice(0, 8)})`;
        if (badgeEl) {
            badgeEl.className = u.isVip ? 'badge-active' : 'badge-visited';
            badgeEl.textContent = u.isVip ? '👑 VIP 60 дней' : 'Бесплатный старт';
        }

        const vipBtnHtml = u.isVip
            ? `<button type="button" class="btn btn-warn" onclick="toggleUserVip60('${esc(cleanId)}', true)">🔒 Закрыть VIP (вернуть тест 3 дня)</button>`
            : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <button type="button" class="btn" style="background:#0284c7;padding:10px;" onclick="toggleUserVip60('${esc(cleanId)}', false, 'Тариф Наставник')">🟢 VIP Наставник</button>
                <button type="button" class="btn btn-green" style="padding:10px;" onclick="toggleUserVip60('${esc(cleanId)}', false, 'VIP Максимум')">👑 VIP Максимум</button>
              </div>`;


        const banBtnHtml = u.isBanned
            ? `<button type="button" class="btn btn-green" onclick="banUserById('${esc(cleanId)}', true); closeUserCardModal();">✅ Разбанить</button>`
            : `<button type="button" class="btn" style="background:#7f1d1d;" onclick="banUserById('${esc(cleanId)}', false); closeUserCardModal();">🚫 Забанить</button>`;

        bodyEl.innerHTML = `
            <div style="background:#1e293b;border:1px solid #334155;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px;">
                <div style="font-weight:800;font-size:15px;color:#38bdf8;">📋 Профиль и статус участника</div>
                <div class="acc-grid">
                    <div class="acc-cell"><strong>Вход (дата/время):</strong><br>${visitDateStr}</div>
                    <div class="acc-cell"><strong>Откуда:</strong><br>${esc(u.location || '—')}</div>
                    <div class="acc-cell"><strong>Источник:</strong><br>${esc(u.entrySource || 'Прямой заход')}</div>
                    <div class="acc-cell"><strong>Устройство:</strong><br>${esc(u.deviceApp || '—')}</div>
                    <div class="acc-cell"><strong>Получил план:</strong><br>${regDateStr}</div>
                    <div class="acc-cell"><strong>Прогресс:</strong><br>${dayStr}</div>
                    <div class="acc-cell"><strong>Пол / Возраст:</strong><br>${gText} / ${esc(u.age)}</div>
                    <div class="acc-cell"><strong>Цель:</strong><br>${esc(goalLabels[u.goal] || u.goal || '—')}</div>
                </div>
                <div style="font-size:11.5px;color:#94a3b8;word-break:break-all;text-align:center;" onclick="navigator.clipboard?.writeText('${esc(cleanId)}')">
                    ID: <span style="font-family:monospace;color:#38bdf8;">${esc(cleanId)}</span>
                </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr;gap:8px;">
                ${vipBtnHtml}
                ${u.hasProgram ? `<button type="button" class="btn" style="background:#0284c7;padding:11px;" onclick="closeUserCardModal(); startDirectChat('${esc(cleanId)}')">💬 Открыть личный чат с юзером</button>` : ''}
                ${u.hasProgram ? `<button type="button" class="btn" style="background:#3730a3;padding:11px;" onclick="loadUserPlanInCard('${esc(cleanId)}')">📖 Посмотреть программу и режим юзера</button>` : ''}
            </div>

            <div id="uc-plan-viewer" style="display:none;background:#1e293b;border:1px solid #38bdf8;border-radius:14px;padding:14px;font-size:13.5px;line-height:1.55;white-space:pre-wrap;color:#f1f5f9;"></div>

            <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:8px;margin-top:auto;padding-top:10px;border-top:1px solid #334155;">
                <button type="button" class="btn btn-warn" onclick="resetUserById('${esc(cleanId)}'); closeUserCardModal();">🔄 Сбросить</button>
                ${banBtnHtml}
                <button type="button" class="btn" style="background:#dc2626;" onclick="deleteUserById('${esc(cleanId)}'); closeUserCardModal();">🗑️ Удалить</button>
            </div>
        `;

        screen.style.display = 'flex';
    };

    window.toggleUserVip60 = async function(clientId, revoke, planTitle = 'VIP Максимум') {
        try {
            const res = await fetch('/api/mentor/grant-vip', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass, clientId, revoke: Boolean(revoke), planTitle })
            });

            const data = await res.json();
            if (data.success) {
                alert(revoke ? '🔒 VIP-доступ закрыт.' : '🔓 Полный цикл на 60 дней разблокирован для этого участника!');
                await loadUsersStats();
                openUserCardModal(clientId);
            } else {
                alert(data.error || 'Ошибка');
            }
        } catch (e) {
            alert('Ошибка сети');
        }
    };

    let cachedCardPlanData = null;

    window.renderCardPlanSection = async function(section, subIndex = 1) {
        if (!cachedCardPlanData) return;
        const bodyBox = document.getElementById('uc-sec-content');
        const subBar = document.getElementById('uc-sec-subbar');
        if (!bodyBox || !subBar) return;

        ['fitness', 'diet', 'rest'].forEach(s => {
            const b = document.getElementById('uc-tab-' + s);
            if (b) b.style.background = (s === section) ? '#0284c7' : '#334155';
        });

        if (section === 'rest') {
            subBar.style.display = 'none';
            bodyBox.textContent = cachedCardPlanData.plans?.energy || 'Раздел «Отдых и режим» ещё не сформирован.';
            return;
        }

        if (section === 'fitness') {
            subBar.style.display = 'flex';
            subBar.innerHTML = [1, 2, 3].map(st => {
                const lbl = st === 1 ? 'Этап 1 (Нед. 1–3)' : (st === 2 ? 'Этап 2 (Нед. 4–6)' : 'Этап 3 (Нед. 7–9)');
                const active = Number(subIndex) === st;
                return `<button type="button" class="btn" style="flex:1;background:${active ? '#10b981' : '#0f172a'};border:1px solid #475569;font-size:12px;" onclick="renderCardPlanSection('fitness', ${st})">${lbl}</button>`;
            }).join('');

            const existing = cachedCardPlanData.trainingStages?.[String(subIndex)] || (subIndex === 1 ? cachedCardPlanData.plans?.trainer : '');
            if (existing) {
                bodyBox.textContent = existing;
                return;
            }
            bodyBox.textContent = `⏳ Формируем Этап ${subIndex} тренировок для участника...`;
            try {
                const res = await fetch('/api/training-stage', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-mentor-key': savedPass },
                    body: JSON.stringify({ userData: cachedCardPlanData.profile, stageNumber: subIndex })
                });
                const d = await res.json();
                if (d.success && d.trainerText) {
                    cachedCardPlanData.trainingStages[String(subIndex)] = d.trainerText;
                    bodyBox.textContent = d.trainerText;
                } else {
                    bodyBox.textContent = d.error || 'Не удалось загрузить этап.';
                }
            } catch (e) {
                bodyBox.textContent = 'Ошибка сети при загрузке этапа.';
            }
            return;
        }

        if (section === 'diet') {
            subBar.style.display = 'flex';
            subBar.innerHTML = Array.from({ length: 9 }, (_, i) => i + 1).map(wk => {
                const active = Number(subIndex) === wk;
                return `<button type="button" class="btn" style="padding:6px 9px;background:${active ? '#10b981' : '#0f172a'};border:1px solid #475569;font-size:12px;" onclick="renderCardPlanSection('diet', ${wk})">Нед. ${wk}</button>`;
            }).join('');

            const existing = cachedCardPlanData.weeklyDiets?.[String(subIndex)] || (subIndex === 1 ? cachedCardPlanData.plans?.diet : '');
            if (existing) {
                bodyBox.textContent = existing;
                return;
            }
            bodyBox.textContent = `⏳ Формируем меню на Неделю ${subIndex} из 9 для участника...`;
            try {
                const res = await fetch('/api/diet-week', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-mentor-key': savedPass },
                    body: JSON.stringify({ userData: cachedCardPlanData.profile, weekNumber: subIndex })
                });
                const d = await res.json();
                if (d.success && d.dietText) {
                    cachedCardPlanData.weeklyDiets[String(subIndex)] = d.dietText;
                    bodyBox.textContent = d.dietText;
                } else {
                    bodyBox.textContent = d.error || 'Не удалось загрузить неделю.';
                }
            } catch (e) {
                bodyBox.textContent = 'Ошибка сети при загрузке недели.';
            }
        }
    };

       window.collapseUserPlanInCard = function() {
        const viewer = document.getElementById('uc-plan-viewer');
        if (viewer) viewer.style.display = 'none';
        const body = document.getElementById('uc-body');
        if (body) body.scrollTop = 0;
    };

    window.clearSingleChat = async function() {
        if (!selectedClientId) return;
        if (!confirm('Очистить и удалить переписку с этим участником?')) return;
        try {
            const res = await fetch('/api/mentor/clear-chats', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass, clientId: selectedClientId })
            });
            const data = await res.json();
            if (data.success) {
                selectedClientId = null;
                layoutEl.classList.remove('mobile-chat-open');
                await loadChats();
                renderActiveChat();
            }
        } catch (e) {}
    };

    window.loadUserPlanInCard = async function(clientId) {

        const viewer = document.getElementById('uc-plan-viewer');
        if (!viewer) return;
        viewer.style.display = 'block';
        viewer.style.whiteSpace = 'normal';
        viewer.innerHTML = '⏳ Загружаем весь 60-дневный цикл участника...';
        try {
            const res = await fetch('/api/mentor/user-plan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: savedPass, clientId })
            });
            const data = await res.json();
            if (!data.success) {
                viewer.textContent = data.error || 'Не удалось загрузить программу';
                return;
            }
            cachedCardPlanData = data;
            const curWeek = Math.min(9, Math.max(1, Math.ceil((data.dayNumber || 1) / 7)));
            const curStage = curWeek <= 3 ? 1 : (curWeek <= 6 ? 2 : 3);

            viewer.innerHTML = `
                <div style="position:sticky;top:-14px;z-index:10;background:#1e293b;padding:8px 0;margin:-8px 0 8px;border-bottom:1px solid #334155;">
                    <div style="display:flex;justify-content:flex-end;margin-bottom:6px;">
                        <button type="button" class="btn" style="background:#334155;border:1px solid #64748b;padding:5px 12px;font-size:12px;" onclick="collapseUserPlanInCard()">▲ Свернуть</button>
                    </div>
                    <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:6px;margin-bottom:6px;">
                        <button type="button" id="uc-tab-fitness" class="btn" style="padding:9px 6px;" onclick="renderCardPlanSection('fitness', ${curStage})">🏋️ Фитнес</button>
                        <button type="button" id="uc-tab-diet" class="btn" style="padding:9px 6px;" onclick="renderCardPlanSection('diet', ${curWeek})">🥗 Диета</button>
                        <button type="button" id="uc-tab-rest" class="btn" style="padding:9px 6px;" onclick="renderCardPlanSection('rest', 1)">⚡ Отдых</button>
                    </div>
                    <div id="uc-sec-subbar" style="display:flex;flex-wrap:wrap;gap:5px;"></div>
                </div>
                <div id="uc-sec-content" style="white-space:pre-wrap;line-height:1.55;font-size:13.5px;color:#f1f5f9;"></div>
            `;

            renderCardPlanSection('fitness', curStage);
        } catch (e) {
            viewer.textContent = 'Ошибка сети при загрузке программы';
        }
    };


    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.addEventListener('message', (ev) => {
            if (ev.data?.type === 'OPEN_PUSH_URL' && ev.data?.url) {
                const u = new URL(ev.data.url, window.location.origin);
                const chatCid = u.searchParams.get('openChat');
                const userCid = u.searchParams.get('openUser');
                if (chatCid) {
                    loadChats().then(() => {
                        selectedClientId = chatCid;
                        setAdminTab('chats');
                        layoutEl.classList.add('mobile-chat-open');
                        renderUserList();
                        renderActiveChat();
                    });
                } else if (userCid) {
                    setAdminTab('users');
                    loadUsersStats().then(() => openUserCardModal(userCid));
                }
            }
        });
    }

    if (!savedPass && localStorage.getItem('bt_papa_key')) {

        savedPass = localStorage.getItem('bt_papa_key');
    }

    if (savedPass) {
        const params = new URLSearchParams(window.location.search);
        const openChatCid = params.get('openChat');
        const openUserCid = params.get('openUser');
        if (openUserCid) {
            const cleanUrl = new URL(window.location.href);
            cleanUrl.searchParams.delete('openUser');
            window.history.replaceState({}, '', cleanUrl.toString());
            loadChats().then(() => {
                setAdminTab('users');
                loadUsersStats().then(() => openUserCardModal(openUserCid));
            });
        } else


        loadChats().then(() => {
            if (openChatCid) {
                const cleanUrl = new URL(window.location.href);
                cleanUrl.searchParams.delete('openChat');
                window.history.replaceState({}, '', cleanUrl.toString());
                selectedClientId = openChatCid;
                setAdminTab('chats');
                layoutEl.classList.add('mobile-chat-open');
                renderUserList();
                renderActiveChat();
            } else {
                setAdminTab('users');
            }
        });
    }
</script>

</body>
</html>
