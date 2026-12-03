import Document, { Head, Html, Main, NextScript } from 'next/document'
import { defaultLocale, isLocale } from '../i18n/locales'
import { placeBreadcrumb } from '../utils/placeBreadcrumb'
import { serializedPublicRuntimeConfig } from '../utils/publicRuntimeConfig'
import siteConfig from '../utils/siteConfig'

class MyDocument extends Document {
  render() {
    const locale = this.props.__NEXT_DATA__.props?.pageProps?.locale

    return (
      <Html lang={isLocale(locale) ? locale : defaultLocale}>
        <Head>
          <meta name="description" content="hibana" />
          <link rel="icon" href={siteConfig.icon} />
          <script
            dangerouslySetInnerHTML={{
              __html: `window.__HIBANA_PUBLIC_CONFIG__=${serializedPublicRuntimeConfig};`,
            }}
          />
          {/*
            Kick off the folder-listing request during HTML parse, so it runs in parallel with the
            JS bundle download instead of only after hydration. SWR's fetcher adopts this in-flight
            promise (see consumeListPrefetch), so the exact same request just starts sooner — no
            change to caching, freshness, or server load. Skipped for protected routes (their request
            needs a client token this early script can't hash). For a video it also starts the poster,
            which needs no file version (see earlyPoster in VideoPreview). First it marks the page with
            the visitor's platform and chosen layout, which the server can't know, so the navbar shows
            the right shortcut key and layout from its first paint (see the mac and grid-layout
            variants in globals.css). These scripts come before every stylesheet: a browser holds back
            a script until the stylesheets above it have loaded.
          */}
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){try{
var d=document.documentElement;
if(/Mac OS/.test(navigator.userAgent))d.setAttribute('data-mac','');
try{if(JSON.parse(localStorage.getItem('preferredLayout')||'{}').name==='Grid')d.setAttribute('data-layout','Grid')}catch(e){}
var p=location.pathname;
var apiPath='/'+p.split('/').filter(Boolean).map(function(s){return encodeURIComponent(decodeURIComponent(s))}).join('/');
var routes=(window.__HIBANA_PUBLIC_CONFIG__||{}).protectedRoutes||[];
if(routes.some(function(r){return r&&apiPath.startsWith(r.split('/').map(encodeURIComponent).join('/'))}))return;
window.__HIBANA_LIST_PREFETCH__={path:apiPath,promise:fetch('/api/?path='+apiPath,{headers:{accept:'application/json'}}).then(function(res){if(!res.ok)throw new Error(String(res.status));return res.json()})};
if(/\\.(mp4|webm|mkv|mov|avi|flv)$/i.test(apiPath)){var img=new Image();img.src='/api/thumbnail/?path='+apiPath+'&size=large';window.__HIBANA_POSTER_PREFETCH__={path:apiPath,img:img};}
}catch(e){}})();`,
            }}
          />
          {siteConfig.googleFontLinks.length > 0 && (
            <>
              <link rel="preconnect" href="https://fonts.googleapis.com" />
              <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
            </>
          )}
          {siteConfig.googleFontLinks.map(link => (
            <link key={link} rel="stylesheet" href={link} />
          ))}
        </Head>
        <body>
          <Main />
          {/* Scroll the breadcrumb to its starting place before the first paint. */}
          <script
            dangerouslySetInnerHTML={{
              __html: `(${placeBreadcrumb.toString()})(document.querySelector('[data-breadcrumb]'))`,
            }}
          />
          <NextScript />
        </body>
      </Html>
    )
  }
}

export default MyDocument
