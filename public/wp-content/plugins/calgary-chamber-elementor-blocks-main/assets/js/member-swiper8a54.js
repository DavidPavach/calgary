(function ($) {
	'use strict';

	function initSwiper($scope) {
		var $widget = $scope.find('.chamber-member-swiper').first();
		if (!$widget.length) return;

		var $viewport = $widget.find('.chamber-member-swiper__viewport').first();
		if (!$viewport.length) return;

		var data = $widget.data();

		var slidesDesktop  = parseInt(data.slidesDesktop, 10) || 5;
		var slidesTablet   = parseInt(data.slidesTablet, 10)  || 3;
		var slidesMobile   = parseInt(data.slidesMobile, 10)  || 2;
		var gapDesktop     = parseInt(data.gapDesktop, 10);
		var gapTablet      = parseInt(data.gapTablet, 10);
		var gapMobile      = parseInt(data.gapMobile, 10);
		var loop           = data.loop === true || data.loop === 'true';

		// Swiper's loop mode misbehaves when slide count < 2x slidesPerView.
		// Silently fall back to non-loop rather than emit broken clones.
		var slideCount = $widget.find('.swiper-slide').length;
		var maxSlidesPerView = Math.max(slidesDesktop, slidesTablet, slidesMobile);
		if (loop && slideCount < maxSlidesPerView * 2) {
			loop = false;
		}
		var autoplay       = data.autoplay === true || data.autoplay === 'true';
		var autoplayDelay  = parseInt(data.autoplayDelay, 10) || 3000;
		var pauseOnHover   = data.pauseOnHover === true || data.pauseOnHover === 'true';
		var speed          = parseInt(data.transitionSpeed, 10) || 600;

		var prevEl = $widget.find('.swiper-button-prev')[0] || null;
		var nextEl = $widget.find('.swiper-button-next')[0] || null;
		var pagEl  = $widget.find('.swiper-pagination')[0] || null;

		var config = {
			slidesPerView:  isNaN(slidesMobile) ? 1 : slidesMobile,
			spaceBetween:   isNaN(gapMobile) ? 16 : gapMobile,
			loop:           loop,
			speed:          speed,
			watchOverflow:  true,
			breakpoints: {
				768:  { slidesPerView: slidesTablet,  spaceBetween: isNaN(gapTablet)  ? 24 : gapTablet  },
				1024: { slidesPerView: slidesDesktop, spaceBetween: isNaN(gapDesktop) ? 32 : gapDesktop }
			}
		};

		if (autoplay) {
			config.autoplay = {
				delay: autoplayDelay,
				disableOnInteraction: false,
				pauseOnMouseEnter: pauseOnHover
			};
		}

		if (prevEl && nextEl) {
			config.navigation = { prevEl: prevEl, nextEl: nextEl };
		}

		if (pagEl) {
			config.pagination = { el: pagEl, clickable: true };
		}

		var instance = new Swiper($viewport[0], config);

		// Pause-on-hover fallback for older Swiper builds that ignore pauseOnMouseEnter
		if (autoplay && pauseOnHover && instance && instance.autoplay) {
			$viewport.on('mouseenter', function () { instance.autoplay.stop(); });
			$viewport.on('mouseleave', function () { instance.autoplay.start(); });
		}
	}

	$(window).on('elementor/frontend/init', function () {
		elementorFrontend.hooks.addAction(
			'frontend/element_ready/chamber_member_swiper.default',
			initSwiper
		);
	});
})(jQuery);
