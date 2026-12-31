console.log('tribe-custom.js loaded');

function addCustomStatusFields() {
    document.querySelectorAll('.tribe-events-pro-event').forEach(function(el) {
        const status = el.getAttribute('data-status');
        if (status && !el.querySelector('.event-status')) {
            const div = document.createElement('div');
            div.className = 'event-status';
            div.textContent = status;
            el.appendChild(div);
        }
    });
}

document.addEventListener('DOMContentLoaded', addCustomStatusFields);

document.addEventListener('tribe_events_views_ajax_success', function() {
    addCustomStatusFields();
});
