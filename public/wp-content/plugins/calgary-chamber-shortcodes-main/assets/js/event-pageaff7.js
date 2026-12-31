/**
 * Sticky event sidebar (Tickets + Sponsors) on wide screens, but only when it
 * fits below the fixed site header. A taller sidebar would hide its own bottom,
 * so it scrolls with the page instead. CSS can't compare an element's height to
 * the viewport, hence the script.
 *
 * @package Calgary_Chamber
 */

(function () {
	'use strict';

	var aside = document.querySelector('.cc-event-aside');
	if (!aside) {
		return;
	}

	var wide = window.matchMedia('(min-width: 1025px)');

	function update() {
		var top = parseFloat(getComputedStyle(aside).getPropertyValue('--cc-sticky-top')) || 0;
		var fits = aside.offsetHeight + top + 24 <= window.innerHeight;
		aside.classList.toggle('is-sticky', wide.matches && fits);
	}

	update();
	window.addEventListener('resize', update);
	if (window.ResizeObserver) {
		new ResizeObserver(update).observe(aside);
	}
})();
