jQuery(window).on('elementor/frontend/init', function () {
    elementorFrontend.hooks.addAction('frontend/element_ready/chamber_marquee.default', function ($scope) {

        var wrapper = $scope.find('.chamber-marquee-widget')[0];
        if (!wrapper) return;

        var mode = wrapper.dataset.mode;
        if (mode === 'flexbox') return;

        var track = wrapper.querySelector('.chamber-marquee__track');
        if (!track) return;

        var direction = wrapper.dataset.direction === 'rtl' ? -1 : 1;

        // Resolve responsive speed: mobile > tablet > desktop fallback
        var breakpoint = window.innerWidth;
        var speedScale;
        if (breakpoint <= 767 && wrapper.dataset.speedMobile) {
            speedScale = parseInt(wrapper.dataset.speedMobile);
        } else if (breakpoint <= 1024 && wrapper.dataset.speedTablet) {
            speedScale = parseInt(wrapper.dataset.speedTablet);
        } else {
            speedScale = parseInt(wrapper.dataset.speed) || 5;
        }
        var speed = 20 + (speedScale - 1) * 20; // Maps 1-10 → 20-200 px/s

        function cloneForSeamlessLoop() {
            // Measure one set of logos
            var items = track.querySelectorAll('.chamber-marquee__item');
            if (items.length === 0) return 0;

            var setWidth = track.scrollWidth;
            var viewportWidth = wrapper.querySelector('.chamber-marquee__viewport').offsetWidth;

            // We need at least 2x viewport coverage so there's never a gap
            var clonesNeeded = Math.ceil((viewportWidth * 2) / setWidth);
            if (clonesNeeded < 1) clonesNeeded = 1;

            // Clone the entire set the required number of times
            for (var c = 0; c < clonesNeeded; c++) {
                for (var i = 0; i < items.length; i++) {
                    var clone = items[i].cloneNode(true);
                    clone.setAttribute('aria-hidden', 'true');
                    track.appendChild(clone);
                }
            }

            // Return the width of one original set (used as the loop point)
            return setWidth;
        }

        function initMarquee() {
            var setWidth = cloneForSeamlessLoop();
            if (setWidth <= 0) return;

            var duration = setWidth / speed;

            // Clones are always appended to the RIGHT of originals.
            // Wrap range is always (-setWidth, 0).
            //
            // RTL (content moves left):  track shifts left,  0 → -setWidth, clones fill from right ✓
            // LTR (content moves right): track shifts right, -setWidth → 0, clones fill from left ✓
            var isLTR = direction === 1;

            var tween = gsap.fromTo(track,
                { x: isLTR ? -setWidth : 0 },
                {
                    x: isLTR ? 0 : -setWidth,
                    duration: duration,
                    ease: 'none',
                    repeat: -1,
                    modifiers: {
                        x: gsap.utils.unitize(
                            gsap.utils.wrap(-setWidth, 0)
                        ),
                    },
                }
            );

            // Pause on hover — only on non-touch devices
            var viewport = wrapper.querySelector('.chamber-marquee__viewport');
            var isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

            if (!isTouch) {
                viewport.addEventListener('mouseenter', function () {
                    gsap.to(tween, { timeScale: 0, duration: 0.4, overwrite: true });
                });
                viewport.addEventListener('mouseleave', function () {
                    gsap.to(tween, { timeScale: 1, duration: 0.4, overwrite: true });
                });
            }
        }

        // Wait for images before measuring track width
        var images = track.querySelectorAll('img');
        var loaded = 0;
        var total = images.length;

        function onAllReady() {
            requestAnimationFrame(function () {
                requestAnimationFrame(initMarquee);
            });
        }

        if (total === 0) {
            onAllReady();
            return;
        }

        function onImageReady() {
            loaded++;
            if (loaded >= total) {
                onAllReady();
            }
        }

        for (var i = 0; i < images.length; i++) {
            if (images[i].complete) {
                onImageReady();
            } else {
                images[i].addEventListener('load', onImageReady);
                images[i].addEventListener('error', onImageReady);
            }
        }
    });
});
