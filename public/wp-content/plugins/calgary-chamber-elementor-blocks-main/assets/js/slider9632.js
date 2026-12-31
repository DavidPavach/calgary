jQuery(window).on('elementor/frontend/init', function () {
    elementorFrontend.hooks.addAction('frontend/element_ready/chamber_slider.default', function ($scope) {

        const swiperContainer = $scope.find('.swiper-container')[0];

        if (!swiperContainer) return;

        const autoplayDelay = parseInt(swiperContainer.dataset.autoplayDelay) || 5000;
        const pauseOnHover = swiperContainer.dataset.pauseOnHover === 'true';

        const swiper = new Swiper(swiperContainer, {
            slidesPerView: 1,
            spaceBetween: 0,
            loop: true,
            speed: 600,
            autoplay: {
                delay: autoplayDelay,
                disableOnInteraction: false,
                pauseOnMouseEnter: pauseOnHover,
            },
            pagination: {
                el: $scope.find('.swiper-pagination')[0],
                clickable: true,
            },
            navigation: {
                nextEl: $scope.find('.swiper-button-next')[0],
                prevEl: $scope.find('.swiper-button-prev')[0],
            }
        });
    });
});