# packages

Shared code goes here only when a second app needs it. Until then it stays inside the app that uses it.
Apps never import from another app.

`core` (`@990labs/core`) is used by the three lab websites and the two dental websites. It holds the general parts: colours, dates, database connection, staff login, request limits, buttons and form fields, booking steps, and common admin pieces. A product's own rules, words, drawings and pages stay in its app.

After changing `core`, run `npm run test:core`, then the tests, build and browser tests of every app that uses it.
