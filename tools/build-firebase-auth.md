# Rebuilding js/firebase-auth.bundle.js

The Google sign-in library is bundled from npm and served from this site (no CDN).
Source: tools/firebase-auth-entry.js (Firebase project preamble-8789e).

    npm i firebase esbuild
    npx esbuild tools/firebase-auth-entry.js --bundle --minify --format=iife --target=es2019 --legal-comments=eof --outfile=js/firebase-auth.bundle.js

Then bump the ?v= on LIB in js/auth.js.
