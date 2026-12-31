/**
 * Carries an ad's utm_campaign to the landing form's hidden "Solicitation source"
 * field. Ads land on /join-the-chamber and the form is a click away, so the value
 * is kept in a cookie (last campaign wins, 30 days). Filled client-side because
 * cached pages never see the query string server-side.
 */
( function () {
	var COOKIE = 'pcmr_utm_campaign';

	try {
		var fromUrl = new URLSearchParams( window.location.search ).get( 'utm_campaign' );
		if ( fromUrl ) {
			document.cookie = COOKIE + '=' + encodeURIComponent( fromUrl.slice( 0, 100 ) ) +
				'; path=/; max-age=2592000; SameSite=Lax; Secure';
		}
	} catch ( e ) {}

	function fill() {
		var match = document.cookie.match( new RegExp( '(?:^|; )' + COOKIE + '=([^;]*)' ) );
		if ( ! match ) {
			return;
		}
		var value = decodeURIComponent( match[ 1 ] );
		document.querySelectorAll( '.pcmr-solicitation-source input' ).forEach( function ( input ) {
			input.value = value;
		} );
	}

	// GF submits in code (no submit event), so refill whenever it re-renders the form.
	document.addEventListener( 'DOMContentLoaded', fill );
	document.addEventListener( 'gform/post_render', fill );
} )();
