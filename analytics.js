/* PostHog analytics for futuradigital.app (cookieless, no cookies or local storage) */
!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset identify setPersonProperties group getFeatureFlag isFeatureEnabled onFeatureFlags".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
posthog.init('phc_yPbRYFkuRecM3txrGqJZRm4mkyQqaVPB5YCBJG8mXHEd',{api_host:'https://eu.i.posthog.com',defaults:'2025-05-24',cookieless_mode:'always',person_profiles:'never',capture_heatmaps:true,disable_session_recording:true});
(function(){
  var DEMO='tel:+442045720272';
  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest?e.target.closest('a,button'):null; if(!a) return;
    var h=a.getAttribute('href')||'', t=(a.textContent||'').replace(/\s+/g,' ').trim().slice(0,80), p=location.pathname;
    var props={label:t,href:h,page:p};
    if(/^(https:\/\/futuradigital\.app)?\/book\/?(\?|#|$)/.test(h)) posthog.capture('book_call_click',props);
    else if(h===DEMO) posthog.capture('demo_line_click',props);
    else if(h.indexOf('tel:')===0) posthog.capture('phone_click',props);
    else if(h.indexOf('mailto:')===0) posthog.capture('email_click',props);
    if(/pilot|£297/i.test(t)) posthog.capture('pilot_cta_click',props);
  },true);
  document.addEventListener('submit',function(e){
    var f=e.target; posthog.capture('calculator_submit',{page:location.pathname,form:(f&&(f.id||f.getAttribute('name')))||''});
  },true);
})();
