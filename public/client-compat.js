'use strict';

(function () {
    const byId = (id) => document.getElementById(id);

    function openModal(id) {
        const modal = byId(id);
        if (!modal) return false;
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        return true;
    }

    function closeModal(modal) {
        if (!modal) return;
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }

    function buildGymSearchQuery() {
        const city = byId('gym-city-input')?.value?.trim() || 'Москва';
        const goal = byId('test-goal')?.value || '';
        const additionalInfo = byId('test-info')?.value || '';
        let specialization = 'фитнес клуб тренажерный зал';

        if (/(грыж|спин|позвоноч|сустав|колен|травм|реабилит)/i.test(additionalInfo)) {
            specialization = 'фитнес клуб бассейн ЛФК реабилитация';
        } else if (goal === 'endurance') {
            specialization = 'фитнес клуб кардио бассейн единоборства';
        } else if (goal === 'muscle-gain') {
            specialization = 'тренажерный зал силовые тренажеры';
        }
        return specialization + ' ' + city;
    }

    function openMap(url) {
        // Do not pass the noopener feature string: some browsers then return null
        // even when the new tab opened, which would trigger a duplicate navigation.
        const opened = window.open(url, '_blank');
        if (opened) opened.opener = null;
        else window.location.assign(url);
    }

    document.addEventListener('click', (event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;

        if (target.closest('#open-gym-finder-btn')) {
            openModal('gym-finder-modal');
            return;
        }
        if (target.closest('#gym-finder-close')) {
            closeModal(byId('gym-finder-modal'));
            return;
        }
        const closeButton = target.closest('.modal-close');
        if (closeButton) {
            closeModal(closeButton.closest('.modal'));
            return;
        }
        const backdrop = target.closest('.modal');
        if (backdrop && target === backdrop) closeModal(backdrop);

        if (target.closest('#gym-search-yandex')) {
            const url = 'https://yandex.ru/maps/?text=' + encodeURIComponent(buildGymSearchQuery());
            closeModal(byId('gym-finder-modal'));
            openMap(url);
            return;
        }
        if (target.closest('#gym-search-2gis')) {
            const url = 'https://2gis.ru/search/' + encodeURIComponent(buildGymSearchQuery());
            closeModal(byId('gym-finder-modal'));
            openMap(url);
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') document.querySelectorAll('.modal.open').forEach(closeModal);
    });
})();
